import { Router } from "express";
import { SupabaseClientType } from "@oceaniclab/shared";
import { createAuthMiddleware } from "../middleware/auth";
import { validate } from "../middleware/validation";
import { userStyleSchema } from "../schemas/userStyles";
import { ApiError, ErrorCodes } from '@oceaniclab/shared';

export default (supabase: SupabaseClientType): Router => {
  const router = Router();
  const authenticate = createAuthMiddleware(supabase);

  // Create a new style
  router.post(
    "/",
    authenticate,
    validate(userStyleSchema),
    async (req, res, next) => {
      const { name, prompt } = req.body;
      const { id: user_id } = req.user!;

      try {
        const { data, error } = await supabase
          .from("user_styles")
          .insert({ user_id, name, prompt })
          .select()
          .single();

        if (error) {
          return next(
            new ApiError(500, ErrorCodes.DATABASE_ERROR, error.message)
          );
        }

        res.status(201).json(data);
      } catch (error) {
        next(error);
      }
    }
  );

  // Get all styles for a user
  router.get("/", authenticate, async (req, res, next) => {
    const { id: user_id } = req.user!;

    try {
      const { data, error } = await supabase
        .from("user_styles")
        .select("*")
        .eq("user_id", user_id);

      if (error) {
        return next(
          new ApiError(500, ErrorCodes.DATABASE_ERROR, error.message)
        );
      }

      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  });

  // Get a single style by id
  router.get("/:id", authenticate, async (req, res, next) => {
    const { id } = req.params;
    const { id: user_id } = req.user!;

    try {
      const { data, error } = await supabase
        .from("user_styles")
        .select("*")
        .eq("id", id)
        .eq("user_id", user_id)
        .single();

      if (error) {
        return next(
          new ApiError(404, ErrorCodes.NOT_FOUND, "Style not found.")
        );
      }

      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  });

  // Update a style
  router.put(
    "/:id",
    authenticate,
    validate(userStyleSchema),
    async (req, res, next) => {
      const { id } = req.params;
      const { name, prompt } = req.body;
      const { id: user_id } = req.user!;

      try {
        const { data, error } = await supabase
          .from("user_styles")
          .update({ name, prompt })
          .eq("id", id)
          .eq("user_id", user_id)
          .select()
          .single();

        if (error) {
          return next(
            new ApiError(404, ErrorCodes.NOT_FOUND, "Style not found.")
          );
        }

        res.status(200).json(data);
      } catch (error) {
        next(error);
      }
    }
  );

  // Delete a style
  router.delete("/:id", authenticate, async (req, res, next) => {
    const { id } = req.params;
    const { id: user_id } = req.user!;

    try {
      const { error } = await supabase
        .from("user_styles")
        .delete()
        .eq("id", id)
        .eq("user_id", user_id);

      if (error) {
        return next(
          new ApiError(404, ErrorCodes.NOT_FOUND, "Style not found.")
        );
      }

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  return router;
};
