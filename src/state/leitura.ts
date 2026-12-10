import type { EsporteDasEdicoes, PacoteDeEdicoes } from '../data/edicoes';
import {
  lerEdicoes,
  lerGridiron,
  listarSaves,
  type LeituraGridiron,
  type ResumoDoSave,
} from './persistencia';

/** Promessas guardadas para o Suspense: a mesma leitura serve todas as renderizações. */
let saves: Promise<ResumoDoSave[]> | null = null;
const edicoes = new Map<EsporteDasEdicoes, Promise<PacoteDeEdicoes>>();
let gridiron: Promise<LeituraGridiron> | null = null;

export const lerGridironSalvo = (): Promise<LeituraGridiron> => {
  gridiron ??= lerGridiron();
  return gridiron;
};

export const lerEdicoesSalvas = (
  esporte: EsporteDasEdicoes = 'futebol',
): Promise<PacoteDeEdicoes> => {
  const ja = edicoes.get(esporte);
  if (ja !== undefined) return ja;
  const promessa = lerEdicoes(esporte);
  edicoes.set(esporte, promessa);
  return promessa;
};

/** Depois de salvar as edições, a próxima leitura busca de novo. */
export const esquecerEdicoes = (): void => {
  edicoes.clear();
};

export const lerListaDeSaves = (): Promise<ResumoDoSave[]> => {
  saves ??= listarSaves();
  return saves;
};

/** Depois de salvar ou apagar, a próxima leitura busca de novo. */
export const esquecerLeituras = (): void => {
  saves = null;
  gridiron = null;
};
