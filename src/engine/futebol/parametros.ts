import type { Formacao, PosicaoFutebol, Postura } from './tipos';

/**
 * Parâmetros calibrados do motor de partida (doc 02, seções 4.1 a 4.4).
 * Mesmos valores do protótipo tools/calibragem/futebol.py.
 */
export const PARTIDA = {
  chanceBase: 0.135,
  expoPosse: 3.0,
  expoDuelo: 2,
  golBase: 0.205,
  golMin: 0.04,
  golMax: 0.45,
  pesoDef: 0.65,
  pesoGol: 0.35,
  mando: 1.055,
  penaltiParcela: 0.025,
  penaltiConversao: 0.76,
  amareloPorMinuto: 0.022,
  vermelhoPorMinuto: 0.0006,
  /** Jogador já amarelado joga com cuidado: peso menor no sorteio do próximo cartão. */
  cuidadoDoAmarelado: 0.25,
  lesaoPorMinuto: 0.001,
  /** Cansaço em campo: a partir dos 60', titular que continua rende 10% menos (seção 4.4b). */
  minutoCansaco: 60,
  fatorCansaco: 0.9,
  maxSubstituicoes: 5,
  /** A IA troca até 3 titulares de menor condição aos 60'. */
  trocasDaIA: 3,
  moral: { baixa: 0.97, normal: 1, alta: 1.03 },
} as const;

export const CURVA: Readonly<Record<'D' | 'M' | 'A', readonly number[]>> = {
  M: [0, 0.6, 0.8, 0.92, 1, 1.02, 1.04],
  D: [0, 0.5, 0.7, 0.86, 1, 1.05, 1.08],
  A: [0, 0.66, 0.86, 0.94, 1, 1.04, 1.06],
};

export const curva = (setor: 'D' | 'M' | 'A', n: number): number => {
  const tabela = CURVA[setor];
  return tabela[Math.min(n, tabela.length - 1)] ?? 0;
};

/** (DEF, ATA, ritmo) de cada postura. */
export const POSTURA: Readonly<Record<Postura, { def: number; ata: number; ritmo: number }>> = {
  retranca: { def: 1.1, ata: 0.88, ritmo: 0.86 },
  equilibrada: { def: 1, ata: 1, ritmo: 1 },
  ofensiva: { def: 0.86, ata: 1.1, ritmo: 1.08 },
};

/** Encaixe entre posturas: quem leva vantagem, contra quem, em que setor e quanto. */
export const ENCAIXE: readonly {
  minha: Postura;
  dele: Postura;
  setor: 'ATA' | 'MEI';
  fator: number;
}[] = [
  { minha: 'ofensiva', dele: 'equilibrada', setor: 'ATA', fator: 1.18 },
  { minha: 'retranca', dele: 'ofensiva', setor: 'ATA', fator: 1.5 },
  { minha: 'equilibrada', dele: 'retranca', setor: 'MEI', fator: 1.28 },
];

export const LINHAS: Readonly<Record<Formacao, { D: number; M: number; A: number }>> = {
  '4-4-2': { D: 4, M: 4, A: 2 },
  '4-3-3': { D: 4, M: 3, A: 3 },
  '4-5-1': { D: 4, M: 5, A: 1 },
  '3-5-2': { D: 3, M: 5, A: 2 },
  '3-4-3': { D: 3, M: 4, A: 3 },
  '5-3-2': { D: 5, M: 3, A: 2 },
  '5-4-1': { D: 5, M: 4, A: 1 },
  '4-2-4': { D: 4, M: 2, A: 4 },
};

/** Rendimento de quem joga fora da posição (doc 02, seção 3). */
export const fatorPosicao = (natural: PosicaoFutebol, lugar: PosicaoFutebol): number => {
  if (natural === lugar) return 1;
  if (lugar === 'G') return 0.3;
  if (natural === 'G') return 0.4;
  return 0.7;
};

export const fatorCondicao = (condicao: number): number => 0.6 + 0.4 * (condicao / 100);

/** Peso de quem marca: atacante 6, meia 3, defensor 1 (multiplicado pela Força). */
export const PESO_GOL: Readonly<Record<PosicaoFutebol, number>> = { G: 0, D: 1, M: 3, A: 6 };

export const PESO_DISCIPLINA = { calmo: 0.6, normal: 1, esquentado: 1.5 } as const;
