import type { LigaGridiron } from '../../data/tipos';
import { ELENCO_MENOR, ELENCO_NACIONAL, PESO_SALARIO, TITULARES } from './parametros';
import { POSICOES_GRIDIRON, type TimeGridiron } from './tipos';

/** Finanças das ligas (doc 04, seções 6 e 8). */
export const ECONOMIA = {
  /** A IA gasta até 62% da receita em salários. */
  folhaSobreReceita: 0.62,
  /** A receita cobre a folha padrão do prestígio com 15% de folga. */
  folga: 1.15,
  operacional: 0.3,
  /** Prêmio do campeão, em fração da receita média da divisão. */
  premioCampeao: 0.15,
  /** Prêmio de acesso, em fração da receita média da divisão de cima. */
  premioAcesso: 0.25,
  /** Ligas sem teto: ninguém gasta mais que 1,25× a folha média da divisão. */
  tetoSuave: 1.25,
  /** Teto da Liga da Primavera: 1,08× a folha média inicial. */
  tetoPrimavera: 1.08,
} as const;

export const elencoPadrao = (
  liga: LigaGridiron,
): Readonly<Record<(typeof POSICOES_GRIDIRON)[number], number>> =>
  liga === 'US1' ? ELENCO_NACIONAL : ELENCO_MENOR;

/** Tamanho do elenco: 53 na Liga Nacional; 30 a 45 nas outras (40 é o padrão). */
export const LIMITES_ELENCO = { nacional: 53, minimo: 30, maximo: 45 } as const;

/** Folha de um elenco padrão no nível do prestígio (titulares no nível, reservas 9 abaixo). */
export const folhaPadrao = (prestigio: number, liga: LigaGridiron): number => {
  const plano = elencoPadrao(liga);
  let total = 0;
  for (const p of POSICOES_GRIDIRON) {
    const tit = TITULARES[p];
    total +=
      PESO_SALARIO[p] *
      (tit * 1.11 ** (prestigio - 75) + (plano[p] - tit) * 1.11 ** (prestigio - 9 - 75));
  }
  return total;
};

export const receitaBase = (t: Pick<TimeGridiron, 'prestigio' | 'liga'>): number =>
  (folhaPadrao(t.prestigio, t.liga) * ECONOMIA.folga) / ECONOMIA.folhaSobreReceita;

export const folhaDoTime = (t: Pick<TimeGridiron, 'elenco'>): number =>
  t.elenco.reduce((s, j) => s + j.salario, 0);

/** Ligas com teto salarial rígido (doc 04, seção 6). */
export const temTeto = (liga: LigaGridiron): boolean => liga === 'US1' || liga === 'US2';

/**
 * Quanto o time pode gastar em salários na temporada: o teto nas ligas dos EUA; nas outras,
 * 62% da receita mais metade do caixa positivo, até 1,25× a média da divisão ("limite de folha da liga").
 */
export const limiteDeFolha = (
  t: TimeGridiron,
  daDivisao: readonly TimeGridiron[],
  tetos: Partial<Record<LigaGridiron, number>>,
): number => {
  const teto = tetos[t.liga];
  if (temTeto(t.liga) && teto !== undefined) return teto;
  const proprio = receitaBase(t) * ECONOMIA.folhaSobreReceita + Math.max(0, t.caixa) * 0.5;
  const media =
    daDivisao.reduce((s, x) => s + receitaBase(x) * ECONOMIA.folhaSobreReceita, 0) /
    Math.max(1, daDivisao.length);
  return Math.min(proprio, ECONOMIA.tetoSuave * media);
};

/** Tetos iniciais: a folha média da liga no início do save (Primavera: 1,08×). */
export const tetosIniciais = (
  times: readonly TimeGridiron[],
): Partial<Record<LigaGridiron, number>> => {
  const media = (liga: LigaGridiron): number => {
    const ts = times.filter((t) => t.liga === liga);
    return ts.reduce((s, t) => s + folhaDoTime(t), 0) / Math.max(1, ts.length);
  };
  return { US1: media('US1'), US2: media('US2') * ECONOMIA.tetoPrimavera };
};

/** Quantos titulares de cada posição o time tem (para preencher carências). */
export const carencia = (
  t: Pick<TimeGridiron, 'elenco' | 'liga'>,
): (typeof POSICOES_GRIDIRON)[number] => {
  const plano = elencoPadrao(t.liga);
  let pior: (typeof POSICOES_GRIDIRON)[number] = 'QB';
  let menor = Number.POSITIVE_INFINITY;
  for (const p of POSICOES_GRIDIRON) {
    const tem = t.elenco.filter((j) => j.posicao === p).length;
    const razao = tem / plano[p];
    if (razao < menor) {
      menor = razao;
      pior = p;
    }
  }
  return pior;
};
