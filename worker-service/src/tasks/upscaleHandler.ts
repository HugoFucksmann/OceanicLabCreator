import { upscaleImage } from '../lib/vertexClient';
import { uploadTempResult, Logger, TaskData } from '@oceaniclab/shared';
import { v4 as uuidv4 } from 'uuid';

/**
 * Handles image upscaling tasks.
 */
export async function handleUpscaleTask(
    taskData: TaskData, 
    taskId: string
): Promise<{ gcs_paths: string[] }> {
    Logger.info(`[WORKER_LOG] Processing Upscale task ${taskId}.`);

    // 1. Call the vertexClient to get the upscaled image buffer
    const imageBuffer = await upscaleImage(taskData);

    // 2. Upload the result to GCS
    const fileName = `${taskId || uuidv4()}-upscaled.png`;
    const gcsPath = await uploadTempResult(imageBuffer, fileName, 'image/png');

    Logger.info(`[Task ${taskId}] Successfully upscaled and uploaded image to ${gcsPath}`);

    // 3. Return the GCS path for the task router
    return { gcs_paths: [gcsPath] };
}
