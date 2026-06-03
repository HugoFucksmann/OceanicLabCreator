import { generateImageWithImagen } from '../lib/vertexClient';
import { uploadTempResult, SupabaseClientType, Logger, TaskData } from '@oceaniclab/shared';
import { v4 as uuidv4 } from 'uuid';

/**
 * Handles image generation tasks using the Imagen family of models.
 */
export async function handleImagenGeneration(
    taskData: TaskData, 
    taskId: string
): Promise<{ gcs_paths: string[] }> {
    Logger.info(`[Task ${taskId}] Processing with Imagen handler.`);

    const { model_id, provider_payload } = taskData;

    if (!model_id) {
        throw new Error(`[Task ${taskId}] model_id is not defined in taskData.`);
    }

    // If a pre-formatted payload exists (for Imagen 3), use it directly.
    // Otherwise, the entire taskData is passed for legacy models.
    const payload = provider_payload || taskData;

    const imageBuffers = await generateImageWithImagen(payload, model_id);

    const uploadPromises = imageBuffers.map((buffer, index) => {
        const fileName = `${taskId || uuidv4()}_${index}.png`;
        return uploadTempResult(buffer, fileName, 'image/png');
    });

    const gcsPaths = await Promise.all(uploadPromises);

    Logger.info(`[Task ${taskId}] Successfully generated and uploaded ${gcsPaths.length} Imagen image(s).`);

    return { gcs_paths: gcsPaths };
}
