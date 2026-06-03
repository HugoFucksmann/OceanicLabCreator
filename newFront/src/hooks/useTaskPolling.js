import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';

import { supabase } from '../lib/supabase';
import { useUserStore, selectUserId } from '../store/useUserStore';

const POLLING_INTERVAL = 5000; // 5 seconds

/**
 * Hook that polls for updates on active tasks (pending/processing)
 * as a fallback for Realtime.
 * ✅ FIX #4: Prevents race conditions with real-time updates
 * ✅ FIX: Solo se activa si enabled es true
 */
export const useTaskPolling = (enabled = true) => {
  const userId = useUserStore(selectUserId);

  // 1. Get active tasks from Dexie
  const activeTasks = useLiveQuery(async () => {
    if (!userId) return [];
    const allTasks = await db.tasks.toArray();
    return allTasks.filter(t => (t.status === 'pending' || t.status === 'processing') && t.user_id === userId);
  }, [userId], []);

  // ✅ OPTIMIZACIÓN: Usar IDs en lugar de objetos completos en dependencias
  const activeTaskIds = activeTasks?.map(t => t.id).join(',') || '';

  // ✅ DEBUG: Log when polling hook runs (only if there are tasks to poll)
  useEffect(() => {
    if (enabled && activeTasks?.length > 0) {
      console.log('[Polling] Hook initialized. Active tasks:', activeTasks.length, 'IDs:', activeTaskIds);
    }
  }, [activeTasks?.length, activeTaskIds, enabled]);

  useEffect(() => {
    // ✅ FIX: No hacer polling si no está habilitado
    if (!enabled) {
      return;
    }

    if (!activeTasks || activeTasks.length === 0) {
      // ✅ Silent return - no tasks to poll
      return;
    }

    console.log(`[Polling] Starting polling for ${activeTasks.length} active tasks`);

    const checkStatuses = async () => {
      const idsToCheck = activeTasks.map(t => t.id);

      if (idsToCheck.length === 0) return;

      try {
        // ✅ FIX #4: Request updated_at to detect which update is newer
        const { data: updatedTasks, error } = await supabase
          .from('tasks')
          .select('id, status, cost, results, task_data, updated_at')
          .in('id', idsToCheck);

        if (error) {
          console.error('[Polling] Error:', error);
          return;
        }

        if (updatedTasks && updatedTasks.length > 0) {
          // Batch update Dexie
          await db.transaction('rw', db.tasks, async () => {
            for (const remoteTask of updatedTasks) {
              const localTask = activeTasks.find(t => t.id === remoteTask.id);

              // Extract asset_url from results JSONB
              const remoteAssetUrl = remoteTask.results?.asset_url || remoteTask.results?.url || null;

              // ✅ FIX #4: Only update if there are REAL changes
              // Check multiple conditions to avoid unnecessary updates
              const hasChanges = localTask && (
                localTask.status !== remoteTask.status.toLowerCase() ||
                (!localTask.asset_url && remoteAssetUrl) ||
                localTask.cost !== remoteTask.cost ||
                // ✅ Compare timestamps if both exist (newer remote wins)
                (remoteTask.updated_at && localTask.updated_at &&
                  new Date(remoteTask.updated_at) > new Date(localTask.updated_at))
              );

              if (hasChanges) {
                console.log(`[Polling] Updating task ${remoteTask.id}: ${localTask.status} -> ${remoteTask.status.toLowerCase()}`);

                const updates = {
                  status: remoteTask.status.toLowerCase(), // ✅ Normalize to lowercase
                  cost: remoteTask.cost,
                  asset_url: remoteAssetUrl,
                  results: remoteTask.results,
                  updated_at: remoteTask.updated_at || new Date().toISOString(), // ✅ Store timestamp
                };

                await db.tasks.update(remoteTask.id, updates);

                // ✅ LOCAL-FIRST: Download blob if task just completed
                if (remoteTask.status.toLowerCase() === 'completed' && remoteAssetUrl && localTask.status !== 'completed') {
                  console.log(`[Polling] Task ${remoteTask.id} completed, triggering blob download`);
                  // Import blobService at the top and trigger download
                  import('../services/blobService').then(({ downloadAndStoreBlob }) => {
                    downloadAndStoreBlob(remoteTask.id, remoteAssetUrl, localTask.type || 'image').catch(err => {
                      console.error(`[Polling] Failed to download blob for ${remoteTask.id}:`, err);
                    });
                  });
                }
              } else if (localTask) {
                console.log(`[Polling] No changes for task ${remoteTask.id}, skipping update`);
              }
            }
          });
        }
      } catch (err) {
        console.error('[Polling] Exception:', err);
      }
    };

    const intervalId = setInterval(checkStatuses, POLLING_INTERVAL);

    // Run immediately on mount/change
    checkStatuses();

    return () => clearInterval(intervalId);
  }, [activeTaskIds, enabled]); // ✅ Use stringified IDs to prevent excessive re-renders AND enabled
};
