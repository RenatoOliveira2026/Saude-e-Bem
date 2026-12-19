import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import {
  getTrafficDashboard,
  parseTrafficPeriod,
  TRAFFIC_PERIODS,
  TRAFFIC_TRACKING_SINCE,
  type TrafficRank,
} from "@/lib/admin/services/traffic.service";
import { requireAdmin } from "@/lib/admin/session";
import { adminRoutes } from "@/lib/routes";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Acessos — Admin" };
export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ dias?: string }>;
}

function RankCard({
  title,
  subtitle,
  items,
  empty,
}: {
  title: string;
  subtitle?: string;
  items: TrafficRank[];
  empty: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <section className="rounded-2xl border border-border bg-surface p-6 shadow-soft">
      <h2 className="font-heading text-lg font-semibold text-forest">{title}</h2>
      {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{empty}</p>
      ) : (
        <ol className="mt-4 space-y-2">
          {items.map((item) => (
            <li key={item.label} className="relative overflow-hidden rounded-lg bg-off-white px-3 py-2">
              <span
                className="absolute inset-y-0 left-0 bg-sage-muted"
                style={{ width: `${Math.round((item.count / max) * 100)}%` }}
                aria-hidden
              />
              <span className="relative flex items-center justify-between gap-3 text-sm">
                <span className="line-clamp-1 font-medium text-forest">{item.label}</span>
                <span className="shrink-0 font-semibold text-forest">
                  {item.count.toLocaleString("pt-BR")}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default async function AdminAcessosPage({ searchParams }: PageProps) {
  const { email, role } = await requireAdmin();
  const period = parseTrafficPeriod((await searchParams).dias);
  const data = await getTrafficDashboard(period);
  const maxDay = Math.max(1, ...data.days.map((d) => d.visitors));
  const funnelSteps = [
    { label: "Visitantes únicos", value: data.funnel.visitors },
    { label: "Cadastros (e-mail)", value: data.funnel.leads },
    { label: "Checkouts iniciados", value: data.funnel.checkouts },
    { label: "Assinaturas", value: data.funnel.subscriptions },
  ];
  const funnelMax = Math.max(1, ...funnelSteps.map((s) => s.value));

  return (
    <>
      <AdminHeader
        title="Acessos"
        description="Pessoas de verdade no portal: visitas, origem, páginas e o que procuram"
        email={email}
        role={role}
      />
      <main className="flex-1 space-y-8 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2" role="tablist" aria-label="Período">
            {TRAFFIC_PERIODS.map((p) => (
              <Link
                key={p}
                href={`${adminRoutes.acessos}?dias=${p}`}
                className={`rounded-full px-4 py-2 font-heading text-sm font-semibold ${
                  p === period ? "bg-forest text-off-white" : "border border-border bg-surface text-forest"
                }`}
              >
                {p} dias
              </Link>
            ))}
          </div>
          <p className="text-xs text-muted">
            Contagem confiável desde {TRAFFIC_TRACKING_SINCE}. Robôs e acessos sem identificação ficam fora.
          </p>
        </div>

        {!data.available && (
          <div className="rounded-2xl border border-dashed border-border bg-off-white p-6 text-sm text-muted">
            Não foi possível ler os eventos agora. Confira se a migração 013 foi aplicada.
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard label="Visitantes únicos" value={data.visitors} icon="users" />
          <AdminStatCard label="Visitas (sessões)" value={data.sessions} icon="activity" />
          <AdminStatCard label="Páginas vistas" value={data.pageViews} icon="book" accent="forest" />
          <AdminStatCard
            label="Páginas por visita"
            value={data.pagesPerSession.toLocaleString("pt-BR")}
            icon="chart"
            accent="gold"
          />
        </div>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-soft">
          <h2 className="font-heading text-lg font-semibold text-forest">Visitantes por dia</h2>
          <div className="mt-6 flex h-40 items-end gap-1">
            {data.days.map((d) => (
              <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end">
                <div
                  className="rounded-t bg-sage"
                  style={{ height: `${Math.max(d.visitors ? 4 : 0, Math.round((d.visitors / maxDay) * 100))}%` }}
                  title={`${d.label}: ${d.visitors} visitantes, ${d.pageViews} páginas`}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted">
            <span>{data.days[0]?.label}</span>
            <span>Hoje</span>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <RankCard
            title="De onde as pessoas vêm"
            subtitle="Visitas por canal de origem"
            items={data.channels}
            empty="Ainda sem visitas identificadas no período."
          />
          <RankCard
            title="Páginas mais vistas"
            items={data.topPages}
            empty="Ainda sem páginas vistas por pessoas no período."
          />
          <RankCard
            title="O que mais pesquisam"
            subtitle={`${data.totalSearches.toLocaleString("pt-BR")} buscas no blog, protocolos e recomendados`}
            items={data.searches}
            empty="Nenhuma busca registrada no período."
          />
          <RankCard
            title="Buscas sem resultado"
            subtitle="Ideias de conteúdo: as pessoas procuraram e não acharam"
            items={data.searchesWithoutResults}
            empty="Nenhuma busca sem resultado no período."
          />
        </div>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-soft">
          <h2 className="font-heading text-lg font-semibold text-forest">Funil do período</h2>
          <div className="mt-4 space-y-3">
            {funnelSteps.map((step, index) => {
              const prev = index > 0 ? funnelSteps[index - 1].value : 0;
              const rate = index > 0 && prev > 0 ? Math.round((step.value / prev) * 1000) / 10 : null;
              return (
                <div key={step.label}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-forest">{step.label}</span>
                    <span className="text-muted">
                      <strong className="text-forest">{step.value.toLocaleString("pt-BR")}</strong>
                      {rate !== null && ` · ${rate.toLocaleString("pt-BR")}% da etapa anterior`}
                    </span>
                  </div>
                  <div className="mt-1 h-3 rounded-full bg-off-white">
                    <div
                      className="h-3 rounded-full bg-gold"
                      style={{ width: `${Math.round((step.value / funnelMax) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-off-white p-6 text-sm text-muted">
          <h2 className="font-heading text-base font-semibold text-forest">Filtrado do período</h2>
          <ul className="mt-2 space-y-1">
            <li>
              Cliques em produtos: <strong className="text-forest">{data.productClicksVerified.toLocaleString("pt-BR")}</strong> de pessoas
              verificadas, de {data.productClicksTotal.toLocaleString("pt-BR")} registrados.
            </li>
            <li>
              Eventos de robôs identificados: <strong className="text-forest">{data.filtered.bots.toLocaleString("pt-BR")}</strong>.
            </li>
            <li>
              Eventos sem identificação de visitante (anteriores a {TRAFFIC_TRACKING_SINCE} ou robôs disfarçados):{" "}
              <strong className="text-forest">{data.filtered.unidentified.toLocaleString("pt-BR")}</strong>.
            </li>
          </ul>
        </section>
      </main>
    </>
  );
}
