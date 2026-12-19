/**
 * Cardápio Econômico de 7 Dias (brinde em PDF: public/materiais/cardapio-economico-7-dias.pdf).
 * Custos por pessoa calculados com preços de varejo de São Paulo, nov/dez 2026
 * (Boletim Plano e Compra, Procon-SP, supermercados e atacado da Ceagesp).
 * Se o PDF for refeito com novos preços, atualize estes números junto.
 */
export interface CardapioDia {
  dia: string;
  almoco: string;
  jantar: string;
  custo: number;
}

export const CARDAPIO_ECONOMICO = {
  custoDia: 11.06,
  custoSemana: 77.41,
  custoMes: 331.74,
  precosReferencia: "São Paulo, novembro e dezembro de 2026",
  dias: [
    { dia: "Segunda", almoco: "Arroz, feijão, frango assado e cenoura refogada", jantar: "Sopa de legumes com batata e cenoura", custo: 11.15 },
    { dia: "Terça", almoco: "Arroz, feijão e omelete de repolho", jantar: "Sobras do frango desfiado com arroz", custo: 10.64 },
    { dia: "Quarta", almoco: "Arroz, feijão, frango ao molho com abobrinha", jantar: "Sopa de feijão com a sobra do feijão", custo: 9.43 },
    { dia: "Quinta", almoco: "Arroz, feijão e legumes assados", jantar: "Arroz frito com sobras e ovo", custo: 10.35 },
    { dia: "Sexta", almoco: "Arroz, feijão, frango assado e salada de repolho", jantar: "Omelete de legumes com batata cozida", custo: 13.23 },
    { dia: "Sábado", almoco: "Arroz e feijão tropeiro simples", jantar: "Sopa de legumes", custo: 10.47 },
    { dia: "Domingo", almoco: "Arroz, feijão, frango assado com batata", jantar: "Sobras do almoço", custo: 12.14 },
  ] satisfies CardapioDia[],
};

export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
