import type { Escalacao } from '../tipos';
import type { SaveFutebol } from './tipos';

/** O técnico humano muda a escalação do próprio clube. */
export const definirEscalacao = (
  save: SaveFutebol,
  clubeId: string,
  escalacao: Escalacao,
): SaveFutebol => {
  const clube = save.clubes[clubeId];
  if (clube === undefined) return save;
  return { ...save, clubes: { ...save.clubes, [clubeId]: { ...clube, escalacao } } };
};
