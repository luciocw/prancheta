import { describe, expect, it } from 'vitest';
import { classificar, type ResultadoJogo } from '../../src/engine/core/tabela';

const jogo = (mandante: string, visitante: string, gm: number, gv: number): ResultadoJogo => ({
  mandante,
  visitante,
  golsMandante: gm,
  golsVisitante: gv,
});

describe('tabela', () => {
  it('soma pontos, vitórias, gols', () => {
    const t = classificar(['a', 'b'], [jogo('a', 'b', 2, 1), jogo('b', 'a', 1, 1)]);
    expect(t[0]).toMatchObject({
      clubeId: 'a',
      pontos: 4,
      vitorias: 1,
      empates: 1,
      golsPro: 3,
      golsContra: 2,
    });
    expect(t[1]).toMatchObject({ clubeId: 'b', pontos: 1, derrotas: 1 });
  });

  it('desempata por vitórias antes do saldo', () => {
    // a: 1V 0E 1D (3 pts, saldo -2) ; b: 0V 3E (3 pts, saldo 0)
    const r = [
      jogo('a', 'x', 1, 0),
      jogo('a', 'y', 0, 3),
      jogo('b', 'x', 0, 0),
      jogo('b', 'y', 1, 1),
      jogo('b', 'z', 2, 2),
    ];
    const t = classificar(['a', 'b', 'x', 'y', 'z'], r);
    const ordem = t.map((l) => l.clubeId);
    expect(ordem.indexOf('a')).toBeLessThan(ordem.indexOf('b'));
  });

  it('desempata por saldo e depois por gols marcados', () => {
    const r = [jogo('a', 'x', 3, 1), jogo('b', 'x', 2, 0), jogo('c', 'x', 4, 3)];
    const t = classificar(['a', 'b', 'c', 'x'], r).map((l) => l.clubeId);
    expect(t.slice(0, 3)).toEqual(['a', 'b', 'c']);
  });

  it('usa o confronto direto quando tudo mais empata', () => {
    // a e b: mesma campanha geral (3 pts, saldo 0, 1 gol); a venceu b
    const r = [jogo('a', 'b', 1, 0), jogo('x', 'a', 1, 0), jogo('b', 'y', 1, 0)];
    for (const semente of [1, 2, 3, 4, 5]) {
      const t = classificar(['b', 'a', 'x', 'y'], r, semente).map((l) => l.clubeId);
      expect(t.indexOf('a')).toBeLessThan(t.indexOf('b'));
    }
    const t = classificar(['a', 'b', 'x', 'y'], r).map((l) => l.clubeId);
    expect(t.indexOf('a')).toBeLessThan(t.indexOf('b'));
  });

  it('o sorteio é estável para a mesma semente', () => {
    const t1 = classificar(['a', 'b', 'c'], [], 7).map((l) => l.clubeId);
    const t2 = classificar(['a', 'b', 'c'], [], 7).map((l) => l.clubeId);
    expect(t1).toEqual(t2);
  });
});
