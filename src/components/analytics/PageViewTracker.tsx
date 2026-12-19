"use client";

import { trackAnalyticsFromClientAction } from "@/lib/analytics/actions";
import { hasMeasurementOptOut } from "@/lib/analytics/consent";
import { sendGa4PageView } from "@/lib/analytics/gtag";
import {
  CHANNEL_COOKIE,
  classifyTrafficChannel,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  VISITOR_COOKIE,
  VISITOR_MAX_AGE_SECONDS,
} from "@/lib/analytics/visitor";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string, maxAge: number) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Garante a visita anônima (visitante, sessão e canal de origem) antes de
 * registrar a página. A sessão se renova a cada página e expira após 30 min.
 */
function ensureVisit(): void {
  if (hasMeasurementOptOut()) return;
  try {
    if (!readCookie(VISITOR_COOKIE)) {
      writeCookie(VISITOR_COOKIE, newId(), VISITOR_MAX_AGE_SECONDS);
    }

    let sessionId = readCookie(SESSION_COOKIE);
    let channel = readCookie(CHANNEL_COOKIE);
    if (!sessionId) {
      sessionId = newId();
      const params = new URLSearchParams(window.location.search);
      let referrerHost: string | null = null;
      try {
        const ref = document.referrer ? new URL(document.referrer) : null;
        referrerHost = ref && ref.host !== window.location.host ? ref.host : null;
      } catch {
        referrerHost = null;
      }
      channel = classifyTrafficChannel({
        referrerHost,
        utmSource: params.get("utm_source"),
        utmMedium: params.get("utm_medium"),
      });
    }
    writeCookie(SESSION_COOKIE, sessionId, SESSION_MAX_AGE_SECONDS);
    if (channel) writeCookie(CHANNEL_COOKIE, channel, SESSION_MAX_AGE_SECONDS);
  } catch {
    // cookies bloqueados: a página ainda é registrada, sem visita
  }
}

/** Registra page_view por navegação (Supabase + GA4) */
export function PageViewTracker() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);
  const isFirstView = useRef(true);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;

    ensureVisit();
    sendGa4PageView(pathname);

    // O Pixel da Meta já conta a primeira página ao carregar; aqui contamos as seguintes.
    if (isFirstView.current) {
      isFirstView.current = false;
    } else {
      const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
      fbq?.("track", "PageView");
    }

    void trackAnalyticsFromClientAction({
      eventType: "page_view",
      sourcePage: pathname,
      sourceType: "navigation",
    });
  }, [pathname]);

  return null;
}
