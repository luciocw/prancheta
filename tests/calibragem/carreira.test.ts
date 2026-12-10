import { describe, expect, it } from 'vitest';
import { bonusDoTecnico } from '../../src/engine/futebol/carreira/carreira';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';

const soIA = (save: SaveFutebol): SaveFutebol => {
  const h = save.tecnicos[ID_HUMANO];
  if (h === undefined) return save;
  return {
    ...save,
    tecnicos: { ...save.tecnicos, [ID_HUMANO]: { ...h, controle: { tipo: 'ia' } } },
  };
};
const media = (xs: readonly number[]): number =>
  xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const desvio = (xs: readonly number[]): number => {
  const m = media(xs);
  return Math.sqrt(media(xs.map((x) => (x - m) ** 2)));
};

describe('carreira dos técnicos em 10 temporadas (doc 02, seção 7)', () => {
  it('troca de técnicos, permanência, reputação por divisão e efeito no rendimento', () => {
    let s = soIA(
      novoJogo({
        semente: 77,
        tecnicos: [{ nome: 'IA', inicio: { tipo: 'sorteio' } }],
        modo: { tipo: 'mundo', pais: 'BR' },
        duracao: 'completa',
      }),
    );
    const trocas: number[] = [];
    const demissoesNaTemporada: number[] = [];
    for (let t = 0; t < 10; t++) {
      const antes = Object.fromEntries(Object.values(s.clubes).map((c) => [c.id, c.tecnicoId]));
      const demissoesAntes = Object.values(s.tecnicos).reduce((a, x) => a + x.demissoes, 0);
      while (s.situacao === 'emAndamento') s = simularDataInteira(s);
      s = iniciarNovaTemporada(s);
      const n = Object.values(s.clubes).filter((c) => antes[c.id] !== c.tecnicoId).length;
      trocas.push(n / Object.keys(s.clubes).length);
      demissoesNaTemporada.push(
        Object.values(s.tecnicos).reduce((a, x) => a + x.demissoes, 0) - demissoesAntes,
      );
    }
    const repPorDivisao = [1, 2, 3, 4].map((d) =>
      media(
        Object.values(s.clubes)
          .filter((c) => c.divisao === d)
          .map((c) => s.tecnicos[c.tecnicoId]?.reputacao ?? 0),
      ),
    );
    const bonus = Object.values(s.clubes).map((c) => bonusDoTecnico(s, c) - 1);
    const taxa = media(trocas);
    console.log(
      [
        '',
        'Carreira, 10 temporadas, todos com a IA:',
        `Clubes que trocam de técnico por temporada: ${(taxa * 100).toFixed(0)}% (${trocas.map((x) => Math.round(x * 100)).join(' ')})`,
        `Saídas por temporada (demissões e trocas): ${demissoesNaTemporada.join(' ')}`,
        `Permanência média no cargo: ${(1 / Math.max(0.01, taxa)).toFixed(1)} temporadas`,
        `Reputação média A / B / C / D: ${repPorDivisao.map((x) => x.toFixed(0)).join(' / ')}`,
        `Efeito do técnico no rendimento: média ${(media(bonus) * 100).toFixed(1)}%, desvio ${(desvio(bonus) * 100).toFixed(1)}%`,
        `Técnicos no mundo: ${String(Object.keys(s.tecnicos).length)}`,
      ].join('\n'),
    );
    expect(taxa).toBeGreaterThanOrEqual(0.08);
    expect(taxa).toBeLessThanOrEqual(0.25);
    for (let i = 1; i < repPorDivisao.length; i++)
      expect(repPorDivisao[i - 1] ?? 0).toBeGreaterThan(repPorDivisao[i] ?? 0);
    expect(desvio(bonus)).toBeGreaterThan(0.02);
    expect(desvio(bonus)).toBeLessThan(0.06);
    // Cada clube tem exatamente um técnico, e cada técnico no máximo um clube.
    const ocupados = Object.values(s.clubes).map((c) => c.tecnicoId);
    expect(new Set(ocupados).size).toBe(ocupados.length);
    for (const c of Object.values(s.clubes)) expect(s.tecnicos[c.tecnicoId]?.clubeId).toBe(c.id);
  });
});
