import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/engine/core/rng';
import { forcaDoTime } from '../../src/engine/futebol/geracao';
import { criarLiga, simularTemporadaDaLiga } from '../../src/engine/futebol/liga';

describe('temporada das quatro divisões do Brasil', () => {
  const rng = Rng.daSemente(2026);
  const liga = criarLiga(rng, 'BR', 1);

  it('cria 4 divisões de 16 com a Força das faixas do doc 02', () => {
    expect(liga.divisoes.map((d) => d.length)).toEqual([16, 16, 16, 16]);
    const forca = (id: string | undefined): number => {
      const c = id === undefined ? undefined : liga.clubes.get(id);
      return c === undefined ? 0 : forcaDoTime(c.elenco);
    };
    expect(forca(liga.divisoes[0]?.[0])).toBeCloseTo(86, 0);
    expect(forca(liga.divisoes[3]?.[15])).toBeCloseTo(42, 0);
  });

  it('roda a temporada inteira e troca 3 clubes entre cada par de divisões', () => {
    const { tabelas, divisoesSeguintes } = simularTemporadaDaLiga(rng, liga);
    for (const t of tabelas) {
      expect(t).toHaveLength(16);
      for (const l of t) expect(l.jogos).toBe(30);
    }
    expect(divisoesSeguintes.map((d) => d.length)).toEqual([16, 16, 16, 16]);
    for (let d = 0; d < 3; d++) {
      const sobem = tabelas[d + 1]?.slice(0, 3).map((l) => l.clubeId) ?? [];
      const caem = tabelas[d]?.slice(-3).map((l) => l.clubeId) ?? [];
      for (const id of sobem) expect(divisoesSeguintes[d]).toContain(id);
      for (const id of caem) expect(divisoesSeguintes[d + 1]).toContain(id);
    }
    // ninguém some nem duplica
    expect(new Set(divisoesSeguintes.flat()).size).toBe(64);
  });
});
