import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodIssue, z } from 'zod';
import { ApiError, ErrorCodes } from '@oceaniclab/shared';

// This is the original, simple validator. It works on a single, known schema.
export const validate = (schema: z.ZodObject<z.ZodRawShape>) => 
    async (req: Request, res: Response, next: NextFunction) => {
    try {
        // --- Sanitized logging for debugging ---
        if (process.env.NODE_ENV === 'development') {
            const sanitizedBody = JSON.parse(JSON.stringify(req.body)); // Deep copy
            if (sanitizedBody.parts && Array.isArray(sanitizedBody.parts)) {
                sanitizedBody.parts.forEach((part: any) => {
                    if (part.type === 'image' && part.data) {
                        part.data = `<base64_data_omitted_length_${part.data.length}>`;
                    }
                });
            }
            console.log('--- VALIDATION PAYLOAD ---', JSON.stringify(sanitizedBody, null, 2));
        }
        // --- End sanitized logging ---

        await schema.parseAsync({
            body: req.body,
            query: req.query,
            params: req.params,
        });
        return next();
    } catch (error) { 
        if (error instanceof ZodError) {
            const errorDetails = error.issues.map((e: ZodIssue) => ({ message: e.message, path: e.path }));
            return next(new ApiError(400, 'VALIDATION_ERROR', 'Invalid input parameters.', { details: errorDetails }));
        }
        return next(new ApiError(500, 'INTERNAL_SERVER_ERROR', 'An unexpected error occurred during validation.'));
    }
};