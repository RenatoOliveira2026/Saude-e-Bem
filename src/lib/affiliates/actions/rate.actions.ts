"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getAffiliateRatingSummary } from "../ratings";
import type { AffiliateRatingSummary } from "../rating-rules";

export type RateAffiliateResult =
  | { ok: true; rating: number; summary: AffiliateRatingSummary }
  | { ok: false; message: string; needsLogin?: boolean };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Grava (ou troca) a nota de 1 a 5 da pessoa logada para um produto. */
export async function rateAffiliateAction(
  affiliateId: string,
  rating: number,
  pagePath?: string,
): Promise<RateAffiliateResult> {
  if (typeof affiliateId !== "string" || !UUID.test(affiliateId)) {
    return { ok: false, message: "Produto inválido." };
  }
  const value = Math.round(Number(rating));
  if (!Number.isFinite(value) || value < 1 || value > 5) {
    return { ok: false, message: "Escolha de 1 a 5 estrelas." };
  }

  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, message: "Entre na sua conta para avaliar.", needsLogin: true };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("affiliate_ratings").upsert(
    {
      affiliate_link_id: affiliateId,
      user_id: user.id,
      rating: value,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "affiliate_link_id,user_id" },
  );
  if (error) {
    return { ok: false, message: "Não foi possível salvar sua avaliação. Tente de novo." };
  }

  if (typeof pagePath === "string" && pagePath.startsWith("/recomendados/")) {
    revalidatePath(pagePath);
  }
  const summary = await getAffiliateRatingSummary(affiliateId);
  return { ok: true, rating: value, summary };
}
