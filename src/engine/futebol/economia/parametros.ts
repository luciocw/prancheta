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
  operacional: 0.35,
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
} as const;

/** Semanas da temporada e semana de cada rodada (doc 03, seção 4). */
export const SEMANAS_DA_TEMPORADA = { completa: 34, curta: 17 } as const;
export const semanaDaRodada = (duracao: 'completa' | 'curta', rodada: number): number =>
  duracao === 'completa' ? rodada + 3 : rodada + 2;

const daDivisao = (tabela: readonly number[], divisao: number): number =>
  tabela[Math.min(tabela.length, Math.max(1, divisao)) - 1] ?? 0;

export const ingressoSugerido = (divisao: number): number => daDivisao(ECONOMIA.ingresso, divisao);
export const tvPorJogo = (divisao: number): number => daDivisao(ECONOMIA.tvPorJogo, divisao);
export const premioDoCampeao = (divisao: number): number =>
  daDivisao(ECONOMIA.premioCampeao, divisao);
