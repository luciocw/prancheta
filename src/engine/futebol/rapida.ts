import type { Rng } from '../core/rng';
import { PARTIDA, POSTURA } from './parametros';
import {
  calcularPosse,
  probabilidadeDeGol,
  setoresIniciais,
  type EventoPartida,
  type Lado,
  type OpcoesPartida,
  type ResultadoPartida,
  type TimeNaPartida,
} from './partida';

/** Duração média de um jogo com acréscimos (45 + 2 + 45 + 4). */
const MINUTOS_MEDIOS = 96;

/**
 * Média de gols esperada de cada time, com as mesmas forças de setor do motor completo.
 * Serve para a simulação rápida (seção 4.5) e para estimativas da IA.
 */
export const golsEsperados = (
  times: readonly [TimeNaPartida, TimeNaPartida],
  mando: boolean,
): [number, number] => {
  const [a, b] = setoresIniciais(times, mando);
  const posse = calcularPosse(a.MEI, b.MEI);
  const ritmo =
    POSTURA[times[0].escalacao.postura].ritmo * POSTURA[times[1].escalacao.postura].ritmo;
  const media = (s: typeof a, d: typeof a, p: number): number => {
    const pGol =
      PARTIDA.penaltiParcela * PARTIDA.penaltiConversao +
      (1 - PARTIDA.penaltiParcela) * probabilidadeDeGol(s.ATA, d.DEF, d.GOL);
    return MINUTOS_MEDIOS * PARTIDA.chanceBase * ritmo * p * pGol;
  };
  return [media(a, b, posse[0]), media(b, a, posse[1])];
};

const autorDoGol = (rng: Rng, time: TimeNaPartida): string => {
  const pesos = { G: 0, D: 1, M: 3, A: 6 } as const;
  const tit = time.escalacao.titulares;
  const i = rng.indicePonderado(
    tit.map((t) => pesos[t.lugar] * (time.jogadores.get(t.jogadorId)?.forca ?? 0)),
  );
  return tit[i]?.jogadorId ?? '';
};

/**
 * Simulação rápida (seção 4.5): gols por Poisson com a média das mesmas forças de setor.
 * Usada nos jogos que o jogador não está vendo (outros países, IA contra IA).
 */
export const simularRapida = (
  times: readonly [TimeNaPartida, TimeNaPartida],
  opcoes: OpcoesPartida,
  rng: Rng,
): ResultadoPartida => {
  const medias = golsEsperados(times, opcoes.mando);
  const eventos: EventoPartida[] = [];
  const gols: [number, number] = [0, 0];
  for (const lado of [0, 1] as const) {
    gols[lado] = rng.poisson(medias[lado]);
    for (let g = 0; g < gols[lado]; g++) {
      eventos.push({
        tipo: 'gol',
        t: rng.inteiro(0, 94),
        lado,
        jogadorId: autorDoGol(rng, times[lado]),
        penalti: false,
      });
    }
    const amarelos = rng.poisson(PARTIDA.amareloPorMinuto * MINUTOS_MEDIOS);
    for (let k = 0; k < amarelos; k++) {
      const tit = times[lado].escalacao.titulares;
      const alvo = tit.length > 0 ? rng.escolher(tit).jogadorId : '';
      eventos.push({ tipo: 'amarelo', t: rng.inteiro(0, 94), lado, jogadorId: alvo });
    }
  }
  eventos.sort((x, y) => x.t - y.t);
  let penaltis: [number, number] | null = null;
  const ida = opcoes.agregado ?? [0, 0];
  const soma = (): [number, number] => [gols[0] + ida[0], gols[1] + ida[1]];
  const quem = (): Lado | null => {
    const [a, b] = opcoes.mataMata ? soma() : gols;
    return a > b ? 0 : b > a ? 1 : null;
  };
  let vencedor: Lado | null = quem();
  let prorrogacao = false;
  if (vencedor === null && opcoes.mataMata && opcoes.agregado !== undefined) {
    const a = rng.inteiro(2, 5);
    penaltis = rng.chance(0.5) ? [a + 1, a] : [a, a + 1];
    vencedor = penaltis[0] > penaltis[1] ? 0 : 1;
  } else if (vencedor === null && opcoes.mataMata) {
    prorrogacao = true;
    const extra = [rng.poisson(medias[0] / 3), rng.poisson(medias[1] / 3)];
    gols[0] += extra[0] ?? 0;
    gols[1] += extra[1] ?? 0;
    vencedor = gols[0] > gols[1] ? 0 : gols[1] > gols[0] ? 1 : null;
    if (vencedor === null) {
      const a = rng.inteiro(2, 5);
      const b = rng.chance(0.5) ? a + 1 : Math.max(0, a - 1);
      penaltis = [a, b === a ? a + 1 : b];
      vencedor = penaltis[0] > penaltis[1] ? 0 : 1;
    }
  }
  return {
    gols,
    penaltis,
    vencedor,
    eventos,
    duracao: { primeiro: 47, segundo: 49, prorrogacao },
    participantes: [
      times[0].escalacao.titulares.map((t) => t.jogadorId),
      times[1].escalacao.titulares.map((t) => t.jogadorId),
    ],
    posse: [0.5, 0.5],
  };
};
