import { CrossLinks, PageCta } from "@/components/pages";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/layout/PageHero";
import { RecipesListing } from "@/components/recipes";
import { JsonLdScript } from "@/components/seo/JsonLd";
import { getRecipes, PANELINHA, RECIPE_CATEGORIES } from "@/lib/data/recipes";
import { routes } from "@/lib/routes";
import { breadcrumbJsonLd, webPageJsonLd } from "@/lib/seo/json-ld";
import { buildContentMetadata } from "@/lib/seo/metadata";

const TITLE = "Receitas saudáveis em vídeo";
const DESCRIPTION =
  "Aprenda o básico da comida de verdade com vídeos curtos: feijão, legumes, sopas, ovos e aproveitamento de sobras, com dicas de saúde para cada receita.";

export const metadata = buildContentMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: routes.receitas,
});

export default function ReceitasPage() {
  const recipes = getRecipes();

  return (
    <>
      <JsonLdScript
        data={[
          webPageJsonLd({ title: TITLE, description: DESCRIPTION, path: routes.receitas }),
          breadcrumbJsonLd([
            { name: "Início", path: routes.home },
            { name: "Receitas", path: routes.receitas },
          ]),
        ]}
      />
      <PageHero
        badge="Comida de verdade"
        title={TITLE}
        description={DESCRIPTION}
      />
      <Container className="pt-8">
        <Link
          href={routes.cardapioEconomico}
          className="flex flex-col items-start gap-3 rounded-2xl border border-gold/40 bg-gold-muted/40 p-5 transition hover:bg-gold-muted sm:flex-row sm:items-center sm:justify-between"
        >
          <span>
            <span className="block font-heading text-lg font-semibold text-forest">
              Grátis: Cardápio Econômico de 7 Dias
            </span>
            <span className="text-sm text-muted">
              Cardápio da semana com estas receitas, lista de compras e cerca de R$ 11 por dia.
            </span>
          </span>
          <span className="inline-flex h-10 shrink-0 items-center rounded-full bg-gold px-5 font-heading text-sm font-semibold text-white">
            Baixar o PDF
          </span>
        </Link>
      </Container>
      <RecipesListing recipes={recipes} categories={RECIPE_CATEGORIES} />
      <p className="mx-auto max-w-3xl px-4 pb-10 text-center text-xs text-muted">
        Vídeos do canal oficial{" "}
        <a
          href={PANELINHA.channelUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-forest"
        >
          {PANELINHA.name}
        </a>{" "}
        no YouTube, exibidos pelo player do próprio YouTube. Os textos e dicas são do Saúde &amp; Bem.
      </p>
      <PageCta
        title="Coloque as receitas em prática"
        description="Os protocolos do Saúde & Bem organizam a alimentação semana a semana, com lembretes no celular."
        primaryLabel="Ver protocolos"
        primaryHref={routes.protocolos}
        secondaryLabel="Conhecer o Clube"
        secondaryHref={routes.clube}
        background="sage"
      />
      <CrossLinks />
    </>
  );
}
