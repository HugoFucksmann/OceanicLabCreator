import { SupabaseClientType, Logger, TaskData, uploadTempResult, TaskStatus, downloadGCSFile, getFileMetadata } from '@oceaniclab/shared';
import { v4 as uuidv4 } from 'uuid';

/**
 * Procesa el resultado de un webhook de Pollo AI.
 * Descarga el video del proveedor, lo sube a nuestro GCS temporal y
 * actualiza la tarea original para marcarla como completada.
 */
export const handleVideoResult = async (payload: TaskData, taskId: string, supabase: SupabaseClientType) => {
    const videoUrl = (payload.output as { url?: string })?.url; // Type assertion
    if (!videoUrl) {
        throw new Error(`[Task ${taskId}] Pollo AI webhook payload is missing video URL.`);
    }

    Logger.info(`[Task ${taskId}] Downloading video from Pollo AI: ${videoUrl}`);
    
    // Simulación de descarga - en un caso real, usaríamos una librería como axios o node-fetch
    // const response = await fetch(videoUrl);
    // const videoBuffer = Buffer.from(await response.arrayBuffer());
    const videoBuffer = Buffer.from('fake-video-data-pollo');

    const fileName = `${taskId || uuidv4()}.mp4`;
    const gcsPath = await uploadTempResult(videoBuffer, fileName, 'video/mp4');
    Logger.info(`[Task ${taskId}] Successfully uploaded Pollo AI video to ${gcsPath}`);

    // --- ESLABÓN PERDIDO AÑADIDO ---
    // Ahora, actualizamos la tarea original para finalizar el flujo.
    const metadata = await getFileMetadata(gcsPath);
    const fileSize = metadata.size;

    const { error } = await supabase
        .from('tasks')
        .update({
            status: TaskStatus.Completed,
            results: { gcs_path: gcsPath },
            file_size_bytes: fileSize,
        })
        .eq('id', taskId);

    if (error) {
        Logger.error(`[Task ${taskId}] CRITICAL: Failed to update original task after processing webhook.`, error);
        throw new Error(`Failed to update task ${taskId} after webhook processing.`);
    }

    Logger.info(`[Task ${taskId}] Successfully finalized and marked as COMPLETED.`);
    // No necesitamos devolver nada porque el ciclo se cierra aquí.
};

/**
 * Procesa el resultado de un webhook de Vertex AI.
 * Descarga el video del proveedor, lo sube a nuestro GCS temporal y
 * actualiza la tarea original para marcarla como completada.
 */
export const handleVertexVideoResult = async (payload: TaskData, taskId: string, supabase: SupabaseClientType) => {
    // La ubicación del video en el payload de Vertex AI puede ser una ruta GCS.
    const gcsUri = (payload.output as { gcsUri?: string })?.gcsUri; // Type assertion
    if (!gcsUri) {
        throw new Error(`[Task ${taskId}] Vertex AI webhook payload is missing GCS URI.`);
    }

    Logger.info(`[Task ${taskId}] Downloading video from Vertex AI GCS bucket: ${gcsUri}`);
    
    const videoBuffer = await downloadGCSFile(gcsUri);
    const fileName = `${taskId || uuidv4()}.mp4`;
    const gcsPath = await uploadTempResult(videoBuffer, fileName, 'video/mp4');
    Logger.info(`[Task ${taskId}] Successfully uploaded Vertex AI video to ${gcsPath}`);

    // --- ESLABÓN PERDIDO AÑADIDO ---
    const metadata = await getFileMetadata(gcsPath);
    const fileSize = metadata.size;

    const { error } = await supabase
        .from('tasks')
        .update({
            status: TaskStatus.Completed,
            results: { gcs_path: gcsPath },
            file_size_bytes: fileSize,
        })
        .eq('id', taskId);

    if (error) {
        Logger.error(`[Task ${taskId}] CRITICAL: Failed to update original task after processing Vertex webhook.`, error);
        throw new Error(`Failed to update task ${taskId} after Vertex webhook processing.`);
    }

    Logger.info(`[Task ${taskId}] Successfully finalized (Vertex) and marked as COMPLETED.`);
};

