// Force re-evaluation: 1764167288484
import { useEffect, useRef, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { downloadAndStoreBlob, needsBlobDownload, getMediaType } from '../services/blobService';
import { useUserStore, selectUserId } from '../store/useUserStore';

/**
 * Hook that auto-downloads blobs for completed tasks
 * ✅ FIX #1: Prevents re-downloads and excessive re-renders
 * ✅ FIX #2: Properly detects when tasks complete and need download
 * ✅ FIX #3: Queries ALL completed tasks (no 50-task limit)
 * ✅ OPTIMIZATION: Creates thumbnails for images, skips video downloads
 * 
 * Improvements:
 * - Tracks downloads in progress to avoid duplicates
 * - Re-runs when completed tasks change (not just count)
 * - Properly handles async operations
 * - Queries Dexie directly for all completed tasks
 * - Generates thumbnails for images (~95% space saving)
 * 
 * Runs at app level to avoid re-downloading when components unmount/remount
 */
export const useBlobAutoDownloader = () => {
  const userId = useUserStore(selectUserId);

  // ✅ Query ALL completed tasks directly from Dexie (no limit)
  const tasks = useLiveQuery(
    async () => {
      if (!userId) return [];
      // ✅ OPTIMIZATION: Only query tasks that are completed AND missing the blob
      // This drastically reduces the array size passed to React state (e.g. from 1000s to < 5)
      return await db.tasks
        .where('status').equals('completed')
        .filter(t => t.user_id === userId && !t.file_blob && !!t.asset_url)
        .toArray();
    },
    [userId]
  );

  const downloadingRef = useRef(new Set()); // ✅ Track downloads in progress
  const abortControllersRef = useRef(new Map()); // ✅ Persist controllers across renders
  const failedAttemptsRef = useRef(new Map()); // ✅ Track failed attempts per task
  const MAX_RETRIES = 3; // Max retries per session

  // ✅ Create a stable key that changes when completed tasks change
  const completedTasksKey = useMemo(() => {
    if (!tasks) return '';
    const completedIds = tasks
      .map(t => t.id)
      .sort()
      .join(',');
    return completedIds;
  }, [tasks]);

  // ✅ Health Check System: Corroborar integridad de miniaturas
  // Escanea tareas completadas que NO tienen blob y las encola para descarga
  useEffect(() => {
    if (!userId) return;

    const checkIntegrity = async () => {
      // Buscar tareas completadas sin blob local
      const brokenTasks = await db.tasks
        .where('status').equals('completed')
        .filter(t => t.user_id === userId && !t.file_blob && !!t.asset_url)
        .toArray();

      if (brokenTasks.length > 0) {
        console.log(`[BlobAutoDownloader] 🛠️ Found ${brokenTasks.length} tasks missing thumbnails. Starting repair...`);

        // Filtrar las que ya se están descargando o fallaron demasiado
        const tasksToRepair = brokenTasks.filter(task => {
          const isDownloading = downloadingRef.current.has(task.id);
          const failedCount = failedAttemptsRef.current.get(task.id) || 0;
          return !isDownloading && failedCount < MAX_RETRIES;
        });

        if (tasksToRepair.length === 0) return;

        // Iniciar descarga para cada una
        tasksToRepair.forEach(async (task) => {
          downloadingRef.current.add(task.id);
          const controller = new AbortController();
          abortControllersRef.current.set(task.id, controller);

          try {
            const mediaType = getMediaType(task);
            console.log(`[BlobAutoDownloader] 🔧 Repairing thumbnail for ${mediaType} task ${task.id}`);

            await downloadAndStoreBlob(task.id, task.asset_url, mediaType, {
              signal: controller.signal
            });

            failedAttemptsRef.current.delete(task.id);
          } catch (error) {
            if (error.name !== 'AbortError') {
              console.error(`[BlobAutoDownloader] ❌ Repair failed for ${task.id}:`, error);
              const currentFailures = failedAttemptsRef.current.get(task.id) || 0;
              failedAttemptsRef.current.set(task.id, currentFailures + 1);
            }
          } finally {
            downloadingRef.current.delete(task.id);
            abortControllersRef.current.delete(task.id);
          }
        });
      }
    };

    // Ejecutar check inicial y luego cada 30s
    checkIntegrity();
    const intervalId = setInterval(checkIntegrity, 30000);

    return () => clearInterval(intervalId);
  }, [userId]); // Re-run if user changes

  // Mantener la lógica reactiva original para descargas inmediatas
  useEffect(() => {
    if (!tasks || tasks.length === 0) return;

    // ... (resto de la lógica original de descarga inmediata)
    const tasksNeedingDownload = tasks.filter(task => {
      const isDownloading = downloadingRef.current.has(task.id);
      const failedCount = failedAttemptsRef.current.get(task.id) || 0;
      return needsBlobDownload(task) && !isDownloading && failedCount < MAX_RETRIES;
    });

    if (tasksNeedingDownload.length === 0) return;

    const abortControllers = abortControllersRef.current;

    tasksNeedingDownload.forEach(async (task) => {
      downloadingRef.current.add(task.id);
      const controller = new AbortController();
      abortControllers.set(task.id, controller);

      try {
        const mediaType = getMediaType(task);
        await downloadAndStoreBlob(task.id, task.asset_url, mediaType, {
          signal: controller.signal
        });
        failedAttemptsRef.current.delete(task.id);
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error(`[BlobAutoDownloader] ❌ Failed to download blob for task ${task.id}:`, error);
          const currentFailures = failedAttemptsRef.current.get(task.id) || 0;
          failedAttemptsRef.current.set(task.id, currentFailures + 1);
        }
      } finally {
        downloadingRef.current.delete(task.id);
        abortControllersRef.current.delete(task.id);
      }
    });

    return () => {
      abortControllersRef.current.forEach((controller) => controller.abort());
    };
  }, [completedTasksKey]);
};
