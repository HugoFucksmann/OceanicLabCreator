import { z } from 'zod';

// Esquema para crear una suscripción (plan o almacenamiento)
export const createSubscriptionSchema = z.object({
  body: z.object({
    planId: z.string().min(1, 'Plan ID is required'),
    provider: z.enum(['mercadopago', 'paddle']),
    billingCycle: z.enum(['monthly', 'yearly']),
    // card_token_id is specific to Mercado Pago, but we keep it here for now.
    // A more advanced implementation might have provider-specific schemas.
    card_token_id: z.string().optional(),
  }),
});

// Esquema para una compra única (monto custom de créditos)
export const createOnetimePurchaseSchema = z.object({
  body: z.object({
    amount: z.number().min(5, 'Minimum amount is $5 USD').max(500, 'Maximum amount is $500 USD'),
    provider: z.enum(['mercadopago', 'paddle']),
  }),
});

// Esquema para cancelar una suscripción (sin cambios)
export const cancelSubscriptionSchema = z.object({
  body: z.object({
    subscriptionId: z.string().min(1, 'Subscription ID is required'),
  }),
});