/**
 * Consentimento de cookies (LGPD).
 *
 * - Sem escolha ainda: Google (GA4, GTM, AdSense) roda em Consent Mode com
 *   armazenamento negado (sem cookies de anúncio/medição do Google) e o Pixel da
 *   Meta fica revogado. A medição anônima própria (sb_vid/sb_sid/sb_ch, sem dado
 *   pessoal e sem compartilhar com terceiros) segue por legítimo interesse.
 * - "all": libera Google e Meta.
 * - "essential": mantém terceiros negados e desliga a medição própria.
 */
export const CONSENT_COOKIE = "sb_consent";
export const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 6 meses
export const CONSENT_EVENT = "sb:consent-change";
export const CONSENT_OPEN_EVENT = "sb:consent-open";

export type ConsentChoice = "all" | "essential";

export function parseConsent(value: string | null | undefined): ConsentChoice | null {
  return value === "all" || value === "essential" ? value : null;
}

/**
 * Roda no <head>, antes de qualquer script do Google: define o padrão do
 * Consent Mode v2 a partir do cookie salvo (negado se não houver escolha).
 */
export const CONSENT_DEFAULT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )${CONSENT_COOKIE}=([^;]*)/);var g=m&&m[1]==="all"?"granted":"denied";window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){dataLayer.push(arguments)};gtag("consent","default",{ad_storage:g,ad_user_data:g,ad_personalization:g,analytics_storage:g,functionality_storage:"granted",security_storage:"granted",wait_for_update:500});if(g==="denied"){gtag("set","ads_data_redaction",true)}}catch(e){}})();`;

type ConsentWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
};

export function readConsent(): ConsentChoice | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]*)`));
  return parseConsent(match ? decodeURIComponent(match[1]) : null);
}

export function hasMeasurementOptOut(): boolean {
  return readConsent() === "essential";
}

/** Grava a escolha, aplica no Google/Meta e avisa os componentes. */
export function saveConsent(choice: ConsentChoice): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${choice}; Max-Age=${CONSENT_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;

  const w = window as ConsentWindow;
  const state = choice === "all" ? "granted" : "denied";
  try {
    w.gtag?.("consent", "update", {
      ad_storage: state,
      ad_user_data: state,
      ad_personalization: state,
      analytics_storage: state,
    });
    w.fbq?.("consent", choice === "all" ? "grant" : "revoke");
  } catch {
    // scripts de terceiros indisponíveis: a escolha fica salva no cookie
  }

  if (choice === "essential") clearOwnMeasurementCookies();
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: choice }));
}

function clearOwnMeasurementCookies() {
  for (const name of ["sb_vid", "sb_sid", "sb_ch"]) {
    document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
  }
}

/** Reabre o aviso (link "Preferências de cookies" no rodapé). */
export function openConsentBanner(): void {
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}
