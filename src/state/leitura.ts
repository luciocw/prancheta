import { listarSaves, type ResumoDoSave } from './persistencia';

/** Promessas guardadas para o Suspense: a mesma leitura serve todas as renderizações. */
let saves: Promise<ResumoDoSave[]> | null = null;

export const lerListaDeSaves = (): Promise<ResumoDoSave[]> => {
  saves ??= listarSaves();
  return saves;
};

/** Depois de salvar ou apagar, a próxima leitura busca de novo. */
export const esquecerLeituras = (): void => {
  saves = null;
};
