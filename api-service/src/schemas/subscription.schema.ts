import { z } from 'zod';

export const createSubscriptionSchema = z.object({
    body: z.object({
        planId: z.string().uuid('Invalid Plan ID format.'),
        provider: z.enum(['mercadopago', 'paddle']),
    }),
});

export const cancelSubscriptionSchema = z.object({
    body: z.object({
        subscriptionId: z.string().uuid('Invalid Subscription ID format.'),
    }),
});

export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>['body'];
export type CancelSubscriptionInput = z.infer<typeof cancelSubscriptionSchema>['body'];
