import type { PacoteDeEdicoes } from '../data/edicoes';
import {
  lerEdicoes,
  lerGridiron,
  listarSaves,
  type LeituraGridiron,
  type ResumoDoSave,
} from './persistencia';

/** Promessas guardadas para o Suspense: a mesma leitura serve todas as renderizações. */
let saves: Promise<ResumoDoSave[]> | null = null;
let edicoes: Promise<PacoteDeEdicoes> | null = null;
let gridiron: Promise<LeituraGridiron> | null = null;

export const lerGridironSalvo = (): Promise<LeituraGridiron> => {
  gridiron ??= lerGridiron();
  return gridiron;
};

export const lerEdicoesSalvas = (): Promise<PacoteDeEdicoes> => {
  edicoes ??= lerEdicoes();
  return edicoes;
};

/** Depois de salvar as edições, a próxima leitura busca de novo. */
export const esquecerEdicoes = (): void => {
  edicoes = null;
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
