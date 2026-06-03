import { GoogleGenAI } from '@google/genai';
import { Logger, createTask, TaskData } from '@oceaniclab/shared';

const GEMINI_API_KEY_WORKER = process.env.GEMINI_API_KEY_WORKER;

if (!GEMINI_API_KEY_WORKER) {
  throw new Error('GEMINI_API_KEY_WORKER environment variable is not set.');
}

const genAI = new GoogleGenAI({ apiKey: GEMINI_API_KEY_WORKER });

/**
 * Initiates video generation with Google Veo, starts the polling cycle,
 * and returns the operation name.
 *
 * @param taskData The data for the video generation task.
 * @param taskId The ID of the task.
 * @param userId The ID of the user who initiated the task.
 * @returns The third-party task ID (operation name) from Google.
 */
export const generateVideoWithVeo = async (taskData: TaskData, taskId: string, userId: string): Promise<{ third_party_task_id: string }> => {
  const modelId = taskData.model || 'veo-3.0-generate-001';
  const apiName = `GoogleGenAI.generateVideo[${modelId}]`;
  Logger.info(`[${apiName}] Starting video generation for task ${taskId}`);

  // Map taskData to Google Veo API request format
  const { prompt, negativePrompt, aspectRatio, resolution, seed } = taskData;
  const config = {
    negativePrompt: negativePrompt as string | undefined,
    aspectRatio: aspectRatio as string | undefined,
    resolution: resolution as string | undefined,
    personGeneration: "allow_all", // As per documentation for text-to-video
    seed: seed as number | undefined,
  };

  // 1. Initiate the task
  const operation = await genAI.models.generateVideos({
    model: modelId,
    prompt,
    config,
  });

  const operationName = operation.name;
  Logger.info(`[${apiName}] Video generation started. Operation Name: ${operationName}`);

  if (!operationName) {
    throw new Error(`[${apiName}] Failed to get an operation name from Google.`);
  }

  // --- Start the polling cycle ---
  const pollingPayload: TaskData = {
    ...taskData, // Pass original task data through
    originalTaskId: taskId,
    operationName: operationName,
    userId: userId,
  };

  // Enqueue the first polling task. It will re-enqueue itself from there.
  await createTask(
    `poll-${taskId}`, // A unique ID for the polling task
    'system:poll-google-video',
    userId,
    pollingPayload,
    15 // Start polling after 15 seconds, as per documentation recommendations
  );

  Logger.info(`[${apiName}] Enqueued first polling task for operation ${operationName}`);

  return { third_party_task_id: operationName };
};
