import { generateVideo } from '../lib/vertexClient';
import { SupabaseClientType, Logger, TaskData } from '@oceaniclab/shared';
import { Storage } from '@google-cloud/storage';
import path from 'path';
import fs from 'fs';

/**
 * Handles the entire video generation process, including polling.
 */
export async function handleVeoGeneration(
    taskData: TaskData,
    taskId: string,
    _userId: string,
    supabase: SupabaseClientType
): Promise<{ gcs_paths?: string[]; signedUrls?: string[] }> { // Return gcs_paths for consistency
    Logger.info(`[Task ${taskId}] [Veo] Starting video generation and polling.`);

    // Construct the config for the generation client from the nested taskData
    const generationConfig = {
        ...taskData.provider_payload,
        model_id: taskData.model_id, // Ensure model_id is at the top level
        id: taskId, // Pass taskId for storage path generation
    };

    try {
        const gcsUris = await generateVideo(generationConfig);

        if (!gcsUris || gcsUris.length === 0) {
            throw new Error('Video generation completed but returned no GCS URIs.');
        }

        Logger.info(`[Task ${taskId}] [Veo] Generation successful. Final GCS paths: ${gcsUris.join(', ')}`);
        
        // The video is already in GCS, so we just return its path.
        // The task status will be updated to Completed by the taskRouter automatically.
        return { gcs_paths: gcsUris };

    } catch (error) {
        const errorMessage = (error instanceof Error) ? error.message : 'An unknown error occurred during Veo generation.';
        Logger.error(`[Task ${taskId}] [Veo] Generation failed: ${errorMessage}`);
        
        // This update is redundant if the taskRouter handles it, but provides extra safety.
        await supabase
            .from('tasks')
            .update({ status: 'FAILED', error_message: errorMessage })
            .eq('id', taskId);
            
        throw error;
    }
}
