/**
 * Receitas da seção /receitas: em vídeo (Panelinha) ou escritas (com foto
 * própria e crédito da fonte da receita).
 *
 * Os vídeos são do canal oficial do Panelinha (Rita Lobo) no YouTube e são
 * apenas INCORPORADOS (player do YouTube, sem baixar nem republicar o vídeo):
 * a visualização conta para o canal de origem e o crédito aparece em cada
 * página. Os textos são nossos e não reproduzem a receita do vídeo.
 *
 * Para incluir uma receita: confira se o vídeo permite incorporação (no
 * YouTube, "Compartilhar" > "Incorporar"), copie o ID da URL
 * (youtube.com/watch?v=ID) e escreva um resumo próprio.
 */

export interface RecipeSource {
  name: string;
  channelUrl: string;
  /** "video" (canal do YouTube) ou "receita" (publicação de onde veio a receita). */
  kind?: "video" | "receita";
}

export type RecipeCategory =
  | "Leguminosas"
  | "Legumes e verduras"
  | "Sopas"
  | "Proteínas"
  | "Aproveitamento"
  | "Lanches";

export interface RecipeLink {
  label: string;
  href: string;
}

export interface Recipe {
  slug: string;
  title: string;
  /** Receitas em vídeo. Receitas escritas usam imageUrl, ingredients e steps. */
  youtubeId?: string;
  /** Foto da receita escrita (arquivo em /public ou URL). */
  imageUrl?: string;
  imageAlt?: string;
  imageCredit?: string;
  ingredients?: string[];
  steps?: string[];
  /** Ex.: "cerca de 12 bolinhos". */
  yield?: string;
  /** Tempo total em minutos (para o card e o JSON-LD). */
  totalMinutes?: number;
  category: RecipeCategory;
  /** Uma frase para cards e SEO. */
  summary: string;
  /** Por que entra numa alimentação saudável (texto próprio). */
  whyHealthy: string[];
  /** Dica prática curta. */
  tip: string;
  related: RecipeLink[];
  source: RecipeSource;
}

export const PANELINHA: RecipeSource = {
  name: "Panelinha (Rita Lobo)",
  channelUrl: "https://www.youtube.com/user/sitepanelinha",
};

export const RECIPE_CATEGORIES: RecipeCategory[] = [
  "Leguminosas",
  "Legumes e verduras",
  "Sopas",
  "Proteínas",
  "Aproveitamento",
  "Lanches",
];

export const EMBRAPA_HORTALICAS: RecipeSource = {
  name: "Embrapa Hortaliças (Milza Moreira Lana), folheto “Hortaliça não é só salada: bolo”",
  channelUrl: "https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/1126852",
  kind: "receita",
};

export const recipes: Recipe[] = [
  {
    slug: "como-cozinhar-feijao",
    title: "Como cozinhar feijão",
    youtubeId: "goF2OYcKDgA",
    category: "Leguminosas",
    summary:
      "O passo a passo para preparar feijão em casa, a base do prato-feito brasileiro.",
    whyHealthy: [
      "Feijão é fonte de fibras, proteína vegetal e ferro.",
      "Arroz com feijão forma uma combinação completa de proteínas e é a base da alimentação recomendada pelo Guia Alimentar para a População Brasileira.",
      "As fibras ajudam o intestino a funcionar e dão saciedade por mais tempo.",
    ],
    tip: "Cozinhe uma quantidade maior e congele em porções: o feijão da semana fica pronto.",
    related: [
      { label: "Protocolo Saúde Intestinal", href: "/protocolos/saude-intestinal" },
      { label: "Como congelar feijão", href: "/receitas/como-congelar-feijao" },
    ],
    source: PANELINHA,
  },
  {
    slug: "como-temperar-feijao",
    title: "Como temperar feijão",
    youtubeId: "BvhXhlL6KPE",
    category: "Leguminosas",
    summary:
      "Como dar sabor ao feijão com temperos naturais, sem depender de caldos prontos.",
    whyHealthy: [
      "Temperar com alho, cebola e ervas reduz a necessidade de sal e de caldos industrializados, que costumam ter muito sódio.",
      "Menos sódio ajuda a manter a pressão arterial sob controle.",
    ],
    tip: "Troque o tablete de caldo por cebola, alho e uma folha de louro.",
    related: [
      { label: "Pressão arterial: prevenção no dia a dia", href: "/blog/pressao-arterial-prevencao" },
      { label: "Como cozinhar feijão", href: "/receitas/como-cozinhar-feijao" },
    ],
    source: PANELINHA,
  },
  {
    slug: "como-congelar-feijao",
    title: "Como congelar feijão",
    youtubeId: "JO0dIbtI2to",
    category: "Aproveitamento",
    summary:
      "Como congelar feijão em porções para ter comida de verdade pronta durante a semana.",
    whyHealthy: [
      "Ter feijão pronto no congelador facilita trocar ultraprocessados por comida feita em casa nos dias corridos.",
      "Planejar a semana é um dos hábitos que mais ajudam a manter uma alimentação equilibrada.",
    ],
    tip: "Congele em potes do tamanho de uma refeição e anote a data na tampa.",
    related: [
      { label: "Como criar hábitos saudáveis que duram", href: "/blog/como-criar-habitos-saudaveis" },
      { label: "Sopa de feijão", href: "/receitas/sopa-de-feijao" },
    ],
    source: PANELINHA,
  },
  {
    slug: "sopa-de-feijao",
    title: "Sopa de feijão com a sobra do feijão",
    youtubeId: "soRdOVJvbDs",
    category: "Sopas",
    summary:
      "Como transformar a sobra do feijão já temperado em uma sopa nova.",
    whyHealthy: [
      "Aproveitar sobras evita desperdício e garante uma refeição nutritiva com pouco esforço.",
      "Sopas com leguminosas são uma forma fácil de aumentar o consumo de fibras.",
    ],
    tip: "Acrescente legumes picados para deixar a sopa mais completa.",
    related: [
      { label: "Como incrementar a sopa", href: "/receitas/como-incrementar-a-sopa" },
      { label: "Protocolo Saúde Intestinal", href: "/protocolos/saude-intestinal" },
    ],
    source: PANELINHA,
  },
  {
    slug: "como-incrementar-a-sopa",
    title: "Como incrementar a sopa",
    youtubeId: "cN2tqTTD9AA",
    category: "Sopas",
    summary:
      "Ideias para deixar a sopa mais gostosa e nutritiva com o que você tem em casa.",
    whyHealthy: [
      "Sopas permitem combinar vários legumes numa refeição só, o que aumenta a variedade de vitaminas e minerais.",
      "Uma sopa caprichada pode ser um jantar leve e que sustenta.",
    ],
    tip: "Uma colher de grão-de-bico ou lentilha já deixa a sopa mais nutritiva.",
    related: [
      { label: "Sopa de feijão", href: "/receitas/sopa-de-feijao" },
      { label: "Protocolo Emagrecimento Saudável", href: "/protocolos/emagrecimento-saudavel" },
    ],
    source: PANELINHA,
  },
  {
    slug: "legumes-assados",
    title: "Como preparar legumes assados",
    youtubeId: "cq2-XA6qLWY",
    category: "Legumes e verduras",
    summary:
      "O passo a passo dos legumes assados, um acompanhamento simples para qualquer refeição.",
    whyHealthy: [
      "Legumes são fonte de fibras, vitaminas e minerais e devem estar presentes no almoço e no jantar.",
      "Assar realça o sabor natural e ajuda quem tem dificuldade de comer legumes.",
    ],
    tip: "Asse uma assadeira grande no domingo e use os legumes em saladas e marmitas.",
    related: [
      { label: "Como refogar legumes", href: "/receitas/como-refogar-legumes" },
      { label: "Guia gratuito: 10 hábitos em 30 dias", href: "/guia-30-dias" },
    ],
    source: PANELINHA,
  },
  {
    slug: "como-refogar-legumes",
    title: "Como refogar legumes",
    youtubeId: "gIeJRFP73II",
    category: "Legumes e verduras",
    summary:
      "Como refogar legumes do dia a dia, como o chuchu, e deixá-los saborosos.",
    whyHealthy: [
      "Refogar é rápido e mantém a textura e boa parte dos nutrientes dos legumes.",
      "Legumes baratos e da estação ajudam a comer bem gastando menos.",
    ],
    tip: "Corte os legumes em pedaços do mesmo tamanho para cozinharem por igual.",
    related: [
      { label: "Legumes assados", href: "/receitas/legumes-assados" },
      { label: "Protocolo Energia Diária", href: "/protocolos/energia-diaria" },
    ],
    source: PANELINHA,
  },
  {
    slug: "macarrao-mais-saudavel",
    title: "Macarrão mais saudável",
    youtubeId: "Xvyx6X2mTII",
    category: "Legumes e verduras",
    summary:
      "Uma forma fácil de deixar o macarrão mais equilibrado, com mais legumes no prato.",
    whyHealthy: [
      "Aumentar a porção de legumes e reduzir a de massa deixa o prato mais leve e com mais fibras.",
      "Fibras ajudam a controlar a glicose depois da refeição.",
    ],
    tip: "Metade do prato com legumes é uma regra simples que funciona em qualquer receita.",
    related: [
      { label: "Protocolo Emagrecimento Saudável", href: "/protocolos/emagrecimento-saudavel" },
      { label: "Legumes assados", href: "/receitas/legumes-assados" },
    ],
    source: PANELINHA,
  },
  {
    slug: "grao-de-bico-ensopado",
    title: "Grão-de-bico ensopado na panela de pressão",
    youtubeId: "1U6WGC5k1JI",
    category: "Leguminosas",
    summary:
      "Grão-de-bico ensopado feito na panela de pressão, com grão macio e caldo encorpado.",
    whyHealthy: [
      "Grão-de-bico tem proteína vegetal e fibras, uma boa alternativa para variar as leguminosas.",
      "Ajuda a montar refeições que saciam com menos carne.",
    ],
    tip: "Deixe o grão-de-bico de molho na véspera: cozinha mais rápido.",
    related: [
      { label: "Calculadora de proteína diária", href: "/ferramentas/proteina-diaria" },
      { label: "Como cozinhar feijão", href: "/receitas/como-cozinhar-feijao" },
    ],
    source: PANELINHA,
  },
  {
    slug: "omelete-perfeita",
    title: "Como fazer a omelete perfeita",
    youtubeId: "U5fgmzpRw3Q",
    category: "Proteínas",
    summary:
      "A técnica para uma omelete macia, pronta em poucos minutos.",
    whyHealthy: [
      "Ovos são uma fonte prática e barata de proteína de boa qualidade.",
      "Distribuir proteína ao longo do dia ajuda a preservar a massa muscular, principalmente depois dos 50.",
    ],
    tip: "Recheie com legumes que sobraram da véspera para uma refeição completa.",
    related: [
      { label: "Calculadora de proteína diária", href: "/ferramentas/proteina-diaria" },
      { label: "Rotina da manhã com mais disposição", href: "/blog/habitos-matinais-saudaveis" },
    ],
    source: PANELINHA,
  },
  {
    slug: "carne-de-panela-desfiada",
    title: "Carne de panela desfiada",
    youtubeId: "XgsDd7FvviQ",
    category: "Proteínas",
    summary:
      "Uma carne de panela versátil, que acompanha arroz e feijão e vira recheio de sanduíche.",
    whyHealthy: [
      "Preparar a carne em casa evita embutidos e produtos ultraprocessados, ricos em sódio e aditivos.",
      "Uma receita que rende várias refeições facilita manter a comida caseira na semana.",
    ],
    tip: "Congele em porções e use a mesma carne em pratos diferentes ao longo da semana.",
    related: [
      { label: "Calculadora de proteína diária", href: "/ferramentas/proteina-diaria" },
      { label: "Como congelar feijão", href: "/receitas/como-congelar-feijao" },
    ],
    source: PANELINHA,
  },
  {
    slug: "arroz-frito-com-sobras",
    title: "Arroz frito para aproveitar a sobra",
    youtubeId: "sN0Kkx-o2Nk",
    category: "Aproveitamento",
    summary:
      "Como transformar aquele restinho de arroz em um prato novo e completo.",
    whyHealthy: [
      "Aproveitar sobras reduz o desperdício e economiza tempo na cozinha.",
      "Com legumes e ovo, o arroz vira uma refeição equilibrada em poucos minutos.",
    ],
    tip: "Junte legumes picados e um ovo para equilibrar o prato.",
    related: [
      { label: "Omelete perfeita", href: "/receitas/omelete-perfeita" },
      { label: "Como refogar legumes", href: "/receitas/como-refogar-legumes" },
    ],
    source: PANELINHA,
  },
  {
    slug: "bolinho-de-beterraba-com-laranja",
    title: "Bolinho de beterraba com laranja",
    imageUrl: "/receitas/bolinho-de-beterraba-com-laranja.jpg",
    imageAlt: "Bolinhos de beterraba cor-de-rosa num prato com pano verde e uma laranja ao lado",
    imageCredit: "Imagem: Saúde & Bem",
    category: "Lanches",
    yield: "cerca de 12 bolinhos",
    totalMinutes: 45,
    summary:
      "Bolinho fofinho que junta fruta e hortaliça: beterraba ralada, suco de laranja e açúcar mascavo, ótimo para o lanche da tarde.",
    ingredients: [
      "1 xícara (chá) de suco de laranja",
      "1 xícara (chá) de beterraba ralada no ralo grosso",
      "½ xícara (chá) de óleo vegetal (milho ou girassol)",
      "½ xícara (chá) de açúcar mascavo claro",
      "3 xícaras (chá) de farinha de trigo",
      "1 colher (sopa) de fermento em pó",
      "½ colher (chá) de bicarbonato de sódio",
      "2 ovos, com gemas e claras separadas",
      "Pedaços de chocolate meio amargo (opcional)",
    ],
    steps: [
      "No liquidificador, bata o suco de laranja, a beterraba, o óleo, as gemas, o açúcar mascavo e 1 xícara da farinha até ficar liso.",
      "Numa tigela, misture o restante da farinha com o fermento e o bicarbonato. Junte a mistura do liquidificador e mexa até a massa ficar homogênea.",
      "Bata as claras em neve e incorpore à massa com cuidado, sem bater, para o bolinho ficar fofo.",
      "Distribua em forminhas de muffin (ou numa forma de bolo untada). Se quiser, coloque um pedacinho de chocolate em cima de cada um.",
      "Asse em forno médio (160 °C a 180 °C) por 25 a 30 minutos, até o palito sair limpo.",
    ],
    whyHealthy: [
      "A beterraba entra crua e ralada na massa, levando fibras, cor natural e sabor suave, sem corante.",
      "O suco de laranja substitui o leite e dá umidade e um aroma cítrico que combina com a beterraba.",
      "É uma forma fácil de colocar hortaliça no lanche, inclusive das crianças, que costumam adorar a cor.",
    ],
    tip: "Para mais fibras, troque 1 xícara da farinha branca por farinha de trigo integral. Os bolinhos congelam bem por até 1 mês.",
    related: [
      { label: "Cardápio Econômico de 7 dias (grátis)", href: "/cardapio-economico" },
      { label: "Legumes assados", href: "/receitas/legumes-assados" },
    ],
    source: EMBRAPA_HORTALICAS,
  },
  {
    slug: "bolo-de-cenoura-simples",
    title: "Bolo de cenoura simples com passas",
    imageUrl: "/receitas/bolo-de-cenoura-simples.jpg",
    imageAlt: "Pedaços de bolo de cenoura caseiro, sem cobertura, com cenouras ao lado",
    imageCredit: "Imagem: Saúde & Bem",
    category: "Lanches",
    yield: "1 forma média (cerca de 12 pedaços)",
    totalMinutes: 50,
    summary:
      "Bolo de cenoura caseiro, sem cobertura, com passas e óleo de girassol. Sete ingredientes, uma tigela e nada de liquidificador.",
    ingredients: [
      "250 g de farinha de trigo (cerca de 2 xícaras)",
      "150 g de açúcar (cerca de ¾ de xícara)",
      "2 colheres (sopa) de fermento em pó",
      "200 g de cenoura ralada no ralo grosso (cerca de 2 cenouras médias)",
      "100 g de uvas-passas",
      "150 ml de óleo de girassol",
      "2 ovos levemente batidos",
      "½ xícara de nozes ou castanhas de caju picadas (opcional)",
    ],
    steps: [
      "Numa tigela, misture a farinha, o açúcar e o fermento.",
      "Junte a cenoura ralada e as passas e misture até ficarem cobertas pela farinha.",
      "À parte, bata os ovos com o óleo só para misturar e despeje sobre os secos. Mexa com uma espátula até a massa ficar úmida por igual.",
      "Se quiser, acrescente as nozes ou castanhas picadas.",
      "Coloque numa forma média untada e enfarinhada e asse em forno médio (160 °C a 180 °C) por 35 a 40 minutos, até o palito sair limpo.",
    ],
    whyHealthy: [
      "A cenoura vai ralada grossa, em pedacinhos: dá umidade, cor e fibras, sem precisar de leite nem de manteiga.",
      "As passas adoçam naturalmente, então a receita leva menos açúcar do que um bolo de cenoura comum com cobertura.",
      "Com nozes ou castanhas, o lanche ganha gorduras boas e fica mais saciante.",
    ],
    tip: "Sem cobertura de chocolate ele já é gostoso. Se quiser enfeitar, polvilhe um pouco de açúcar ou canela por cima depois de frio.",
    related: [
      { label: "Cardápio Econômico de 7 dias (grátis)", href: "/cardapio-economico" },
      { label: "Bolinho de beterraba com laranja", href: "/receitas/bolinho-de-beterraba-com-laranja" },
    ],
    source: EMBRAPA_HORTALICAS,
  },
];

export function getRecipes(): Recipe[] {
  return recipes;
}

export function getRecipeBySlug(slug: string): Recipe | undefined {
  return recipes.find((recipe) => recipe.slug === slug);
}

export function getRecipeSlugs(): string[] {
  return recipes.map((recipe) => recipe.slug);
}

/** Imagem do card e das redes: foto própria ou miniatura do vídeo. */
export function recipeImage(recipe: Recipe): string | undefined {
  if (recipe.imageUrl) return recipe.imageUrl;
  return recipe.youtubeId ? youtubeThumbnail(recipe.youtubeId) : undefined;
}

export function youtubeThumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function youtubeWatchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}
