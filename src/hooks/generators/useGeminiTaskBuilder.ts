// src/hooks/generators/useGeminiTaskBuilder.ts
import { useCallback } from 'react';
import {
  GeminiTaskPayload,
  GeminiPart,
  FrontendTaskMetadata,
  UnifiedTask,
} from '@/types/generation.types';
import { useGeneration } from '@/hooks/tools/useGeneration';
import { createGenerationTask } from '@/lib/generationFactory';

// Este es el hook principal que encapsula la lógica de ejecución
export const useGeminiTaskBuilder = () => {
  const { handleGenerate: execute, isSubmitting } = useGeneration();

  const buildAndExecute = useCallback(
    (
      payload: Omit<GeminiTaskPayload, 'family'>,
      metadata: FrontendTaskMetadata,
    ) => {
      const fullPayload: GeminiTaskPayload = {
        ...payload,
        family: 'gemini',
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
