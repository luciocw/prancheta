/**
 * Economia do futebol (doc 02, seções 5 e 6). Valores calibrados por
 * `tools/calibragem/economia_futebol.py` e conferidos no motor real por `npm run calibrar`.
 * Tabelas por divisão: índice 0 é a primeira divisão.
 */
export const ECONOMIA = {
  ingresso: [60, 40, 25, 15],
  tvPorJogo: [1_200_000, 230_000, 80_000, 42_000],
  premioCampeao: [12_000_000, 3_000_000, 900_000, 300_000],
  /** Fração da folha de referência paga por semana pelo patrocinador. */
  patrocinio: 0.55,
  capacidadeBase: 3000,
  capacidadeReferencia: 40,
  capacidadeCrescimento: 1.08,
  capacidadeMaxima: 75_000,
  /** Comissão técnica, base, viagens e impostos: fração da receita semanal estimada. */
  operacional: 0.38,
  /** Fração do valor obtida numa venda de emergência para o exterior. */
  vendaExterior: 0.6,
  /** $ por lugar por semana. */
  manutencao: 1.2,
  /** Por semana, sobre empréstimo e saldo negativo. */
  juros: 0.004,
  /** Teto da folha da IA: fração da receita semanal estimada. */
  tetoFolha: 0.65,
  juvenis: 2,
  juvenilAbaixo: 15,
  juvenilDesvio: 4,
  elencoMinimoIA: 20,
  elencoMaximoIA: 26,
  elencoMinimo: 16,
  elencoMaximo: 30,
  bonusAcesso: 1,
  prestigioAcesso: 1,
  /** O prestígio anda 30% por temporada em direção ao desempenho. */
  prestigioVelocidade: 0.3,
  /** Fração da receita anual que o clube guarda; o resto a IA investe. */
  reservaDeCaixa: 0.5,
  obraCustoPorLugar: 1500,
  obraSemanas: 8,
  estruturaFracao: 0.6,
  estruturaMaxima: 4,
  estruturaPerda: 0.9,
  /** Empréstimo de até 50% da receita anual estimada. */
  limiteEmprestimo: 0.5,
  multaDispensaSemanas: 4,
  /** Quanto o público cai com o ingresso acima do sugerido (expoente). */
  elasticidadeIngresso: 1.5,
  semanasNoVermelhoVenda: 6,
  semanasNoVermelhoDemissao: 12,
  /** Lista de transferências: jogadores de fora por divisão a cada semana. */
  estrangeirosPorDivisao: 4,
  listaMinima: 30,
  listaMaxima: 60,
  /** Peneira da base do técnico humano: com a escolha pela opinião, dá a mesma Força de antes. */
  peneira: { garotos: 6, abaixo: 17, erro: 3, margem: 4 },
  /** Empréstimo de jovens até o fim da temporada. */
  emprestimo: {
    idade: 23,
    limite: 3,
    ofertas: 8,
    interessados: 3,
    taxa: 0.1,
    /** Quem é oferecido fica perto do nível do time: de 6 abaixo a 4 acima. */
    abaixo: 6,
    acima: 4,
  },
  /**
   * Cláusula de venda futura: o vendedor recebe menos agora e uma parte da próxima venda. O
   * desconto por idade é o que a parte rende em média (medido em 6 temporadas).
   */
  clausula: { parte: 0.2, desconto: { ate21: 0.16, ate24: 0.08, depois: 0.06 } },
  /** Leilão entre rodadas (doc 02, seção 5). */
  leilao: {
    jogadores: 2,
    /** Primeiro lance, sobre o salário pedido pela Força. */
    abertura: 0.85,
    passo: 1.05,
    batidas: 3,
    /** Chance de um rival se interessar por quem melhora o time dele. */
    interesse: 0.8,
    /** O mesmo teto do mercado: com 72% da receita em folha, os clubes quebravam. */
    tetoFolhaIA: 0.65,
    luvasSemanas: 4,
    /** Semanas de folha que a IA guarda em caixa antes de pagar luvas. */
    reservaSemanasIA: 12,
  },
} as const;

/** Valores de uma divisão: os da divisão brasileira de referência vezes a riqueza (doc 03, seção 1). */
const daBase = (tabela: readonly number[], base: number): number =>
  tabela[Math.min(tabela.length - 1, Math.max(0, base))] ?? 0;

export type ReferenciaEconomica = { base: number; riqueza: number };

export const ingressoSugerido = (n: ReferenciaEconomica): number =>
  Math.round(daBase(ECONOMIA.ingresso, n.base) * Math.sqrt(n.riqueza));
export const tvPorJogo = (n: ReferenciaEconomica): number =>
  daBase(ECONOMIA.tvPorJogo, n.base) * n.riqueza;
export const premioDoCampeao = (n: ReferenciaEconomica): number =>
  daBase(ECONOMIA.premioCampeao, n.base) * n.riqueza;
