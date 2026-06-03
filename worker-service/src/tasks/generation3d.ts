import * as stabilityClient from '../lib/stabilityClient';
import { uploadTempResult, TaskData, TaskType, Logger, SupabaseClientType } from '@oceaniclab/shared';

type TaskResult = { gcs_path: string };

export async function handle3DGeneration(taskData: TaskData, taskId: string, taskType: TaskType, userId: string, supabase: SupabaseClientType): Promise<TaskResult> {
    Logger.info(`[Task ${taskId}] Processing ${taskType} with data:`, taskData);

    let modelBuffer: Buffer | { id: string };

    // The 'model' parameter in the payload determines which 3D generation to use.
    const modelId = (taskData as { model: string }).model;

    if (modelId === '3d-stable-fast') {
        modelBuffer = await stabilityClient.generateStableFast3D(taskData);
    } else if (modelId === '3d-stable-point-aware') {
        modelBuffer = await stabilityClient.generateStablePointAware3D(taskData);
    } else {
        throw new Error(`Unsupported 3D model specified: ${modelId}`);
    }

    if (!Buffer.isBuffer(modelBuffer)) {
        throw new Error('Expected a Buffer from 3D generation, but received an object.');
    }

    // Upload the result (GLB file) to GCS
    const gcsPath = await uploadTempResult(modelBuffer, `${taskId}.glb`, 'model/gltf-binary');

    Logger.info(`[Task ${taskId}] Successfully uploaded generated 3D model to ${gcsPath}`);

    return {
        gcs_path: gcsPath,
    };
}
