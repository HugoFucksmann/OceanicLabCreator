import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { ApiError } from '@oceaniclab/shared';

export const verifyPolloWebhook = (req: Request, res: Response, next: NextFunction) => {
    try {
        const webhookId = req.header('X-Webhook-Id');
        const webhookTimestamp = req.header('X-Webhook-Timestamp');
        const signature = req.header('X-Webhook-Signature');
        const body = req.rawBody;

        if (!webhookId || !webhookTimestamp || !signature || !body) {
            throw new ApiError(400, 'VALIDATION_ERROR', 'Missing Pollo.ai webhook headers or body.');
        }

        const secret = process.env.POLLO_WEBHOOK_SECRET;
        if (!secret) {
            throw new ApiError(500, 'INTERNAL_SERVER_ERROR', 'Webhook secret is not configured.');
        }

        const signedContent = `${webhookId}.${webhookTimestamp}.${body.toString()}`;
        const secretBytes = Buffer.from(secret, 'base64');

        const computedSignature = crypto
            .createHmac('sha256', secretBytes)
            .update(signedContent)
            .digest('base64');

        const receivedSignature = Buffer.from(signature, 'base64');
        const expectedSignature = Buffer.from(computedSignature, 'base64');

        if (receivedSignature.length !== expectedSignature.length || !crypto.timingSafeEqual(receivedSignature, expectedSignature)) {
            throw new ApiError(401, 'UNAUTHORIZED', 'Invalid Pollo.ai webhook signature.');
        }

        next();
    } catch (error) {
        next(error);
    }
};