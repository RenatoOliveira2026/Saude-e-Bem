import { createClient } from "@/lib/supabase/server";
import {
  isTrafficChannel,
  TRAFFIC_CHANNEL_LABELS,
  type TrafficChannel,
} from "@/lib/analytics/visitor";

/**
 * Painel de acessos (/admin/acessos).
 *
 * Regra de "pessoa de verdade": page_view registrado pelo navegador (o
 * JavaScript rodou) com visitante anônimo (cookie sb_vid) e sem marca de robô.
 * Robôs que se disfarçam de navegador quase nunca rodam JavaScript, então
 * ficam de fora. Eventos antigos (antes de 19/12/2026) não têm visitante e
 * aparecem só na contagem de "sem identificação".
 */
export const TRAFFIC_PERIODS = [7, 30, 90] as const;
export type TrafficPeriod = (typeof TRAFFIC_PERIODS)[number];
export const TRAFFIC_TRACKING_SINCE = "19/12/2026";

const PAGE_SIZE = 1000;
const MAX_PAGES = 30;
const TIME_ZONE = "America/Sao_Paulo";

interface EventRow {
  event_type: string;
  source_page: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface TrafficDay {
  date: string; // AAAA-MM-DD (horário de Brasília)
  label: string; // DD/MM
  visitors: number;
  pageViews: number;
}

export interface TrafficRank {
  label: string;
  count: number;
  detail?: string;
}

export interface TrafficDashboard {
  period: TrafficPeriod;
  available: boolean;
  visitors: number;
  sessions: number;
  pageViews: number;
  pagesPerSession: number;
  days: TrafficDay[];
  channels: TrafficRank[];
  topPages: TrafficRank[];
  searches: TrafficRank[];
  searchesWithoutResults: TrafficRank[];
  totalSearches: number;
  productClicksVerified: number;
  productClicksTotal: number;
  filtered: { bots: number; unidentified: number };
  funnel: { visitors: number; leads: number; checkouts: number; subscriptions: number };
}

export function parseTrafficPeriod(value: string | undefined): TrafficPeriod {
  const n = Number(value);
  return (TRAFFIC_PERIODS as readonly number[]).includes(n) ? (n as TrafficPeriod) : 30;
}

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toDay(iso: string): string {
  return dayFormatter.format(new Date(iso));
}

function str(meta: Record<string, unknown> | null, key: string): string | undefined {
  const value = meta?.[key];
  return typeof value === "string" && value ? value : undefined;
}

function isBot(meta: Record<string, unknown> | null): boolean {
  return meta?.bot === true;
}

function rank(map: Map<string, number>, limit: number, labels?: (key: string) => string): TrafficRank[] {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => ({ label: labels ? labels(key) : key, count }));
}

function bump(map: Map<string, number>, key: string, by = 1) {
  map.set(key, (map.get(key) ?? 0) + by);
}

async function fetchEvents(sinceIso: string): Promise<EventRow[] | null> {
  const supabase = await createClient();
  const rows: EventRow[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE_SIZE;
    const { data, error } = await supabase
      .from("analytics_events")
      .select("event_type, source_page, metadata, created_at")
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
    if (error) return page === 0 ? null : rows;
    rows.push(...((data ?? []) as EventRow[]));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return rows;
}

async function countSince(table: "newsletter_leads" | "payments" | "subscriptions", sinceIso: string) {
  const supabase = await createClient();
  const { count } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .gte("created_at", sinceIso);
  return count ?? 0;
}

export async function getTrafficDashboard(period: TrafficPeriod): Promise<TrafficDashboard> {
  const since = new Date(Date.now() - period * 24 * 60 * 60 * 1000);
  const sinceIso = since.toISOString();
  const events = await fetchEvents(sinceIso);

  // Dias do período, do mais antigo ao mais recente (para o gráfico).
  const dayKeys: string[] = [];
  for (let i = period - 1; i >= 0; i--) {
    dayKeys.push(toDay(new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString()));
  }
  const dayVisitors = new Map<string, Set<string>>(dayKeys.map((d) => [d, new Set()]));
  const dayViews = new Map<string, number>(dayKeys.map((d) => [d, 0]));

  const visitors = new Set<string>();
  const sessions = new Set<string>();
  const sessionChannel = new Map<string, TrafficChannel>();
  const pages = new Map<string, number>();
  const searches = new Map<string, number>();
  const searchesNoResult = new Map<string, number>();
  let pageViews = 0;
  let totalSearches = 0;
  let productClicksVerified = 0;
  let productClicksTotal = 0;
  let bots = 0;
  let unidentified = 0;

  for (const e of events ?? []) {
    const meta = e.metadata;
    const visitorId = str(meta, "visitorId");
    const bot = isBot(meta);
    if (bot) bots++;
    else if (!visitorId && e.event_type !== "lead_submitted") unidentified++;

    if (e.event_type === "affiliate_click") {
      productClicksTotal++;
      if (visitorId && !bot) productClicksVerified++;
      continue;
    }

    if (e.event_type === "site_search") {
      if (bot) continue;
      const q = str(meta, "q");
      if (!q) continue;
      totalSearches++;
      bump(searches, q);
      if (str(meta, "results") === "0") bump(searchesNoResult, q);
      continue;
    }

    if (e.event_type !== "page_view" || bot || !visitorId) continue;

    pageViews++;
    visitors.add(visitorId);
    const sessionId = str(meta, "sessionId");
    if (sessionId) {
      sessions.add(sessionId);
      const channel = str(meta, "channel");
      // Eventos vêm do mais recente ao mais antigo: o último gravado é o 1º da sessão.
      if (isTrafficChannel(channel)) sessionChannel.set(sessionId, channel);
    }
    bump(pages, e.source_page || "/");
    const day = toDay(e.created_at);
    dayVisitors.get(day)?.add(visitorId);
    if (dayViews.has(day)) dayViews.set(day, (dayViews.get(day) ?? 0) + 1);
  }

  const channels = new Map<string, number>();
  for (const channel of sessionChannel.values()) bump(channels, channel);

  const [leads, checkouts, subscriptions] = await Promise.all([
    countSince("newsletter_leads", sinceIso),
    countSince("payments", sinceIso),
    countSince("subscriptions", sinceIso),
  ]);

  return {
    period,
    available: events !== null,
    visitors: visitors.size,
    sessions: sessions.size,
    pageViews,
    pagesPerSession: sessions.size ? Math.round((pageViews / sessions.size) * 10) / 10 : 0,
    days: dayKeys.map((date) => ({
      date,
      label: `${date.slice(8, 10)}/${date.slice(5, 7)}`,
      visitors: dayVisitors.get(date)?.size ?? 0,
      pageViews: dayViews.get(date) ?? 0,
    })),
    channels: rank(channels, 8, (key) => TRAFFIC_CHANNEL_LABELS[key as TrafficChannel] ?? key),
    topPages: rank(pages, 10),
    searches: rank(searches, 15),
    searchesWithoutResults: rank(searchesNoResult, 15),
    totalSearches,
    productClicksVerified,
    productClicksTotal,
    filtered: { bots, unidentified },
    funnel: { visitors: visitors.size, leads, checkouts, subscriptions },
  };
}
