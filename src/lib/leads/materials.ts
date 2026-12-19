/**
 * Materiais gratuitos entregues depois do cadastro (página de obrigado).
 * O arquivo fica em public/materiais/. Só slugs desta lista viram botão de
 * download, então um parâmetro qualquer na URL não aponta para outro arquivo.
 */
export interface LeadMaterial {
  slug: string;
  title: string;
  file: string;
  description: string;
}

const MATERIALS: Record<string, LeadMaterial> = {
  "cardapio-economico": {
    slug: "cardapio-economico",
    title: "Cardápio Econômico de 7 Dias",
    file: "/materiais/cardapio-economico-7-dias.pdf",
    description: "PDF com o cardápio da semana, lista de compras com custos e receitas em vídeo.",
  },
};

export function getLeadMaterial(slug: string | null | undefined): LeadMaterial | null {
  if (!slug) return null;
  return Object.prototype.hasOwnProperty.call(MATERIALS, slug) ? MATERIALS[slug] : null;
}
