import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';

/**
 * Hook to get the count of items in the activity center
 * @returns {number} Number of recent tasks (max 12)
 */
export const useActivityCount = () => {
  const count = useLiveQuery(
    async () => {
      const tasks = await db.tasks
        .orderBy('created_at')
        .reverse()
        .limit(12)
        .toArray();
      return tasks.length;
    },
    [],
    0 // Default value while loading
  );

  return count;
};
