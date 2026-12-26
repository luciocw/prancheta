import type { TimeGridiron } from '../tipos';
import type { EstadoDivisao, SaveGridiron } from './tipos';

export const meuTime = (save: SaveGridiron): TimeGridiron | undefined =>
  save.tecnico.timeId === null ? undefined : save.times.find((t) => t.id === save.tecnico.timeId);

export const divisaoDoTime = (save: SaveGridiron, t: TimeGridiron): EstadoDivisao | undefined =>
  save.divisoes.find((d) => d.liga === t.liga && d.divisao === t.divisao);

export const minhaDivisao = (save: SaveGridiron): EstadoDivisao | undefined => {
  const t = meuTime(save);
  return t === undefined ? undefined : divisaoDoTime(save, t);
};
