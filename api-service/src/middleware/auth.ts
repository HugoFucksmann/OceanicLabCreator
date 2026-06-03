import { Request, Response, NextFunction } from 'express';
import { SupabaseClientType } from '@oceaniclab/shared';
import { ApiError } from '@oceaniclab/shared';

export const createAuthMiddleware = (supabase: SupabaseClientType) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        console.log(`[Auth Middleware] Received request for: ${req.path}`);
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next(new ApiError(401, 'UNAUTHORIZED', 'Authentication token is missing or invalid.'));
        }

        const token = authHeader.split(' ')[1];

        try {
            const { data, error } = await supabase.auth.getUser(token);

            if (error || !data.user) {
                const details = error ? { providerError: { message: error.message, name: error.name } } : undefined;
                return next(new ApiError(401, 'UNAUTHORIZED', 'Invalid or expired token.', details));
            }

            // The global type definition in src/types/express.d.ts allows this assignment.
            req.user = { id: data.user.id };
            next();
        } catch (err) {
            const details = err instanceof Error ? { message: err.message } : { message: 'Unknown authentication error' };
            return next(new ApiError(500, 'INTERNAL_SERVER_ERROR', 'An error occurred during authentication.', details));
        }
    };
};