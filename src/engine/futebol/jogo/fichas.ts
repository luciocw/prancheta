import type { SaveFutebol, TemporadaDoJogador } from './tipos';

/**
 * Guarda a temporada na ficha de quem está num clube de técnico humano e de quem já passou por
 * um (doc 02, seção 5). Os outros não têm ficha: são milhares, e o save ficaria pesado.
 */
export const fichasDaTemporada = (
  save: SaveFutebol,
  campeoes: ReadonlySet<string>,
): Record<string, TemporadaDoJogador[]> => {
  const fichas = { ...save.carreiras };
  for (const c of Object.values(save.clubes)) {
    const humano = save.tecnicos[c.tecnicoId]?.controle.tipo === 'humano';
    for (const id of c.elenco) {
      const j = save.jogadores[id];
      const anteriores = fichas[id];
      if (j === undefined || (!humano && anteriores === undefined)) continue;
      fichas[id] = [
        ...(anteriores ?? []),
        {
          temporada: save.temporada,
          clubeId: c.id,
          jogos: j.jogos,
          gols: j.gols,
          forca: j.forca,
          titulo: campeoes.has(c.id),
        },
      ];
    }
  }
  return fichas;
};

/** Quem parou de jogar ou sumiu do mundo perde a ficha. */
export const semFichasPerdidas = (save: SaveFutebol): Record<string, TemporadaDoJogador[]> =>
  Object.fromEntries(
    Object.entries(save.carreiras).filter(([id]) => save.jogadores[id] !== undefined),
  );
