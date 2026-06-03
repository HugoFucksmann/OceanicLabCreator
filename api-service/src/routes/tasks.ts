import express, { Request, Response, NextFunction, Router } from 'express';
import { SupabaseClientType, Logger, ApiError, ErrorCodes, deleteGCSFile } from '@oceaniclab/shared';
import { secretAuthMiddleware } from '../middleware/secretAuth';
import { createAuthMiddleware } from '../middleware/auth';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) => 
    (req: Request, res: Response, next: NextFunction) => {
        return Promise.resolve(fn(req, res, next)).catch(next);
    };

export default (supabase: SupabaseClientType): Router => {
    const tasksRouter: Router = express.Router();

    /**
     * @route POST /tasks/cleanup
     * @description Endpoint protegido para limpiar tareas antiguas de usuarios sin plan de almacenamiento.
     *              Este endpoint está diseñado para ser llamado por un cron job.
     * @access Protegido por secreto
     */
    tasksRouter.post(
        '/cleanup',
        secretAuthMiddleware,
        asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
            Logger.info('Starting scheduled task cleanup...');

            // 1. Identificar usuarios sin plan de almacenamiento
            const { data: profiles, error: profileError } = await supabase
                .from('profiles')
                .select('id')
                .lte('storage_limit_gb', 0);

            if (profileError) {
                Logger.error('Cleanup: Failed to get profiles', profileError);
                return next(new ApiError(500, ErrorCodes.DATABASE_ERROR, 'Failed to get profiles.'));
            }

            const userIds = profiles.map(p => p.id);

            if (userIds.length === 0) {
                Logger.info('Cleanup: No users without storage plans to process.');
                return res.status(200).json({ message: 'No users without storage plans to process.' });
            }

            // 2. Encontrar tareas de esos usuarios con más de 7 días de antigüedad
            const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
            
            const { data: tasksToCleanup, error: tasksError } = await supabase
                .from('tasks')
                .select('id, user_id, results')
                .in('user_id', userIds)
                .eq('status', 'COMPLETED')
                .lt('created_at', sevenDaysAgo)
                .neq('results', null); // Asegurarse de que hay resultados para limpiar

            if (tasksError) {
                Logger.error('Cleanup: Failed to get tasks for cleanup', tasksError);
                return next(new ApiError(500, ErrorCodes.DATABASE_ERROR, 'Failed to get tasks for cleanup.'));
            }

            if (tasksToCleanup.length === 0) {
                Logger.info('Cleanup: No old tasks found to cleanup.');
                return res.status(200).json({ message: 'No old tasks found to cleanup.' });
            }
            
            // TODO: Implementar el borrado de GCS aquí.
            // Por ahora, solo marcaremos las tareas como purgadas.
            
            const updates = tasksToCleanup.map(task => ({
                id: task.id,
                results: { ...task.results, purged_at: new Date().toISOString() }
            }));

            const { error: updateError } = await supabase.from('tasks').upsert(updates);

            if (updateError) {
                Logger.error('Cleanup: Failed to update tasks as purged', updateError);
                return next(new ApiError(500, ErrorCodes.DATABASE_ERROR, 'Failed to update tasks.'));
            }

            Logger.info(`Cleanup: Successfully processed and marked ${tasksToCleanup.length} tasks for cleanup.`);
            res.status(200).json({
                message: `Cleanup successful.`,
                cleaned_tasks_count: tasksToCleanup.length,
            });
        })
    );

    /**
     * @route GET /tasks/:taskId
     * @description Endpoint para obtener el estado y los resultados de una tarea específica.
     * @access Público (el frontend lo usa para polling)
     */
    tasksRouter.get(
        '/:taskId',
        asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
            const { taskId } = req.params;

            const { data: task, error } = await supabase
                .from('tasks')
                .select('id, status, results, error_message') // Seleccionar campos relevantes para el polling
                .eq('id', taskId)
                .single();

            if (error) {
                Logger.error(`Failed to fetch task ${taskId}`, error);
                return next(new ApiError(500, ErrorCodes.DATABASE_ERROR, `Failed to fetch task ${taskId}.`));
            }

            if (!task) {
                return next(new ApiError(404, ErrorCodes.NOT_FOUND, `Task ${taskId} not found.`));
            }

            res.status(200).json(task);
        })
    );

    /**
     * @route DELETE /tasks/:taskId
     * @description Elimina una tarea y sus archivos asociados.
     * @access Privado
     */
    tasksRouter.delete(
        '/:taskId',
        createAuthMiddleware(supabase),
        asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
            const { taskId } = req.params;
            const userId = req.user?.id;

            if (!userId) {
                return next(new ApiError(401, ErrorCodes.UNAUTHORIZED, 'User not authenticated.'));
            }

            // 1. Obtener la tarea para verificar propiedad y obtener GCS path
            const { data: task, error: fetchError } = await supabase
                .from('tasks')
                .select('id, user_id, results')
                .eq('id', taskId)
                .single();

            if (fetchError || !task) {
                // Si no existe, retornamos 404
                return next(new ApiError(404, ErrorCodes.NOT_FOUND, 'Task not found.'));
            }

            if (task.user_id !== userId) {
                return next(new ApiError(403, ErrorCodes.UNAUTHORIZED, 'You do not have permission to delete this task.'));
            }

            // 2. Eliminar archivo de GCS si existe
            const gcsPath = task.results?.gcs_path;
            if (gcsPath) {
                try {
                    await deleteGCSFile(gcsPath);
                } catch (gcsError) {
                    Logger.warn(`Failed to delete GCS file for task ${taskId}:`, { error: gcsError });
                    // No fallamos la request si falla GCS, pero logueamos
                }
            }
            
            // También verificar si hay gcs_paths (array)
             const gcsPaths = task.results?.gcs_paths;
             if (Array.isArray(gcsPaths)) {
                 for (const path of gcsPaths) {
                     try {
                         await deleteGCSFile(path);
                     } catch (gcsError) {
                         Logger.warn(`Failed to delete GCS file ${path} for task ${taskId}:`, { error: gcsError });
                     }
                 }
             }

            // 3. Eliminar tarea de Supabase
            const { error: deleteError } = await supabase
                .from('tasks')
                .delete()
                .eq('id', taskId);

            if (deleteError) {
                Logger.error(`Failed to delete task ${taskId}`, deleteError);
                return next(new ApiError(500, ErrorCodes.DATABASE_ERROR, 'Failed to delete task.'));
            }

            res.status(200).json({ success: true, message: 'Task deleted successfully.' });
        })
    );



    return tasksRouter;
};
