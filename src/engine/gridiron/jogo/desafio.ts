import { sementeDoDesafio } from '../../core/desafio';
import { novoJogoGridiron, timesDaCarreiraClassica } from './novo';
import { resumosDaTemporada } from './semana';
import type { SaveGridiron } from './tipos';

/**
 * Desafio da semana no gridiron (doc 04, seção 8): uma temporada com o mesmo time da D3 e a mesma
 * sorte para todos. Não usa as edições do aparelho.
 */
export const novoDesafio = (semana: string, nome: string): SaveGridiron => {
  const semente = sementeDoDesafio(semana, 'gridiron');
  const times = timesDaCarreiraClassica();
  return novoJogoGridiron({
    nomeTecnico: nome,
    timeId: times[semente % times.length]?.id ?? '',
    semente: String(semente),
    desafio: semana,
  });
};

/** Nota do desafio: 5 por vitória e 20 pelo título. Antes do fim da temporada, não há nota. */
export const notaDoDesafio = (save: SaveGridiron): number | null => {
  if (save.fase !== 'fim') return null;
  const resumo = resumosDaTemporada(save).find((r) =>
    r.grupos.some((g) => g.classificacao.some((l) => l.timeId === save.tecnico.timeId)),
  );
  return save.retrospecto.vitorias * 5 + (resumo?.campeao === save.tecnico.timeId ? 20 : 0);
};
