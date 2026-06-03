import { Request, Response, NextFunction } from 'express';
import { ApiError, Logger } from '@oceaniclab/shared';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
    // Si es un error operativo conocido (ApiError)
    if (err instanceof ApiError) {
        // Logueamos como warning porque es un error controlado
        Logger.warn(`[API Error] ${err.errorCode}: ${err.message}`, { 
            path: req.path,
            method: req.method,
            details: err.details 
        });
        
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
            code: err.errorCode,
            details: err.details
        });
    }

    // Si es un error desconocido
    Logger.error('[Uncaught Exception]', err, { 
        path: req.path, 
        method: req.method 
    });

    // En producción no enviamos el stack trace
    const message = process.env.NODE_ENV === 'production' 
        ? 'Internal Server Error' 
        : err.message;

    return res.status(500).json({
        success: false,
        message: message,
        code: 'INTERNAL_SERVER_ERROR'
    });
};
