import { PAISES_FUTEBOL, type PaisFutebol } from '../../../data/tipos';
import { FAIXAS_FORCA } from '../liga';
import type { ClubeFutebol, ModoFutebol, Piramide, SaveFutebol } from '../jogo/tipos';

/**
 * Faixas de Força do Modo Clássico, com sobreposição entre divisões vizinhas
 * (doc 03, seção 7: foi o que destravou a subida nas simulações).
 */
export const FAIXAS_CLASSICO: readonly (readonly [number, number])[] = [
  [70, 86],
  [62, 76],
  [54, 68],
  [46, 60],
  [40, 52],
  [34, 46],
  [28, 40],
  [22, 34],
];

/**
 * Nível econômico de uma divisão: a divisão brasileira de referência (0 = Série A … 3 = Série D)
 * e o fator de riqueza sobre ela (doc 03, seções 1 e 7).
 */
export type NivelEconomico = {
  base: number;
  riqueza: number;
  /** Jogos em casa numa temporada completa (times da divisão − 1). */
  jogosEmCasa: number;
  /** Semanas de uma temporada completa. */
  semanas: number;
};

const BASE_MUNDO: Readonly<Record<PaisFutebol, readonly (readonly [number, number])[]>> = {
  BR: [
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
  ],
  EN: [
    [0, 1],
    [1, 0.6],
  ],
  ES: [
    [0, 1],
    [1, 0.6],
  ],
  IT: [
    [0, 1],
    [1, 0.6],
  ],
  DE: [
    [0, 1],
    [1, 0.6],
  ],
  PT: [
    [0, 0.6],
    [2, 0.7],
  ],
  AR: [
    [0, 0.6],
    [2, 0.8],
  ],
  UY: [[1, 1]],
  CL: [[1, 1]],
  CO: [[1, 1]],
};

const BASE_CLASSICO: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 1],
  [2, 1],
  [3, 1],
  [3, 0.6],
  [3, 0.4],
  [3, 0.25],
  [3, 0.15],
];

/** Semanas de uma temporada (doc 03, seções 4 e 7). */
export const semanasDaTemporada = (modo: ModoFutebol, duracao: 'completa' | 'curta'): number => {
  const completa = modo.tipo === 'classico' ? 42 : 34;
  return duracao === 'completa' ? completa : Math.ceil(completa / 2);
};

/** Última semana de liga: as ligas terminam todas juntas. */
export const ultimaSemanaDeLiga = (modo: ModoFutebol, duracao: 'completa' | 'curta'): number =>
  semanasDaTemporada(modo, duracao) - (duracao === 'completa' ? 2 : 1);

export const piramidesDoModo = (modo: ModoFutebol): Piramide[] =>
  modo.tipo === 'classico' ? ['CLASSICO'] : [...PAISES_FUTEBOL];

export const faixasDaPiramide = (p: Piramide): readonly (readonly [number, number])[] =>
  p === 'CLASSICO' ? FAIXAS_CLASSICO : FAIXAS_FORCA[p];

export const faixaDaDivisao = (p: Piramide, divisao: number): readonly [number, number] =>
  faixasDaPiramide(p)[divisao - 1] ?? [40, 50];

export const piramideDoClube = (modo: ModoFutebol, clube: ClubeFutebol): Piramide =>
  modo.tipo === 'classico' ? 'CLASSICO' : clube.pais;

export const faixaDoClube = (save: SaveFutebol, clube: ClubeFutebol): readonly [number, number] =>
  faixaDaDivisao(piramideDoClube(save.modo, clube), clube.divisao);

const timesPorDivisao = (p: Piramide): number =>
  p === 'CLASSICO' ? 20 : p === 'UY' || p === 'CL' || p === 'CO' ? 12 : 16;

export const nivelDaDivisao = (modo: ModoFutebol, p: Piramide, divisao: number): NivelEconomico => {
  const tabela = p === 'CLASSICO' ? BASE_CLASSICO : BASE_MUNDO[p];
  const [base, riqueza] = tabela[Math.min(tabela.length, Math.max(1, divisao)) - 1] ?? [3, 1];
  return {
    base,
    riqueza,
    jogosEmCasa: timesPorDivisao(p) - 1,
    semanas: semanasDaTemporada(modo, 'completa'),
  };
};

export const nivelDoClube = (save: SaveFutebol, clube: ClubeFutebol): NivelEconomico =>
  nivelDaDivisao(save.modo, piramideDoClube(save.modo, clube), clube.divisao);

/** Riqueza da primeira divisão: escala os prêmios das copas do país. */
export const riquezaDoPais = (modo: ModoFutebol, pais: PaisFutebol | null): number => {
  if (pais === null || modo.tipo === 'classico') return 1;
  const n = nivelDaDivisao(modo, pais, 1);
  const referencia = [12, 3, 0.9, 0.3][n.base] ?? 12;
  return (referencia / 12) * n.riqueza;
};

/** Pirâmide de um clube pelo id (para o histórico, que guarda só o id). */
export const piramideDoClubeId = (save: SaveFutebol, clubeId: string): Piramide => {
  const c = save.clubes[clubeId];
  if (c !== undefined) return piramideDoClube(save.modo, c);
  return save.modo.tipo === 'classico' ? 'CLASSICO' : save.modo.pais;
};
