import express, { Request, Response, NextFunction, Router } from 'express';
import { handleTaskCreation } from '../lib/taskCreator';
import { validate } from '../middleware/validation';
import { upscaleSchema } from '../schemas/upscale.schema';
import { SupabaseClientType } from '@oceaniclab/shared';
import { ApiError, ErrorCodes } from '@oceaniclab/shared';
import z from 'zod';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) => 
    (req: Request, res: Response, next: NextFunction) => {
        return Promise.resolve(fn(req, res, next)).catch(next);
    };

// TODO: Move these costs to a centralized configuration file or database table.
const UPSCALE_COSTS = {
    x2: 5,
    x4: 10,
};



// ... (rest of imports)

type UpscaleRequestBody = z.infer<typeof upscaleSchema>['body'];

export default (supabase: SupabaseClientType): Router => {
    const imageRouter: Router = express.Router();

    const upscaleHandler = async (req: Request, res: Response, next: NextFunction) => {
        const userId = req.user?.id;
        if (!userId) {
            return next(new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Authentication required.'));
        }

        const body = req.body as UpscaleRequestBody; // Explicitly cast req.body
        const factor = body.parameters.factor;
        const cost = UPSCALE_COSTS[factor];

        if (cost === undefined) {
            return next(new ApiError(400, ErrorCodes.INVALID_REQUEST, `Invalid upscale factor: ${factor}`));
        }

        // Attach cost to the original req.body for handleTaskCreation
        req.body.cost = cost;

        const taskType = 'upscale';
        return handleTaskCreation(req, res, next, taskType, supabase);
    };

    imageRouter.post(
        '/upscale',
        validate(upscaleSchema),
        asyncHandler(upscaleHandler)
    );

    return imageRouter;
};