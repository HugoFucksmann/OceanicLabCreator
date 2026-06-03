import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';

/**
 * Hook que devuelve el número de tareas actualmente activas
 * (en estado 'pending' o 'processing').
 *
 * @returns {number} El número de tareas activas.
 */
export const useActiveTaskCount = () => {
  const count = useLiveQuery(
    async () => {
      const allTasks = await db.tasks.toArray();
      return allTasks.filter(t => t.status === 'pending' || t.status === 'processing').length;
    },
    [], // Dependencias
    0 // Valor inicial
  );
  return count;
};
