import { createPaymentsAdminClient } from "../admin-client";
import { isMercadoPagoConfigured, isStubModeEnabled } from "../config";
import {
  fetchMercadoPagoPayment,
  searchMercadoPagoPaymentsByReference,
  type MercadoPagoPaymentRecord,
} from "./client";
import {
  cancelMercadoPagoPreapproval,
  fetchMercadoPagoPreapproval,
} from "./preapproval";
import { verifyMercadoPagoWebhookSignature } from "./signature";
import {
  activateSubscriptionFromPayment,
  activateSubscriptionFromPreapproval,
  cancelSubscriptionFromPayment,
} from "../services/subscriptions.service";
import { syncUserMembershipCancelled } from "@/lib/membership/services/sync-membership.service";
import { updatePaymentByReference } from "../services/payments.service";
import { recordFinancialEvent } from "../services/financial-events.service";
import { registerWebhookEvent } from "../services/webhook-events.service";
import { readTrialDays } from "../trial";
import type { MercadoPagoWebhookPayload, PaymentStatus } from "../types";

export { verifyMercadoPagoWebhookSignature } from "./signature";

function mapMercadoPagoStatus(status: string): PaymentStatus {
  const map: Record<string, PaymentStatus> = {
    pending: "pending",
    approved: "approved",
    authorized: "authorized",
    in_process: "in_process",
    in_mediation: "in_mediation",
    rejected: "rejected",
    cancelled: "cancelled",
    refunded: "refunded",
    charged_back: "charged_back",
  };
  return map[status] ?? "pending";
}

function mapMercadoPagoPaymentMethod(
  paymentTypeId?: string,
  paymentMethodId?: string,
): import("../types").PaymentMethod {
  const key = paymentTypeId ?? paymentMethodId ?? "";
  const map: Record<string, import("../types").PaymentMethod> = {
    bank_transfer: "pix",
    pix: "pix",
    credit_card: "credit_card",
    debit_card: "debit_card",
    ticket: "ticket",
    bolbradesco: "ticket",
    account_money: "account_money",
  };
  return map[key] ?? "unknown";
}

async function resolvePaymentRecord(
  resourceId: string,
): Promise<MercadoPagoPaymentRecord | null> {
  if (resourceId.startsWith("stub_")) return null;
  return fetchMercadoPagoPayment(resourceId);
}

async function handlePaymentNotification(
  admin: NonNullable<ReturnType<typeof createPaymentsAdminClient>>,
  resourceId: string,
): Promise<{ ok: boolean; message: string }> {
  const mpPayment = await resolvePaymentRecord(resourceId);

  if (!mpPayment && isStubModeEnabled()) {
    return { ok: true, message: "Stub: pagamento ignorado." };
  }

  if (!mpPayment) {
    return { ok: false, message: "Pagamento não encontrado no Mercado Pago." };
  }

  const externalReference = mpPayment.external_reference;
  if (!externalReference) {
    return { ok: false, message: "external_reference ausente." };
  }

  const status = mapMercadoPagoStatus(String(mpPayment.status ?? "pending"));
  const paymentMethod = mapMercadoPagoPaymentMethod(
    mpPayment.payment_type_id,
    mpPayment.payment_method_id,
  );

  const payment = await updatePaymentByReference(admin, externalReference, {
    externalId: String(mpPayment.id),
    status,
    paymentMethod,
    paidAt:
      status === "approved" && mpPayment.date_approved
        ? mpPayment.date_approved
        : status === "approved"
          ? new Date().toISOString()
          : null,
    metadata: { mercadopago: mpPayment },
  });

  if (!payment) {
    return { ok: false, message: "Pagamento local não encontrado." };
  }

  if (status === "approved") {
    await recordFinancialEvent(admin, {
      userId: payment.userId,
      paymentId: payment.id,
      eventType: "payment_approved",
      title: "Pagamento aprovado",
      description: `Mercado Pago #${mpPayment.id}`,
      amountCents: payment.amountCents,
      currency: payment.currency,
      metadata: { mercadopago_id: mpPayment.id },
    });
    await activateSubscriptionFromPayment(admin, payment);
    return { ok: true, message: "Pagamento aprovado e assinatura ativada." };
  }

  if (["rejected", "cancelled", "refunded", "charged_back"].includes(status)) {
    await recordFinancialEvent(admin, {
      userId: payment.userId,
      paymentId: payment.id,
      eventType: "payment_rejected",
      title: "Pagamento não concluído",
      description: `Status: ${status}`,
      amountCents: payment.amountCents,
      currency: payment.currency,
      metadata: { mercadopago_id: mpPayment.id, status },
    });
    await cancelSubscriptionFromPayment(admin, payment, status);
    return { ok: true, message: `Assinatura cancelada: ${status}.` };
  }

  await recordFinancialEvent(admin, {
    userId: payment.userId,
    paymentId: payment.id,
    eventType: "payment_pending",
    title: "Pagamento em processamento",
    description: `Status: ${status}`,
    amountCents: payment.amountCents,
    currency: payment.currency,
  });

  return { ok: true, message: `Pagamento atualizado: ${status}.` };
}

async function handlePreapprovalNotification(
  admin: NonNullable<ReturnType<typeof createPaymentsAdminClient>>,
  resourceId: string,
): Promise<{ ok: boolean; message: string }> {
  const preapproval = await fetchMercadoPagoPreapproval(resourceId);
  if (!preapproval) {
    return { ok: false, message: "Preapproval não encontrado." };
  }

  const status = String(preapproval.status ?? "");
  const externalReference = String(preapproval.external_reference ?? "");

  const { data: paymentRow } = await admin
    .from("payments")
    .select("user_id, metadata")
    .eq("external_reference", externalReference)
    .maybeSingle();

  if (!paymentRow) {
    return { ok: false, message: "Pagamento local não encontrado para preapproval." };
  }

  if (status === "authorized") {
    await activateSubscriptionFromPreapproval(admin, {
      userId: paymentRow.user_id,
      preapprovalId: resourceId,
      externalReference,
      payerId:
        typeof preapproval.payer_id === "string" ? preapproval.payer_id : null,
      planId:
        typeof paymentRow.metadata === "object" &&
        paymentRow.metadata &&
        "plan" in paymentRow.metadata
          ? String((paymentRow.metadata as Record<string, unknown>).plan)
          : null,
      trialDays: readTrialDays(paymentRow.metadata),
      nextPaymentDate:
        typeof preapproval.next_payment_date === "string"
          ? preapproval.next_payment_date
          : null,
    });
    return { ok: true, message: "Preapproval autorizado — assinatura ativa." };
  }

  if (status === "cancelled" || status === "paused" || status === "expired") {
    // Cancelamento pedido pelo assinante no site: o acesso segue até o fim do
    // período (pago ou de teste). O aviso do Mercado Pago só confirma isso.
    if (status === "cancelled") {
      const { data: scheduled } = await admin
        .from("subscriptions")
        .select("id, current_period_end")
        .eq("user_id", paymentRow.user_id)
        .eq("mercadopago_preapproval_id", resourceId)
        .eq("cancel_at_period_end", true)
        .in("status", ["active", "trialing"])
        .limit(1)
        .maybeSingle();
      if (
        scheduled?.current_period_end &&
        new Date(scheduled.current_period_end) > new Date()
      ) {
        return {
          ok: true,
          message: "Preapproval cancelled — cancelamento já agendado, acesso mantido até o fim do período.",
        };
      }
    }

    await cancelMercadoPagoPreapproval(resourceId);
    const nextStatus = status === "expired" ? "expired" : "canceled";
    await admin
      .from("subscriptions")
      .update({
        status: nextStatus,
        auto_renew: false,
        canceled_at: new Date().toISOString(),
        mercadopago_preapproval_id: resourceId,
      })
      .eq("user_id", paymentRow.user_id)
      .in("status", ["active", "trialing", "past_due"]);

    await syncUserMembershipCancelled(
      admin,
      paymentRow.user_id,
      status === "expired" ? "expired" : "canceled",
    );

    return { ok: true, message: `Preapproval ${status} — assinatura atualizada.` };
  }

  return { ok: true, message: `Preapproval status: ${status}.` };
}

export async function processMercadoPagoWebhook(input: {
  payload: MercadoPagoWebhookPayload;
  queryType: string | null;
  queryDataId: string | null;
}): Promise<{ ok: boolean; message: string }> {
  const admin = createPaymentsAdminClient();
  if (!admin) {
    return { ok: false, message: "Service role não configurado." };
  }

  const topic =
    input.queryType ??
    input.payload.type ??
    input.payload.action ??
    "unknown";

  const resourceId =
    input.queryDataId ??
    input.payload.data?.id?.toString() ??
    null;

  if (!resourceId) {
    return { ok: true, message: "Evento ignorado (sem resource id)." };
  }

  const eventKey = `${topic}:${resourceId}:${input.payload.action ?? "event"}`;
  const registered = await registerWebhookEvent(admin, {
    eventKey,
    topic,
    resourceId,
    payload: input.payload as Record<string, unknown>,
    resultMessage: "processing",
  });

  if (!registered) {
    return { ok: true, message: "Evento já processado (idempotente)." };
  }

  let result: { ok: boolean; message: string };

  // A ordem importa: "subscription_authorized_payment" contém "payment", mas o
  // id dele é de uma fatura da assinatura, não de um pagamento. A cobrança em
  // si chega depois como "payment" normal.
  if (topic === "subscription_authorized_payment") {
    result = { ok: true, message: "Fatura de assinatura registrada (cobrança chega como payment)." };
  } else if (
    topic.includes("preapproval") ||
    topic === "subscription_preapproval"
  ) {
    result = await handlePreapprovalNotification(admin, resourceId);
  } else if (topic.includes("payment") || topic === "payment") {
    result = await handlePaymentNotification(admin, resourceId);
  } else {
    result = { ok: true, message: `Tópico ignorado: ${topic}.` };
  }

  await admin
    .from("payment_webhook_events")
    .update({ result_message: result.message })
    .eq("provider", "mercadopago")
    .eq("event_key", eventKey);

  return result;
}

/** Stub dev — simula aprovação manual. */
export async function simulatePaymentApproval(
  externalReference: string,
): Promise<{ ok: boolean; message: string }> {
  // T-04 / S-03: a simulação só existe com o stub ligado (que já exige
  // NODE_ENV !== "production"). Não depende mais de o token do Mercado Pago
  // estar presente: sem stub, recusa sempre.
  if (!isStubModeEnabled()) {
    return {
      ok: false,
      message: "Simulação disponível apenas com MERCADOPAGO_STUB_MODE=1 fora de produção.",
    };
  }

  const admin = createPaymentsAdminClient();
  if (!admin) {
    return { ok: false, message: "Service role não configurado." };
  }

  const payment = await updatePaymentByReference(admin, externalReference, {
    status: "approved",
    paidAt: new Date().toISOString(),
    metadata: { simulated: true, stub: true },
  });

  if (!payment) {
    return { ok: false, message: "Pagamento não encontrado." };
  }

  await activateSubscriptionFromPayment(admin, payment);
  return { ok: true, message: "Assinatura ativada (simulação stub)." };
}

/** Sincroniza pagamento pendente consultando MP (retorno do checkout). */
export async function syncPaymentByReference(
  externalReference: string,
): Promise<{ ok: boolean; message: string }> {
  if (!isMercadoPagoConfigured()) {
    return { ok: false, message: "Mercado Pago não configurado." };
  }

  const admin = createPaymentsAdminClient();
  if (!admin) {
    return { ok: false, message: "Service role não configurado." };
  }

  const payments = await searchMercadoPagoPaymentsByReference(externalReference);
  const approved = payments.find((p) => p.status === "approved");

  if (!approved?.id) {
    // Assinatura no cartão (e o teste grátis) não tem pagamento aprovado logo
    // de cara: o que vale é a autorização do cartão no Mercado Pago.
    const preapprovalResult = await syncAuthorizedPreapproval(admin, externalReference);
    if (preapprovalResult) return preapprovalResult;
    return { ok: false, message: "Nenhum pagamento aprovado encontrado." };
  }

  return handlePaymentNotification(admin, String(approved.id));
}

/** Ativa pela autorização do cartão quando o aviso do Mercado Pago ainda não chegou. */
async function syncAuthorizedPreapproval(
  admin: NonNullable<ReturnType<typeof createPaymentsAdminClient>>,
  externalReference: string,
): Promise<{ ok: boolean; message: string } | null> {
  const { data: paymentRow } = await admin
    .from("payments")
    .select("metadata")
    .eq("external_reference", externalReference)
    .maybeSingle();

  const metadata = (paymentRow?.metadata as Record<string, unknown> | null) ?? null;
  const preapprovalId =
    metadata && typeof metadata.preapproval_id === "string" ? metadata.preapproval_id : null;
  if (!preapprovalId) return null;

  const preapproval = await fetchMercadoPagoPreapproval(preapprovalId);
  if (!preapproval || preapproval.status !== "authorized") return null;
  if (String(preapproval.external_reference ?? "") !== externalReference) return null;

  return handlePreapprovalNotification(admin, preapprovalId);
}

/**
 * Rede de segurança para assinatura no cartão: se o aviso do Mercado Pago não
 * chegou, confere as autorizações pendentes recentes desta pessoa direto no
 * Mercado Pago. Usado ao abrir "Minha assinatura".
 */
export async function syncRecentPreapprovalsForUser(
  userId: string,
): Promise<boolean> {
  if (!isMercadoPagoConfigured()) return false;
  const admin = createPaymentsAdminClient();
  if (!admin) return false;

  const since = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const { data: rows } = await admin
    .from("payments")
    .select("external_reference, metadata")
    .eq("user_id", userId)
    .eq("provider", "mercadopago")
    .eq("status", "pending")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(2);

  let activated = false;
  for (const row of rows ?? []) {
    const metadata = (row.metadata as Record<string, unknown> | null) ?? null;
    if (!metadata || typeof metadata.preapproval_id !== "string") continue;
    try {
      const result = await syncAuthorizedPreapproval(admin, row.external_reference);
      if (result?.ok) activated = true;
    } catch {
      // segue: o webhook ou o cron diário ainda podem ativar
    }
  }
  return activated;
}
