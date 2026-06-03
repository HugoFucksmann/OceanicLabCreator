import { Request, Response, NextFunction } from 'express';
import { SupabaseClientType } from '@oceaniclab/shared';
import { ApiError } from '@oceaniclab/shared';

/**
 * Creates a middleware that checks if the authenticated user has the 'admin' role.
 * This middleware must run AFTER the standard authentication middleware.
 * @param supabase - The Supabase client instance.
 * @returns An Express middleware function.
 */
export const createAdminAuthMiddleware = (supabase: SupabaseClientType) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const userId = req.user?.id;

        if (!userId) {
            // This should technically be caught by the preceding authMiddleware,
            // but it's good practice to be safe.
            return next(new ApiError(401, 'UNAUTHORIZED', 'No user ID found on request.'));
        }

        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', userId)
                .single();

            if (error) {
                throw new ApiError(500, 'INTERNAL_SERVER_ERROR', 'Failed to verify user role.', { details: error.message });
            }

            if (data?.role !== 'admin') {
                return next(new ApiError(403, 'FORBIDDEN', 'You do not have permission to access this resource.'));
            }

            // User is an admin, proceed to the next handler
            next();

        } catch (err) {
            if (err instanceof ApiError) {
                return next(err);
            }
            const details = err instanceof Error ? { message: err.message } : { message: 'Unknown authorization error' };
            return next(new ApiError(500, 'INTERNAL_SERVER_ERROR', 'An error occurred during authorization.', details));
        }
    };
};
