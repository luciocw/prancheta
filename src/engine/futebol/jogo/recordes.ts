import { somarTemporada, type Historia, type Placar } from '../../core/historia';
import type { CompeticaoCopa, CompeticaoLiga, Piramide, SaveFutebol } from './tipos';

export const chaveDaLiga = (l: Pick<CompeticaoLiga, 'piramide' | 'divisao'>): string =>
  `liga:${l.piramide}:${String(l.divisao)}`;

export const chaveDaCopa = (c: Pick<CompeticaoCopa, 'copa' | 'pais'>): string =>
  `copa:${c.copa}:${c.pais ?? ''}`;

/** Pirâmides em que há técnico humano (ou a do início, se ninguém tem clube). */
export const piramidesDosHumanos = (save: SaveFutebol): Set<Piramide> => {
  if (save.modo.tipo === 'classico') return new Set(['CLASSICO']);
  const paises = Object.values(save.tecnicos).flatMap((t) => {
    const clube =
      t.controle.tipo === 'humano' && t.clubeId !== null ? save.clubes[t.clubeId] : undefined;
    return clube === undefined ? [] : [clube.pais];
  });
  return new Set(paises.length === 0 ? [save.modo.pais] : paises);
};

const placar = (
  ano: number,
  j: { mandante: string; visitante: string; golsMandante: number; golsVisitante: number },
): Placar => {
  const casa = j.golsMandante >= j.golsVisitante;
  return {
    ano,
    vencedor: casa ? j.mandante : j.visitante,
    perdedor: casa ? j.visitante : j.mandante,
    pro: Math.max(j.golsMandante, j.golsVisitante),
    contra: Math.min(j.golsMandante, j.golsVisitante),
  };
};

/**
 * Fecha a temporada no livro de recordes: campeões de todas as competições; artilheiros e
 * goleadas, só da pirâmide dos técnicos humanos. `campeoes` traz o campeão de cada liga.
 */
export const historiaDaTemporada = (
  save: SaveFutebol,
  campeoes: readonly { liga: CompeticaoLiga; clubeId: string }[],
): Historia => {
  const minhas = piramidesDosHumanos(save);
  const ligas = Object.values(save.competicoes).filter((l) => minhas.has(l.piramide));
  const clubeDe = new Map(
    Object.values(save.clubes).flatMap((c) => c.elenco.map((id) => [id, c.id] as const)),
  );
  return somarTemporada(save.historia, {
    campeoes: [
      ...campeoes.map((c) => ({ competicao: chaveDaLiga(c.liga), clubeId: c.clubeId })),
      ...Object.values(save.copas).flatMap((c) =>
        c.campeao === null ? [] : [{ competicao: chaveDaCopa(c), clubeId: c.campeao }],
      ),
    ],
    marcas: ligas.flatMap((l) =>
      Object.entries(l.artilharia).flatMap(([id, valor]) => {
        const j = save.jogadores[id];
        return j === undefined
          ? []
          : [
              {
                tipo: 'gols',
                nome: j.nome,
                clubeId: clubeDe.get(id) ?? '',
                ano: save.temporada,
                valor,
              },
            ];
      }),
    ),
    placares: ligas.flatMap((l) => l.jogos.map((j) => placar(save.temporada, j))),
  });
};
