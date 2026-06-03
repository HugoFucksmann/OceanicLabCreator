import { SupabaseClientType, Logger, TaskStatus, createTask, TaskData } from '@oceaniclab/shared';
import { GoogleGenAI } from '@google/genai';

import { moveFileToPermanentStorage } from '@oceaniclab/shared';

const GEMINI_API_KEY_WORKER = process.env.GEMINI_API_KEY_WORKER;
if (!GEMINI_API_KEY_WORKER) {
  throw new Error('GEMINI_API_KEY_WORKER environment variable is not set.');
}
const genAI = new GoogleGenAI({ apiKey: GEMINI_API_KEY_WORKER });


/**
 * Handles polling for Google Veo video generation tasks.
 * It checks the operation status and re-enqueues itself if not complete.
 * If complete, it updates the original task with the result.
 */
export const handleGoogleVideoPolling = async (
  payload: TaskData,
  taskId: string, // This is the ID of the polling task itself
  supabase: SupabaseClientType
) => {
  const { originalTaskId, operationName } = payload;

  if (!originalTaskId || !operationName) {
    throw new Error(`[Task ${taskId}] Polling task is missing 'originalTaskId' or 'operationName'.`);
  }

  // HACK: The SDK expects the full operation object, but we only stored the name.
  // We reconstruct a minimal object to satisfy the type checker.
  const fakeOperation = { name: operationName } as any;

  // Use the real Google SDK to get the operation status
  const operation = await genAI.operations.getVideosOperation(fakeOperation);

  if (operation.done) {
    Logger.info(`[Task ${originalTaskId}] Google Veo generation COMPLETED. Operation: ${operationName}`);
    
    // Access the video reference correctly based on the actual response structure
    const videoReference = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoReference) {
      // Handle potential failure cases
      const err = new Error('Provider failed to return a video file.');
      Logger.error(`[Task ${originalTaskId}] Google Veo task finished but no video reference was found.`, err, { operation });
      await supabase.from('tasks').update({ status: TaskStatus.Failed, error_message: err.message }).eq('id', originalTaskId);
      return;
    }

    // Update the original task with the result (the GCS reference)
    const { error } = await supabase
      .from('tasks')
      .update({
        status: TaskStatus.Completed,
        results: { gcs_path: videoReference }, // Store the reference as per the plan
        provider: 'google-veo', // Ensure provider is set for the smart archival logic
      })
      .eq('id', originalTaskId);

    if (error) {
      throw new Error(`[Task ${originalTaskId}] Failed to update task with final result: ${error.message}`);
    }

    Logger.info(`[Task ${originalTaskId}] Task successfully updated with video reference: ${videoReference}`);

  } else {
    // Not done yet, re-enqueue the polling task
    Logger.info(`[Task ${originalTaskId}] Google Veo generation not complete. Re-enqueuing polling task.`);
    
    // Ensure we have a valid userId
    const userId = typeof payload.userId === 'string' ? payload.userId : '';
    if (!userId) {
      throw new Error(`[Task ${originalTaskId}] Invalid or missing userId in payload`);
    }
    
    await createTask(
      taskId, // Re-use the same task ID
      'system:poll-google-video',
      userId,
      payload,
      30 // Delay for 30 seconds before the next poll
    );
  }
};

/**
 * Handles the cloud-to-cloud archival of a Google Veo video.
 * It triggers a GCS copy operation and creates the final library item.
 */
export const handleArchiveVideo = async (
  payload: TaskData,
  taskId: string, // This is the ID of the archive task itself
  supabase: SupabaseClientType
) => {
    const { originalTaskId, googleFileName, userId } = payload;
    if (typeof originalTaskId !== 'string' || typeof googleFileName !== 'string' || typeof userId !== 'string') {
        throw new Error(`[Task ${taskId}] Archive task is missing required string payload properties.`);
    }

    // Before calling copyGCSFileToPermanentStorage, ensure googleFileName is a string
    if (typeof googleFileName !== 'string' || !googleFileName.startsWith('gs://')) {
      throw new Error(`Invalid GCS file path: ${googleFileName}`);
    }

    Logger.info(`[Task ${originalTaskId}] Starting archival of Google video: ${googleFileName}`);

    // Use the real GCS move function with proper type checking
    const permanentPath = await moveFileToPermanentStorage(googleFileName as string, userId, originalTaskId);
    Logger.info(`[Task ${originalTaskId}] GCS copy complete. New path: ${permanentPath}`);

    // Fetch original task details to create the library item
    const { data: originalTask, error: taskError } = await supabase
        .from('tasks')
        .select('task_data, file_size_bytes')
        .eq('id', originalTaskId)
        .single();

    if (taskError || !originalTask) {
        throw new Error(`[Task ${originalTaskId}] Could not fetch original task details for archival.`);
    }

    // Create the library item
    const { error: insertError } = await supabase
        .from('library_items')
        .insert({
            user_id: userId,
            task_id: originalTaskId,
            gcs_path: permanentPath,
            prompt: (originalTask.task_data)?.prompt,
            type: 'generation:video',
            size_bytes: originalTask.file_size_bytes || 0, // TODO: We might need to get the size from GCS metadata
            generation_params: (originalTask.task_data),
        });

    if (insertError) {
        Logger.error(`[Task ${originalTaskId}] Failed to create library item after copying file.`, insertError);
        throw insertError; // Re-throw the original Supabase error
    }

    // Finally, mark the original task as saved
    await supabase.from('tasks').update({ is_saved: true }).eq('id', originalTaskId);

    Logger.info(`[Task ${originalTaskId}] Archival complete and library item created.`);
};
