import { routes } from "@/lib/routes";
import { getSiteUrl } from "@/lib/seo/site-url";
import { filterValidPublicSlugs } from "@/lib/seo/slug";
import { getBlogSlugs } from "@/lib/data/repositories/blog.repository";
import { getProtocolSlugs } from "@/lib/data/repositories/protocols.repository";
import { getToolSlugs } from "@/lib/data/repositories/tools.repository";
import { fetchLibraryItemSlugsFromDb } from "@/lib/supabase/services/library-items.public";
import { fetchMarketplaceSlugs } from "@/lib/marketplace/marketplace.service";
import { fetchActiveAffiliateSlugs } from "@/lib/supabase/services/affiliates.public";
import { getContentEngineLibraryCatalog } from "@/lib/content-engine/mappers";
import type { MetadataRoute } from "next";
import { getRecipeSlugs } from "@/lib/data/recipes";

const STATIC_SITEMAP_PATHS = [
  routes.home,
  routes.blog,
  routes.biblioteca,
  routes.marketplace,
  routes.protocolos,
  routes.ferramentas,
  routes.receitas,
  routes.cardapioEconomico,
  routes.recomendados,
  routes.clube,
  routes.assinar,
  routes.lancamento,
  routes.guia30Dias,
  routes.checklistHabitos,
  routes.privacidade,
  routes.termos,
  routes.cookies,
  routes.politicaEditorial,
  routes.anuncie,
] as const;

function url(path: string, lastModified = new Date()): MetadataRoute.Sitemap[number] {
  return {
    url: `${getSiteUrl()}${path}`,
    lastModified,
    changeFrequency: "weekly",
    priority: path === routes.home ? 1 : 0.7,
  };
}

function staticSitemapEntries(): MetadataRoute.Sitemap {
  return STATIC_SITEMAP_PATHS.map((path) => url(path));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries = staticSitemapEntries();

  try {
    const [
      articleSlugs,
      librarySlugs,
      marketplaceSlugs,
      protocolSlugs,
      toolSlugs,
      affiliateSlugs,
    ] = await Promise.all([
      getBlogSlugs().catch(() => [] as string[]),
      fetchLibraryItemSlugsFromDb().catch(() =>
        getContentEngineLibraryCatalog().map((i) => i.slug),
      ),
      fetchMarketplaceSlugs(),
      getProtocolSlugs().catch(() => [] as string[]),
      getToolSlugs().catch(() => [] as string[]),
      fetchActiveAffiliateSlugs().catch(() => [] as string[]),
    ]);

    const validArticles = filterValidPublicSlugs(articleSlugs);
    const validLibrary = filterValidPublicSlugs(librarySlugs);
    const validMarketplace = filterValidPublicSlugs(marketplaceSlugs);
    const validProtocols = filterValidPublicSlugs(protocolSlugs);
    const validTools = filterValidPublicSlugs(toolSlugs);
    const validAffiliates = filterValidPublicSlugs(affiliateSlugs);

    return [
      ...staticEntries,
      ...validArticles.map((slug) => url(routes.artigo(slug))),
      ...validLibrary.map((slug) => url(routes.bibliotecaItem(slug))),
      ...validMarketplace.map((slug) => url(routes.marketplaceItem(slug))),
      ...validProtocols.map((slug) => url(routes.protocolo(slug))),
      ...validTools.map((slug) => url(routes.ferramenta(slug))),
      ...validAffiliates.map((slug) => url(routes.recomendado(slug))),
      ...getRecipeSlugs().map((slug) => url(routes.receita(slug))),
    ];
  } catch (error) {
    console.error("[sitemap] Falha ao gerar URLs dinâmicas — retornando rotas estáticas.", error);
    return staticEntries;
  }
}
