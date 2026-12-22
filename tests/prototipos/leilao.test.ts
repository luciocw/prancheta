import { describe, expect, test } from 'vitest';
import {
  ateOMartelo,
  cobrir,
  DISPUTA_NOVA,
  entregar,
  lanceMinimo,
  lotesDaRodada,
  luvas,
  REGRA,
  semLucroNaRevenda,
} from '../../prototipos/leilao/leilao';
import { Rng } from '../../src/engine/core/rng';
import { venderParaExterior } from '../../src/engine/futebol/economia/acoes';
import { folhaDoClube } from '../../src/engine/futebol/economia/semana';
import { clubeDoTecnico } from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';

const jogo = () => {
  const save = novoJogo({
    semente: 7,
    tecnicos: [{ nome: 'T', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'mundo', pais: 'BR' },
    duracao: 'curta',
  });
  const eu = clubeDoTecnico(save, ID_HUMANO);
  if (eu === undefined) throw new Error('sem clube');
  const lote = lotesDaRodada(save, eu)[0];
  if (lote === undefined) throw new Error('sem lote');
  return { save, eu, lote };
};

describe('protótipo do leilão', () => {
  test('o mesmo save traz os mesmos jogadores e os mesmos rivais', () => {
    const { save, eu, lote } = jogo();
    expect(lotesDaRodada(save, eu)).toHaveLength(REGRA.lotes);
    expect(lotesDaRodada(save, eu)[0]).toEqual(lote);
  });

  test('nenhum rival passa do próprio teto', () => {
    const { lote } = jogo();
    for (let k = 0; k < 50; k++) {
      const d = ateOMartelo(lote, DISPUTA_NOVA, Rng.daSemente(k));
      const lider = lote.rivais.find((r) => r.clubeId === d.lider);
      expect(d.batidas).toBe(3);
      if (d.lider !== null) expect(d.lance).toBeLessThanOrEqual(lider?.teto ?? 0);
    }
  });

  test('quem leva paga as luvas, soma o salário na folha e não lucra na revenda', () => {
    const { save, eu, lote } = jogo();
    const minimo = lanceMinimo(lote, DISPUTA_NOVA);
    expect(cobrir(lote, DISPUTA_NOVA, eu.id, minimo - 10)).toBe(DISPUTA_NOVA);
    const r = entregar(save, lote, cobrir(lote, DISPUTA_NOVA, eu.id, minimo));
    const meu = r?.save.clubes[eu.id];
    if (r === null || meu === undefined) throw new Error('não entregou');
    expect(meu.financas.saldo).toBe(eu.financas.saldo - luvas(minimo));
    expect(folhaDoClube(r.save, meu)).toBe(folhaDoClube(save, eu) + minimo);

    const venda = venderParaExterior(r.save, r.jogador.id);
    if (!venda.ok) throw new Error(venda.motivo);
    expect(venda.save.clubes[eu.id]?.financas.saldo).toBeGreaterThan(meu.financas.saldo);
    const travado = semLucroNaRevenda(r.save, venda.save, new Set([r.jogador.id]));
    expect(travado.clubes[eu.id]?.financas.saldo).toBe(meu.financas.saldo);
    // Jogador comum continua rendendo a venda inteira.
    expect(semLucroNaRevenda(r.save, venda.save, new Set())).toBe(venda.save);
  });
});
