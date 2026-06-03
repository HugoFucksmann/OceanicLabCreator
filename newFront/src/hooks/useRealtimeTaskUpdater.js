import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { db } from '../db';
import { useUserStore, selectUser } from '../store/useUserStore';
import { useLiveQuery } from 'dexie-react-hooks';

/**
 * Hook that subscribes to real-time task updates via Supabase Broadcast
 * and updates the local Dexie database.
 * ✅ FIX: Solo se activa cuando hay tareas activas (pending/processing) AND enabled is true
 */
export const useRealtimeTaskUpdater = (enabled = true) => {
  // ✅ FIX #2: Usar selector correcto
  const user = useUserStore(selectUser);

  // ✅ Check if there are active tasks (for logging purposes)
  const hasActiveTasks = useLiveQuery(async () => {
    if (!user?.id) return false;
    const tasks = await db.tasks.toArray();
    return tasks.some(t => (t.status === 'pending' || t.status === 'processing') && t.user_id === user.id);
  }, [user?.id], false);

  useEffect(() => {
    // ✅ Only subscribe if:
    // 1. Enabled
    // 2. User is logged in
    // 3. There are active tasks (pending/processing)
    if (!enabled || !user?.id || !hasActiveTasks) {
      return;
    }

    // Log active tasks count for debugging
    db.tasks.toArray().then(tasks => {
      const activeTasks = tasks.filter(t => (t.status === 'pending' || t.status === 'processing') && t.user_id === user.id);
      console.log(`[Realtime] Setting up subscription for user ${user.id}. Active tasks: ${activeTasks.length}`);
      if (activeTasks.length > 0) {
        console.log('[Realtime] Active task IDs:', activeTasks.map(t => t.id));
      }
    });

    // Subscribe to Postgres Changes on the 'tasks' table for this user
    const channel = supabase.channel(`realtime-tasks-${user.id}`);

    channel
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'tasks',
          filter: `user_id=eq.${user.id}`,
        },
        async (payload) => {
          console.log('[Realtime] DB update received:', payload);
          const updatedTask = payload.new;

          if (updatedTask && updatedTask.id) {
            // Extract asset_url from results if available
            const assetUrl = updatedTask.results?.asset_url || updatedTask.results?.url || null;

            console.log(`[Realtime] Updating task ${updatedTask.id}:`, {
              status: updatedTask.status,
              hasAssetUrl: !!assetUrl,
              results: updatedTask.results
            });

            // Update the corresponding record in Dexie.
            try {
              // Get current local state before update
              const localTask = await db.tasks.get(updatedTask.id);

              await db.tasks.update(updatedTask.id, {
                status: updatedTask.status.toLowerCase(),
                cost: updatedTask.cost,
                asset_url: assetUrl,
                results: updatedTask.results,
              });
              console.log(`[Realtime] Successfully updated task ${updatedTask.id} in Dexie`);

              // ✅ LOCAL-FIRST: Download blob if task just completed
              if (updatedTask.status.toLowerCase() === 'completed' && assetUrl && localTask?.status !== 'completed') {
                console.log(`[Realtime] Task ${updatedTask.id} completed, triggering blob download`);
                import('../services/blobService').then(({ downloadAndStoreBlob }) => {
                  downloadAndStoreBlob(updatedTask.id, assetUrl, localTask.type || 'image').catch(err => {
                    console.error(`[Realtime] Failed to download blob for ${updatedTask.id}:`, err);
                  });
                });
              }
            } catch (err) {
              console.warn(`[Realtime] Error updating task ${updatedTask.id} in Dexie:`, err);
            }
          }
        }
      )
      .subscribe((status, err) => {
        console.log('[Realtime] Subscription status:', status);

        // Emit status event for useTaskSync
        window.dispatchEvent(new CustomEvent('realtime-status', {
          detail: {
            status: status === 'SUBSCRIBED' ? 'connected' :
              (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') ? 'error' :
                'connecting'
          }
        }));

        if (status === 'SUBSCRIBED') {
          console.log('[Realtime] ✅ Successfully subscribed to task updates');
        }

        if (status === 'CHANNEL_ERROR') {
          console.error(`[Realtime] ❌ Channel error:`, err?.message || err);
        }

        if (status === 'TIMED_OUT') {
          console.error('[Realtime] ⏱️ Realtime server did not respond in time');
        }

        // ✅ CLOSED status is expected during cleanup (React Strict Mode remounts)
        // No need to log
      });

    // Cleanup subscription on component unmount or user change
    return () => {
      console.log(`[Realtime] Cleaning up subscription for user ${user.id}`);
      supabase.removeChannel(channel);
    };
  }, [user?.id, hasActiveTasks, enabled]); // ✅ Re-subscribe when hasActiveTasks changes
};
