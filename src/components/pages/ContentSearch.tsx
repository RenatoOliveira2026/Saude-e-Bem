"use client";

import { trackAnalyticsFromClientAction } from "@/lib/analytics/actions";
import { cn } from "@/lib/cn";
import { useEffect, useRef } from "react";

interface ContentSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  /**
   * Onde a busca acontece (blog, protocolos, recomendados). Quando informado,
   * o termo buscado e o número de resultados vão para o painel de acessos.
   */
  trackContext?: string;
  /** Quantos itens a busca encontrou (para achar buscas sem resultado). */
  resultsCount?: number;
}

const SEARCH_TRACK_DELAY_MS = 1500;
const MIN_TERM_LENGTH = 3;

export function ContentSearch({
  value,
  onChange,
  placeholder = "Buscar por palavra-chave…",
  className,
  trackContext,
  resultsCount,
}: ContentSearchProps) {
  const resultsRef = useRef(resultsCount);
  const lastTracked = useRef("");

  useEffect(() => {
    resultsRef.current = resultsCount;
  }, [resultsCount]);

  // Registra a busca quando a pessoa para de digitar (não a cada letra).
  useEffect(() => {
    if (!trackContext) return;
    const term = value.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 80);
    if (term.length < MIN_TERM_LENGTH || term === lastTracked.current) return;

    const timer = window.setTimeout(() => {
      lastTracked.current = term;
      void trackAnalyticsFromClientAction({
        eventType: "site_search",
        sourcePage: window.location.pathname,
        sourceType: trackContext,
        metadata: {
          q: term,
          ...(typeof resultsRef.current === "number"
            ? { results: String(resultsRef.current) }
            : {}),
        },
      });
    }, SEARCH_TRACK_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [value, trackContext]);

  return (
    <div className={cn("max-w-xl", className)}>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-full border border-border bg-surface px-4 py-2.5 font-heading text-sm text-forest placeholder:text-muted-light focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/20"
        aria-label="Buscar conteúdo"
      />
    </div>
  );
}
