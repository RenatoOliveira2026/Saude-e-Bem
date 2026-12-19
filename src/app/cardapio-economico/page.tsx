import { LeadCaptureForm } from "@/components/leads/LeadCaptureForm";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { Icon } from "@/components/icons";
import { CARDAPIO_ECONOMICO, formatBRL } from "@/lib/data/cardapio-economico";
import { routes } from "@/lib/routes";
import { buildContentMetadata } from "@/lib/seo/metadata";
import Link from "next/link";

export const metadata = buildContentMetadata({
  title: "Cardápio Econômico de 7 Dias grátis — comer bem com cerca de R$ 11 por dia",
  description:
    "Baixe grátis um cardápio saudável e barato para a semana: café, almoço, lanche e jantar, lista de compras com custos e receitas em vídeo.",
  path: routes.cardapioEconomico,
});

const DESTAQUES = [
  "Café da manhã, almoço, lanche e jantar para os 7 dias",
  "Lista de compras com a quantidade e o custo de cada item",
  "Receitas em vídeo para cada preparo da semana",
  "10 dicas para economizar sem perder saúde",
];

const PERGUNTAS = [
  {
    q: "Dá mesmo para comer bem com R$ 11 por dia?",
    a: "Sim, com comida de verdade: arroz, feijão, ovos, frango, legumes da época e frutas. O cálculo usa preços de supermercado de São Paulo de novembro e dezembro de 2026 e considera só a quantidade usada de cada alimento. Em outras cidades o valor pode mudar.",
  },
  {
    q: "Para quantas pessoas é o cardápio?",
    a: "As quantidades são para 1 adulto. Para uma família de 4 pessoas, a conta fica perto de R$ 310 por semana.",
  },
  {
    q: "Serve para quem tem diabetes ou pressão alta?",
    a: "O cardápio é educativo e segue o Guia Alimentar para a População Brasileira. Quem tem diabetes, hipertensão, doença renal ou é gestante deve adaptá-lo com nutricionista ou médico.",
  },
  {
    q: "Vou receber spam?",
    a: "Não. Você recebe o PDF na hora e, depois, alguns e-mails com receitas e dicas. Dá para cancelar a inscrição com um clique em qualquer e-mail.",
  },
];

export default function CardapioEconomicoPage() {
  const c = CARDAPIO_ECONOMICO;
  return (
    <>
      <section className="border-b border-border bg-gradient-to-br from-sage-muted via-off-white to-gold-muted/20 py-14 md:py-20">
        <Container size="md">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            <div>
              <Badge variant="gold" className="mb-4">
                Material gratuito
              </Badge>
              <h1 className="font-heading text-3xl leading-snug text-forest text-balance md:text-4xl">
                Cardápio Econômico de 7 Dias
              </h1>
              <p className="mt-5 text-muted leading-relaxed text-pretty">
                Comida de verdade, gostosa e saudável, com cerca de{" "}
                <strong className="text-forest">{formatBRL(c.custoDia)} por dia</strong> por
                pessoa. Feito para quem quer cuidar da saúde sem estourar o orçamento.
              </p>
              <ul className="mt-8 space-y-3">
                {DESTAQUES.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-forest">
                    <Icon name="checklist" size={18} className="mt-0.5 shrink-0 text-sage" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-soft">
              <p className="font-heading text-xs uppercase tracking-[0.2em] text-sage">
                Download imediato
              </p>
              <h2 className="mt-3 font-heading text-xl font-semibold text-forest text-balance">
                Receba o cardápio em PDF
              </h2>
              <p className="mt-2 text-sm text-muted">
                Deixe seu nome e e-mail e baixe o PDF na próxima tela.
              </p>
              <div className="mt-6">
                <LeadCaptureForm
                  source="cardapio-economico"
                  variant="light"
                  submitLabel="Baixar grátis"
                  defaultInterest="bem-estar-geral"
                  hideInterestSelect
                  showWhatsAppFields={false}
                  contentType="lead_magnet"
                  contentSlug="cardapio-economico"
                  contentTitle="Cardápio Econômico de 7 Dias"
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      <Section background="white">
        <Container size="md">
          <h2 className="font-heading text-2xl text-forest">O que você vai comer na semana</h2>
          <p className="mt-2 text-sm text-muted">
            Almoço e jantar de cada dia, com o custo por pessoa. O PDF traz também o café da
            manhã, o lanche e a lista de compras.
          </p>
          <ul className="mt-6 space-y-3 sm:hidden">
            {c.dias.map((d) => (
              <li key={d.dia} className="rounded-xl border border-border bg-surface p-4 shadow-soft">
                <div className="flex items-center justify-between">
                  <span className="font-heading font-semibold text-forest">{d.dia}</span>
                  <span className="font-semibold text-forest">{formatBRL(d.custo)}</span>
                </div>
                <p className="mt-2 text-sm text-muted">
                  <strong className="text-forest">Almoço:</strong> {d.almoco}
                </p>
                <p className="mt-1 text-sm text-muted">
                  <strong className="text-forest">Jantar:</strong> {d.jantar}
                </p>
              </li>
            ))}
            <li className="rounded-xl bg-sage-muted p-4 font-heading font-semibold text-forest">
              Total da semana (1 pessoa): {formatBRL(c.custoSemana)}
            </li>
          </ul>
          <div className="mt-6 hidden overflow-x-auto rounded-xl border border-border sm:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-forest text-off-white">
                <tr>
                  <th className="px-4 py-3 font-heading">Dia</th>
                  <th className="px-4 py-3 font-heading">Almoço</th>
                  <th className="px-4 py-3 font-heading">Jantar</th>
                  <th className="px-4 py-3 text-right font-heading">Custo</th>
                </tr>
              </thead>
              <tbody>
                {c.dias.map((d) => (
                  <tr key={d.dia} className="border-t border-border even:bg-sage-muted/40">
                    <td className="px-4 py-3 font-heading font-semibold text-forest">{d.dia}</td>
                    <td className="px-4 py-3 text-muted">{d.almoco}</td>
                    <td className="px-4 py-3 text-muted">{d.jantar}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-forest">
                      {formatBRL(d.custo)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border bg-sage-muted font-heading font-semibold text-forest">
                  <td className="px-4 py-3" colSpan={3}>
                    Total da semana (1 pessoa)
                  </td>
                  <td className="px-4 py-3 text-right">{formatBRL(c.custoSemana)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-light">
            Preços de referência: {c.precosReferencia}. Os valores mudam de cidade para cidade.
            As receitas estão em{" "}
            <Link href={routes.receitas} className="text-forest underline-offset-2 hover:underline">
              Receitas
            </Link>
            .
          </p>
        </Container>
      </Section>

      <Section background="default">
        <Container size="md">
          <h2 className="font-heading text-2xl text-forest">Perguntas frequentes</h2>
          <div className="mt-6 space-y-4">
            {PERGUNTAS.map((item) => (
              <details
                key={item.q}
                className="rounded-xl border border-border bg-surface p-5 shadow-soft"
              >
                <summary className="cursor-pointer font-heading font-semibold text-forest">
                  {item.q}
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </Section>
    </>
  );
}
