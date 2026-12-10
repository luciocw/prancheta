import { meuTime, minhaDivisao } from '../../engine/gridiron/jogo/semana';
import type { EstadoDivisao, SaveGridiron } from '../../engine/gridiron/jogo/tipos';
import type { TimeGridiron } from '../../engine/gridiron/tipos';
import { useGridiron } from '../../state/gridiron';

export type MeuGridiron = { save: SaveGridiron; time: TimeGridiron; divisao: EstadoDivisao };

export const meuGridironDe = (save: SaveGridiron | null): MeuGridiron | null => {
  if (save === null) return null;
  const time = meuTime(save);
  const divisao = minhaDivisao(save);
  return time === undefined || divisao === undefined ? null : { save, time, divisao };
};

/** Telas da carreira só aparecem dentro da Guarda, que garante o save e o time. */
export const useMeuGridiron = (): MeuGridiron => {
  const meu = meuGridironDe(useGridiron((s) => s.save));
  if (meu === null) throw new Error('Tela do gridiron aberta sem carreira carregada.');
  return meu;
};

export const useSaveGridiron = (): SaveGridiron => {
  const save = useGridiron((s) => s.save);
  if (save === null) throw new Error('Tela do gridiron aberta sem carreira carregada.');
  return save;
};
