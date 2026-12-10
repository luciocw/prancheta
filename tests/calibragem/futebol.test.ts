import { afterAll, describe, expect, it } from 'vitest';
import { Rng } from '../../src/engine/core/rng';
import { criarLiga, simularDivisao } from '../../src/engine/futebol/liga';
import { lote, timeHomogeneo } from './apoio';

/** Metas do doc 02, seção 4.4. Cada linha: métrica, meta, resultado. */
const relatorio: [string, string, string][] = [];
const pct = (x: number): string => `${(100 * x).toFixed(1)}%`;
const registrar = (metrica: string, meta: string, resultado: string): void => {
  relatorio.push([metrica, meta, resultado]);
};

afterAll(() => {
  const largura = Math.max(...relatorio.map((l) => l[0].length));
  console.log('\nCalibragem do motor de futebol (doc 02, seção 4.4)\n');
  for (const [m, meta, r] of relatorio)
    console.log(`${m.padEnd(largura)} | meta ${meta.padEnd(22)} | ${r}`);
});

describe('motor de partida do futebol: metas do doc 02', () => {
  const rng = Rng.daSemente(1998);

  it('times equivalentes (70 × 70, com mando)', () => {
    const a = timeHomogeneo(rng, 70);
    const b = timeHomogeneo(rng, 70);
    const r = lote(rng, 10_000, () => [a, b], true);
    registrar('Gols por jogo', '2,4 a 2,9', r.gols.toFixed(2));
    registrar(
      'Mandante / empate / visitante',
      '45 / 27 / 28 (±3)',
      `${pct(r.v)} / ${pct(r.e)} / ${pct(r.d)}`,
    );
    registrar('Amarelos por jogo', '3,5 a 5', r.amarelos.toFixed(2));
    registrar('Vermelhos por jogo', '0,15 a 0,30', r.vermelhos.toFixed(2));
    expect(r.gols).toBeGreaterThanOrEqual(2.4);
    expect(r.gols).toBeLessThanOrEqual(2.9);
    expect(r.v).toBeGreaterThanOrEqual(0.42);
    expect(r.v).toBeLessThanOrEqual(0.48);
    expect(r.e).toBeGreaterThanOrEqual(0.24);
    expect(r.e).toBeLessThanOrEqual(0.3);
    expect(r.d).toBeGreaterThanOrEqual(0.25);
    expect(r.d).toBeLessThanOrEqual(0.31);
    expect(r.amarelos).toBeGreaterThanOrEqual(3.5);
    expect(r.amarelos).toBeLessThanOrEqual(5);
    expect(r.vermelhos).toBeGreaterThanOrEqual(0.15);
    expect(r.vermelhos).toBeLessThanOrEqual(0.3);
  });

  it('time com +10 de Força vence de 58% a 64% em campo neutro', () => {
    const a = timeHomogeneo(rng, 75);
    const b = timeHomogeneo(rng, 65);
    const r = lote(rng, 10_000, () => [a, b], false);
    registrar('+10 de Força vence (neutro)', '58% a 64%', pct(r.v));
    expect(r.v).toBeGreaterThanOrEqual(0.58);
    expect(r.v).toBeLessThanOrEqual(0.64);
  });

  it('5-0-5 contra 4-4-2 de mesma Força fica abaixo de 40% de aproveitamento', () => {
    const a = timeHomogeneo(rng, 70, [5, 0, 5]);
    const b = timeHomogeneo(rng, 70);
    const r = lote(rng, 5_000, () => [a, b], false);
    registrar('5-0-5 contra 4-4-2', 'abaixo de 40%', pct(r.aproveitamento));
    expect(r.aproveitamento).toBeLessThan(0.4);
  });

  it('nenhuma postura domina: o encaixe funciona (pedra, papel e tesoura)', () => {
    const jogar = (
      minha: 'retranca' | 'equilibrada' | 'ofensiva',
      dele: 'retranca' | 'equilibrada' | 'ofensiva',
    ): number => {
      const a = timeHomogeneo(rng, 70, '4-4-2', minha);
      const b = timeHomogeneo(rng, 70, '4-4-2', dele);
      return lote(rng, 4_000, () => [a, b], false).aproveitamento;
    };
    const ofensivaContraEquilibrada = jogar('ofensiva', 'equilibrada');
    const retrancaContraOfensiva = jogar('retranca', 'ofensiva');
    const equilibradaContraRetranca = jogar('equilibrada', 'retranca');
    registrar('Ofensiva contra equilibrada', 'acima de 46%', pct(ofensivaContraEquilibrada));
    registrar('Retranca contra ofensiva', 'acima de 46%', pct(retrancaContraOfensiva));
    registrar('Equilibrada contra retranca', 'acima de 46%', pct(equilibradaContraRetranca));
    expect(ofensivaContraEquilibrada).toBeGreaterThan(0.46);
    expect(retrancaContraOfensiva).toBeGreaterThan(0.46);
    expect(equilibradaContraRetranca).toBeGreaterThan(0.46);
  });

  it('Série A com elencos gerados e técnicos da IA, 50 temporadas', () => {
    let gols = 0;
    let jogos = 0;
    let acima90 = 0;
    let campeao = 0;
    let lanterna = 0;
    let entreOs4 = 0;
    const T = 50;
    for (let s = 0; s < T; s++) {
      const liga = criarLiga(rng, 'BR', 1);
      const ids = liga.divisoes[0] ?? [];
      const r = simularDivisao(rng, liga, ids);
      for (const x of r.resultados) {
        gols += x.golsMandante + x.golsVisitante;
        jogos++;
      }
      const primeiro = r.tabela[0];
      const ultimo = r.tabela[r.tabela.length - 1];
      if (primeiro === undefined || ultimo === undefined) continue;
      if (primeiro.pontos / 90 > 0.9) acima90++;
      if (ids.indexOf(primeiro.clubeId) < 4) entreOs4++;
      campeao += primeiro.pontos;
      lanterna += ultimo.pontos;
    }
    registrar('Série A: gols por jogo', '2,4 a 2,9', (gols / jogos).toFixed(2));
    registrar('Série A: líder acima de 90%', 'menos de 1 em 50', `${acima90} em ${T}`);
    registrar(
      'Série A: campeão e lanterna (de 90)',
      'referência 62 e 22',
      `${(campeao / T).toFixed(0)} e ${(lanterna / T).toFixed(0)}`,
    );
    registrar('Série A: campeão entre os 4 mais fortes', 'referência 96%', pct(entreOs4 / T));
    expect(gols / jogos).toBeGreaterThanOrEqual(2.4);
    expect(gols / jogos).toBeLessThanOrEqual(2.9);
    expect(acima90).toBeLessThan(1);
  });

  it('a simulação rápida dá os mesmos números do motor completo', () => {
    const a = timeHomogeneo(rng, 75);
    const b = timeHomogeneo(rng, 65);
    const completa = lote(rng, 10_000, () => [a, b], true);
    const rapida = lote(rng, 10_000, () => [a, b], true, true);
    registrar(
      'Rápida × completa: gols',
      'diferença até 0,2',
      `${rapida.gols.toFixed(2)} × ${completa.gols.toFixed(2)}`,
    );
    registrar(
      'Rápida × completa: vitória',
      'diferença até 3 pontos',
      `${pct(rapida.v)} × ${pct(completa.v)}`,
    );
    expect(Math.abs(rapida.gols - completa.gols)).toBeLessThan(0.2);
    expect(Math.abs(rapida.v - completa.v)).toBeLessThan(0.03);
  });
});
