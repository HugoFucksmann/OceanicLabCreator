import { useLiveQuery } from 'dexie-react-hooks';
import { db, updateTask } from '../db';
import { useCallback } from 'react';

export const useActivityStatus = () => {
  const activityState = useLiveQuery(async () => {
    const allTasks = await db.tasks.toArray();
    
    const processingOrPending = allTasks.filter(t => 
      t.status === 'processing' || t.status === 'pending'
    ).length;

    const unseenCompleted = allTasks.filter(t => 
      t.status === 'completed' && (t.is_seen === 0 || t.is_seen === undefined)
    ).length;

    return {
      isProcessing: processingOrPending > 0,
      hasUnseenCompleted: unseenCompleted > 0,
    };
  });

  const markItemsAsSeen = useCallback(async () => {
    const allTasks = await db.tasks.toArray();
    const unseenIds = allTasks
      .filter(t => t.status === 'completed' && (t.is_seen === 0 || t.is_seen === undefined))
      .map(t => t.id);

    // Batch update for better performance
    await Promise.all(unseenIds.map((id) => updateTask(id, { is_seen: 1 }))); // Set is_seen to 1
  }, []); // updateTask is imported, no need to pass it as a dependency

  return {
    isProcessing: activityState?.isProcessing ?? false,
    hasUnseenCompleted: activityState?.hasUnseenCompleted ?? false,
    markItemsAsSeen,
  };
};
