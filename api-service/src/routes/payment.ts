import { Router, Request, Response, NextFunction } from 'express';

import { SupabaseClientType, mpClient, ApiError, ErrorCodes, Preference, PreApproval, Logger } from '@oceaniclab/shared';
import { validate } from '../middleware/validation';
import {
  createSubscriptionSchema,
  createOnetimePurchaseSchema
} from '../schemas/payment.schema';
import { randomUUID } from 'crypto';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) =>
  (req: Request, res: Response, next: NextFunction) => {
    return Promise.resolve(fn(req, res, next)).catch(next);
  };

export default (supabase: SupabaseClientType): Router => {
  const router = Router();

  const ensureMpClient = (next: NextFunction) => {
    if (!mpClient) {
      return next(
        new ApiError(
          503,
          ErrorCodes.PROVIDER_ERROR,
          "Mercado Pago is not configured."
        )
      );
    }
    return true;
  };

  router.post(
    "/subscriptions",
    validate(createSubscriptionSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user.id;
      const { planId, provider, billingCycle } = req.body;

      const { data: plan, error: planError } = await supabase
        .from("plans")
        .select(
          "id, name, price_monthly, price_annually, mp_preapproval_plan_id"
        )
        .eq("id", planId)
        .single();

      if (planError || !plan) {
        throw new ApiError(404, ErrorCodes.NOT_FOUND, "Plan not found.");
      }

      const { data: user, error: userError } = await supabase
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .single();

      if (userError || !user) {
        throw new ApiError(404, ErrorCodes.NOT_FOUND, "User not found.");
      }

      const sessionId = randomUUID();
      const { error: sessionError } = await supabase
        .from("payment_sessions")
        .insert({
          id: sessionId,
          user_id: userId,
          provider: provider,
          status: "pending",
          metadata: { type: "plan", planId, userId, billingCycle },
        });

      if (sessionError) {
        throw new ApiError(
          500,
          ErrorCodes.DATABASE_ERROR,
          "Failed to create payment session.",
          { ...sessionError }
        );
      }

      let responsePayload = {};

      switch (provider) {
        case "mercadopago":
          // Fallback a simulación de prueba si no hay API key configurada
          if (!mpClient || !plan.mp_preapproval_plan_id || plan.mp_preapproval_plan_id.includes('mp_plan')) {
            Logger.info(`[Payment Route] Demo/Test Mode: Bypassing MP client for session ${sessionId}`);
            responsePayload = {
              provider: "mercadopago",
              init_point: `${process.env.FRONTEND_URL}/payment/success?session_id=${sessionId}&demo=true`,
              id: `test_preapproval_${randomUUID()}`,
            };
            break;
          }

          const preapproval = new PreApproval(mpClient);
          try {
            const result = await preapproval.create({
              body: {
                preapproval_plan_id: plan.mp_preapproval_plan_id,
                payer_email: user.email,
                back_url: `${process.env.FRONTEND_URL}/payment?status=success&session_id=${sessionId}`,
                reason: plan.name,
                external_reference: sessionId,
              },
            });

            if (!result.id) {
              throw new ApiError(
                502,
                ErrorCodes.PROVIDER_ERROR,
                "Failed to create Mercado Pago subscription."
              );
            }

            responsePayload = {
              provider: "mercadopago",
              init_point: result.init_point,
              id: result.id,
            };
          } catch (err: any) {
            const statusCode = err.status || 502;
            const message = err.message || "Failed to create Mercado Pago subscription.";
            throw new ApiError(statusCode, ErrorCodes.PROVIDER_ERROR, message, err);
          }
          break;

        case "paddle":
          responsePayload = { provider: "paddle", sessionId };
          break;

        default:
          throw new ApiError(
            400,
            ErrorCodes.VALIDATION_ERROR,
            "Unsupported payment provider."
          );
      }

      res.status(201).json(responsePayload);
    })
  );

  router.post(
    "/one-time-purchase",
    validate(createOnetimePurchaseSchema),
    asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user.id;
      const { amount, provider } = req.body;

      // ✅ Cálculo dinámico de créditos (sin buscar en BD)
      const CREDITS_PER_USD = 71.4286;
      const baseCredits = Math.floor(amount * CREDITS_PER_USD);

      // Bonos por volumen
      let volumeBonusPercentage = 0;
      if (amount > 40) volumeBonusPercentage = 0.1;  // 10% si gasta más de $40
      else if (amount > 20) volumeBonusPercentage = 0.05;  // 5% si gasta más de $20
      const volumeBonusCredits = Math.floor(baseCredits * volumeBonusPercentage);

      const totalCredits = baseCredits + volumeBonusCredits;

      const sessionId = randomUUID();
      const { error: sessionError } = await supabase
        .from("payment_sessions")
        .insert({
          id: sessionId,
          user_id: userId,
          provider: provider,
          status: "pending",
          metadata: {
            type: "custom_credits",
            amount,
            baseCredits,
            volumeBonusCredits,
            totalCredits,  // ⚡ Esto se usará en el webhook para otorgar créditos
            userId
          },
        });

      if (sessionError) {
        throw new ApiError(
          500,
          ErrorCodes.DATABASE_ERROR,
          "Failed to create payment session.",
          { ...sessionError }
        );
      }

      let responsePayload = {};

      switch (provider) {
        case "mercadopago":
          if (!mpClient) {
            Logger.info(`[Payment Route] Demo/Test Mode: Bypassing MP client for one-time-purchase session ${sessionId}`);
            responsePayload = {
              provider: "mercadopago",
              init_point: `${process.env.FRONTEND_URL}/payment/success?session_id=${sessionId}&demo=true`,
              id: `test_preference_${randomUUID()}`,
            };
            break;
          }

          const preference = new Preference(mpClient);
          const result = await preference.create({
            body: {
              items: [
                {
                  id: `custom_credits_${amount}`,
                  title: `${totalCredits.toLocaleString()} Créditos`,
                  description: `Compra de créditos por $${amount} USD`,
                  quantity: 1,
                  unit_price: amount,
                  currency_id: "USD",
                },
              ],
              back_urls: {
                success: `${process.env.FRONTEND_URL}/payment/success?session_id=${sessionId}`,
                failure: `${process.env.FRONTEND_URL}/payment/failure?session_id=${sessionId}`,
                pending: `${process.env.FRONTEND_URL}/payment/pending?session_id=${sessionId}`,
              },
              external_reference: sessionId,
            },
          });

          responsePayload = {
            provider: "mercadopago",
            init_point: result.init_point,
            id: result.id,
          };
          break;

        case "paddle":
          responsePayload = { provider: "paddle", sessionId };
          break;

        default:
          throw new ApiError(
            400,
            ErrorCodes.VALIDATION_ERROR,
            "Unsupported payment provider."
          );
      }

      res.status(201).json(responsePayload);
    })
  );

  router.get(
    "/status/:sessionId",
    asyncHandler(async (req: Request, res: Response) => {
      const { sessionId } = req.params;
      const { data, error } = await supabase
        .from("payment_sessions")
        .select("status")
        .eq("id", sessionId)
        .eq("user_id", req.user.id)
        .single();

      if (error || !data) {
        throw new ApiError(
          404,
          ErrorCodes.NOT_FOUND,
          "Payment session not found."
        );
      }

      res.status(200).json({ status: data.status });
    })
  );

  // Endpoint de simulación público para Demo: Bypass de validación de tokens JWT
  router.post(
    "/test-confirm-public",
    asyncHandler(async (req: Request, res: Response) => {
      const { userId } = req.body;

      if (!userId) {
        throw new ApiError(400, ErrorCodes.VALIDATION_ERROR, "userId is required for public simulation.");
      }

      // 1. Verificar o crear el perfil del usuario si no se ha sincronizado aún
      const { data: profile, error: profileErr } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (profileErr || !profile) {
        // Creamos un perfil de fallback para que no falle si no se disparó el trigger de registro
        await supabase
          .from("profiles")
          .insert({
            id: userId,
            email: "demo_user@oceaniclab.com",
            purchased_credits: 0,
            subscription_credits: 0,
            storage_limit_gb: 5
          });
      }

      // 2. Asignar 5,000 créditos de forma directa utilizando el rpc de administración
      try {
        await supabase.rpc("admin_adjust_credits", {
          p_user_id: userId,
          p_amount: 5000,
          p_credit_type: "purchased_credits",
          p_reason: "Demo Public Quick Recharge Bypass"
        });
      } catch (rpcError) {
        // Fallback si la función RPC no existe en la base de datos: hacer un UPDATE directo sobre profiles
        await supabase
          .from("profiles")
          .update({
            purchased_credits: ((profile?.purchased_credits || 0) + 5000)
          })
          .eq("id", userId);
      }

      res.status(200).json({ status: "succeeded", message: "Demo payment simulated successfully and 5000 credits added directly." });
    })
  );

  // Endpoint de simulación para Demo: Auto-aprobar una sesión y acreditar tokens/suscripciones
  router.post(
    "/test-confirm/:sessionId",
    asyncHandler(async (req: Request, res: Response) => {
      const { sessionId } = req.params;

      // Obtener sesión de pago
      const { data: session, error: sessionErr } = await supabase
        .from("payment_sessions")
        .select("*")
        .eq("id", sessionId)
        .single();

      if (sessionErr || !session) {
        throw new ApiError(404, ErrorCodes.NOT_FOUND, "Payment session not found for simulation.");
      }

      if (session.status !== 'pending') {
        return res.status(200).json({ status: session.status, message: "Session already processed." });
      }

      // Actualizar estado de la sesión
      await supabase
        .from("payment_sessions")
        .update({ status: "succeeded", updated_at: new Date().toISOString() })
        .eq("id", sessionId);

      const metadata = session.metadata || {};
      const userId = session.user_id;

      if (metadata.type === 'plan') {
        const { planId } = metadata;
        // Obtener el plan
        const { data: plan } = await supabase
          .from("plans")
          .select("name, credits_monthly, storage_gb")
          .eq("id", planId)
          .single();

        if (plan) {
          // Crear suscripción activa simulada
          await supabase
            .from("subscriptions")
            .insert({
              user_id: userId,
              plan_id: planId,
              status: "active",
              billing_interval: "monthly",
              current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
              provider: session.provider,
              provider_subscription_id: `demo_sub_${randomUUID()}`
            });

          // Asignar créditos y almacenamiento al perfil
          await supabase.rpc("admin_adjust_credits", {
            p_user_id: userId,
            p_amount: plan.credits_monthly,
            p_credit_type: "subscription_credits",
            p_reason: `Demo Subscription activation: ${plan.name}`
          });
          
          await supabase
            .from("profiles")
            .update({ 
              storage_limit_gb: plan.storage_gb,
              subscription_credits_expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
            })
            .eq("id", userId);
        }
      } else if (metadata.type === 'custom_credits') {
        const credits = metadata.totalCredits || 0;
        // Asignar créditos directamente al perfil
        await supabase.rpc("admin_adjust_credits", {
          p_user_id: userId,
          p_amount: credits,
          p_credit_type: "purchased_credits",
          p_reason: "Demo Credit Purchase"
        });
      }

      res.status(200).json({ status: "succeeded", message: "Demo payment simulated successfully." });
    })
  );

  return router;
};
