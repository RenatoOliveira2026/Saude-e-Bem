import { randomUUID } from "crypto";
import { createPaymentsAdminClient } from "../admin-client";
import { withFounderPrice } from "../founder";
import { getCheckoutPlan } from "../plans";
import { isTrialEligible, planSupportsTrial, TRIAL_DAYS } from "../trial";
import {
  getSiteUrl,
  isMercadoPagoConfigured,
  isStubModeEnabled,
  shouldUseSandboxCheckout,
} from "../config";
import { createMercadoPagoPreference } from "./client";
import { createMercadoPagoPreapproval } from "./preapproval";
import { recordFinancialEvent } from "../services/financial-events.service";
import {
  resolveAccessPeriodDays,
  resolveMembershipOrigin,
  shouldUseRecurringCheckout,
  type CheckoutMode,
} from "../membership-origin";
import { buildMercadoPagoPayer } from "@/lib/billing/profile";
import type { Profile } from "@/lib/supabase/types";
import type { CheckoutRequest, CheckoutResult } from "../types";

function buildExternalReference(userId: string): string {
  return `sb_${userId.slice(0, 8)}_${randomUUID().slice(0, 8)}`;
}

export async function createPremiumCheckout(input: {
  userId: string;
  email: string;
  name?: string | null;
  profile?: Profile | null;
  request: CheckoutRequest;
}): Promise<CheckoutResult> {
  const admin = createPaymentsAdminClient();
  if (!admin) {
    return {
      paymentId: "",
      externalReference: "",
      preferenceId: null,
      checkoutUrl: `${getSiteUrl()}/minha-assinatura?error=service_role`,
      stub: true,
      message:
        "SUPABASE_SERVICE_ROLE_KEY ausente — configure para persistir pagamentos.",
    };
  }

  if (!isMercadoPagoConfigured() && !isStubModeEnabled()) {
    throw new Error(
      "Configure MERCADOPAGO_ACCESS_TOKEN para checkout real ou MERCADOPAGO_STUB_MODE=1 em dev.",
    );
  }

  const { assertUserCanSubscribe } = await import("../guards");
  await assertUserCanSubscribe(admin, input.userId, input.request.plan);

  const externalReference = buildExternalReference(input.userId);
  const paymentMethod = input.request.paymentMethod;
  const plan = await withFounderPrice(admin, input.userId, getCheckoutPlan(input.request.plan));
  const usePreapproval =
    isMercadoPagoConfigured() && shouldUseRecurringCheckout(paymentMethod, plan);
  const checkoutMode: CheckoutMode = usePreapproval
    ? "preapproval"
    : "checkout_pro";
  const membershipOrigin = resolveMembershipOrigin(
    paymentMethod,
    plan.id,
    checkoutMode,
  );
  const accessPeriodDays = resolveAccessPeriodDays(plan, paymentMethod);
  // Teste grátis: só na assinatura mensal no cartão e só para quem nunca assinou.
  const trialDays =
    usePreapproval &&
    planSupportsTrial(plan, paymentMethod) &&
    (await isTrialEligible(admin, input.userId))
      ? TRIAL_DAYS
      : 0;

  const { data: paymentRow, error: insertError } = await admin
    .from("payments")
    .insert({
      user_id: input.userId,
      provider: "mercadopago",
      external_reference: externalReference,
      status: "pending",
      payment_method: paymentMethod,
      amount_cents: plan.amountCents,
      currency: plan.currency,
      description: plan.name,
      billing_plan_id: plan.id,
      metadata: {
        plan: plan.id,
        payment_method: paymentMethod,
        period_days: accessPeriodDays,
        access_period_days: accessPeriodDays,
        membership_origin: membershipOrigin,
        checkout_mode: checkoutMode,
        ...(trialDays > 0 ? { trial_days: trialDays } : {}),
      },
    })
    .select("id")
    .single();

  if (insertError || !paymentRow) {
    throw new Error(insertError?.message ?? "Falha ao registrar pagamento.");
  }

  const paymentId = paymentRow.id;

  await recordFinancialEvent(admin, {
    userId: input.userId,
    paymentId,
    eventType: "checkout_started",
    title: "Checkout iniciado",
    description: `${plan.name} via Mercado Pago (${paymentMethod})`,
    amountCents: plan.amountCents,
    currency: plan.currency,
    metadata: {
      external_reference: externalReference,
      checkout_mode: checkoutMode,
      membership_origin: membershipOrigin,
      plan: plan.id,
    },
  });

  const payer =
    input.profile && input.email
      ? buildMercadoPagoPayer(input.profile, input.email)
      : null;

  async function createCheckoutProPreference() {
    const preference = await createMercadoPagoPreference({
      externalReference,
      paymentMethod,
      payerEmail: input.email,
      payerName: input.name,
      payer,
      plan,
      userId: input.userId,
    });

    await admin!
      .from("payments")
      .update({
        preference_id: preference.id,
        metadata: {
          plan: plan.id,
          payment_method: paymentMethod,
          period_days: accessPeriodDays,
          access_period_days: accessPeriodDays,
          membership_origin: membershipOrigin,
          checkout_mode: "checkout_pro",
          stub: preference.stub,
        },
      })
      .eq("id", paymentId);

    const url =
      shouldUseSandboxCheckout() && preference.sandboxInitPoint
        ? preference.sandboxInitPoint
        : preference.initPoint;

    return {
      checkoutUrl: url,
      preferenceId: preference.id,
      stub: preference.stub,
      message: preference.stub
        ? "Modo stub — configure MERCADOPAGO_ACCESS_TOKEN para checkout real."
        : undefined,
    };
  }

  let checkoutUrl: string;
  let preferenceId: string | null = null;
  let stub = false;
  let message: string | undefined;

  if (usePreapproval) {
    const preapproval = await createMercadoPagoPreapproval({
      externalReference,
      payerEmail: input.email,
      plan,
      userId: input.userId,
      trialDays,
    });

    if (preapproval) {
      checkoutUrl = preapproval.initPoint;
      preferenceId = preapproval.id;

      await admin
        .from("payments")
        .update({
          preference_id: preapproval.id,
          metadata: {
            plan: plan.id,
            payment_method: paymentMethod,
            period_days: accessPeriodDays,
            access_period_days: accessPeriodDays,
            membership_origin: membershipOrigin,
            checkout_mode: "preapproval",
            preapproval_id: preapproval.id,
            ...(trialDays > 0 ? { trial_days: trialDays } : {}),
          },
        })
        .eq("id", paymentId);

      message =
        trialDays > 0
          ? `Teste grátis de ${trialDays} dias: a primeira cobrança acontece só no fim do teste.`
          : "Renovação automática ativada via assinatura Mercado Pago (cartão).";
    } else {
      const preference = await createCheckoutProPreference();
      checkoutUrl = preference.checkoutUrl;
      preferenceId = preference.preferenceId;
      stub = preference.stub;
      message = preference.message;
    }
  } else {
    const preference = await createCheckoutProPreference();
    checkoutUrl = preference.checkoutUrl;
    preferenceId = preference.preferenceId;
    stub = preference.stub;
    message = preference.message;
  }

  return {
    paymentId,
    externalReference,
    preferenceId,
    checkoutUrl,
    stub: stub || !isMercadoPagoConfigured(),
    message,
  };
}
