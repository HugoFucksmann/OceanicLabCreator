import express, { Request, Response, NextFunction, Router } from "express";
import {
  Logger,
  moveFileToPermanentStorage,
  getGCSFileAsPublicUrl,
  deleteGCSFile,
  SupabaseClientType,
  ErrorCodes,
  createTask, // Import createTask
  ApiError,
} from "@oceaniclab/shared";

import { createAuthMiddleware } from "../middleware/auth";
import { z } from "zod";

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    return Promise.resolve(fn(req, res, next)).catch(next);
  };

export default (supabase: SupabaseClientType): Router => {
  const creationsRouter: Router = express.Router();
  const authMiddleware = createAuthMiddleware(supabase);

  // GET /creations - Fetches all library items for a user
  creationsRouter.get(
    "/",
    authMiddleware,
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user.id;

      // Authorization: Check if user has storage
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("storage_limit_gb")
        .eq("id", userId)
        .single();

      if (profileError || !profile) {
        return next(
          new ApiError(404, ErrorCodes.NOT_FOUND, "User profile not found.")
        );
      }

      if (!profile.storage_limit_gb || profile.storage_limit_gb <= 0) {
        return next(
          new ApiError(
            403,
            ErrorCodes.INSUFFICIENT_PERMISSIONS,
            "This feature is only available for users with a storage plan."
          )
        );
      }

      // Pagination and Delta Sync Logic
      const page = parseInt(req.query.page as string, 10) || 1;
      const pageSize = parseInt(req.query.pageSize as string, 10) || 50;
      const since = req.query.since as string;
      const offset = (page - 1) * pageSize;

      let query = supabase
        .from("library_items")
        .select("*")
        .eq("user_id", userId);

      if (since && z.string().datetime().safeParse(since).success) {
        query = query.gt("created_at", since);
      }

      const { data: items, error } = await query
        .order("created_at", { ascending: false })
        .range(offset, offset + pageSize - 1);

      if (error) {
        Logger.error(`Failed to fetch library items for user ${userId}`, {
          ...error,
        });
        return next(
          new ApiError(
            500,
            ErrorCodes.DATABASE_ERROR,
            "Could not fetch creations."
          )
        );
      }

      const creations = await Promise.all(
        items.map(async (item) => {
          let signedUrl = null;
          if (item.gcs_path) {
            try {
              signedUrl = await getGCSFileAsPublicUrl(item.gcs_path);
            } catch (e) {
              Logger.error(
                `Failed to get signed URL for ${item.gcs_path}`,
                e instanceof Error ? e : undefined
              );
            }
          }
          return { ...item, signedUrl };
        })
      );

      res.status(200).json(creations);
    })
  );

  // GET /creations/:taskId/download - Downloads a temporary creation file
  creationsRouter.get(
    "/:taskId/download",
    authMiddleware,
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const { taskId } = req.params;
      const userId = req.user.id;

      const { data: task, error: taskError } = await supabase
        .from("tasks")
        .select("user_id, status, results, provider")
        .eq("id", taskId)
        .single();

      if (taskError || !task)
        return next(
          new ApiError(404, ErrorCodes.NOT_FOUND, "Creation task not found.")
        );
      if (task.user_id !== userId)
        return next(
          new ApiError(
            403,
            ErrorCodes.UNAUTHORIZED,
            "You are not authorized to download this creation."
          )
        );
      if (task.status !== "COMPLETED")
        return next(
          new ApiError(
            409,
            "CREATION_NOT_COMPLETED",
            "Creation is not completed yet."
          )
        );

      const results = task.results as { gcs_path?: string };
      const sourceGcsPath = results?.gcs_path;

      if (!sourceGcsPath)
        return next(
          new ApiError(404, "MISSING_FILE_DATA", "Task is missing file data.")
        );

      // For Google Veo, the gcs_path is a temporary reference. We generate a signed URL and redirect.
      // This logic will also work for any other file stored in GCS.
      try {
        const signedUrl = await getGCSFileAsPublicUrl(sourceGcsPath);
        res.redirect(302, signedUrl);
      } catch (error) {
        Logger.error(
          `Failed to get signed URL for temporary file ${sourceGcsPath}`,
          error instanceof Error ? error : undefined
        );
        return next(
          new ApiError(500, "GCS_ERROR", "Could not generate download link.")
        );
      }
    })
  );

  // POST /creations/:taskId/save - Saves a task to the library
  creationsRouter.post(
    "/:taskId/save",
    authMiddleware,
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const { taskId } = req.params;
      const userId = req.user.id;

      const { data: task, error: taskError } = await supabase
        .from("tasks")
        .select("*")
        .eq("id", taskId)
        .single();
      if (taskError || !task)
        return next(
          new ApiError(404, ErrorCodes.NOT_FOUND, "Creation task not found.")
        );
      if (task.user_id !== userId)
        return next(
          new ApiError(
            403,
            ErrorCodes.UNAUTHORIZED,
            "You are not authorized to save this creation."
          )
        );
      if (task.status !== "COMPLETED")
        return next(
          new ApiError(
            409,
            "CREATION_NOT_COMPLETED",
            "Creation is not completed yet."
          )
        );
      if (task.is_saved)
        return res.status(2.0).json({ message: "Creation was already saved." });

      const results = task.results as {
        gcs_path?: string;
        gcs_paths?: string[];
      };
      const sourceGcsPath = results?.gcs_path || results?.gcs_paths?.[0];

      // --- Smart Archival Logic ---
      // If the provider is google-veo, we trigger a cloud-to-cloud copy via a worker task.
      if (task.provider === "google-veo" && sourceGcsPath) {
        Logger.info(
          `[SaveTask] Triggering cloud archive for Google Veo task ${taskId}`
        );

        const archivePayload = {
          originalTaskId: taskId,
          googleFileName: sourceGcsPath,
          userId: userId,
        };

        await createTask(
          `archive-${taskId}`,
          "system:archive-video",
          userId,
          archivePayload
        );

        // Respond immediately to the user. The archival will happen in the background.
        return res.status(202).json({ message: "Archival process started." });
      }

      // --- Default Logic for other providers ---
      if (!task.file_size_bytes || !sourceGcsPath)
        return next(
          new ApiError(500, "MISSING_FILE_DATA", "Task is missing file data.")
        );

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("storage_limit_gb, storage_used_bytes")
        .eq("id", userId)
        .single();
      if (profileError || !profile)
        return next(
          new ApiError(404, ErrorCodes.NOT_FOUND, "User profile not found.")
        );

      const storageLimitBytes = profile.storage_limit_gb * 1024 * 1024 * 1024;
      if (profile.storage_used_bytes + task.file_size_bytes > storageLimitBytes)
        return next(
          new ApiError(409, "INSUFFICIENT_STORAGE", "Not enough storage space.")
        );

      try {
        const permanentPath = await moveFileToPermanentStorage(
          sourceGcsPath,
          userId,
          taskId
        );
        const { data: newLibraryItem, error: insertError } = await supabase
          .from("library_items")
          .insert({
            user_id: userId,
            task_id: taskId,
            gcs_path: permanentPath,
            prompt: (task.task_data as { prompt: string })?.prompt,
            type: task.task_type,
            size_bytes: task.file_size_bytes,
            generation_params: task.task_data as Record<string, unknown>,
          })
          .select()
          .single();

        if (insertError)
          throw new ApiError(
            500,
            ErrorCodes.DATABASE_ERROR,
            "Failed to create library record.",
            { ...insertError }
          );

        await supabase
          .from("tasks")
          .update({ is_saved: true })
          .eq("id", taskId);
        await supabase.rpc("increment_storage_used", {
          p_user__id: userId,
          p_bytes: task.file_size_bytes,
        });

        res.status(201).json(newLibraryItem);
      } catch (error) {
        Logger.error(
          `Failed to save creation for task ${taskId}`,
          error instanceof Error ? error : undefined
        );
        return next(error);
      }
    })
  );

  // DELETE /creations/:libraryItemId - Deletes a creation
  creationsRouter.delete(
    "/:libraryItemId",
    authMiddleware,
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const { libraryItemId } = req.params;
      const userId = req.user.id;

      const { data: item, error: itemError } = await supabase
        .from("library_items")
        .select("user_id, gcs_path, size_bytes")
        .eq("id", libraryItemId)
        .single();
      if (itemError || !item)
        return next(
          new ApiError(404, ErrorCodes.NOT_FOUND, "Library item not found.")
        );
      if (item.user_id !== userId)
        return next(
          new ApiError(
            403,
            ErrorCodes.UNAUTHORIZED,
            "You are not authorized to delete this item."
          )
        );

      if (item.gcs_path)
        await deleteGCSFile(item.gcs_path).catch((e) =>
          Logger.error(`Failed to delete GCS file ${item.gcs_path}`, e)
        );

      const { error: deleteError } = await supabase
        .from("library_items")
        .delete()
        .eq("id", libraryItemId);
      if (deleteError)
        return next(
          new ApiError(
            500,
            ErrorCodes.DATABASE_ERROR,
            "Could not delete creation."
          )
        );

      if (item.size_bytes > 0)
        await supabase.rpc("increment_storage_used", {
          p_user_id: userId,
          p_bytes: -item.size_bytes,
        });

      res.status(200).json({ message: "Creation deleted successfully." });
    })
  );

  // Generic toggle function for boolean fields
  const createToggleRoute = (field: "is_favorite" | "is_public") => {
    return asyncHandler(
      async (req: Request, res: Response, next: NextFunction) => {
        const { libraryItemId } = req.params;
        const userId = req.user.id;

        const { data: item, error: itemError } = await supabase
          .from("library_items")
          .select(`user_id, ${field}`)
          .eq("id", libraryItemId)
          .single();
        if (itemError || !item)
          return next(
            new ApiError(404, ErrorCodes.NOT_FOUND, "Library item not found.")
          );
        if (item.user_id !== userId)
          return next(
            new ApiError(
              403,
              ErrorCodes.UNAUTHORIZED,
              "You are not authorized to modify this item."
            )
          );

        const currentItem = item as Record<string, any>;
        const newValue = !currentItem[field];
        const { data: updatedItem, error: updateError } = await supabase
          .from("library_items")
          .update({ [field]: newValue })
          .eq("id", libraryItemId)
          .select()
          .single();

        if (updateError)
          return next(
            new ApiError(
              500,
              ErrorCodes.DATABASE_ERROR,
              `Failed to update ${field} status.`
            )
          );

        res.status(200).json(updatedItem);
      }
    );
  };

  // PATCH /creations/:libraryItemId/favorite - Toggles favorite status
  creationsRouter.patch(
    "/:libraryItemId/favorite",
    authMiddleware,
    createToggleRoute("is_favorite")
  );

  // PATCH /creations/:libraryItemId/public - Toggles public status
  creationsRouter.patch(
    "/:libraryItemId/public",
    authMiddleware,
    createToggleRoute("is_public")
  );

  return creationsRouter;
};
