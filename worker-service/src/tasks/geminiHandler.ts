import { generateImageWithGemini } from '../lib/vertexClient';
import { uploadTempResult, SupabaseClientType, Logger } from '@oceaniclab/shared';
import { TaskData } from '../../../shared/src/models/task.model';
import { v4 as uuidv4 } from 'uuid';

/**
 * Handles image generation tasks using the Gemini family of models.
 */
export async function handleGeminiGeneration(
    taskData: TaskData, 
    taskId: string
): Promise<{ gcs_paths: string[] }> {
    Logger.info(`[WORKER_LOG] Processing Gemini task ${taskId}.`, { payload: taskData });

    const imageBuffer = await generateImageWithGemini(taskData);

    const fileName = `${taskId || uuidv4()}.png`;
    const gcsPath = await uploadTempResult(imageBuffer, fileName, 'image/png');

    Logger.info(`[Task ${taskId}] Successfully generated and uploaded Gemini image to ${gcsPath}`);

    return { gcs_paths: [gcsPath] };
}
