import express, { Request, Response, NextFunction, Router } from 'express';
import { validate } from '../middleware/validation';
import { signedUrlSchema, getSignedUrlForExistingObjectSchema } from '../schemas/storage.schema';
import { ApiError, ErrorCodes } from '@oceaniclab/shared';
import { getUploadSignedUrl, getGCSFileAsPublicUrl } from '@oceaniclab/shared';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) => 
    (req: Request, res: Response, next: NextFunction) => {
        return Promise.resolve(fn(req, res, next)).catch(next);
    };

export default (): Router => {
    const storageRouter: Router = express.Router();

    const getUploadUrlHandler = async (req: Request, res: Response, next: NextFunction) => {
        const { fileName, contentType } = req.body;

        try {
            const urls = await getUploadSignedUrl(fileName, contentType);
            res.status(200).json(urls);
        } catch (error) {
            console.error("Error al generar la URL firmada:", error);
            return next(new ApiError(500, ErrorCodes.PROVIDER_ERROR, 'No se pudo generar la URL de subida.'));
        }
    };

    const getReadUrlHandler = async (req: Request, res: Response, next: NextFunction) => {
        const { gcsPaths } = req.body;

        try {
            const results = await Promise.all(
                gcsPaths.map(async (gcsPath: string) => {
                    const signedUrl = await getGCSFileAsPublicUrl(gcsPath);
                    const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(); // 12 hours
                    return { gcsPath, signedUrl, expiresAt };
                })
            );
            res.status(200).json(results);
        } catch (error) {
            console.error("Error al generar las URLs firmadas de lectura:", error);
            return next(new ApiError(500, ErrorCodes.PROVIDER_ERROR, 'No se pudo generar una o más URLs de lectura.'));
        }
    };

    storageRouter.post(
        '/upload-url',
        validate(signedUrlSchema),
        asyncHandler(getUploadUrlHandler)
    );

    storageRouter.post(
        '/signed-url-for-object',
        validate(getSignedUrlForExistingObjectSchema),
        asyncHandler(getReadUrlHandler)
    );

    return storageRouter;
};