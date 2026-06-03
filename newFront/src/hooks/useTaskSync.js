import { useState, useEffect } from 'react';
import { useRealtimeTaskUpdater } from './useRealtimeTaskUpdater';
import { useTaskPolling } from './useTaskPolling';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { useUserStore, selectUserId } from '../store/useUserStore';

/**
 * Hook maestro que coordina la sincronización de tareas.
 * Prioriza Realtime, pero hace fallback automático a Polling si falla.
 * ✅ OPTIMIZADO: Solo activa Realtime/Polling si hay tareas activas
 */
export const useTaskSync = () => {
  const [syncMethod, setSyncMethod] = useState('realtime'); // 'realtime' | 'polling'
  const [realtimeStatus, setRealtimeStatus] = useState('connecting'); // 'connecting' | 'connected' | 'error'
  const userId = useUserStore(selectUserId);

  // ✅ Check if there are active tasks
  const hasActiveTasks = useLiveQuery(async () => {
    if (!userId) return false;
    const tasks = await db.tasks.toArray();
    return tasks.some(t => (t.status === 'pending' || t.status === 'processing') && t.user_id === userId);
  }, [userId], false);

  // Escuchar eventos de estado de Realtime
  useEffect(() => {
    const handleStatusChange = (event) => {
      const status = event.detail.status;
      console.log(`[TaskSync] Realtime status changed: ${status}`);
      setRealtimeStatus(status);

      if (status === 'error') {
        console.warn('[TaskSync] Realtime error, switching to Polling fallback');
        setSyncMethod('polling');
      } else if (status === 'connected') {
        if (syncMethod === 'polling') {
           console.log('[TaskSync] Realtime recovered, switching back to Realtime');
           setSyncMethod('realtime');
        }
      }
    };

    window.addEventListener('realtime-status', handleStatusChange);
    return () => window.removeEventListener('realtime-status', handleStatusChange);
  }, [syncMethod]);

  // ✅ Timeout de seguridad: Solo si HAY tareas activas y Realtime no conecta en 15s
  useEffect(() => {
    // Solo aplicar timeout si hay tareas activas
    if (!hasActiveTasks) {
      return;
    }

    let timeoutId;
    if (syncMethod === 'realtime' && realtimeStatus === 'connecting') {
      timeoutId = setTimeout(() => {
        console.warn('[TaskSync] Realtime connection timeout, falling back to polling');
        setSyncMethod('polling');
      }, 15000); // 15 segundos
    }
    return () => clearTimeout(timeoutId);
  }, [syncMethod, realtimeStatus, hasActiveTasks]);

  // ✅ Auto-retry Realtime: Solo si HAY tareas activas y estamos en polling
  useEffect(() => {
    if (!hasActiveTasks || syncMethod !== 'polling') {
      return;
    }

    const interval = setInterval(() => {
      console.log('[TaskSync] Attempting to reconnect Realtime...');
      setSyncMethod('realtime');
      setRealtimeStatus('connecting');
    }, 60000); // 1 minuto
    return () => clearInterval(interval);
  }, [syncMethod, hasActiveTasks]);

  // ✅ FIX: Llamar a AMBOS hooks incondicionalmente, pero activarlos con 'enabled'
  // Esto cumple con las reglas de Hooks de React (no llamar hooks dentro de if/else)
  
  // 1. Realtime Hook (Enabled if syncMethod is 'realtime')
  useRealtimeTaskUpdater(syncMethod === 'realtime');

  // 2. Polling Hook (Enabled if syncMethod is 'polling')
  useTaskPolling(syncMethod === 'polling');

  // Debug log - Solo si hay tareas activas
  useEffect(() => {
    if (hasActiveTasks) {
      console.log(`[TaskSync] Using ${syncMethod === 'realtime' ? 'Realtime' : 'Polling'} for task updates`);
    }
  }, [syncMethod, hasActiveTasks]);
};
