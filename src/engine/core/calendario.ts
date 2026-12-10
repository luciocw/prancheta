import type { Jogo, Rodada } from './tipos';

const FOLGA = -1;

/**
 * Turno pela tabela de Berger (método do círculo), com mando alternado: cada time joga
 * metade dos jogos em casa (±1) e nunca mais de duas vezes seguidas em casa ou fora.
 * Com número ímpar de times, um folga por rodada.
 */
export const turno = (ids: readonly string[]): Rodada[] => {
  const n = ids.length % 2 === 0 ? ids.length : ids.length + 1;
  const m = n - 1;
  const nome = (i: number): string | null => (i === FOLGA ? null : (ids[i] ?? null));
  const fixo = ids.length % 2 === 0 ? m : FOLGA;
  const rodadas: Rodada[] = [];
  for (let r = 0; r < m; r++) {
    const pares: [number, number][] = [r % 2 === 0 ? [r, fixo] : [fixo, r]];
    for (let k = 1; k < n / 2; k++) {
      const a = (r + k) % m;
      const b = (r - k + m) % m;
      pares.push(k % 2 === 1 ? [b, a] : [a, b]);
    }
    const jogos: Jogo[] = [];
    for (const [casa, fora] of pares) {
      const mandante = nome(casa);
      const visitante = nome(fora);
      if (mandante !== null && visitante !== null) jogos.push({ mandante, visitante });
    }
    rodadas.push(jogos);
  }
  return rodadas;
};

const inverter = (rodada: Rodada): Rodada =>
  rodada.map((j) => ({ mandante: j.visitante, visitante: j.mandante }));

/**
 * Turno e returno espelhados: o returno repete os confrontos do turno com o mando invertido.
 * A primeira rodada do turno vira a última do returno, o que evita três jogos seguidos
 * no mesmo mando na virada do turno (doc 03, seção 4).
 */
export const turnoEReturno = (ids: readonly string[]): Rodada[] => {
  const ida = turno(ids);
  const volta = ida.map(inverter);
  const [primeira, ...resto] = volta;
  return primeira === undefined ? ida : [...ida, ...resto, primeira];
};

/** Maior sequência de jogos seguidos em casa ou fora de um time. */
export const maiorSequenciaDeMando = (rodadas: readonly Rodada[], id: string): number => {
  let maior = 0;
  let atual = 0;
  let ultimo: boolean | null = null;
  for (const rodada of rodadas) {
    const jogo = rodada.find((j) => j.mandante === id || j.visitante === id);
    if (jogo === undefined) continue;
    const emCasa = jogo.mandante === id;
    atual = emCasa === ultimo ? atual + 1 : 1;
    ultimo = emCasa;
    maior = Math.max(maior, atual);
  }
  return maior;
};
