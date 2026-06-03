import {
  SupabaseClientType,
  Logger,
  mpClient,
  ApiError,
  ErrorCodes,
} from "@oceaniclab/shared";
import { Payment, PreApproval } from "@oceaniclab/shared";

interface PaymentPayload {
  data: { id: string };
}

interface SessionMetadata {
  userId: string;
  planId: string;
  billingCycle: "monthly" | "yearly";
  type: "plan" | "storage" | "pack";
  itemId: string;
}

const handleSubscription = async (
  supabase: SupabaseClientType,
  userId: string,
  planId: string,
  provider: string,
  providerSubId: string,
  billingCycle: "monthly" | "yearly"
) => {
  const { data: plan } = await supabase
    .from("plans")
    .select("*")
    .eq("id", planId)
    .single();
  if (!plan) {
    Logger.error(`[PaymentWorker] Plan with ID ${planId} not found.`);
    return;
  }

  const periodEnd = new Date();
  if (billingCycle === "yearly") {
    periodEnd.setFullYear(periodEnd.getFullYear() + 1);
  } else {
    periodEnd.setMonth(periodEnd.getMonth() + 1);
  }

  await supabase.from("subscriptions").insert({
    user_id: userId,
    plan_id: planId,
    status: "active",
    provider: provider,
    provider_subscription_id: providerSubId,
    billing_interval: billingCycle,
    current_period_end: periodEnd.toISOString(),
  });

  if (plan.plan_type === "storage") {
    await supabase.rpc("handle_successful_storage_purchase", {
      p_user_id: userId,
      p_storage_gb_to_add: plan.storage_gb,
    });
    Logger.info(
      `[PaymentWorker] Granted ${plan.storage_gb}GB storage to user ${userId} for plan ${planId}.`
    );
  } else {
    const credits_to_add =
      billingCycle === "yearly" ? plan.credits_annually : plan.credits_monthly;
    if (credits_to_add > 0) {
      await supabase.rpc("admin_adjust_credits", {
        p_user_id: userId,
        p_amount: credits_to_add,
        p_credit_type: "subscription_credits",
        p_reason: `Subscription Start: ${planId}`,
      });
      Logger.info(
        `[PaymentWorker] Granted ${credits_to_add} subscription credits to user ${userId} for plan ${planId}.`
      );
    }
  }
};

const handleOnetimePurchase = async (
  supabase: SupabaseClientType,
  userId: string,
  type: string,
  itemId: string
) => {
  if (type === "pack") {
    Logger.info(
      `[PaymentWorker] Handling one-time purchase for type 'pack', item ${itemId} for user ${userId}.`
    );
  }
};

function isPaymentPayload(payload: any): payload is PaymentPayload {
  return (payload as PaymentPayload).data !== undefined;
}

export const handlePaymentEvent = async (
  payload: any,
  _taskId: string,
  supabase: SupabaseClientType,
  taskType: string
) => {
  if (!mpClient) {
    throw new ApiError(
      503,
      ErrorCodes.PROVIDER_ERROR,
      "Mercado Pago client is not configured."
    );
  }
  Logger.info(`Processing payment event for task type: ${taskType}`, {
    payload,
  });

  const payment = new Payment(mpClient);
  const preapproval = new PreApproval(mpClient);

  switch (taskType) {
    case "payment:mercadopago-payment-success":
    case "payment:mercadopago-payment-updated": {
      if (isPaymentPayload(payload)) {
        const paymentInfo = await payment.get({ id: payload.data.id });
        const sessionId = paymentInfo.external_reference!;
        const { data: session } = await supabase
          .from("payment_sessions")
          .select("*")
          .eq("id", sessionId)
          .single();

        if (
          paymentInfo.status === "approved" &&
          session &&
          session.status !== "succeeded"
        ) {
          const { userId, type, itemId } = session.metadata as SessionMetadata;
          await handleOnetimePurchase(supabase, userId, type, itemId);
          await supabase
            .from("payment_sessions")
            .update({ status: "succeeded" })
            .eq("id", sessionId);
        }
      }
      break;
    }
    case "payment:mercadopago-subscription-success": {
      if (isPaymentPayload(payload)) {
        const subInfo = await preapproval.get({ id: payload.data.id });
        const sessionId = subInfo.external_reference!;
        const { data: session } = await supabase
          .from("payment_sessions")
          .select("*")
          .eq("id", sessionId)
          .single();
        if (
          subInfo.status === "authorized" &&
          session &&
          session.status !== "succeeded"
        ) {
          const { userId, planId, billingCycle } =
            session.metadata as SessionMetadata;
          await handleSubscription(
            supabase,
            userId,
            planId,
            "mercadopago",
            subInfo.id!,
            billingCycle
          );
          await supabase
            .from("payment_sessions")
            .update({ status: "succeeded" })
            .eq("id", sessionId);
        }
      }
      break;
    }
    default:
      Logger.warn(`No handler for payment task type: ${taskType}`);
  }
};
