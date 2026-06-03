import express, { Request, Response, NextFunction, Router } from "express";
import {
  Logger,
  SupabaseClientType,
  ErrorCodes,
  ApiError,
  getGCSFileAsPublicUrl, // Importar la función para generar URLs
} from "@oceaniclab/shared";

import { createAuthMiddleware } from "../middleware/auth";

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    return Promise.resolve(fn(req, res, next)).catch(next);
  };

export default (supabase: SupabaseClientType): Router => {
  const libraryRouter: Router = express.Router();
  const authMiddleware = createAuthMiddleware(supabase);

  libraryRouter.get(
    "/sync",
    authMiddleware,
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user.id;

      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 20;
      const since = req.query.since as string;
      const toolId = req.query.toolId as string;
      
      const from = (page - 1) * pageSize;
      const to = from + pageSize;

      let query = supabase
        .from("tasks")
        .select("id, task_type, results, task_data, created_at, status", {
          count: "exact",
        })
        .eq("user_id", userId)
        .eq("status", "COMPLETED");

      if (since && new Date(since).toISOString() === since) {
        query = query.gt("created_at", since);
      }

      if (toolId) {
        query = query.eq("task_data->>tool_id", toolId);
      }

      const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .range(from, to);

      if (error) {
        Logger.error(
          `Failed to fetch paginated library items for user ${userId}`,
          { ...error }
        );
        return next(
          new ApiError(
            500,
            ErrorCodes.DATABASE_ERROR,
            "Could not fetch library items."
          )
        );
      }

      let responseItems = data || [];
      const hasNextPage = responseItems.length > pageSize;
      if (hasNextPage) {
        responseItems = responseItems.slice(0, pageSize);
      }

      // Generar URLs firmadas en el backend
      const items = await Promise.all(responseItems.map(async (task) => {
        // ✅ Robust video detection: check task_type for veo or video keywords
        const taskType = task.task_type || '';
        const isVideo = taskType.toLowerCase().includes('video') || 
                        taskType.toLowerCase().includes('veo');
        const mediaType = isVideo ? 'video' : 'image';
        
        const mainPrompt = (task.task_data as any)?.provider_payload?.prompt || (task.task_data as any)?.prompt || "";
        const gcsPath = task.results?.gcs_path;
        
        let signedUrl = null;
        let expiresAt = null;

        if (gcsPath) {
            try {
                signedUrl = await getGCSFileAsPublicUrl(gcsPath);
                // Establecer expiración a 12 horas
                expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(); 
            } catch (e) {
                const error = e instanceof Error ? e : new Error(String(e));
                Logger.error(`Failed to get signed URL for gcsPath: ${gcsPath}`, error);
            }
        }

        return {
          id: task.id,
          cloud_id: task.id,
          user_id: userId,
          type: mediaType,
          media_urls: signedUrl ? [signedUrl] : [],
          gcs_path: gcsPath,
          prompt: mainPrompt,
          created_at: task.created_at,
          is_favorite: false,
          is_public: false,
          generation_params: task.task_data,
          status: task.status,
          source: 'synced',
          signed_url_expires_at: expiresAt, // Añadir la fecha de expiración
        };
      }));

      const totalItems = count || 0;

      res.status(200).json({
        items,
        hasNextPage,
        nextPage: hasNextPage ? page + 1 : null,
        totalItems,
        since,
      });
    })
  );

  return libraryRouter;
};
