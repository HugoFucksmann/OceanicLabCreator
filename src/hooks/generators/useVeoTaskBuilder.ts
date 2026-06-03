// src/hooks/generators/useVeoTaskBuilder.ts
import { useCallback } from 'react';
import {
  VeoTaskPayload,
  FrontendTaskMetadata,
  UnifiedTask,
} from '@/types/generation.types';
import { useGeneration } from '@/hooks/tools/useGeneration';
import { createGenerationTask } from '@/lib/generationFactory';

// Este es el hook principal que encapsula la lógica de ejecución
export const useVeoTaskBuilder = () => {
  const { handleGenerate: execute, isSubmitting } = useGeneration();

  const buildAndExecute = useCallback(
    (
      payload: Omit<VeoTaskPayload, 'family'>,
      metadata: FrontendTaskMetadata,
    ) => {
      const fullPayload: VeoTaskPayload = {
        ...payload,
        family: 'veo',
      };

      const task: UnifiedTask = {
        payload: fullPayload,
        metadata,
      };

      const localItem = createGenerationTask(task);
      execute(localItem, { showProgressModal: true });
    },
    [execute],
  );

  return {
    buildAndExecute,
    isSubmitting,
  };
};
