import express, { Request, Response, NextFunction, Router } from "express";
import crypto from "crypto";

import {
  Logger,
  SupabaseClientType,
  createTask,
  TaskData,
} from "@oceaniclab/shared";
import { ApiError, ErrorCodes } from '@oceaniclab/shared';

interface RequestWithRawBody extends Request {
  rawBody: Buffer;
}

export default (supabase: SupabaseClientType): Router => {
  const MP_WEBHOOK_SECRET = process.env.MP_WEBHOOK_SECRET!;
  const POLLO_WEBHOOK_SECRET = process.env.POLLO_WEBHOOK_SECRET!;
  const PADDLE_WEBHOOK_SECRET = process.env.PADDLE_WEBHOOK_SECRET!;

  const webhooksRouter: Router = express.Router();

  const verifyPaddleWebhook = (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const signatureHeader = req.headers["paddle-signature"] as string;
      if (!signatureHeader) {
        throw new Error("Missing Paddle-Signature header.");
      }

      const [timestampPart, h1Part] = signatureHeader.split(";");
      const timestamp = timestampPart.split("=")[1];
      const h1 = h1Part.split("=")[1];

      const signedPayload = `${timestamp}:${(
        req as RequestWithRawBody
      ).rawBody.toString()}`;
      const hmac = crypto.createHmac("sha256", PADDLE_WEBHOOK_SECRET);
      hmac.update(signedPayload);
      const calculatedSignature = hmac.digest("hex");

      if (
        crypto.timingSafeEqual(
          Buffer.from(h1),
          Buffer.from(calculatedSignature)
        )
      ) {
        // Parse body after verification
        req.body = JSON.parse((req as RequestWithRawBody).rawBody.toString());
        next();
      } else {
        throw new Error("Paddle signature verification failed.");
      }
    } catch (err: any) {
      Logger.error("Paddle webhook signature verification failed.", err);
      next(
        new ApiError(
          401,
          ErrorCodes.UNAUTHORIZED,
          `Webhook Error: ${err.message}`
        )
      );
    }
  };

  const verifyMercadoPagoWebhook = (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    const signature = req.headers["x-signature"] as string;
    const dataId = req.body.data?.id;

    if (!signature || !dataId) {
      return next(
        new ApiError(
          400,
          ErrorCodes.MISSING_PARAMETER,
          "Missing Mercado Pago signature or data ID."
        )
      );
    }

    const [ts, hash] = signature.split(",");
    const timestamp = ts.replace("ts=", "");
    const receivedHash = hash.replace("v1=", "");

    const hmac = crypto.createHmac("sha256", MP_WEBHOOK_SECRET!);
    hmac.update(
      `id:${dataId};request-id:${req.headers["x-request-id"]};ts:${timestamp};`
    );
    const calculatedHash = hmac.digest("hex");

    if (
      crypto.timingSafeEqual(
        Buffer.from(receivedHash),
        Buffer.from(calculatedHash)
      )
    ) {
      next();
    } else {
      Logger.error("Mercado Pago webhook signature verification failed.");
      return next(
        new ApiError(
          401,
          ErrorCodes.UNAUTHORIZED,
          "Invalid Mercado Pago signature."
        )
      );
    }
  };

  const verifyPolloWebhook = (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    const signature = req.headers["x-webhook-signature"] as string;
    const webhookId = req.headers["x-webhook-id"] as string;
    const timestamp = req.headers["x-webhook-timestamp"] as string;

    if (!signature || !webhookId || !timestamp) {
      return next(
        new ApiError(
          400,
          ErrorCodes.MISSING_PARAMETER,
          "Missing Pollo AI signature headers."
        )
      );
    }

    const hmac = crypto.createHmac("sha265", POLLO_WEBHOOK_SECRET!);
    hmac.update(
      `${webhookId}.${timestamp}.${(req as RequestWithRawBody).rawBody}`
    );
    const calculatedHash = hmac.digest("hex");

    if (signature === calculatedHash) {
      next();
    } else {
      Logger.error("Pollo AI webhook signature verification failed.");
      return next(
        new ApiError(
          401,
          ErrorCodes.UNAUTHORIZED,
          "Invalid Pollo AI signature."
        )
      );
    }
  };

  const verifyVertexWebhook = (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    // La verificación de Vertex AI puede basarse en un token de audiencia de OIDC
    // o en una firma simple con un secreto compartido. Usaremos un secreto por simplicidad.
    const signature = req.headers["x-vertex-signature"] as string; // Cabecera hipotética
    const timestamp = req.headers["x-vertex-timestamp"] as string; // Cabecera hipotética

    if (!signature || !timestamp) {
      return next(
        new ApiError(
          400,
          ErrorCodes.MISSING_PARAMETER,
          "Missing Vertex AI signature headers."
        )
      );
    }

    // Lógica de verificación similar a los otros proveedores
    const hmac = crypto.createHmac(
      "sha256",
      process.env.VERTEX_WEBHOOK_SECRET!
    );
    hmac.update(`${timestamp}.${(req as RequestWithRawBody).rawBody}`);
    const calculatedHash = hmac.digest("hex");

    if (signature === calculatedHash) {
      next();
    } else {
      Logger.error("Vertex AI webhook signature verification failed.");
      return next(
        new ApiError(
          401,
          ErrorCodes.UNAUTHORIZED,
          "Invalid Vertex AI signature."
        )
      );
    }
  };

  // Rutas de Webhooks

  webhooksRouter.post(
    "/mercadopago",
    verifyMercadoPagoWebhook,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { type, data } = req.body;

        // MercadoPago envía diferentes tipos de notificaciones
        if (type !== "payment") {
          Logger.info(`[MP Webhook] Ignoring non-payment event: ${type}`);
          return res.status(200).json({ received: true });
        }

        const paymentId = data.id;

        Logger.info(`[MP Webhook] Processing payment notification: ${paymentId}`);

        // Consultar detalles del pago desde MercadoPago API
        const { Payment, mpClient: client } = await import('@oceaniclab/shared');

        if (!client) {
          throw new ApiError(503, ErrorCodes.PROVIDER_ERROR, "MercadoPago client not configured");
        }

        const payment = new Payment(client);
        const paymentData = await payment.get({ id: paymentId });

        if (!paymentData) {
          throw new ApiError(404, ErrorCodes.NOT_FOUND, `Payment ${paymentId} not found in MercadoPago`);
        }

        const externalReference = paymentData.external_reference;
        const paymentStatus = paymentData.status;

        Logger.info(`[MP Webhook] Payment ${paymentId} status: ${paymentStatus}, reference: ${externalReference}`);

        // Buscar la sesión de pago en nuestra BD
        const { data: session, error: sessionError } = await supabase
          .from("payment_sessions")
          .select("*")
          .eq("id", externalReference)
          .single();

        if (sessionError || !session) {
          throw new ApiError(
            404,
            ErrorCodes.NOT_FOUND,
            `Payment session ${externalReference} not found`
          );
        }

        // Verificar idempotencia
        if (session.status === "completed") {
          Logger.warn(`[MP Webhook] Payment session ${externalReference} already completed`);
          return res.status(200).json({ received: true, message: "Already processed" });
        }

        // Procesar según el estado del pago
        if (paymentStatus === "approved") {
          const metadata = session.metadata as any;
          const userId = session.user_id;

          // Determinar tipo de compra y otorgar beneficio
          if (metadata.type === "custom_credits") {
            // Compra de créditos
            const creditsToGrant = metadata.totalCredits;

            Logger.info(`[MP Webhook] Granting ${creditsToGrant} credits to user ${userId}`);

            // Primero obtener créditos actuales
            const { data: currentProfile, error: fetchError } = await supabase
              .from("profiles")
              .select("purchased_credits")
              .eq("id", userId)
              .single();

            if (fetchError) {
              throw new ApiError(
                500,
                ErrorCodes.DATABASE_ERROR,
                "Failed to fetch current credits",
                { error: fetchError }
              );
            }

            // Sumar créditos
            const newCredits = (currentProfile.purchased_credits || 0) + creditsToGrant;

            // Actualizar créditos
            const { error: creditError } = await supabase
              .from("profiles")
              .update({ purchased_credits: newCredits })
              .eq("id", userId);

            if (creditError) {
              throw new ApiError(
                500,
                ErrorCodes.DATABASE_ERROR,
                "Failed to grant credits",
                { error: creditError }
              );
            }

            Logger.info(`[MP Webhook] Successfully granted ${creditsToGrant} credits to user ${userId}`);

          } else if (metadata.type === "plan") {
            // Suscripción a plan (futuro)
            Logger.info(`[MP Webhook] Plan subscription not yet implemented`);
          }

          // Actualizar sesión como completada
          await supabase
            .from("payment_sessions")
            .update({
              status: "completed",
              mp_payment_id: paymentId,
              updated_at: new Date().toISOString()
            })
            .eq("id", externalReference);

          Logger.info(`[MP Webhook] Payment session ${externalReference} marked as completed`);

        } else if (paymentStatus === "rejected" || paymentStatus === "cancelled") {
          // Pago rechazado o cancelado
          await supabase
            .from("payment_sessions")
            .update({
              status: "failed",
              mp_payment_id: paymentId,
              updated_at: new Date().toISOString()
            })
            .eq("id", externalReference);

          Logger.info(`[MP Webhook] Payment ${paymentId} was ${paymentStatus}`);

        } else {
          // Pendiente u otro estado
          Logger.info(`[MP Webhook] Payment ${paymentId} is ${paymentStatus}, waiting...`);
        }

        res.status(200).json({ received: true });

      } catch (error) {
        const logError = error instanceof Error ? error : new Error(JSON.stringify(error));
        Logger.error("[MP Webhook] Error processing webhook:", logError);

        if (error instanceof ApiError) {
          next(error);
        } else {
          next(new ApiError(
            500,
            ErrorCodes.INTERNAL_SERVER_ERROR,
            "Webhook processing failed",
            { originalError: error }
          ));
        }
      }
    }
  );

  webhooksRouter.post(
    "/paddle",
    verifyPaddleWebhook,
    async (req: Request, res: Response, next: NextFunction) => {
      const { event_id, event_type, data } = req.body;

      try {
        // Idempotency check
        const { data: existingEvent, error: selectError } = await supabase
          .from("processed_webhook_events")
          .select("id")
          .eq("id", event_id)
          .single();

        if (selectError && selectError.code !== "PGRST116") {
          // Ignore 'not found' error
          // Here we throw the raw error because it's a DB connection issue, not a specific API error.
          throw selectError;
        }
        if (existingEvent) {
          Logger.warn(
            `[Paddle Webhook] Received duplicate Paddle webhook event: ${event_id}. Acknowledging.`
          );
          return res
            .status(200)
            .json({ received: true, message: "Duplicate event" });
        }

        Logger.info(
          `[Paddle Webhook] Received event type: ${event_type} for event ${event_id}`
        );

        const userId = data.custom_data?.user_id;
        if (!userId) {
          throw new ApiError(
            400,
            ErrorCodes.MISSING_PARAMETER,
            `Webhook event ${event_id} is missing user_id in custom_data.`
          );
        }

        // Ensure customer ID is stored
        const { error: profileUpdateError } = await supabase
          .from("profiles")
          .update({ paddle_customer_id: data.customer_id })
          .eq("id", userId);

        if (profileUpdateError) {
          // Log the error but continue, as this is not a fatal error for the transaction itself.
          Logger.error(
            `[Paddle Webhook] Failed to update paddle_customer_id for user ${userId}.`,
            profileUpdateError as Error
          );
        }

        switch (event_type) {
          case "transaction.completed": {
            const item = data.items[0]; // Assuming one item per transaction for now
            const itemType = data.custom_data?.item_type;
            const itemId = data.custom_data?.item_id;

            if (itemType === "pack") {
              const { data: creditPack, error } = await supabase
                .from("credit_packs")
                .select("credits")
                .eq("id", itemId)
                .single();
              if (error || !creditPack) {
                throw new ApiError(
                  404,
                  ErrorCodes.NOT_FOUND,
                  `Credit pack with ID ${itemId} not found.`,
                  { error }
                );
              }

              const { error: rpcError } = await supabase.rpc(
                "handle_successful_payment",
                {
                  p_user_id: userId,
                  p_credits_to_add: creditPack.credits,
                  p_is_subscription: false,
                  p_item_id: itemId,
                  p_provider: "paddle",
                  p_provider_event_id: event_id,
                }
              );
              if (rpcError) {
                throw new ApiError(
                  500,
                  ErrorCodes.DATABASE_ERROR,
                  "Failed to grant credits via RPC.",
                  { error: rpcError }
                );
              }
              Logger.info(
                `[Paddle Webhook] Granted ${creditPack.credits} credits to user ${userId}.`
              );
            } else if (itemType === "storage") {
              const { data: storagePack, error } = await supabase
                .from("storage_packs")
                .select("storage_gb_amount")
                .eq("id", itemId)
                .single();
              if (error || !storagePack) {
                throw new ApiError(
                  404,
                  ErrorCodes.NOT_FOUND,
                  `Storage pack with ID ${itemId} not found.`,
                  { error }
                );
              }

              const { error: rpcError } = await supabase.rpc(
                "handle_successful_storage_purchase",
                {
                  p_user_id: userId,
                  p_storage_gb_to_add: storagePack.storage_gb_amount,
                }
              );
              if (rpcError) {
                throw new ApiError(
                  500,
                  ErrorCodes.DATABASE_ERROR,
                  "Failed to grant storage via RPC.",
                  { error: rpcError }
                );
              }
              Logger.info(
                `[Paddle Webhook] Granted ${storagePack.storage_gb_amount}GB storage to user ${userId}.`
              );
            }
            break;
          }
          case "subscription.created":
          case "subscription.updated": {
            const planId = data.custom_data?.item_id;
            if (!planId)
              throw new ApiError(
                400,
                ErrorCodes.MISSING_PARAMETER,
                "Webhook is missing plan_id in custom_data."
              );

            const subscriptionData = {
              user_id: userId,
              plan_id: planId,
              status: data.status,
              billing_interval: data.items[0].price.billing_cycle.interval,
              current_period_end: data.current_billing_period.ends_at,
              provider: "paddle",
              provider_subscription_id: data.id,
            };

            const { error: upsertError } = await supabase
              .from("subscriptions")
              .upsert(subscriptionData, {
                onConflict: "provider_subscription_id",
              });

            if (upsertError) {
              throw new ApiError(
                500,
                ErrorCodes.DATABASE_ERROR,
                "Failed to upsert subscription.",
                { error: upsertError }
              );
            }
            Logger.info(
              `[Paddle Webhook] Upserted subscription ${data.id} for user ${userId}.`
            );
            break;
          }
          case "subscription.canceled": {
            const { error: updateError } = await supabase
              .from("subscriptions")
              .update({ status: "cancelled" })
              .eq("provider_subscription_id", data.id);

            if (updateError) {
              throw new ApiError(
                500,
                ErrorCodes.DATABASE_ERROR,
                "Failed to cancel subscription.",
                { error: updateError }
              );
            }
            Logger.info(
              `[Paddle Webhook] Cancelled subscription ${data.id} for user ${userId}.`
            );
            break;
          }
          default:
            Logger.info(`[Paddle Webhook] Unhandled event type: ${event_type}`);
        }

        // Record the event to prevent reprocessing, except for payment-related RPCs that do it themselves.
        if (event_type !== "transaction.completed") {
          await supabase
            .from("processed_webhook_events")
            .insert({ id: event_id, provider: "paddle" });
        }

        res.status(200).json({ received: true });
      } catch (error) {
        const logError =
          error instanceof Error ? error : new Error(JSON.stringify(error));
        Logger.error(
          `[Paddle Webhook] Error processing event ${event_id}:`,
          logError
        );

        if (error instanceof Error) {
          next(error);
        } else {
          next(
            new ApiError(
              500,
              ErrorCodes.INTERNAL_SERVER_ERROR,
              "An unknown error occurred during webhook processing.",
              { originalError: error }
            )
          );
        }
      }
    }
  );

  webhooksRouter.post(
    "/pollo",
    verifyPolloWebhook,
    async (req: Request, res: Response, next: NextFunction) => {
      // ... (lógica existente de Pollo)
    }
  );

  webhooksRouter.post(
    "/vertexai",
    verifyVertexWebhook,
    async (req: Request, res: Response, next: NextFunction) => {
      const webhookId = req.headers["x-request-id"] || crypto.randomUUID(); // Usar un ID de la cabecera o generar uno
      const { taskId } = req.query;

      if (!taskId) {
        return next(
          new ApiError(
            400,
            ErrorCodes.MISSING_PARAMETER,
            "Missing taskId query parameter."
          )
        );
      }

      try {
        // Lógica de idempotencia
        const { data: existingEvent } = await supabase
          .from("processed_webhook_events")
          .select("id")
          .eq("id", webhookId)
          .single();
        if (existingEvent) {
          Logger.warn(
            `Received duplicate Vertex AI webhook event: ${webhookId}. Acknowledging.`
          );
          return res
            .status(200)
            .json({ received: true, message: "Duplicate event" });
        }

        // Asumimos que el cuerpo del webhook contiene la información del resultado
        const payload = req.body as TaskData;

        // Determinar si la tarea fue exitosa o falló basándonos en el payload
        const taskStatus =
          payload.status === "succeeded"
            ? "video:process-vertex-result"
            : "task:fail";

        await createTask(taskId as string, taskStatus, "system", payload);
        await supabase
          .from("processed_webhook_events")
          .insert({ id: webhookId, provider: "vertexai" });

        res.status(200).json({ received: true });
      } catch (error) {
        next(error);
      }
    }
  );

  return webhooksRouter;
};

export function rawBodyMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  const webhookPaths = [
    "/webhooks/pollo",
    "/webhooks/mercadopago",
    "/webhooks/vertexai",
    "/webhooks/paddle",
  ];
  if (webhookPaths.some((path) => req.originalUrl.includes(path))) {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      (req as RequestWithRawBody).rawBody = Buffer.concat(chunks);
      next();
    });
  } else {
    next();
  }
}
