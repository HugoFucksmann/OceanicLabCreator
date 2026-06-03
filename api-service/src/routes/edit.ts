import express, { Request, Response, NextFunction, Router } from 'express';
import { handleTaskCreation } from '../lib/taskCreator';
import { validate } from '../middleware/validation';
import { imageEditSchema } from '../schemas/edit.schema';
import { SupabaseClientType } from '@oceaniclab/shared';
import { ApiError, ErrorCodes } from '@oceaniclab/shared';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) => 
    (req: Request, res: Response, next: NextFunction) => {
        return Promise.resolve(fn(req, res, next)).catch(next);
    };

export default (supabase: SupabaseClientType): Router => {
    const editRouter: Router = express.Router();

    const imageEditHandler = async (req: Request, res: Response, next: NextFunction) => {
        const { model_id } = req.body;
        const userId = req.user?.id;

        if (!userId) {
            return next(new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Authentication required.'));
        }

        const { data: modelInfo, error: modelError } = await supabase
            .from('ai_models')
            .select('cost, family, capabilities') // Incluimos capabilities
            .eq('id', model_id)
            .single();

        if (modelError || !modelInfo) {
            return next(new ApiError(404, ErrorCodes.NOT_FOUND, `Model ${model_id} not found.`));
        }

        // Verificación de que el modelo es de edición
        if (!modelInfo.capabilities || !modelInfo.capabilities.some((c: string) => c.includes('inpainting') || c.includes('style-transfer') || c.includes('subject-control'))) {
            return next(new ApiError(400, ErrorCodes.INVALID_REQUEST, `Model ${model_id} does not have editing capabilities.`));
        }

        req.body.cost = modelInfo.cost;

        const taskType = `edit:imagen`;
        return handleTaskCreation(req, res, next, taskType, supabase);
    };

    editRouter.post(
        '/imagen',
        validate(imageEditSchema),
        asyncHandler(imageEditHandler)
    );

    return editRouter;
};