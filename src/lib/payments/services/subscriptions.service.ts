import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import {
  syncUserMembershipCancelled,
  syncUserMembershipFromSubscription,
} from "@/lib/membership/services/sync-membership.service";
import { cancelMercadoPagoPreapproval } from "../mercadopago/preapproval";
import { getPlanById, PREMIUM_MONTHLY_PLAN } from "../plans";
import {
  parseMembershipOrigin,
  resolveAccessPeriodDays,
  resolveMembershipOrigin,
  type MembershipOrigin,
} from "../membership-origin";
import { recordFinancialEvent } from "./financial-events.service";
import { cancelOrphanPendingPaymentsForPlan } from "./payments.service";
import { notifyPremiumViaWhatsApp } from "@/lib/whatsapp/hooks";
import { syncPremiumSubscriberToBrevo } from "@/lib/brevo/premium-sync";
import type { Payment } from "../types";

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function resolvePlanFromPayment(payment: Payment) {
  const planId =
    typeof payment.metadata?.plan === "string" ? payment.metadata.plan : null;
  return getPlanById(planId) ?? PREMIUM_MONTHLY_PLAN;
}

function resolvePeriodStart(existingEnd: string | null | undefined): Date {
  const now = new Date();
  if (!existingEnd) return now;

  const end = new Date(existingEnd);
  return end > now ? end : now;
}

function resolveMembershipOriginFromPayment(payment: Payment): MembershipOrigin {
  const fromMeta = parseMembershipOrigin(payment.metadata?.membership_origin);
  if (fromMeta) return fromMeta;

  const plan = resolvePlanFromPayment(payment);
  const checkoutMode =
    payment.metadata?.checkout_mode === "preapproval" ? "preapproval" : "checkout_pro";
  return resolveMembershipOrigin(
    payment.paymentMethod ?? "unknown",
    plan.id,
    checkoutMode,
  );
}

/** Ativa ou renova assinatura premium após pagamento aprovado. */
export async function activateSubscriptionFromPayment(
  admin: SupabaseClient<Database>,
  payment: Payment,
): Promise<void> {
  const plan = resolvePlanFromPayment(payment);
  const now = new Date();
  const membershipOrigin = resolveMembershipOriginFromPayment(payment);
  const accessDays = resolveAccessPeriodDays(
    plan,
    payment.paymentMethod === "pix" ||
      payment.paymentMethod === "ticket" ||
      payment.paymentMethod === "credit_card"
      ? payment.paymentMethod
      : "unknown",
  );

  const { data: existing } = await admin
    .from("subscriptions")
    .select(
      "id, current_period_end, status, mercadopago_preapproval_id, auto_renew, billing_plan_id",
    )
    .eq("user_id", payment.userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const periodStart = resolvePeriodStart(existing?.current_period_end);
  const periodEnd = addDays(periodStart, accessDays);
  const autoRenew =
    membershipOrigin === "recorrente_cartao" &&
    plan.billingInterval === "month" &&
    payment.paymentMethod === "credit_card";

  // Troca de plano (ex.: mensal no cartão → anual): encerra a cobrança
  // recorrente antiga para o assinante não pagar os dois.
  const changedPlan = Boolean(existing?.billing_plan_id && existing.billing_plan_id !== plan.id);
  const paidByThatPreapproval =
    payment.metadata?.preapproval_id &&
    payment.metadata.preapproval_id === existing?.mercadopago_preapproval_id;
  if (changedPlan && existing?.mercadopago_preapproval_id && !paidByThatPreapproval) {
    await cancelMercadoPagoPreapproval(existing.mercadopago_preapproval_id);
  }

  const subscriptionPayload = {
    plan: "premium" as const,
    status: "active" as const,
    provider: "mercadopago" as const,
    billing_plan_id: plan.id,
    auto_renew: autoRenew,
    cancel_at_period_end: false,
    current_period_start: periodStart.toISOString(),
    current_period_end: periodEnd.toISOString(),
    canceled_at: null,
    ...(changedPlan && !paidByThatPreapproval ? { mercadopago_preapproval_id: null } : {}),
    metadata: {
      last_payment_id: payment.id,
      last_external_reference: payment.externalReference,
      billing_plan: plan.id,
      membership_origin: membershipOrigin,
      access_period_days: accessDays,
      renewed_at: now.toISOString(),
    },
  };

  let subscriptionId: string;

  if (existing) {
    const { data: updated, error } = await admin
      .from("subscriptions")
      .update(subscriptionPayload)
      .eq("id", existing.id)
      .select("id")
      .single();

    if (error) throw error;
    subscriptionId = updated.id;
  } else {
    const { data: inserted, error } = await admin
      .from("subscriptions")
      .insert({
        user_id: payment.userId,
        ...subscriptionPayload,
      })
      .select("id")
      .single();

    if (error) throw error;
    subscriptionId = inserted.id;
  }

  await admin
    .from("payments")
    .update({ subscription_id: subscriptionId })
    .eq("id", payment.id);

  const isRenewal = Boolean(existing?.current_period_end);
  await recordFinancialEvent(admin, {
    userId: payment.userId,
    paymentId: payment.id,
    subscriptionId,
    eventType: isRenewal ? "subscription_renewed" : "subscription_activated",
    title: isRenewal ? "Assinatura renovada" : "Assinatura Premium ativada",
    description: `${plan.name} válido até ${periodEnd.toISOString()}`,
    amountCents: payment.amountCents,
    currency: payment.currency,
    metadata: { billing_plan_id: plan.id, auto_renew: autoRenew, membership_origin: membershipOrigin },
  });

  void notifyPremiumViaWhatsApp(admin, payment, plan);

  await syncUserMembershipFromSubscription(admin, {
    userId: payment.userId,
    plan,
    subscriptionStatus: "active",
    startedAt: periodStart.toISOString(),
    expiresAt: periodEnd.toISOString(),
    provider: "mercadopago",
    externalId: payment.externalReference,
    membershipOrigin,
  });

  void syncPremiumSubscriberToBrevo(admin, {
    userId: payment.userId,
    planId: plan.id,
    status: "active",
  });

  await cancelOrphanPendingPaymentsForPlan(admin, {
    userId: payment.userId,
    billingPlanId: plan.id,
    excludePaymentId: payment.id,
  });
}

/** Cancela ou rejeita assinatura após pagamento recusado/cancelado/reembolsado. */
export async function cancelSubscriptionFromPayment(
  admin: SupabaseClient<Database>,
  payment: Payment,
  reason: string,
): Promise<void> {
  const { data: subscription } = await admin
    .from("subscriptions")
    .select("id, mercadopago_preapproval_id, status")
    .eq("user_id", payment.userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!subscription) return;

  if (subscription.mercadopago_preapproval_id) {
    await cancelMercadoPagoPreapproval(subscription.mercadopago_preapproval_id);
  }

  const hasOtherApproved = await admin
    .from("payments")
    .select("id")
    .eq("user_id", payment.userId)
    .eq("status", "approved")
    .neq("id", payment.id)
    .limit(1)
    .maybeSingle();

  if (hasOtherApproved.data) {
    return;
  }

  await admin
    .from("subscriptions")
    .update({
      status: "canceled",
      canceled_at: new Date().toISOString(),
      auto_renew: false,
      metadata: {
        cancel_reason: reason,
        last_payment_id: payment.id,
      },
    })
    .eq("id", subscription.id);

  await recordFinancialEvent(admin, {
    userId: payment.userId,
    paymentId: payment.id,
    subscriptionId: subscription.id,
    eventType: "subscription_canceled",
    title: "Assinatura cancelada",
    description: `Motivo: ${reason}`,
    metadata: { reason },
  });

  await syncUserMembershipCancelled(admin, payment.userId, "canceled");

  const planId =
    typeof payment.metadata?.plan === "string" ? payment.metadata.plan : PREMIUM_MONTHLY_PLAN.id;
  void syncPremiumSubscriberToBrevo(admin, {
    userId: payment.userId,
    planId,
    status: "canceled",
  });
}

/** Ativa assinatura a partir de preapproval autorizado (renovação automática). */
export async function activateSubscriptionFromPreapproval(
  admin: SupabaseClient<Database>,
  input: {
    userId: string;
    preapprovalId: string;
    externalReference: string;
    payerId?: string | null;
    planId?: string | null;
    /** Dias de teste grátis combinados no checkout (0 = sem teste). */
    trialDays?: number;
    /** Data da primeira cobrança informada pelo Mercado Pago. */
    nextPaymentDate?: string | null;
  },
): Promise<void> {
  const plan = getPlanById(input.planId) ?? PREMIUM_MONTHLY_PLAN;
  const now = new Date();

  const { data: existing } = await admin
    .from("subscriptions")
    .select("id, status, mercadopago_preapproval_id, current_period_end")
    .eq("user_id", input.userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // O Mercado Pago avisa "authorized" mais de uma vez para a mesma assinatura
  // (inclusive depois das cobranças). Se ela já está valendo, não mexemos no
  // período: isso evitaria reiniciar o teste grátis ou encurtar um mês pago.
  if (
    existing &&
    existing.mercadopago_preapproval_id === input.preapprovalId &&
    (existing.status === "active" || existing.status === "trialing") &&
    existing.current_period_end &&
    new Date(existing.current_period_end) > now
  ) {
    return;
  }

  const trialDays = input.trialDays && input.trialDays > 0 ? input.trialDays : 0;
  const isTrial = trialDays > 0;
  const periodEnd = isTrial
    ? resolveTrialEnd(now, trialDays, input.nextPaymentDate)
    : addDays(now, plan.periodDays);
  const status = isTrial ? ("trialing" as const) : ("active" as const);

  const payload = {
    plan: "premium" as const,
    status,
    provider: "mercadopago" as const,
    billing_plan_id: plan.id,
    auto_renew: true,
    cancel_at_period_end: false,
    mercadopago_preapproval_id: input.preapprovalId,
    mercadopago_payer_id: input.payerId ?? null,
    current_period_start: now.toISOString(),
    current_period_end: periodEnd.toISOString(),
    canceled_at: null,
    metadata: {
      preapproval_id: input.preapprovalId,
      external_reference: input.externalReference,
      plan: plan.id,
      membership_origin: "recorrente_cartao",
      ...(isTrial ? { trial_days: trialDays, trial_ends_at: periodEnd.toISOString() } : {}),
    },
  };

  if (existing) {
    await admin.from("subscriptions").update(payload).eq("id", existing.id);
  } else {
    await admin.from("subscriptions").insert({
      user_id: input.userId,
      ...payload,
    });
  }

  await syncUserMembershipFromSubscription(admin, {
    userId: input.userId,
    plan,
    subscriptionStatus: status,
    startedAt: now.toISOString(),
    expiresAt: periodEnd.toISOString(),
    provider: "mercadopago",
    externalId: input.preapprovalId,
    membershipOrigin: "recorrente_cartao",
  });

  void syncPremiumSubscriberToBrevo(admin, {
    userId: input.userId,
    planId: plan.id,
    status: "active",
  });

  await recordFinancialEvent(admin, {
    userId: input.userId,
    eventType: "preapproval_authorized",
    title: isTrial ? `Teste grátis de ${trialDays} dias iniciado` : "Renovação automática autorizada",
    description: isTrial
      ? `Primeira cobrança do plano mensal prevista para ${periodEnd.toISOString()}`
      : "Assinatura mensal com cartão via Mercado Pago",
    metadata: {
      preapproval_id: input.preapprovalId,
      external_reference: input.externalReference,
      plan: plan.id,
      ...(isTrial ? { trial_days: trialDays, trial_ends_at: periodEnd.toISOString() } : {}),
    },
  });
}

/**
 * Fim do teste: a data da primeira cobrança do Mercado Pago, quando ela é
 * coerente (entre 1 dia e o teste + 2 dias); senão, hoje + dias de teste.
 */
function resolveTrialEnd(now: Date, trialDays: number, nextPaymentDate?: string | null): Date {
  const fallback = addDays(now, trialDays);
  if (!nextPaymentDate) return fallback;
  const next = new Date(nextPaymentDate);
  if (Number.isNaN(next.getTime())) return fallback;
  const min = addDays(now, 1);
  const max = addDays(now, trialDays + 2);
  return next >= min && next <= max ? next : fallback;
}

/** Agenda cancelamento ao fim do período ou cancela imediatamente. */
export async function cancelUserSubscription(
  admin: SupabaseClient<Database>,
  userId: string,
  immediate = false,
): Promise<{ ok: boolean; message: string }> {
  const { data: subscription } = await admin
    .from("subscriptions")
    .select("id, mercadopago_preapproval_id, status, current_period_end")
    .eq("user_id", userId)
    .in("status", ["active", "trialing", "past_due"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!subscription) {
    return { ok: false, message: "Nenhuma assinatura ativa encontrada." };
  }

  if (immediate) {
    if (subscription.mercadopago_preapproval_id) {
      await cancelMercadoPagoPreapproval(subscription.mercadopago_preapproval_id);
    }
    await admin
      .from("subscriptions")
      .update({
        status: "canceled",
        auto_renew: false,
        cancel_at_period_end: false,
        canceled_at: new Date().toISOString(),
      })
      .eq("id", subscription.id);

    await syncUserMembershipCancelled(admin, userId, "canceled");
    void syncPremiumSubscriberToBrevo(admin, {
      userId,
      planId: PREMIUM_MONTHLY_PLAN.id,
      status: "canceled",
    });
    return { ok: true, message: "Assinatura cancelada imediatamente." };
  }

  // Marca primeiro o cancelamento agendado e só depois avisa o Mercado Pago:
  // assim o aviso "cancelled" que ele manda de volta encontra o agendamento e
  // não corta o acesso antes do fim do período.
  await admin
    .from("subscriptions")
    .update({
      cancel_at_period_end: true,
      auto_renew: false,
    })
    .eq("id", subscription.id);

  if (subscription.mercadopago_preapproval_id) {
    await cancelMercadoPagoPreapproval(subscription.mercadopago_preapproval_id);
  }

  await recordFinancialEvent(admin, {
    userId,
    subscriptionId: subscription.id,
    eventType: "subscription_canceled",
    title: "Renovação cancelada",
    description: subscription.current_period_end
      ? `Acesso mantido até ${new Date(subscription.current_period_end).toLocaleDateString("pt-BR", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "America/Sao_Paulo",
        })}`
      : "Acesso mantido até o fim do período atual",
    metadata: { reason: "user_requested", at_period_end: true },
  });

  return {
    ok: true,
    message: "Cancelamento agendado para o fim do período atual.",
  };
}
