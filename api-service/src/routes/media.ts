import express, { Request, Response, NextFunction, Router } from 'express';
import { SupabaseClientType, Logger, Task, TaskStatus, getGCSFileAsPublicUrl } from '@oceaniclab/shared';
import { ApiError, ErrorCodes } from '@oceaniclab/shared';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) => 
    (req: Request, res: Response, next: NextFunction) => {
        return Promise.resolve(fn(req, res, next)).catch(next);
    };

export default (supabase: SupabaseClientType): Router => {
    const mediaRouter: Router = express.Router();

    mediaRouter.get('/:taskId', asyncHandler(async (req, res, _next) => {
        const { taskId } = req.params;
        const userId = req.user.id;

        const { data: task, error } = await supabase
            .from('tasks')
            .select('status, results')
            .eq('id', taskId)
            .eq('user_id', userId)
            .single<Pick<Task, 'status' | 'results'>>();

        if (error || !task) {
            throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Task not found or you do not have permission to access it.', { taskId });
        }

        if (task.status !== TaskStatus.Completed) {
            throw new ApiError(400, 'TASK_NOT_COMPLETED', 'Task is still being processed.', { status: task.status });
        }

        const gcsPaths = task.results?.gcs_paths;
        if (!Array.isArray(gcsPaths) || gcsPaths.length === 0) {
            Logger.error(`Completed task ${taskId} is missing a gcs_paths array in its result.`, undefined, { result: task.results });
            throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Media file not found for this completed task.');
        }

        // Take the first generated media file to create the signed URL.
        const signedUrl = await getGCSFileAsPublicUrl(gcsPaths[0]);

        res.status(200).json({ signedUrl });
    }));

    return mediaRouter;
};