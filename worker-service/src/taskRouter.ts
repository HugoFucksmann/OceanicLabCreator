import { TaskStatus, Logger, SupabaseClientType, getGCSFileAsPublicUrl, getFileMetadata } from "@oceaniclab/shared";
import { TaskData } from '../../shared/src/models/task.model';
import { handleGeminiGeneration } from './tasks/geminiHandler';
import { handleImagenGeneration } from './tasks/imagenHandler';
import { handleVeoGeneration } from './tasks/veoHandler';
import { handleUpscaleTask } from './tasks/upscaleHandler';

// Consistent signature for all task handlers
type TaskHandler = (taskData: TaskData, taskId: string, userId: string, supabase: SupabaseClientType) => Promise<any>;

// Main router map
const taskHandlers: Record<string, TaskHandler> = {
  'generation:gemini': handleGeminiGeneration,
  'generation:imagen': handleImagenGeneration,
  'generation:veo': handleVeoGeneration,
  'upscale': handleUpscaleTask,
};

export const createTaskRouter = (supabase: SupabaseClientType) => {
  return async (body: { taskId: string; taskType: string; payload: TaskData; userId: string; }) => {
    const { taskId, taskType, payload, userId } = body;

    const { data: existingTask, error: fetchError } = await supabase.from("tasks").select("status").eq("id", taskId).single();
    if (fetchError || !existingTask) {
      Logger.error(`[Task ${taskId}] Could not fetch task.`, fetchError);
      return;
    }

    if ([TaskStatus.Completed, TaskStatus.Failed, TaskStatus.Processing].includes(existingTask.status as TaskStatus)) {
      Logger.info(`[Task ${taskId}] is already in a terminal or processing state.`);
      return;
    }

    await supabase.from("tasks").update({ status: TaskStatus.Processing }).eq("id", taskId);

    try {
      const handler = taskHandlers[taskType];
      if (!handler) throw new Error(`No handler for task type: ${taskType}`);

      const result = await handler(payload, taskId, userId, supabase);

      const { data: taskAfterProcessing } = await supabase.from("tasks").select("status").eq("id", taskId).single();
      if (taskAfterProcessing?.status === TaskStatus.Processing) {
        const finalResults = result;
        if (result?.gcs_paths && Array.isArray(result.gcs_paths) && result.gcs_paths.length > 0) {
          finalResults.gcs_path = result.gcs_paths[0]; // Add singular gcs_path for consistency
          finalResults.signedUrls = await Promise.all(result.gcs_paths.map((p: string) => getGCSFileAsPublicUrl(p)));
          finalResults.expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
          // ✅ FIX: Add asset_url to results so frontend can extract it
          finalResults.asset_url = finalResults.signedUrls[0]; // Use first signed URL as asset_url
        }
        Logger.info(`[Task ${taskId}] Final results before completion:`, finalResults);
        await supabase.from("tasks").update({ status: TaskStatus.Completed, results: finalResults }).eq("id", taskId);
        Logger.info(`[Task ${taskId}] Task marked as completed.`);
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // --- PRIORITY 1: Mark task as FAILED immediately ---
      // This provides instant feedback to the frontend.
      try {
        await supabase.from('tasks').update({ status: TaskStatus.Failed, error_message: errorMessage }).eq('id', taskId);
      } catch (updateError) {
        Logger.error(`[Task ${taskId}] CRITICAL: Failed to update task status to FAILED.`, updateError as Error);
        // Do not return, still attempt to log and refund.
      }

      Logger.error(`[Task ${taskId}] Task execution failed.`, error as Error);

      // --- REFUND LOGIC (v2) ---
      try {
        // Fetch the failed task to get the exact cost and user ID
        const { data: failedTask, error: fetchError } = await supabase
          .from('tasks')
          .select('cost, user_id')
          .eq('id', taskId)
          .single();

        if (fetchError) {
          throw new Error(`Failed to fetch task for refund: ${fetchError.message}`);
        }

        const costToRefund = failedTask?.cost ?? 0;
        const userToRefund = failedTask?.user_id;

        if (costToRefund > 0 && userToRefund) {
          const { error: refundError } = await supabase.rpc('refund_credits', {
            p_user_id: userToRefund,
            p_amount: costToRefund,
            p_task_id: taskId
          });

          if (refundError) {
            // Log critical error but don't stop execution, as the task must be marked as failed.
            Logger.error(`[Task ${taskId}] CRITICAL: Failed to refund ${costToRefund} credits to user ${userToRefund}.`, refundError);
          } else {
            Logger.info(`[Task ${taskId}] Successfully refunded ${costToRefund} credits to user ${userToRefund}.`);
          }
        }
      } catch (refundError) {
        Logger.error(`[Task ${taskId}] CRITICAL: The refund process failed entirely.`, refundError as Error);
      }
      // --- END REFUND LOGIC ---
    }
  };
};
