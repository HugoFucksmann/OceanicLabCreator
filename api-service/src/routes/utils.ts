import express, { Request, Response, NextFunction, Router } from 'express';
import multer from 'multer';
import { Logger } from '@oceaniclab/shared';
// TODO: Implementar geminiClient
// import { describeImage } from '../lib/geminiClient';
import { ApiError, ErrorCodes } from '@oceaniclab/shared';

const utilsRouter: Router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
    (req: Request, res: Response, next: NextFunction) => {
        return Promise.resolve(fn(req, res, next)).catch(next);
    };

// TODO: Re-habilitar cuando geminiClient esté implementado
/*
utilsRouter.post('/describe-image', upload.single('image'), asyncHandler(async (req, res, next) => {
    if (!req.file) {
        throw new ApiError(400, ErrorCodes.MISSING_PARAMETER, 'An image file is required for this operation.');
    }

    Logger.info(`Received image ${req.file.originalname} for description by user ${req.user.id}.`);

    try {
        const description = await describeImage(req.file.buffer, req.file.mimetype);
        res.status(200).json({ description });
    } catch (error) {
        Logger.error('Gemini client error during image description:', error as Error);
        next(new ApiError(502, ErrorCodes.PROVIDER_ERROR, 'The image analysis service failed.', { provider: 'Gemini' }));
    }
}));
*/

export default utilsRouter;