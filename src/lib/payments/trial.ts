import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { BillingPlan } from "./plans";
import type { PaymentMethod } from "./types";

/**
 * Teste grátis do Clube.
 *
 * Vale só para o plano mensal no cartão (assinatura recorrente do Mercado
 * Pago) e só para quem nunca assinou: a pessoa cadastra o cartão, tem acesso
 * Premium por TRIAL_DAYS dias e a primeira cobrança acontece no fim do teste.
 * Cancelando antes, não paga nada.
 *
 * Para desligar o teste, mude TRIAL_DAYS para 0.
 */
export const TRIAL_DAYS = 7;

export function isTrialEnabled(): boolean {
  return TRIAL_DAYS > 0;
}

/** O teste só existe na assinatura mensal recorrente no cartão. */
export function planSupportsTrial(
  plan: Pick<BillingPlan, "billingInterval">,
  paymentMethod: PaymentMethod,
): boolean {
  return isTrialEnabled() && plan.billingInterval === "month" && paymentMethod === "credit_card";
}

/**
 * Quem nunca teve assinatura (nem em teste) e nunca teve pagamento aprovado
 * pode usar o teste. Uma vez por conta.
 */
export async function isTrialEligible(
  admin: SupabaseClient<Database>,
  userId: string,
): Promise<boolean> {
  if (!isTrialEnabled()) return false;

  const { data: subscription, error: subscriptionError } = await admin
    .from("subscriptions")
    .select("id")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  if (subscriptionError || subscription) return false;

  const { data: payment, error: paymentError } = await admin
    .from("payments")
    .select("id")
    .eq("user_id", userId)
    .in("status", ["approved", "authorized", "refunded", "charged_back"])
    .limit(1)
    .maybeSingle();
  if (paymentError || payment) return false;

  return true;
}

export function addTrialDays(from: Date, days: number = TRIAL_DAYS): Date {
  return new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
}

/** Lê os dias de teste gravados no metadata do pagamento local. */
export function readTrialDays(metadata: unknown): number {
  if (!metadata || typeof metadata !== "object") return 0;
  const value = (metadata as Record<string, unknown>).trial_days;
  const days = typeof value === "number" ? value : Number(value);
  return Number.isFinite(days) && days > 0 ? Math.floor(days) : 0;
}
