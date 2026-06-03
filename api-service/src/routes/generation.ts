import express, { Request, Response, NextFunction, Router } from "express";
import { handleTaskCreation } from "../lib/taskCreator";
import { validate } from "../middleware/validation";
import { familyGenerationSchema } from "../schemas/generation.schema";
import { ApiError, ErrorCodes, SupabaseClientType } from "@oceaniclab/shared";

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    return Promise.resolve(fn(req, res, next)).catch(next);
  };

const FREE_TIER_MODEL_ID = "gemini-2.0-flash-image-preview";
const FREE_TIER_LIMIT = 3;

export default (supabase: SupabaseClientType): Router => {
  const generationRouter: Router = express.Router();

  const familyGenerationHandler = async (
    req: Request,
    res: Response,
    next: NextFunction,
    family: "gemini" | "imagen" | "veo"
  ) => {
    const { model_id } = req.body;
    const userId = req.user?.id;

    console.info(
      `[familyGenerationHandler] Received model_id: "${model_id}" for family: ${family}`
    );

    if (!userId) {
      return next(
        new ApiError(401, ErrorCodes.UNAUTHORIZED, "Authentication required.")
      );
    }

    const { data: modelInfo, error: modelError } = await supabase
      .from("ai_models")
      .select("cost, family")
      .eq("id", model_id)
      .single();

    if (modelError || !modelInfo) {
      return next(
        new ApiError(
          404,
          ErrorCodes.NOT_FOUND,
          `Model ${model_id} not found or failed to fetch.`
        )
      );
    }

    if (modelInfo.family !== family) {
      return next(
        new ApiError(
          400,
          ErrorCodes.INVALID_REQUEST,
          `Model ${model_id} does not belong to the ${family} family.`
        )
      );
    }

    req.body.cost = modelInfo.cost;

    // --- COST CALCULATION LOGIC ---
    // Multiply cost by number of images for Imagen family
    if (family === 'imagen' && req.body.parameters?.numberOfImages) {
        const count = req.body.parameters.numberOfImages;
        if (count > 1) {
            req.body.cost *= count;
            console.info(`[familyGenerationHandler] Adjusted cost for ${count} images: ${req.body.cost}`);
        }
    }

    const taskType = `generation:${family}`;
    return handleTaskCreation(req, res, next, taskType, supabase);
  };

  generationRouter.post(
    "/gemini",
    validate(familyGenerationSchema),
    asyncHandler((req, res, next) =>
      familyGenerationHandler(req, res, next, "gemini")
    )
  );

  generationRouter.post(
    "/imagen",
    validate(familyGenerationSchema),
    asyncHandler((req, res, next) =>
      familyGenerationHandler(req, res, next, "imagen")
    )
  );

  generationRouter.post(
    "/veo",
    validate(familyGenerationSchema),
    asyncHandler((req, res, next) =>
      familyGenerationHandler(req, res, next, "veo")
    )
  );

  return generationRouter;
};
