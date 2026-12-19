import { createPaymentsAdminClient } from "../admin-client";
import { isMercadoPagoConfigured } from "../config";
import {
  searchMercadoPagoPaymentsByReference,
  type MercadoPagoPaymentRecord,
} from "./client";
import { fetchMercadoPagoPreapproval } from "./preapproval";
import { syncPaymentByReference } from "./webhook";

export interface ReconcilePaymentResult {
  paymentId: string;
  externalReference: string;
  preferenceId: string | null;
  previousStatus: string;
  ok: boolean;
  message: string;
  mercadoPagoStatus?: string;
  mercadoPagoId?: string;
}

async function findApprovedMercadoPagoPayment(
  externalReference: string,
): Promise<MercadoPagoPaymentRecord | null> {
  const payments = await searchMercadoPagoPaymentsByReference(externalReference);
  return (
    payments.find((p) => p.status === "approved") ??
    payments.find((p) => p.status === "authorized") ??
    null
  );
}

/** Reconcilia pagamentos locais `pending` consultando o Mercado Pago. */
export async function reconcilePendingPayments(input?: {
  limit?: number;
  externalReference?: string;
  paymentId?: string;
}): Promise<ReconcilePaymentResult[]> {
  if (!isMercadoPagoConfigured()) {
    throw new Error("MERCADOPAGO_ACCESS_TOKEN não configurado.");
  }

  const admin = createPaymentsAdminClient();
  if (!admin) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurado.");
  }

  const limit = input?.limit ?? 25;

  let query = admin
    .from("payments")
    .select(
      "id, external_reference, preference_id, status, payment_method, created_at, metadata",
    )
    .eq("provider", "mercadopago")
    .in("status", ["pending", "in_process", "in_mediation"])
    .order("created_at", { ascending: false })
    .limit(limit);

  if (input?.externalReference) {
    query = query.eq("external_reference", input.externalReference);
  }
  if (input?.paymentId) {
    query = query.eq("id", input.paymentId);
  }

  const { data: rows, error } = await query;
  if (error) throw error;

  const results: ReconcilePaymentResult[] = [];

  for (const row of rows ?? []) {
    const externalReference = row.external_reference;
    const mpPayment = await findApprovedMercadoPagoPayment(externalReference);

    if (!mpPayment?.id) {
      // Assinatura no cartão (e o teste grátis): ainda sem pagamento aprovado,
      // mas o cartão pode já estar autorizado. syncPaymentByReference confere.
      const preapprovalSync = await syncPaymentByReference(externalReference);
      if (preapprovalSync.ok) {
        results.push({
          paymentId: row.id,
          externalReference,
          preferenceId: row.preference_id,
          previousStatus: row.status,
          ok: true,
          message: preapprovalSync.message,
          mercadoPagoStatus: "preapproval_authorized",
        });
        continue;
      }
      // Diagnóstico da assinatura no cartão: status e datas no Mercado Pago
      // (sem dados pessoais).
      const metadata = (row.metadata as Record<string, unknown> | null) ?? null;
      const preapprovalId =
        metadata && typeof metadata.preapproval_id === "string" ? metadata.preapproval_id : null;
      let preapprovalInfo: string | null = null;
      if (preapprovalId) {
        const pre = await fetchMercadoPagoPreapproval(preapprovalId);
        const recurring = (pre?.auto_recurring as Record<string, unknown> | undefined) ?? {};
        preapprovalInfo = pre
          ? `preapproval status=${String(pre.status)} ref_confere=${String(pre.external_reference) === externalReference} start=${String(recurring.start_date ?? "-")} next=${String(pre.next_payment_date ?? "-")}`
          : "preapproval não encontrado no Mercado Pago";
      }
      results.push({
        paymentId: row.id,
        externalReference,
        preferenceId: row.preference_id,
        previousStatus: row.status,
        ok: false,
        message: preapprovalInfo
          ? `Sem pagamento aprovado; ${preapprovalInfo}.`
          : "Nenhum pagamento aprovado no Mercado Pago para esta referência.",
        mercadoPagoStatus: "not_found_or_pending",
      });
      continue;
    }

    const sync = await syncPaymentByReference(externalReference);

    const { data: updated } = await admin
      .from("payments")
      .select("status, external_id")
      .eq("id", row.id)
      .maybeSingle();

    results.push({
      paymentId: row.id,
      externalReference,
      preferenceId: row.preference_id,
      previousStatus: row.status,
      ok: sync.ok,
      message: sync.message,
      mercadoPagoStatus: String(mpPayment.status ?? "unknown"),
      mercadoPagoId: String(mpPayment.id),
      ...(updated
        ? {
            message: sync.ok
              ? `${sync.message} (local: ${updated.status}, mp_id: ${updated.external_id ?? mpPayment.id})`
              : sync.message,
          }
        : {}),
    });
  }

  return results;
}
