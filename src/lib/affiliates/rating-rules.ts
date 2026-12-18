/** Regras das notas dos leitores (pode ser usado no cliente). */
export const MIN_RATINGS_TO_SHOW_AVERAGE = 3;

export interface AffiliateRatingSummary {
  count: number;
  average: number | null;
}
