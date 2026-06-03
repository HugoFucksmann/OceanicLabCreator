import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { deleteTask } from '../api/tasks';
import { useToasts } from './useToasts';
import { useUIStore } from '../store/useUIStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { db } from '../db';

export const useLibraryActions = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToasts();
  const showConfirmation = useUIStore((state) => state.showConfirmation);
  const { selectedIds, clearSelection } = useLibraryStore();

  const { mutate: deleteSingle, isLoading: isDeleting } = useMutation({
    mutationFn: async (taskId) => {
      console.log(`[useLibraryActions] Deleting task ${taskId} from backend...`);
      
      // 1. Delete from backend first (this should delete from Supabase AND GCS)
      try {
        const result = await deleteTask(taskId);
        
        // 2. Verify backend deletion was successful
        if (!result || (result.success !== true && result.status !== 204)) {
          throw new Error('Backend deletion did not confirm success');
        }
      } catch (error) {
        // ✅ FIX: If task not found in backend (404), allow local deletion
        // Check if error message contains 404 or "not found"
        if (error.message && (error.message.includes('404') || error.message.toLowerCase().includes('not found'))) {
          console.warn(`[useLibraryActions] Task ${taskId} not found in backend, proceeding with local deletion.`);
        } else {
          throw error; // Re-throw other errors
        }
      }
      
      console.log(`[useLibraryActions] Backend confirmed deletion (or not found), removing from Dexie...`);
      
      // 3. Only delete from Dexie if backend succeeded OR task was not found
      await db.tasks.delete(taskId);
      
      return taskId;
    },
    onSuccess: (taskId) => {
      console.log(`[useLibraryActions] Successfully deleted task ${taskId}`);
      addToast({ message: 'Item deleted successfully.', type: 'success' });
      queryClient.invalidateQueries(['tasks']);
    },
    onError: (error, taskId) => {
      console.error(`[useLibraryActions] Error deleting task ${taskId}:`, error);
      addToast({ 
        message: error.message || 'Failed to delete item. The item may still exist on the server.', 
        type: 'error' 
      });
    },
  });

  // Delete multiple tasks (for selection mode)
  const deleteSelectedTasks = useCallback(async () => {
    if (selectedIds.size === 0) return;

    const idsToDelete = Array.from(selectedIds);
    
    showConfirmation({
      title: 'Delete Items',
      message: `Are you sure you want to delete ${idsToDelete.length} item(s)? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: async () => {
        console.log(`[useLibraryActions] Deleting ${idsToDelete.length} tasks...`);
        
        let successCount = 0;
        let failCount = 0;

        for (const taskId of idsToDelete) {
          try {
            // Delete from backend
            try {
              const result = await deleteTask(taskId);
              
              // Verify success
              if (result && (result.success === true || result.status === 204)) {
                // Success
              } else {
                throw new Error('Backend deletion failed');
              }
            } catch (error) {
              // Allow if 404
              if (error.message && (error.message.includes('404') || error.message.toLowerCase().includes('not found'))) {
                console.warn(`[useLibraryActions] Task ${taskId} not found in backend, proceeding with local deletion.`);
              } else {
                throw error;
              }
            }

            // Delete from Dexie
            await db.tasks.delete(taskId);
            successCount++;

          } catch (error) {
            console.error(`[useLibraryActions] Failed to delete task ${taskId}:`, error);
            failCount++;
          }
        }

        // Clear selection
        clearSelection();

        // Show result toast
        if (successCount > 0) {
          addToast({ 
            message: `Successfully deleted ${successCount} item(s)${failCount > 0 ? `, ${failCount} failed` : ''}.`, 
            type: successCount === idsToDelete.length ? 'success' : 'warning' 
          });
        } else {
          addToast({ message: 'Failed to delete items.', type: 'error' });
        }

        queryClient.invalidateQueries(['tasks']);
      },
      variant: 'danger',
    });
  }, [selectedIds, showConfirmation, addToast, clearSelection, queryClient]);

  // ✅ OPTIMIZACIÓN #2: useCallback para evitar recreación en cada render
  const requestDelete = useCallback((task) => {
    showConfirmation({
      title: 'Delete Item',
      message: `Are you sure you want to delete this ${task.type || 'item'}? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: () => deleteSingle(task.id),
      variant: 'danger',
    });
  }, [showConfirmation, deleteSingle]);

  return { requestDelete, deleteSelectedTasks, isDeleting };
};