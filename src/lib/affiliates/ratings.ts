import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

import type { AffiliateRatingSummary } from "./rating-rules";

export { MIN_RATINGS_TO_SHOW_AVERAGE, type AffiliateRatingSummary } from "./rating-rules";

const EMPTY: AffiliateRatingSummary = { count: 0, average: null };

/** Média e quantidade de notas dos leitores para vários produtos. */
export async function getAffiliateRatingSummaries(
  affiliateIds: string[],
): Promise<Record<string, AffiliateRatingSummary>> {
  const result: Record<string, AffiliateRatingSummary> = {};
  if (affiliateIds.length === 0) return result;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("affiliate_rating_summary")
      .select("affiliate_link_id, ratings_count, average_rating")
      .in("affiliate_link_id", affiliateIds);
    if (error) return result;
    for (const row of data ?? []) {
      result[row.affiliate_link_id] = {
        count: row.ratings_count,
        average: row.average_rating == null ? null : Number(row.average_rating),
      };
    }
  } catch {
    // tabela ainda não criada (migração 056) ou falha de rede: sem notas
  }
  return result;
}

export async function getAffiliateRatingSummary(
  affiliateId: string,
): Promise<AffiliateRatingSummary> {
  const all = await getAffiliateRatingSummaries([affiliateId]);
  return all[affiliateId] ?? EMPTY;
}

/** Nota que a pessoa logada já deu (ou null). */
export async function getMyAffiliateRating(affiliateId: string): Promise<number | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("affiliate_ratings")
      .select("rating")
      .eq("affiliate_link_id", affiliateId)
      .eq("user_id", user.id)
      .maybeSingle();
    return data?.rating ?? null;
  } catch {
    return null;
  }
}
