import * as stabilityClient from '../lib/stabilityClient';
import { uploadTempResult, createTask, TaskData, TaskType, Logger } from '@oceaniclab/shared';

type TaskResult = { gcs_path: string } | { provider_job_id: string };

async function handleSynchronousTask(
    apiCall: (payload: TaskData) => Promise<Buffer | { id: string }>,
    taskData: TaskData,
    taskId: string
): Promise<TaskResult> {
    const result = await apiCall(taskData);
    if (Buffer.isBuffer(result)) {
        const gcsPath = await uploadTempResult(result, `${taskId}.png`, 'image/png');
        return { gcs_path: gcsPath };
    }
    throw new Error('Expected a Buffer from synchronous API call, but received an object.');
}

async function handleAsynchronousTask(
    apiCall: (payload: TaskData) => Promise<Buffer | { id: string }>,
    taskData: TaskData,
    taskId: string,
    userId: string
): Promise<TaskResult> {
    const result = await apiCall(taskData);
    if (typeof result === 'object' && 'id' in result) {
        const generationId = result.id;
        await createTask(taskId, TaskType.SYSTEM_POLL_STABILITY, userId, {
            providerJobId: generationId,
            originalTaskId: taskId,
            userId: userId,
        });
        return { provider_job_id: generationId };
    }
    throw new Error('Expected an object with an ID from asynchronous API call, but received a Buffer or invalid object.');
}

export async function handleEditImage(taskData: TaskData, taskId: string, taskType: TaskType, userId: string): Promise<TaskResult> {
    Logger.info(`[Task ${taskId}] Processing ${taskType} with data:`, taskData);

    switch (taskType) {
        // Synchronous Upscaling
        case TaskType.EDIT_IMAGE_UPSCALE_FAST:
            return handleSynchronousTask(stabilityClient.fastUpscale, taskData, taskId);
        case TaskType.EDIT_IMAGE_UPSCALE_CONSERVATIVE:
            return handleSynchronousTask(stabilityClient.conservativeUpscale, taskData, taskId);

        // Asynchronous Upscaling
        case TaskType.EDIT_IMAGE_UPSCALE_CREATIVE:
            return handleAsynchronousTask(stabilityClient.creativeUpscale, taskData, taskId, userId);

        // Synchronous Editing
        case TaskType.EDIT_IMAGE_ERASE:
            return handleSynchronousTask(stabilityClient.eraseImage, taskData, taskId);
        case TaskType.EDIT_IMAGE_INPAINT:
            return handleSynchronousTask(stabilityClient.inpaintImage, taskData, taskId);
        case TaskType.EDIT_IMAGE_OUTPAINT:
            return handleSynchronousTask(stabilityClient.outpaintImage, taskData, taskId);
        case TaskType.EDIT_IMAGE_REMOVE_BACKGROUND:
            return handleSynchronousTask(stabilityClient.removeBackground, taskData, taskId);
        case TaskType.EDIT_IMAGE_SEARCH_AND_REPLACE:
            return handleSynchronousTask(stabilityClient.searchAndReplace, taskData, taskId);
        
        // Asynchronous Editing
        case TaskType.EDIT_IMAGE_REPLACE_BACKGROUND:
            return handleAsynchronousTask(stabilityClient.replaceBackground, taskData, taskId, userId);

        // Synchronous Control
        case TaskType.EDIT_IMAGE_CONTROL_STRUCTURE:
            return handleSynchronousTask(stabilityClient.controlStructure, taskData, taskId);
        case TaskType.EDIT_IMAGE_CONTROL_STYLE:
            return handleSynchronousTask(stabilityClient.controlStyleGuide, taskData, taskId);
        case TaskType.EDIT_IMAGE_CONTROL_STYLE_TRANSFER:
            return handleSynchronousTask(stabilityClient.controlStyleTransfer, taskData, taskId);

        default:
            throw new Error(`No handler for edit task type: ${taskType}`);
    }
}