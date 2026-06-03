import { uploadTempResult, Logger, TaskData, TaskType, createTask, SupabaseClientType } from '@oceaniclab/shared';
import { getAsyncResult } from '../lib/stabilityClient';

// Delay in milliseconds for polling tasks
const POLL_DELAY_MS = 10000; // 10 seconds

type PollingTaskData = {
    providerJobId: string;
    originalTaskId: string;
    userId: string;
};

type TaskResult = { status: string };

async function handlePollStability(taskData: TaskData, taskId: string, supabase: SupabaseClientType) {
    const { providerJobId, originalTaskId, userId } = taskData as PollingTaskData;

    if (!providerJobId || !originalTaskId || !userId) {
        throw new Error('Missing required data for polling task.');
    }

    Logger.info(`[Task ${originalTaskId}] Polling Stability AI for job ${providerJobId}`);

    const result = await getAsyncResult(providerJobId);

    if (Buffer.isBuffer(result)) {
        // Success: Upload the final image and mark the original task as completed
        const gcsPath = await uploadTempResult(result, `${originalTaskId}.png`, 'image/png');
        await supabase.from('tasks').update({
            status: 'completed',
            result: { gcs_path: gcsPath },
        }).eq('id', originalTaskId);
        Logger.info(`[Task ${originalTaskId}] Successfully processed async job ${providerJobId}.`);
    } else if (result.status === 'processing') {
        // Still processing: Re-enqueue the polling task for later
        Logger.info(`[Task ${originalTaskId}] Job ${providerJobId} is still processing. Re-enqueuing poll task.`);
        // Use the existing createTask function with a delay
        await createTask(
            taskId, // The polling task's own ID can be used
            TaskType.SYSTEM_POLL_STABILITY,
            userId,
            { providerJobId, originalTaskId, userId },
            POLL_DELAY_MS / 1000 // Convert ms to seconds
        );
    } else {
        // Should not happen, but handle as an error just in case
        throw new Error(`Unexpected polling result for job ${providerJobId}: ${JSON.stringify(result)}`);
    }
}


export async function handleSystemTask(taskData: TaskData, taskId: string, taskType: TaskType, _userId: string, supabase: SupabaseClientType): Promise<TaskResult> {
    Logger.info(`[Task ${taskId}] Processing system task ${taskType}`);

    switch (taskType) {
        case TaskType.SYSTEM_POLL_STABILITY:
            await handlePollStability(taskData, taskId, supabase);
            return { status: 'polling_handled' };
        
        // Other system tasks can be added here
        // case TaskType.VIDEO_PROCESS_RESULT:
        // ...

        default:
            Logger.warn(`No handler for system task type: ${taskType}`);
            return { status: 'unhandled' };
    }
}