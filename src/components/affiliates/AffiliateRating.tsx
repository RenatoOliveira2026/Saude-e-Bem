"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { rateAffiliateAction } from "@/lib/affiliates/actions/rate.actions";
import {
  MIN_RATINGS_TO_SHOW_AVERAGE,
  type AffiliateRatingSummary,
} from "@/lib/affiliates/rating-rules";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";

interface AffiliateRatingProps {
  affiliateId: string;
  pagePath: string;
  initialSummary: AffiliateRatingSummary;
  initialMyRating: number | null;
  isLoggedIn: boolean;
}

function Star({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("h-7 w-7", className)}>
      <path
        d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
        className={filled ? "fill-gold stroke-gold" : "fill-transparent stroke-border-strong"}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function summaryText(summary: AffiliateRatingSummary): string {
  if (summary.count === 0) return "Ainda sem avaliações dos leitores";
  if (summary.count < MIN_RATINGS_TO_SHOW_AVERAGE || summary.average == null) {
    return summary.count === 1 ? "1 avaliação de leitor" : `${summary.count} avaliações de leitores`;
  }
  return `${summary.average.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} de 5 · ${summary.count} avaliações de leitores`;
}

/** Estrelas de 1 a 5 para o leitor avaliar um produto recomendado. */
export function AffiliateRating({
  affiliateId,
  pagePath,
  initialSummary,
  initialMyRating,
  isLoggedIn,
}: AffiliateRatingProps) {
  const [summary, setSummary] = useState(initialSummary);
  const [myRating, setMyRating] = useState(initialMyRating);
  const [hover, setHover] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const shown = hover ?? myRating ?? 0;

  function rate(value: number) {
    setMessage(null);
    startTransition(async () => {
      const result = await rateAffiliateAction(affiliateId, value, pagePath);
      if (result.ok) {
        setMyRating(result.rating);
        setSummary(result.summary);
        setMessage("Obrigado! Sua avaliação foi registrada.");
      } else {
        setMessage(result.message);
      }
    });
  }

  return (
    <div className="mt-6 rounded-2xl border border-border bg-surface p-5">
      <p className="text-sm font-semibold text-forest">Avaliação dos leitores</p>
      <p className="mt-1 text-sm text-muted">{summaryText(summary)}</p>

      {isLoggedIn ? (
        <>
          <p className="mt-4 text-sm">{myRating ? "Sua nota (toque para mudar):" : "Já usou? Dê sua nota:"}</p>
          <div
            className="mt-2 flex gap-1"
            role="radiogroup"
            aria-label="Sua nota de 1 a 5 estrelas"
            onMouseLeave={() => setHover(null)}
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={myRating === value}
                aria-label={`${value} ${value === 1 ? "estrela" : "estrelas"}`}
                disabled={pending}
                onMouseEnter={() => setHover(value)}
                onFocus={() => setHover(value)}
                onBlur={() => setHover(null)}
                onClick={() => rate(value)}
                className="rounded-md p-0.5 transition-transform hover:scale-110 disabled:opacity-60"
              >
                <Star filled={value <= shown} />
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="mt-4 text-sm">
          <Link
            href={`${routes.entrar}?redirect=${encodeURIComponent(pagePath)}`}
            className="font-semibold text-forest underline underline-offset-2"
          >
            Entre na sua conta
          </Link>{" "}
          para avaliar este produto.
        </p>
      )}

      {message && (
        <p className="mt-3 text-sm text-forest" role="status">
          {message}
        </p>
      )}
      <p className="mt-3 text-xs text-muted">
        Notas dadas por leitores cadastrados do Saúde &amp; Bem. Uma por pessoa.
      </p>
    </div>
  );
}
