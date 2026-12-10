import type { PosicaoGridiron } from './tipos';

/**
 * Números do motor do gridiron (doc 04, seções 4 a 6). Calibrados por simulação: ver
 * `tests/calibragem/gridiron.test.ts` e a seção 5.3 do doc 04.
 */
export const GRIDIRON = {
  mando: 1.02,
  expoente: 1.2,
  primeiraDescida: { base: 0.7, minimo: 0.4, maximo: 0.9 },
  turnover: { passe: 0.047, corrida: 0.024 },
  jogadaLonga: { passe: 0.125, corrida: 0.05, jardas: [25, 60] },
  segundosPorSerie: [42, 82],
  jardaInicial: 25,
  /** Tenta field goal na 4ª descida a partir daqui (jarda 35 do adversário; o protótipo usava a 37). */
  limiteFieldGoal: 65,
  /** No fim do jogo, quando um field goal basta, chuta a partir daqui (jarda 38 do adversário). */
  limiteFieldGoalFim: 62,
  /** Fim de jogo: últimos 200 segundos do 4º quarto. */
  fimDeJogo: 200,
  pontoExtra: 0.94,
  conversaoQuarta: 0.5,
  punt: [36, 50],
  segundosProrrogacaoNfl: 600,
} as const;

export const FRACAO_PASSE = { terrestre: 0.35, equilibrado: 0.52, aereo: 0.68 } as const;
export const RELOGIO = { gastar: 1.25, normal: 1, acelerado: 0.8 } as const;
export const ARRISCA_QUARTA = { conservador: 0.1, normal: 0.3, agressivo: 0.6 } as const;

/** Efeito do plano defensivo nas unidades de defesa e nas jogadas longas de passe sofridas. */
export const EFEITO_DEFESA = {
  equilibrada: { passe: 1, corrida: 1, longas: 1 },
  fecharCorrida: { passe: 0.88, corrida: 1.14, longas: 1 },
  fecharPasse: { passe: 1.14, corrida: 0.88, longas: 1 },
  blitz: { passe: 1.12, corrida: 0.97, longas: 1.35 },
} as const;

/** Titulares (24): doc 04, seção 3. */
export const TITULARES: Record<PosicaoGridiron, number> = {
  QB: 1,
  RB: 1,
  WR: 3,
  TE: 1,
  OL: 5,
  DL: 4,
  LB: 3,
  DB: 4,
  K: 1,
  P: 1,
};

export const ELENCO_MENOR: Record<PosicaoGridiron, number> = {
  QB: 2,
  RB: 3,
  WR: 5,
  TE: 2,
  OL: 7,
  DL: 7,
  LB: 5,
  DB: 7,
  K: 1,
  P: 1,
};

export const ELENCO_NACIONAL: Record<PosicaoGridiron, number> = {
  QB: 3,
  RB: 4,
  WR: 6,
  TE: 3,
  OL: 9,
  DL: 9,
  LB: 7,
  DB: 10,
  K: 1,
  P: 1,
};

/** Salário por temporada: peso da posição × 1,11^(Força − 75), em milhões (doc 04, seção 6). */
export const PESO_SALARIO: Record<PosicaoGridiron, number> = {
  QB: 3,
  RB: 0.7,
  WR: 1.2,
  TE: 0.7,
  OL: 1.1,
  DL: 1.2,
  LB: 0.9,
  DB: 1,
  K: 0.3,
  P: 0.25,
};

/** Reputação do técnico (doc 04, seção 8): efeito a cada 15 pontos, limitado a ±12%. */
export const REPUTACAO = {
  efeitoNacional: 0.09,
  efeitoMenores: 0.06,
  passo: 15,
  limite: 0.12,
} as const;

/** Lesões: cada titular tem 3,75% de chance por jogo; 70% ficam fora 1–2 jogos, 20% 3–6, 10% o resto da temporada. */
export const LESAO = { chance: 0.0375, curta: 0.7, media: 0.2 } as const;
