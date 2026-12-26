import type { LigaGridiron } from '../../../data/tipos';
import { somarTemporada, type Historia } from '../../core/historia';
import { ehClassico } from '../rivais';
import type { ResumoDivisao } from '../temporada';
import type { SaveGridiron } from './tipos';

export const chaveDaDivisao = (d: { liga: LigaGridiron; divisao: number }): string =>
  `${d.liga}:${String(d.divisao)}`;

/** Marcas guardadas, na ordem da tela. */
export const MARCAS = ['passe', 'corrida', 'recebido', 'sacks'] as const;

/**
 * Fecha a temporada no livro de recordes: campeões das seis ligas; marcas e placares, só da liga
 * do técnico, porque temporadas de tamanhos diferentes não se comparam.
 */
export const historiaDaTemporada = (
  save: SaveGridiron,
  resumos: readonly ResumoDivisao[],
  liga: LigaGridiron | null,
): Historia =>
  somarTemporada(save.historia, {
    campeoes: resumos.flatMap((r) =>
      r.campeao === null ? [] : [{ competicao: chaveDaDivisao(r), clubeId: r.campeao }],
    ),
    marcas: save.times
      .filter((t) => t.liga === liga)
      .flatMap((t) =>
        t.elenco.flatMap((j) =>
          MARCAS.map((m) => ({
            tipo: `${t.liga}:${m}`,
            nome: j.nome,
            clubeId: t.id,
            ano: save.ano,
            valor: save.numeros[j.id]?.[m] ?? 0,
          })),
        ),
      ),
    placares: save.divisoes
      .filter((d) => d.liga === liga)
      .flatMap((d) =>
        d.resultados.map((r) => {
          const casa = r.pontosMandante >= r.pontosVisitante;
          return {
            ano: save.ano,
            vencedor: casa ? r.mandante : r.visitante,
            perdedor: casa ? r.visitante : r.mandante,
            pro: Math.max(r.pontosMandante, r.pontosVisitante),
            contra: Math.min(r.pontosMandante, r.pontosVisitante),
          };
        }),
      ),
  });

/** Vitórias menos derrotas em clássicos na temporada regular, até 3 para cada lado. */
export const saldoDeClassicos = (save: SaveGridiron, timeId: string): number => {
  let saldo = 0;
  for (const d of save.divisoes)
    for (const r of d.resultados) {
      if (!ehClassico(r.mandante, r.visitante)) continue;
      if (r.mandante === timeId) saldo += Math.sign(r.pontosMandante - r.pontosVisitante);
      if (r.visitante === timeId) saldo += Math.sign(r.pontosVisitante - r.pontosMandante);
    }
  return Math.max(-3, Math.min(3, saldo));
};
