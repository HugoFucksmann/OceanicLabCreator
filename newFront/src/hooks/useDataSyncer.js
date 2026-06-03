import { useRef, useEffect, useCallback } from 'react';
import { apiClient } from '../api/client';
import { db } from '../db';
import { downloadAndStoreBlob, needsBlobDownload, getMediaType } from '../services/blobService';
import { useSyncStore } from '../store/useSyncStore';

/**
 * Hook para gestionar la sincronización inteligente de generaciones.
 * Implementa "Smart Sync":
 * 1. Busca items nuevos (since latest).
 * 2. Si no llena el batch, busca en el historial basado en conteo local.
 * 3. Gestiona Blacklist para evitar reintentos infinitos de items rotos.
 */
export const useDataSyncer = () => {
  const {
    isSyncing,
    error,
    metadata,
    setIsSyncing,
    setError,
    setMetadata,
  } = useSyncStore();

  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Helper: Add to blacklist
  const addToBlacklist = async (id, reason) => {
    try {
      await db.blacklist.put({ id, reason, created_at: new Date().toISOString() });
      console.log(`[DataSyncer] Blacklisted task ${id}: ${reason}`);
    } catch (e) {
      console.warn('Failed to blacklist', e);
    }
  };

  // Check inicial de cantidad remota con reintentos
  const checkRemoteStatus = useCallback(async (retryCount = 0) => {
    // Si ya se hizo el check inicial exitoso y no es un reintento forzado (retryCount > 0), salir.
    // Nota: Leemos el estado actual del store directamente para evitar closures viejos
    const currentMeta = useSyncStore.getState().metadata;
    if (currentMeta.hasInitialCheck && retryCount === 0) {
      return;
    }

    try {
      const [result, localCount] = await Promise.all([
        apiClient('/library/sync?page=1&pageSize=1'),
        db.tasks.count()
      ]);

      if (result && typeof result.totalItems === 'number') {
        const totalRemote = result.totalItems;
        const pendingCount = Math.max(0, totalRemote - localCount);
        setMetadata({ totalRemote, pendingCount, hasInitialCheck: true });
      }
    } catch (err) {
      console.warn(`[DataSyncer] Failed initial remote check (attempt ${retryCount + 1}):`, err);
      // Reintentar hasta 3 veces con backoff exponencial
      if (retryCount < 3) {
        const timeout = 2000 * Math.pow(2, retryCount);
        setTimeout(() => checkRemoteStatus(retryCount + 1), timeout);
      }
    }
  }, [setMetadata]);

  // Auto-recover: Re-check on window focus if we don't have data yet
  useEffect(() => {
    const onFocus = () => {
      const currentMeta = useSyncStore.getState().metadata;
      if (!currentMeta.hasInitialCheck && currentMeta.totalRemote === 0) {
        checkRemoteStatus();
      }
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [checkRemoteStatus]);

  const syncData = useCallback(async () => {
    if (isSyncing) return;

    setIsSyncing(true);
    setError(null);

    try {
      const BATCH_SIZE = 12;
      const MAX_PAGES_TO_SCAN = 5;
      let newItemsCount = 0;
      let totalRemote = metadata.totalRemote || 0;

      // 1. Preparar estado local
      const localCount = await db.tasks.count();
      const latestTask = await db.tasks.orderBy('created_at').last();
      const blacklist = new Set(await db.blacklist.toCollection().primaryKeys());
      const localIds = new Set(await db.tasks.toCollection().primaryKeys());

      console.log(`[DataSyncer] Starting Smart Sync. Local: ${localCount}, Latest: ${latestTask?.created_at}`);

      // Helper para procesar y guardar items
      const processAndSaveItems = async (items) => {
        const validItems = items.filter(item => !localIds.has(item.id) && !blacklist.has(item.id));
        const skippedCount = items.length - validItems.length;

        if (skippedCount > 0) {
          console.log(`[DataSyncer] Skipped ${skippedCount} items (already exist locally or blacklisted).`);
        }

        if (validItems.length === 0) return 0;

        const tasksForDB = validItems.map(item => {
          let modelFamily = 'imagen';
          const taskType = item.generation_params?.task_type || item.type;
          if (item.type === 'video' || taskType?.includes('video') || taskType?.includes('veo')) {
            modelFamily = 'veo';
          }

          return {
            id: item.id,
            user_id: item.user_id,
            status: item.status?.toLowerCase() || 'completed',
            type: item.type,
            model_family: modelFamily,
            asset_url: item.media_urls?.[0] || null,
            thumbnail_url: item.thumbnail_url || item.thumbnail || item.media_urls?.[0] || null,
            results: {
              gcs_path: item.gcs_path,
              asset_url: item.media_urls?.[0],
              signedUrls: item.media_urls || [],
              expiresAt: item.signed_url_expires_at,
            },
            payload: {
              parts: [{ type: 'text', data: item.prompt || '' }],
              ...item.generation_params,
            },
            created_at: item.created_at,
            updated_at: item.created_at,
            cost: 0,
            projectId: 'default',
            toolId: item.generation_params?.tool_id || item.task_data?.tool_id || null, // ✅ Extract toolId
            is_seen: 1,
            storage_path: item.gcs_path,
            signed_asset_url_expires_at: item.signed_url_expires_at,
          };
        });

        await db.transaction('rw', db.tasks, async () => {
          await db.tasks.bulkPut(tasksForDB);
        });

        // Descargar blobs
        const blobPromises = tasksForDB.map(async (task) => {
          if (needsBlobDownload(task)) {
            try {
              const mediaType = getMediaType(task);
              if (mediaType === 'image' || mediaType === 'video') {
                await downloadAndStoreBlob(task.id, task.asset_url, mediaType);
              }
            } catch (err) {
              console.warn(`[DataSyncer] Blob failed for ${task.id}`, err);
              // Si falla la descarga, lo añadimos a blacklist para no reintentarlo eternamente
              // Opcional: Solo si es un error fatal (404, etc). Por ahora simple.
              // await addToBlacklist(task.id, 'Blob download failed');
            }
          }
        });

        // No esperamos a los blobs para la UI, pero sí para el conteo si fuera estricto.
        // Aquí dejamos que corran en background.

        return validItems.length;
      };

      // 2. Estrategia A: Buscar NUEVOS (Since Latest)
      if (latestTask) {
        const encodedSince = encodeURIComponent(latestTask.created_at);
        const result = await apiClient(`/library/sync?since=${encodedSince}&pageSize=${BATCH_SIZE}`);
        if (result?.items) {
          const count = await processAndSaveItems(result.items);
          newItemsCount += count;
          if (result.totalItems) totalRemote = result.totalItems;
          console.log(`[DataSyncer] Found ${count} new items (since strategy)`);
        }
      }

      // 3. Estrategia B: Buscar HISTORIAL (Si faltan items)
      if (newItemsCount < BATCH_SIZE) {
        // Verificar si ya tenemos todo antes de empezar
        if (totalRemote > 0 && localCount >= totalRemote) {
          console.log('[DataSyncer] Local count matches remote total. Skipping history scan.');
        } else {
          // Heurística: Empezar a buscar desde donde termina lo local
          // Si tengo 12 items, empiezo en pag 2 (12/12 + 1)
          let pageToScan = Math.floor(localCount / BATCH_SIZE) + 1;
          let pagesScanned = 0;

          // Calcular límite de páginas si conocemos el total
          const maxPages = totalRemote > 0 ? Math.ceil(totalRemote / BATCH_SIZE) : 9999;

          while (newItemsCount < BATCH_SIZE && pagesScanned < MAX_PAGES_TO_SCAN && pageToScan <= maxPages) {
            console.log(`[DataSyncer] Scanning history page ${pageToScan} of ${maxPages}...`);

            try {
              const result = await apiClient(`/library/sync?page=${pageToScan}&pageSize=${BATCH_SIZE}`);

              if (!result?.items || result.items.length === 0) break;
              if (result.totalItems) totalRemote = result.totalItems;

              const count = await processAndSaveItems(result.items);
              newItemsCount += count;

              // Si la página devolvió items pero ninguno era nuevo (todos duplicados),
              // y aún no hemos llenado el batch, seguimos a la siguiente.

            } catch (e) {
              // Si es error de rango (416) o similar, asumimos fin de datos y paramos
              if (e.message && (e.message.includes('range') || e.message.includes('416'))) {
                console.warn('[DataSyncer] Reached end of data range.');
                break;
              }
              throw e; // Re-lanzar otros errores
            }

            pageToScan++;
            pagesScanned++;
          }
        }
      }

      // Recalcular local count para precisión
      const finalLocalCount = await db.tasks.count();
      const pendingCount = Math.max(0, totalRemote - finalLocalCount);

      const resultMetadata = {
        newCount: newItemsCount,
        totalRemote,
        pendingCount,
        hasMore: pendingCount > 0
      };

      setMetadata(resultMetadata);
      return resultMetadata;

    } catch (err) {
      console.error('[DataSyncer] Error:', err);
      if (isMounted.current) setError(err);
      throw err;
    } finally {
      if (isMounted.current) setIsSyncing(false);
    }
  }, [isSyncing, setIsSyncing, setError, setMetadata, metadata.totalRemote]);

  return {
    isSyncing,
    error,
    syncData,
    metadata,
    checkRemoteStatus
  };
};
