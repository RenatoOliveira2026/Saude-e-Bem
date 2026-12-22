import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { PageCta } from "@/components/pages";
import { RecipeCard, YouTubeEmbed } from "@/components/recipes";
import { JsonLdScript } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import {
  getRecipeBySlug,
  getRecipes,
  getRecipeSlugs,
  recipeImage,
  youtubeWatchUrl,
} from "@/lib/data/recipes";
import { routes } from "@/lib/routes";
import { absoluteUrl } from "@/lib/seo/site-url";
import { breadcrumbJsonLd, webPageJsonLd } from "@/lib/seo/json-ld";
import { buildContentMetadata } from "@/lib/seo/metadata";
import { assertValidPublicSlug } from "@/lib/seo/slug";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getRecipeSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  assertValidPublicSlug(slug);
  const recipe = getRecipeBySlug(slug);
  if (!recipe) notFound();
  return buildContentMetadata({
    title: recipe.youtubeId ? `${recipe.title} (vídeo)` : `${recipe.title}: receita fácil`,
    description: recipe.summary,
    path: routes.receita(slug),
    imageUrl: recipeImage(recipe),
  });
}

export default async function ReceitaPage({ params }: PageProps) {
  const { slug } = await params;
  assertValidPublicSlug(slug);
  const recipe = getRecipeBySlug(slug);
  if (!recipe) notFound();

  const others = getRecipes()
    .filter((r) => r.slug !== slug)
    .sort((a, b) => Number(b.category === recipe.category) - Number(a.category === recipe.category))
    .slice(0, 3);

  return (
    <>
      <JsonLdScript
        data={[
          webPageJsonLd({
            title: recipe.title,
            description: recipe.summary,
            path: routes.receita(slug),
          }),
          ...(recipe.ingredients && recipe.steps
            ? [
                {
                  "@context": "https://schema.org",
                  "@type": "Recipe",
                  name: recipe.title,
                  description: recipe.summary,
                  image: recipe.imageUrl ? [absoluteUrl(recipe.imageUrl)] : undefined,
                  recipeCategory: recipe.category,
                  recipeCuisine: "Brasileira",
                  recipeYield: recipe.yield,
                  totalTime: recipe.totalMinutes ? `PT${recipe.totalMinutes}M` : undefined,
                  recipeIngredient: recipe.ingredients,
                  recipeInstructions: recipe.steps.map((text) => ({ "@type": "HowToStep", text })),
                  author: { "@type": "Organization", name: "Saúde & Bem" },
                },
              ]
            : []),
          breadcrumbJsonLd([
            { name: "Início", path: routes.home },
            { name: "Receitas", path: routes.receitas },
            { name: recipe.title },
          ]),
        ]}
      />
      <Breadcrumbs
        items={[
          { label: "Início", href: routes.home },
          { label: "Receitas", href: routes.receitas },
          { label: recipe.title },
        ]}
      />

      <article className="pb-12">
        <Container size="md">
          <Badge variant="default">{recipe.category}</Badge>
          <h1 className="mt-3 font-heading text-3xl text-balance text-forest md:text-4xl">
            {recipe.title}
          </h1>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-muted">{recipe.summary}</p>

          {recipe.youtubeId ? (
            <div className="mt-8">
              <YouTubeEmbed videoId={recipe.youtubeId} title={recipe.title} />
              <p className="mt-3 text-xs text-muted">
                Vídeo: {recipe.source.name}, canal oficial no YouTube.{" "}
                <a
                  href={youtubeWatchUrl(recipe.youtubeId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-forest underline underline-offset-2"
                >
                  Assistir no YouTube
                </a>
              </p>
            </div>
          ) : (
            recipe.imageUrl && (
              <figure className="mt-8 overflow-hidden rounded-2xl border border-border bg-sage-muted">
                {/* eslint-disable-next-line @next/next/no-img-element -- foto da receita em /public */}
                <img
                  src={recipe.imageUrl}
                  alt={recipe.imageAlt ?? recipe.title}
                  className="aspect-[16/9] w-full object-cover"
                />
              </figure>
            )
          )}

          {recipe.ingredients && recipe.steps && (
            <div className="mt-10 grid gap-8 md:grid-cols-[1fr_1.4fr]">
              <section className="rounded-xl border border-border bg-surface p-6 shadow-card">
                <h2 className="font-heading text-2xl text-forest">Ingredientes</h2>
                {(recipe.yield || recipe.totalMinutes) && (
                  <p className="mt-1 text-sm text-muted">
                    {[recipe.yield, recipe.totalMinutes ? `cerca de ${recipe.totalMinutes} min` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                <ul className="mt-4 space-y-2.5">
                  {recipe.ingredients.map((item) => (
                    <li key={item} className="flex gap-3 leading-relaxed">
                      <span aria-hidden="true" className="mt-1 text-sage">●</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <h2 className="font-heading text-2xl text-forest">Modo de fazer</h2>
                <ol className="mt-4 space-y-4">
                  {recipe.steps.map((step, index) => (
                    <li key={step} className="flex gap-4 leading-relaxed">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest font-heading text-sm font-semibold text-off-white">
                        {index + 1}
                      </span>
                      <span className="pt-1">{step}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-6 text-xs text-muted">
                  Receita adaptada de{" "}
                  <a
                    href={recipe.source.channelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-forest underline underline-offset-2"
                  >
                    {recipe.source.name}
                  </a>
                  .{recipe.imageCredit ? ` ${recipe.imageCredit}.` : ""}
                </p>
              </section>
            </div>
          )}

          <LeadMagnetBox />

          <div className="mt-10 grid gap-8 md:grid-cols-[1.4fr_1fr]">
            <section>
              <h2 className="font-heading text-2xl text-forest">Por que vale a pena</h2>
              <ul className="mt-4 space-y-3">
                {recipe.whyHealthy.map((item) => (
                  <li key={item} className="flex gap-3 leading-relaxed">
                    <span aria-hidden="true" className="mt-1 text-sage">●</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-xl bg-gold-muted/40 p-5">
                <p className="text-sm font-semibold text-forest">Dica Saúde &amp; Bem</p>
                <p className="mt-1 leading-relaxed">{recipe.tip}</p>
              </div>
            </section>

            <aside className="rounded-xl border border-border bg-surface p-6 shadow-card">
              <h2 className="font-heading text-lg text-forest">Continue por aqui</h2>
              <ul className="mt-4 space-y-3">
                {recipe.related.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="font-medium text-forest underline-offset-4 hover:underline"
                    >
                      {link.label} →
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href={routes.receitas}
                    className="font-medium text-forest underline-offset-4 hover:underline"
                  >
                    Todas as receitas →
                  </Link>
                </li>
              </ul>
            </aside>
          </div>

          <p className="mt-10 text-xs text-muted">
            Conteúdo educativo. Quem tem alguma condição de saúde ou restrição alimentar deve seguir a
            orientação do seu médico ou nutricionista.
          </p>
        </Container>
      </article>

      {others.length > 0 && (
        <section className="border-t border-border bg-off-white py-12">
          <Container>
            <h2 className="mb-6 font-heading text-2xl text-forest">Mais receitas</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((r) => (
                <RecipeCard key={r.slug} recipe={r} />
              ))}
            </div>
          </Container>
        </section>
      )}

      <PageCta
        title="Receba receitas e dicas no seu e-mail"
        description="Baixe o guia gratuito com 10 hábitos para melhorar sua saúde em 30 dias."
        primaryLabel="Quero o guia grátis"
        primaryHref={routes.guia30Dias}
        secondaryLabel="Ver protocolos"
        secondaryHref={routes.protocolos}
        background="forest"
      />
    </>
  );
}

/** Convite para o material gratuito: é aqui que a receita vira cadastro. */
function LeadMagnetBox() {
  return (
    <section className="mt-10 flex flex-col gap-4 rounded-2xl border border-gold/40 bg-gold-muted/40 p-6 md:flex-row md:items-center md:justify-between">
      <div>
        <p className="font-heading text-lg font-semibold text-forest">
          Grátis: Cardápio Econômico de 7 dias
        </p>
        <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
          Café, almoço, lanche e jantar com comida de verdade por cerca de R$ 11 por dia, com lista de
          compras e receitas. Deixe seu e-mail e baixe o PDF na hora.
        </p>
      </div>
      <Button href={routes.cardapioEconomico} size="lg" className="shrink-0">
        Quero o cardápio grátis
      </Button>
    </section>
  );
}
