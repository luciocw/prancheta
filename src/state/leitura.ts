import type { EsporteDasEdicoes, PacoteDeEdicoes } from '../data/edicoes';
import type { SaveFutebol } from '../engine/futebol/jogo/tipos';
import type { SaveGridiron } from '../engine/gridiron/jogo/tipos';
import {
  lerEdicoes,
  lerGridiron,
  lerJogo,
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

type Desafios = { futebol: SaveFutebol | null; gridiron: SaveGridiron | null };
let desafios: Promise<Desafios> | null = null;

/** Os desafios em andamento; save estranho conta como desafio não começado. */
export const lerDesafiosSalvos = (): Promise<Desafios> => {
  desafios ??= Promise.all([lerJogo('desafio'), lerGridiron('desafio')]).then(([f, g]) => ({
    futebol: f.tipo === 'ok' ? f.save : null,
    gridiron: g.tipo === 'ok' ? g.save : null,
  }));
  return desafios;
};

export const lerListaDeSaves = (): Promise<ResumoDoSave[]> => {
  saves ??= listarSaves();
  return saves;
};

/** Depois de salvar ou apagar, a próxima leitura busca de novo. */
export const esquecerLeituras = (): void => {
  saves = null;
  gridiron = null;
  desafios = null;
};
