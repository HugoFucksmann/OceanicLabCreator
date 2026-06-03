// src/middleware/secretAuth.ts
import { Request, Response, NextFunction } from 'express';
import { ApiError } from '@oceaniclab/shared';

const ADMIN_SECRET = process.env.ADMIN_SECRET;

/**
 * Middleware to authenticate requests using a static secret token.
 * This is intended for internal or protected endpoints like the admin dashboard.
 */
export const secretAuthMiddleware = (req: Request, res: Response, next: NextFunction) => {
  
    if (!ADMIN_SECRET) {
        // If the secret is not configured on the server, disable this auth method entirely.
        return next(new ApiError(500, 'INTERNAL_SERVER_ERROR', 'Admin secret is not configured.'));
    }

    const providedSecret = req.headers['x-admin-secret'] || req.headers['X-Admin-Secret'];
    console.log("providedSecret ", providedSecret);
    console.log("ADMIN_SECRET ", ADMIN_SECRET);
    
    if (!providedSecret) {
        return next(new ApiError(401, 'UNAUTHORIZED', 'Admin secret is missing from X-Admin-Secret header.'));
    }

    if (providedSecret !== ADMIN_SECRET) {
        return next(new ApiError(403, 'FORBIDDEN', 'Invalid admin secret.'));
    }

    // The user is authenticated as an admin via the secret.
    next();
};
