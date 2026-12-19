"use client";

import { Button } from "@/components/ui/Button";
import {
  CONSENT_OPEN_EVENT,
  readConsent,
  saveConsent,
  type ConsentChoice,
} from "@/lib/analytics/consent";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import Link from "next/link";
import { useEffect, useState } from "react";

/** Aviso de cookies (LGPD): aparece até a pessoa escolher; reabre pelo rodapé. */
export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Aparece logo depois da página pintar, sem atrapalhar o primeiro carregamento.
    const timer = window.setTimeout(() => {
      if (!readConsent()) setVisible(true);
    }, 600);
    const open = () => setVisible(true);
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(CONSENT_OPEN_EVENT, open);
    };
  }, []);

  if (!visible) return null;

  const choose = (choice: ConsentChoice) => {
    saveConsent(choice);
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      className={cn(
        "fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-2xl md:bottom-5",
        "rounded-xl border border-border bg-off-white p-4 shadow-elevated md:p-5",
      )}
    >
      <p className="font-heading text-sm font-semibold text-forest">Sua privacidade</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Usamos cookies essenciais para o site funcionar e uma contagem anônima de visitas
        para melhorar o conteúdo. Com sua permissão, também usamos Google Analytics,
        anúncios do Google e o Pixel da Meta.{" "}
        <Link href={routes.cookies} className="font-semibold text-forest underline underline-offset-2">
          Saiba mais
        </Link>
      </p>
      <div className="mt-3 flex gap-2">
        <Button size="sm" className="flex-1 sm:flex-none" onClick={() => choose("all")}>
          Aceitar todos
        </Button>
        <Button size="sm" variant="outline" className="flex-1 sm:flex-none" onClick={() => choose("essential")}>
          Só essenciais
        </Button>
      </div>
    </div>
  );
}

/** Link do rodapé que reabre o aviso. */
export function CookiePreferencesLink({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}
    >
      Preferências de cookies
    </button>
  );
}
