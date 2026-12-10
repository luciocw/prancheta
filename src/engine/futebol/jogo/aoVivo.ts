import {
  relogioDe,
  totalDeInstantes,
  type EventoPartida,
  type Relogio,
  type ResultadoPartida,
} from '../partida';
import type { PartidaJogada } from './rodada';
import type { JogoDisputado } from './tipos';

/**
 * Rodada ao vivo: o relógio é o do jogo do técnico. Os demais jogos mostram o que aconteceu
 * até o mesmo minuto do relógio deles, para todos andarem juntos.
 */
export const chaveDoRelogio = (r: Relogio): number =>
  r.periodo * 10_000 + r.minuto * 100 + r.acrescimo;

/** Até onde a rodada foi mostrada, a partir do instante t do jogo principal (t lances já jogados). */
export const chaveNoInstante = (t: number, principal: ResultadoPartida): number => {
  if (t <= 0) return -1;
  if (t >= totalDeInstantes(principal.duracao)) return Number.POSITIVE_INFINITY;
  return chaveDoRelogio(relogioDe(t - 1, principal.duracao));
};

export type EventoVisivel = Extract<
  EventoPartida,
  { tipo: 'gol' | 'amarelo' | 'vermelho' | 'lesao' | 'substituicao' | 'cobranca' }
>;

const ehVisivel = (e: EventoPartida): e is EventoVisivel =>
  e.tipo === 'gol' ||
  e.tipo === 'amarelo' ||
  e.tipo === 'vermelho' ||
  e.tipo === 'lesao' ||
  e.tipo === 'substituicao' ||
  e.tipo === 'cobranca';

export type EventoNoRelogio = { evento: EventoVisivel; relogio: Relogio; chave: number };

/** Eventos de um jogo até a chave dada, já com o minuto de cada um. */
export const eventosAte = (r: ResultadoPartida, chave: number): EventoNoRelogio[] =>
  r.eventos.filter(ehVisivel).flatMap((evento) => {
    const relogio = relogioDe(evento.t, r.duracao);
    const k = chaveDoRelogio(relogio);
    return k <= chave ? [{ evento, relogio, chave: k }] : [];
  });

export const placarAte = (r: ResultadoPartida, chave: number): readonly [number, number] => {
  const placar: [number, number] = [0, 0];
  for (const { evento } of eventosAte(r, chave))
    if (evento.tipo === 'gol') placar[evento.lado] += 1;
  return placar;
};

/** Os jogos da rodada como se ela acabasse agora, para a classificação ao vivo. */
export const parciaisDaRodada = (
  jogadas: readonly PartidaJogada[],
  chave: number,
  competicaoId: string,
): JogoDisputado[] =>
  jogadas
    .filter((j) => j.partida.competicaoId === competicaoId)
    .map(({ partida, resultado }) => {
      const [golsMandante, golsVisitante] = placarAte(resultado, chave);
      return {
        rodada: partida.rodada,
        mandante: partida.mandante,
        visitante: partida.visitante,
        golsMandante,
        golsVisitante,
      };
    });

/** Minuto para mostrar no relógio: "45+2" no acréscimo. */
export const minutoNaTela = (r: Relogio): string =>
  r.acrescimo > 0 ? `${r.minuto}+${r.acrescimo}` : `${r.minuto}`;
