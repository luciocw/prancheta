import { describe, expect, it } from 'vitest';
import { maiorSequenciaDeMando, turno, turnoEReturno } from '../../src/engine/core/calendario';

const times = (n: number): string[] => Array.from({ length: n }, (_, i) => `t${i}`);

describe('calendário em rodízio', () => {
  for (const n of [4, 6, 12, 16, 20]) {
    it(`com ${n} times, cada um joga uma vez por rodada e enfrenta todos em casa e fora`, () => {
      const ids = times(n);
      const rodadas = turnoEReturno(ids);
      expect(rodadas).toHaveLength(2 * (n - 1));
      for (const r of rodadas) {
        const jogando = r.flatMap((j) => [j.mandante, j.visitante]);
        expect(new Set(jogando).size).toBe(n);
      }
      const confrontos = new Set(rodadas.flat().map((j) => `${j.mandante}>${j.visitante}`));
      expect(confrontos.size).toBe(n * (n - 1));
    });

    it(`com ${n} times, ninguém joga três vezes seguidas no mesmo mando`, () => {
      const ids = times(n);
      const rodadas = turnoEReturno(ids);
      for (const id of ids) expect(maiorSequenciaDeMando(rodadas, id)).toBeLessThanOrEqual(2);
    });
  }

  it('o returno espelha o turno com o mando invertido', () => {
    const ids = times(16);
    const ida = turno(ids);
    const tudo = turnoEReturno(ids);
    const volta = tudo.slice(15);
    for (const jogo of ida.flat()) {
      expect(volta.flat()).toContainEqual({ mandante: jogo.visitante, visitante: jogo.mandante });
    }
  });

  it('no turno único o mando fica equilibrado', () => {
    const ids = times(16);
    const jogos = turno(ids).flat();
    for (const id of ids) {
      const emCasa = jogos.filter((j) => j.mandante === id).length;
      expect(emCasa === 7 || emCasa === 8).toBe(true);
    }
  });

  it('com número ímpar, um time folga por rodada', () => {
    const rodadas = turnoEReturno(times(5));
    expect(rodadas).toHaveLength(10);
    for (const r of rodadas) expect(r).toHaveLength(2);
  });
});
