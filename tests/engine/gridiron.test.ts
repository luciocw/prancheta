import { describe, expect, it } from 'vitest';
import { TIMES_GRIDIRON } from '../../src/data/gerado/gridiron-times';
import { Rng } from '../../src/engine/core/rng';
import {
  conferenciasCruzadas,
  tabelaNacional,
  turnoMaisTres,
  type VagaNacional,
} from '../../src/engine/gridiron/calendario';
import { aproveitamento, classificarGridiron } from '../../src/engine/gridiron/classificacao';
import { criarTimesGridiron } from '../../src/engine/gridiron/geracao';
import { definicaoDe } from '../../src/engine/gridiron/ligas';
import { simularPartidaGridiron } from '../../src/engine/gridiron/partida';
import { proximaFase, type FaseJogada } from '../../src/engine/gridiron/playoffs';
import { aplicarAcessos, simularTemporadaGridiron } from '../../src/engine/gridiron/temporada';
import { bonusReputacao, titulares, unidadesUniformes } from '../../src/engine/gridiron/unidades';

const vagas: VagaNacional[] = Array.from({ length: 32 }, (_, i) => ({
  id: `t${String(i)}`,
  conferencia: Math.floor(i / 16),
  divisao: Math.floor((i % 16) / 4),
  posicao: i % 4,
}));

describe('partida do gridiron', () => {
  it('é determinística para a mesma semente', () => {
    const a = simularPartidaGridiron(
      Rng.daSemente(5),
      unidadesUniformes(70),
      unidadesUniformes(66),
    );
    const b = simularPartidaGridiron(
      Rng.daSemente(5),
      unidadesUniformes(70),
      unidadesUniformes(66),
    );
    expect(a).toEqual(b);
  });

  it('o placar bate com o relato das campanhas', () => {
    const rng = Rng.daSemente(9);
    for (let i = 0; i < 200; i++) {
      const p = simularPartidaGridiron(rng, unidadesUniformes(75), unidadesUniformes(75), {
        prorrogacao: 'ateVencer',
      });
      expect(p.placar[0]).not.toBe(p.placar[1]);
      const ultimo = p.eventos[p.eventos.length - 1];
      expect(ultimo?.placar).toEqual(p.placar);
      const pts = [0, 0];
      for (const e of p.eventos) {
        if (e.tipo === 'td') pts[e.lado] = (pts[e.lado] ?? 0) + (e.pontoExtra ? 7 : 6);
        if (e.tipo === 'fg') pts[e.lado] = (pts[e.lado] ?? 0) + 3;
      }
      expect(pts).toEqual([...p.placar]);
    }
  });
});

describe('tabela da Liga Nacional (formato da NFL)', () => {
  const semanas = tabelaNacional(Rng.daSemente(3), vagas, 2027);
  const jogos = semanas.flat();

  it('272 jogos em 18 semanas, 17 por time, 8 ou 9 em casa', () => {
    expect(semanas).toHaveLength(18);
    expect(jogos).toHaveLength(272);
    for (const v of vagas) {
      expect(jogos.filter((j) => j.mandante === v.id || j.visitante === v.id)).toHaveLength(17);
      const casa = jogos.filter((j) => j.mandante === v.id).length;
      expect(casa === 8 || casa === 9).toBe(true);
    }
  });

  it('cada time joga no máximo uma vez por semana e folga uma vez entre as semanas 5 e 14', () => {
    for (const v of vagas) {
      const folgas: number[] = [];
      semanas.forEach((s, i) => {
        const n = s.filter((j) => j.mandante === v.id || j.visitante === v.id).length;
        expect(n).toBeLessThanOrEqual(1);
        if (n === 0) folgas.push(i + 1);
      });
      expect(folgas).toHaveLength(1);
      expect(folgas[0]).toBeGreaterThanOrEqual(5);
      expect(folgas[0]).toBeLessThanOrEqual(14);
    }
  });

  it('a semana 18 só tem jogos de divisão, e cada rival de divisão é enfrentado duas vezes', () => {
    const div = new Map(vagas.map((v) => [v.id, v.conferencia * 4 + v.divisao]));
    for (const j of semanas[17] ?? []) expect(div.get(j.mandante)).toBe(div.get(j.visitante));
    const a = vagas[0];
    const b = vagas[1];
    if (a === undefined || b === undefined) throw new Error('vagas');
    expect(
      jogos.filter((j) => [j.mandante, j.visitante].sort().join() === [a.id, b.id].sort().join()),
    ).toHaveLength(2);
  });
});

describe('formatos das outras ligas', () => {
  it('Primavera e Liga Austríaca: 10 jogos; Brasil D1/D2: 7 na conferência e 3 contra a outra', () => {
    const oito = Array.from({ length: 8 }, (_, i) => `x${String(i)}`);
    const r = turnoMaisTres(oito);
    for (const id of oito)
      expect(r.flat().filter((j) => j.mandante === id || j.visitante === id)).toHaveLength(10);
    const norte = oito;
    const sul = oito.map((x) => `s${x}`);
    const c = conferenciasCruzadas(norte, sul).flat();
    for (const id of norte) {
      const meus = c.filter((j) => j.mandante === id || j.visitante === id);
      expect(meus).toHaveLength(10);
      expect(
        meus.filter((j) => sul.includes(j.mandante) || sul.includes(j.visitante)),
      ).toHaveLength(3);
    }
  });
});

describe('classificação', () => {
  it('empate vale meia vitória e o confronto direto desempata', () => {
    const r = [
      { mandante: 'a', visitante: 'b', pontosMandante: 20, pontosVisitante: 17 },
      { mandante: 'b', visitante: 'c', pontosMandante: 30, pontosVisitante: 0 },
      { mandante: 'c', visitante: 'a', pontosMandante: 10, pontosVisitante: 10 },
    ];
    const t = classificarGridiron(['a', 'b', 'c'], r);
    expect(aproveitamento(t[0] ?? { jogos: 0, vitorias: 0, empates: 0 })).toBe(0.75);
    expect(t.map((l) => l.timeId)).toEqual(['a', 'b', 'c']);
  });
});

describe('mata-mata', () => {
  it('Liga Nacional: 14 times, 13 jogos, o cabeça 1 folga e enfrenta o pior que sobrou (aqui, o 7º)', () => {
    const sementes = [vagas.slice(0, 7).map((v) => v.id), vagas.slice(16, 23).map((v) => v.id)];
    const formato = definicaoDe('US1', 1).formato;
    const fases: FaseJogada[] = [];
    let jogos = 0;
    for (
      let c = proximaFase(formato, sementes, fases);
      c !== null;
      c = proximaFase(formato, sementes, fases)
    ) {
      jogos += c.length;
      // o visitante sempre vence (zebra máxima)
      fases.push({ confrontos: c, vencedores: c.map((x) => x.fora) });
    }
    expect(jogos).toBe(13);
    const divisional = fases[1]?.confrontos ?? [];
    expect(divisional.find((x) => x.casa === 't0')?.fora).toBe('t6');
    expect(fases[3]?.confrontos[0]?.neutro).toBe(true);
  });
});

describe('mundo do gridiron', () => {
  it('cria 152 times com 53 jogadores na Liga Nacional e importados dentro do limite', () => {
    const times = criarTimesGridiron(Rng.daSemente(1), TIMES_GRIDIRON, 1);
    expect(times).toHaveLength(152);
    for (const t of times) {
      expect(t.elenco).toHaveLength(t.liga === 'US1' ? 53 : 40);
      expect(titulares(t.elenco)).toHaveLength(24);
      expect(t.elenco.filter((j) => j.importado).length).toBeLessThanOrEqual(
        definicaoDe(t.liga, t.divisao).importados,
      );
    }
  });

  it('o bônus de reputação fica entre −12% e +12%', () => {
    expect(bonusReputacao(95, 'US1')).toBeCloseTo(0.12);
    expect(bonusReputacao(5, 'US1')).toBeCloseTo(-0.12);
    expect(bonusReputacao(65, 'BR')).toBeCloseTo(0.06);
    expect(bonusReputacao(50, 'DE')).toBe(0);
  });

  it('acesso e rebaixamento trocam os times de divisão e mantêm o tamanho dos grupos', () => {
    const rng = Rng.daSemente(42);
    const times = criarTimesGridiron(rng, TIMES_GRIDIRON, 1);
    const tamanhos = (): string =>
      [...new Set(times.map((t) => `${t.liga}-${String(t.divisao)}-${t.grupo ?? ''}`))]
        .sort()
        .map(
          (k) =>
            `${k}:${String(times.filter((t) => `${t.liga}-${String(t.divisao)}-${t.grupo ?? ''}` === k).length)}`,
        )
        .join(',');
    const antes = tamanhos();
    const resumos = simularTemporadaGridiron(rng, times, 1);
    aplicarAcessos(times, resumos);
    expect(tamanhos()).toBe(antes);
    const br2 = resumos.find((r) => r.liga === 'BR' && r.divisao === 2);
    expect(br2?.sobem).toHaveLength(2);
    for (const id of br2?.sobem ?? []) expect(times.find((t) => t.id === id)?.divisao).toBe(1);
  });
});
