/**
 * Identificação anônima de visitas para o painel de acessos.
 *
 * - sb_vid: id aleatório do navegador (1 ano). Não tem nome, e-mail nem dado
 *   pessoal; serve só para contar visitantes únicos.
 * - sb_sid: id da sessão (30 minutos sem navegar encerram a sessão).
 * - sb_ch: canal de origem da sessão (google, whatsapp, instagram…).
 *
 * Os cookies são gravados no navegador (PageViewTracker) e lidos no servidor
 * (trackEvent), então eventos registrados pelo servidor, como leitura de artigo
 * e clique em produto, também ficam ligados à visita.
 */
export const VISITOR_COOKIE = "sb_vid";
export const SESSION_COOKIE = "sb_sid";
export const CHANNEL_COOKIE = "sb_ch";
export const SESSION_MAX_AGE_SECONDS = 30 * 60;
export const VISITOR_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

export type TrafficChannel =
  | "google"
  | "outros-buscadores"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "email"
  | "direto"
  | "outros-sites";

export const TRAFFIC_CHANNEL_LABELS: Record<TrafficChannel, string> = {
  google: "Google",
  "outros-buscadores": "Outros buscadores",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  email: "E-mail",
  direto: "Direto (digitou ou favorito)",
  "outros-sites": "Outros sites",
};

export function isTrafficChannel(value: unknown): value is TrafficChannel {
  return typeof value === "string" && value in TRAFFIC_CHANNEL_LABELS;
}

/** Classifica a origem pela página de onde a pessoa veio e pelos parâmetros utm. */
export function classifyTrafficChannel(input: {
  referrerHost?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
}): TrafficChannel {
  const utm = `${input.utmSource ?? ""} ${input.utmMedium ?? ""}`.toLowerCase();
  if (utm.includes("whatsapp")) return "whatsapp";
  if (utm.includes("instagram")) return "instagram";
  if (utm.includes("facebook") || utm.includes("meta")) return "facebook";
  if (utm.includes("email") || utm.includes("brevo") || utm.includes("newsletter")) return "email";

  const host = (input.referrerHost ?? "").toLowerCase().replace(/^www\./, "");
  if (!host) return utm.trim() ? "outros-sites" : "direto";
  if (host.includes("google.")) return "google";
  if (/(bing\.|yahoo\.|duckduckgo\.|ecosia\.|yandex\.)/.test(host)) return "outros-buscadores";
  if (host.includes("whatsapp") || host === "wa.me") return "whatsapp";
  if (host.includes("instagram")) return "instagram";
  if (host.includes("facebook") || host === "fb.com" || host === "m.me") return "facebook";
  if (/(mail\.|outlook\.|brevo|sendibt|sendinblue)/.test(host)) return "email";
  return "outros-sites";
}

const BOT_PATTERN =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp\/|telegrambot|preview|headless|lighthouse|pagespeed|python-requests|curl\/|wget|axios|node-fetch|go-http|java\/|scrapy|ahrefs|semrush|mj12|petal|bytespider|gptbot|claudebot|ccbot|perplexity|vercel-screenshot|uptime|monitor/i;

/** Robôs, pré-visualizações de link e ferramentas automáticas. Sem user-agent conta como robô. */
export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || userAgent.trim().length < 10) return true;
  return BOT_PATTERN.test(userAgent);
}

/** Aceita só ids no formato gerado pelo navegador (evita lixo no banco). */
export function sanitizeVisitId(value: string | undefined | null): string | undefined {
  if (!value) return undefined;
  return /^[a-zA-Z0-9-]{8,64}$/.test(value) ? value : undefined;
}
