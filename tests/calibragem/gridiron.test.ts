import { afterAll, describe, expect, it } from 'vitest';
import { TIMES_GRIDIRON } from '../../src/data/gerado/gridiron-times';
import { Rng } from '../../src/engine/core/rng';
import { aproveitamento } from '../../src/engine/gridiron/classificacao';
import { criarTimesGridiron } from '../../src/engine/gridiron/geracao';
import { simularPartidaGridiron } from '../../src/engine/gridiron/partida';
import {
  aplicarAcessos,
  posicoesNacional,
  simularTemporadaGridiron,
} from '../../src/engine/gridiron/temporada';
import { PLANO_PADRAO, type PlanoDeJogo, type Unidades } from '../../src/engine/gridiron/tipos';
import { forcaTitulares, unidadesUniformes } from '../../src/engine/gridiron/unidades';

/** Metas do doc 04, seções 4, 5.3 e 8. Cada linha: métrica, referência, resultado. */
const relatorio: [string, string, string][] = [];
const pct = (x: number): string => `${(100 * x).toFixed(1)}%`;
const registrar = (metrica: string, meta: string, resultado: string): void => {
  relatorio.push([metrica, meta, resultado]);
};

afterAll(() => {
  const largura = Math.max(...relatorio.map((l) => l[0].length));
  console.log('\nCalibragem do motor do gridiron (doc 04)\n');
  for (const [m, meta, r] of relatorio)
    console.log(`${m.padEnd(largura)} | ${meta.padEnd(16)} | ${r}`);
});

const vence = (
  rng: Rng,
  n: number,
  a: Unidades,
  b: Unidades,
  pa: PlanoDeJogo = PLANO_PADRAO,
  pb: PlanoDeJogo = PLANO_PADRAO,
): number => {
  let v = 0;
  for (let i = 0; i < n; i++) {
    const p = simularPartidaGridiron(rng, a, b, {
      planos: [pa, pb],
      mando: false,
      prorrogacao: 'ateVencer',
    });
    if (p.placar[0] > p.placar[1]) v++;
  }
  return v / n;
};

describe('motor de partida do gridiron: metas do doc 04, seção 5.3 (NFL 2021–2025, nflverse)', () => {
  const rng = Rng.daSemente(1998);

  it('times equivalentes (80 × 80, com mando e prorrogação da temporada regular)', () => {
    const N = 30_000;
    const u = unidadesUniformes(80);
    let pts = 0;
    let td = 0;
    let fg = 0;
    let to = 0;
    let punts = 0;
    let campanhas = 0;
    let casa = 0;
    let decididos = 0;
    let prorrogacao = 0;
    let m3 = 0;
    let m7 = 0;
    for (let i = 0; i < N; i++) {
      const p = simularPartidaGridiron(rng, u, u, { prorrogacao: 'nflRegular' });
      pts += p.placar[0] + p.placar[1];
      for (const e of p.estatisticas) {
        td += e.td;
        fg += e.fg;
        to += e.turnovers;
        punts += e.punts;
        campanhas += e.campanhas;
      }
      if (p.placar[0] !== p.placar[1]) {
        decididos++;
        if (p.placar[0] > p.placar[1]) casa++;
      }
      if (p.prorrogacao) prorrogacao++;
      const m = Math.abs(p.placar[0] - p.placar[1]);
      if (m === 3) m3++;
      if (m === 7) m7++;
    }
    const t = 2 * N;
    registrar('Pontos por time', '22,5', (pts / t).toFixed(1));
    registrar('Touchdowns por time', '2,43', (td / t).toFixed(2));
    registrar('Field goals por time', '1,71', (fg / t).toFixed(2));
    registrar('Turnovers por time', '1,09', (to / t).toFixed(2));
    registrar('Vitória do mandante', '54,1%', pct(casa / decididos));
    registrar('Jogos com prorrogação', '6,1%', pct(prorrogacao / N));
    registrar('Empates por temporada (272)', '0,8', (((N - decididos) / N) * 272).toFixed(1));
    registrar('Decididos por 3 pontos', '14,6%', pct(m3 / N));
    registrar('Decididos por 7 pontos', '7,7%', pct(m7 / N));
    registrar(
      'Punts e campanhas por time',
      '—',
      `${(punts / t).toFixed(1)} e ${(campanhas / t).toFixed(1)}`,
    );
    expect(pts / t).toBeGreaterThan(21.5);
    expect(pts / t).toBeLessThan(23.5);
    expect(td / t).toBeGreaterThan(2.3);
    expect(td / t).toBeLessThan(2.6);
    expect(fg / t).toBeGreaterThan(1.55);
    expect(fg / t).toBeLessThan(1.9);
    expect(to / t).toBeGreaterThan(0.95);
    expect(to / t).toBeLessThan(1.25);
    expect(casa / decididos).toBeGreaterThan(0.52);
    expect(casa / decididos).toBeLessThan(0.565);
    expect(prorrogacao / N).toBeGreaterThan(0.04);
    expect(prorrogacao / N).toBeLessThan(0.08);
    expect(m3 / N).toBeGreaterThan(0.12);
    expect(m3 / N).toBeLessThan(0.17);
    expect(m7 / N).toBeGreaterThan(0.055);
    expect(m7 / N).toBeLessThan(0.09);
  });

  it('vantagem de Força em campo neutro', () => {
    const oito = vence(rng, 20_000, unidadesUniformes(84), unidadesUniformes(76));
    const quatro = vence(rng, 20_000, unidadesUniformes(82), unidadesUniformes(78));
    registrar('+8 de Força vence', '70,5% (protót.)', pct(oito));
    registrar('+4 de Força vence', '60,6% (protót.)', pct(quatro));
    expect(oito).toBeGreaterThan(0.68);
    expect(oito).toBeLessThan(0.73);
    expect(quatro).toBeGreaterThan(0.58);
    expect(quatro).toBeLessThan(0.63);
  });

  it('o motor é relativo: liga fraca marca o mesmo que a forte', () => {
    let pts = 0;
    const N = 10_000;
    for (let i = 0; i < N; i++) {
      const p = simularPartidaGridiron(rng, unidadesUniformes(50), unidadesUniformes(50));
      pts += p.placar[0] + p.placar[1];
    }
    expect(pts / (2 * N)).toBeGreaterThan(21.5);
    expect(pts / (2 * N)).toBeLessThan(23.5);
  });
});

describe('equilíbrio do plano de jogo (doc 04, seção 4)', () => {
  const rng = Rng.daSemente(2026);
  const N = 12_000;
  const eq = unidadesUniformes(80);
  const forteNoPasse: Unidades = { ...eq, passe: 86, corrida: 74 };
  const forteNaCorrida: Unidades = { ...eq, passe: 74, corrida: 86 };
  const ataque = (a: PlanoDeJogo['ataque']): PlanoDeJogo => ({ ...PLANO_PADRAO, ataque: a });
  const defesa = (d: PlanoDeJogo['defesa']): PlanoDeJogo => ({ ...PLANO_PADRAO, defesa: d });

  it('cada ataque rende quando combina com o elenco', () => {
    const linhas = (['terrestre', 'equilibrado', 'aereo'] as const).map((a) => [
      vence(rng, N, eq, eq, ataque(a)),
      vence(rng, N, forteNoPasse, eq, ataque(a)),
      vence(rng, N, forteNaCorrida, eq, ataque(a)),
    ]);
    const [ter, equ, aer] = linhas;
    if (ter === undefined || equ === undefined || aer === undefined) throw new Error('tabela');
    registrar('Ataque (equil./passe/corrida)', 'terrestre', ter.map(pct).join(' · '));
    registrar('', 'equilibrado', equ.map(pct).join(' · '));
    registrar('', 'aéreo', aer.map(pct).join(' · '));
    expect(aer[1] ?? 0).toBeGreaterThan((equ[1] ?? 0) + 0.015);
    expect(ter[2] ?? 0).toBeGreaterThan((aer[2] ?? 0) + 0.015);
    for (const l of linhas) for (const x of l) expect(Math.abs(x - 0.5)).toBeLessThan(0.07);
  });

  it('cada defesa rende contra o ataque certo, e nenhuma domina', () => {
    const contra = (d: PlanoDeJogo['defesa']): number[] =>
      (['equilibrado', 'terrestre', 'aereo'] as const).map((a) =>
        vence(rng, N, eq, eq, defesa(d), ataque(a)),
      );
    const corrida = contra('fecharCorrida');
    const passe = contra('fecharPasse');
    const blitz = contra('blitz');
    registrar('Defesa (equil./terr./aéreo)', 'fechar corrida', corrida.map(pct).join(' · '));
    registrar('', 'fechar passe', passe.map(pct).join(' · '));
    registrar('', 'blitz', blitz.map(pct).join(' · '));
    expect(corrida[1] ?? 0).toBeGreaterThan(0.535);
    expect(corrida[2] ?? 1).toBeLessThan(0.47);
    expect(passe[2] ?? 0).toBeGreaterThan(0.52);
    expect(passe[1] ?? 1).toBeLessThan(0.49);
    for (const x of blitz) expect(Math.abs(x - 0.5)).toBeLessThan(0.025);
  });

  it('4ª descida e ritmo ficam perto do equilíbrio', () => {
    const quartas = (['conservador', 'normal', 'agressivo'] as const).map((q) =>
      vence(rng, N, eq, eq, { ...PLANO_PADRAO, quarta: q }),
    );
    registrar('4ª descida (cons./normal/agr.)', '49,3 · 50 · 51,2', quartas.map(pct).join(' · '));
    for (const x of quartas) expect(Math.abs(x - 0.5)).toBeLessThan(0.03);
    const forte = unidadesUniformes(84);
    const ritmos = (['gastar', 'acelerado'] as const).map((r) =>
      vence(rng, N, forte, eq, { ...PLANO_PADRAO, ritmo: r }),
    );
    registrar('Favorito (+4) gastando / acelerando', '59,7 · 60,9', ritmos.map(pct).join(' · '));
    expect(ritmos[1] ?? 0).toBeGreaterThan((ritmos[0] ?? 1) - 0.01);
  });
});

describe('ligas do gridiron (doc 04, seções 2 e 8)', () => {
  it('Liga Nacional: distribuição de vitórias perto da NFL real', () => {
    let melhor = 0;
    let pior = 0;
    let dp = 0;
    let empates = 0;
    const N = 30;
    for (let s = 0; s < N; s++) {
      const rng = Rng.daSemente(`nacional-${String(s)}`);
      const times = criarTimesGridiron(rng, TIMES_GRIDIRON, 1);
      const r = simularTemporadaGridiron(rng, times, 1).find((x) => x.liga === 'US1');
      if (r === undefined) throw new Error('sem Liga Nacional');
      const v = r.grupos.flatMap((g) => g.classificacao).map((l) => aproveitamento(l) * 17);
      melhor += Math.max(...v);
      pior += Math.min(...v);
      const m = v.reduce((a, b) => a + b, 0) / v.length;
      dp += Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
      empates += r.resultados.filter((x) => x.pontosMandante === x.pontosVisitante).length;
    }
    registrar('Melhor campanha (vitórias)', '13,8', (melhor / N).toFixed(1));
    registrar('Pior campanha', '2,8', (pior / N).toFixed(1));
    registrar('Desvio das vitórias', '3,12', (dp / N).toFixed(2));
    registrar('Empates por temporada', '0,8', (empates / N).toFixed(1));
    expect(melhor / N).toBeGreaterThan(13);
    expect(melhor / N).toBeLessThan(15.2);
    expect(pior / N).toBeGreaterThan(1.5);
    expect(pior / N).toBeLessThan(3.8);
    expect(dp / N).toBeGreaterThan(2.8);
    expect(dp / N).toBeLessThan(3.45);
  });

  it('as seis ligas jogam cinco temporadas com campeão, acesso e rebaixamento', () => {
    const rng = Rng.daSemente(1998);
    const times = criarTimesGridiron(rng, TIMES_GRIDIRON, 1);
    let posicoes = new Map<string, number>();
    const inicio = new Map<string, number[]>();
    const fim = new Map<string, number[]>();
    const forcas = (): Map<string, number[]> => {
      const m = new Map<string, number[]>();
      for (const t of times) {
        const k = `${t.liga}-${String(t.divisao)}`;
        m.set(k, [...(m.get(k) ?? []), forcaTitulares(t.elenco)]);
      }
      return m;
    };
    for (const [k, v] of forcas()) inicio.set(k, v);
    const campeoes = new Map<string, Set<string>>();
    for (let ano = 1; ano <= 5; ano++) {
      const resumos = simularTemporadaGridiron(
        rng.derivar(`ano-${String(ano)}`),
        times,
        ano,
        posicoes,
      );
      for (const r of resumos) {
        const k = `${r.liga}-${String(r.divisao)}`;
        if (r.campeao !== null) campeoes.set(k, (campeoes.get(k) ?? new Set()).add(r.campeao));
        const decide =
          !(r.liga === 'DE' && r.divisao === 2) && !(r.liga === 'BR' && r.divisao === 3);
        expect(r.campeao !== null, k).toBe(decide);
      }
      aplicarAcessos(times, resumos);
      posicoes = posicoesNacional(resumos);
    }
    for (const [k, v] of forcas()) fim.set(k, v);
    const media = (x: readonly number[]): number => x.reduce((a, b) => a + b, 0) / x.length;
    const contagem = new Map<string, number>();
    for (const t of times)
      contagem.set(
        `${t.liga}-${String(t.divisao)}`,
        (contagem.get(`${t.liga}-${String(t.divisao)}`) ?? 0) + 1,
      );
    expect(Object.fromEntries(contagem)).toEqual({
      'US1-1': 32,
      'US2-1': 8,
      'MX-1': 10,
      'DE-1': 14,
      'DE-2': 16,
      'AT-1': 8,
      'AT-2': 8,
      'BR-1': 16,
      'BR-2': 16,
      'BR-3': 24,
    });
    for (const [k, v] of inicio) {
      registrar(
        `Força ${k} e campeões em 5 anos`,
        '',
        `${media(v).toFixed(1)} → ${media(fim.get(k) ?? []).toFixed(1)} · ${String(campeoes.get(k)?.size ?? 0)}`,
      );
    }
  });
});
