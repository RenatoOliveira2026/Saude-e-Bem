import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { PageCta } from "@/components/pages";
import { RecipeCard, YouTubeEmbed } from "@/components/recipes";
import { JsonLdScript } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import {
  getRecipeBySlug,
  getRecipes,
  getRecipeSlugs,
  youtubeThumbnail,
  youtubeWatchUrl,
} from "@/lib/data/recipes";
import { routes } from "@/lib/routes";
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
    title: `${recipe.title} (vídeo)`,
    description: recipe.summary,
    path: routes.receita(slug),
    imageUrl: youtubeThumbnail(recipe.youtubeId),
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
