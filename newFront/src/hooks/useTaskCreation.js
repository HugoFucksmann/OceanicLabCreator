import { useCallback } from 'react';
import { useCreateTask } from './queries/useTasksQueries';
import { useUserStore, selectUser } from '../store/useUserStore';
import { useModelsStore } from '../store/useModelsStore';
import { useToasts } from './useToasts';
import { taskService } from '../services/taskService';

/**
 * Hook to manage task creation.
 * Orchestrates the process using taskService and React Query.
 *
 * @returns {Object} { createTask, isCreating }
 */
export const useTaskCreation = () => {
  const { mutateAsync: createTaskOnBackend, isPending: isCreating } = useCreateTask();
  const user = useUserStore(selectUser);
  const models = useModelsStore((state) => state.models);
  const { addToast } = useToasts();

  const createTask = useCallback(
    async ({ modelId, prompt, userParameters, file }) => {
      try {
        // 1. Validation
        taskService.validateCreationParams(user, modelId, prompt, userParameters);

        const selectedModel = models.find(m => m.id === modelId);
        if (!selectedModel) throw new Error(`Model with ID ${modelId} not found.`);

        // 2. Preparation
        // Use provided taskId or generate a new one
        const localId = userParameters?.taskId || taskService.generateLocalId();
        const thumbnailDataUrl = await taskService.generateThumbnail(file, selectedModel.family);
        const taskPayload = await taskService.buildPayload(
          modelId,
          selectedModel.family,
          prompt,
          userParameters,
          file
        );

        // 3. Backend Execution (First - Pessimistic UI)
        // We generate localId but don't save to DB yet. We send it to backend.
        // If backend fails, we catch error and nothing is saved locally.
        const backendTask = await createTaskOnBackend({ 
          payload: { ...taskPayload, id: localId }, 
          family: selectedModel.family 
        });

        // 4. Local Creation (Only on Success)
        // Now we are sure backend accepted it.
        await taskService.createLocalTask(localId, user, taskPayload, thumbnailDataUrl, userParameters, selectedModel.family);
        addToast({ message: 'Task submitted! Starting generation...', type: 'info' });

        // 5. Sync/Update with specific backend data
        await taskService.updateLocalTaskWithBackendData(localId, backendTask, thumbnailDataUrl);

        // Return the task ID so caller can track it
        return localId;

      } catch (error) {
        console.error('Task creation error:', error);
        addToast({ message: error.message || 'Could not create task.', type: 'error' });
        throw error; // Re-throw for component handling if needed
      }
    },
    [user, models, createTaskOnBackend, addToast]
  );

  return { createTask, isCreating };
};