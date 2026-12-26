import { describe, expect, it } from 'vitest';
import { ESTRUTURA, SETORES } from '../../src/engine/gridiron/estrutura';
import {
  jogosProntos,
  pedirTempo,
  podePedirTempo,
  prepararRodadaGridiron,
  resultadosDaRodada,
  segundoTempo,
  type RodadaGridiron,
} from '../../src/engine/gridiron/jogo/aoVivo';
import {
  caixaDeHoje,
  custoDaObra,
  investir,
  pedirRelatorio,
  podePedirRelatorio,
  relatorios,
  saldoDaSemana,
} from '../../src/engine/gridiron/jogo/caixa';
import {
  concluirEscolhas,
  faixaDe,
  iniciarEscolhas,
} from '../../src/engine/gridiron/jogo/escolhas';
import { novoJogoGridiron, timesDaCarreiraClassica } from '../../src/engine/gridiron/jogo/novo';
import { lerSaveGridiron } from '../../src/engine/gridiron/jogo/save';
import {
  concluirSemana,
  encerrarTemporada,
  meuTime,
  minhaDivisao,
  pularSemanasSemJogo,
} from '../../src/engine/gridiron/jogo/semana';
import type { SaveGridiron } from '../../src/engine/gridiron/jogo/tipos';
import type { PlanoDeJogo } from '../../src/engine/gridiron/tipos';

const novo = (semente = 'caixa'): SaveGridiron =>
  novoJogoGridiron({
    nomeTecnico: 'T',
    timeId: timesDaCarreiraClassica()[3]?.id ?? '',
    semente,
  });
const meu = (s: SaveGridiron) => {
  const t = meuTime(s);
  if (t === undefined) throw new Error('sem time');
  return t;
};
const comCaixa = (s: SaveGridiron, caixa: number): SaveGridiron => ({
  ...s,
  times: s.times.map((t) => (t.id === s.tecnico.timeId ? { ...t, caixa } : t)),
});
let fim = novo();
while (fim.fase === 'temporada') fim = concluirSemana(fim);

describe('caixa por semana', () => {
  it('uma linha por semana, e só jogo em casa tem bilheteria', () => {
    const d = minhaDivisao(fim);
    expect(fim.extrato).toHaveLength(d?.semanas.length ?? 0);
    for (const x of fim.extrato) {
      const emCasa = d?.semanas[x.semana - 1]?.some((j) => j.mandante === meu(fim).id);
      expect(x.bilheteria > 0).toBe(emCasa);
    }
  });

  it('o fechamento só acrescenta a parte da campanha: até 30% da receita', () => {
    const depois = encerrarTemporada(fim);
    const hoje = caixaDeHoje(fim);
    const receita = depois.relatorio?.receita ?? 0;
    const acerto = (depois.relatorio?.saldo ?? 0) - hoje;
    expect(acerto).toBeGreaterThan(-0.05 * receita);
    expect(acerto).toBeLessThan(0.3 * receita);
    expect(depois.extrato).toEqual([]);
    expect(fim.extrato.reduce((s, x) => s + saldoDaSemana(x), 0)).toBeCloseTo(
      hoje - meu(fim).caixa,
    );
  });
});

describe('investir no clube', () => {
  it('sem dinheiro não muda nada; com dinheiro sobe um nível, até o terceiro', () => {
    const pobre = novo();
    expect(investir(pobre, 'ct')).toBe(pobre);
    let s = comCaixa(pobre, 100);
    for (const setor of SETORES) {
      for (let i = 0; i < 3; i++) {
        const [antes, custo] = [caixaDeHoje(s), custoDaObra(s, setor) ?? 0];
        s = investir(s, setor);
        expect(caixaDeHoje(s)).toBeCloseTo(antes - custo);
      }
      expect(custoDaObra(s, setor)).toBeNull();
    }
    expect(s.estruturas[meu(s).id]).toEqual({ ct: 3, olheiros: 3, estadio: 3 });
    const lido = lerSaveGridiron(JSON.parse(JSON.stringify(s)));
    expect(lido.ok && lido.valor).toEqual(s);
  });
});

describe('olheiros', () => {
  const escolha = (nivel: number): SaveGridiron => {
    const s = comCaixa(encerrarTemporada(fim), 100);
    return iniciarEscolhas({
      ...s,
      tecnico: { ...s.tecnico, timeId: meu(fim).id },
      estruturas: { [meu(fim).id]: { ct: 0, olheiros: nivel, estadio: 0 } },
    });
  };
  const candidatos = (s: SaveGridiron) => s.entressafra?.escolha?.candidatos ?? [];

  it('mais nível, menos erro, com os mesmos calouros', () => {
    const erro = (nivel: number): number =>
      candidatos(escolha(nivel)).reduce((s, c) => s + Math.abs(c.centro - c.jogador.forca), 0);
    expect(erro(3)).toBeLessThan(erro(0));
    const nomes = (nivel: number): string[] =>
      candidatos(escolha(nivel))
        .map((c) => c.jogador.nome)
        .sort();
    expect(nomes(3)).toEqual(nomes(0));
  });

  it('o relatório estreita a faixa, acerta a Força, cobra e tem limite', () => {
    let s = escolha(0);
    const ids = candidatos(s).map((c) => c.jogador.id);
    const antes = caixaDeHoje(s);
    const { custo } = relatorios(s);
    for (const id of ids) s = pedirRelatorio(s, id);
    const vistos = candidatos(s).filter((c) => c.margem === 1);
    expect(vistos).toHaveLength(ESTRUTURA.relatorios);
    expect(relatorios(s).restam).toBe(0);
    expect(ids.some((id) => podePedirRelatorio(s, id))).toBe(false);
    expect(caixaDeHoje(s)).toBeCloseTo(antes - custo * ESTRUTURA.relatorios);
    for (const c of vistos) {
      const [min, max] = faixaDe(c.centro, c.margem);
      expect(c.jogador.forca).toBeGreaterThanOrEqual(min);
      expect(c.jogador.forca).toBeLessThanOrEqual(max);
    }
    expect(concluirEscolhas(s, []).fase).toBe('temporada');
  });
});

describe('pedido de tempo', () => {
  const save = pularSemanasSemJogo(novo('tempo'));
  const outro: PlanoDeJogo = { ...save.plano, ataque: 'aereo', quarta: 'agressivo' };
  const eventos = (r: RodadaGridiron) => r.jogos[r.meu ?? 0]?.eventos ?? [];

  it('mantém o que já apareceu, muda o resto e só vale uma vez por tempo', () => {
    const r = prepararRodadaGridiron(save);
    const antes = eventos(r).filter((e) => e.segundo <= 700);
    const p = pedirTempo(r, 700, outro);
    expect(eventos(p).slice(0, antes.length)).toEqual(antes);
    expect(eventos(p)).not.toEqual(eventos(r));
    expect(podePedirTempo(p, 900)).toBe(false);
    expect(pedirTempo(p, 900, save.plano)).toBe(p);

    const segundo = segundoTempo(p, outro);
    expect(podePedirTempo(segundo, 2400)).toBe(true);
    expect(podePedirTempo(segundo, 3700)).toBe(false);
    const q = pedirTempo(segundo, 2400, save.plano);
    const ate = eventos(segundo).filter((e) => e.segundo <= 2400);
    expect(eventos(q).slice(0, ate.length)).toEqual(ate);
    expect(eventos(q)).not.toEqual(eventos(segundo));
    const depois = concluirSemana(save, jogosProntos(q));
    expect(minhaDivisao(depois)?.resultados).toEqual(expect.arrayContaining(resultadosDaRodada(q)));
  });

  it('pedir tempo sem mudar o plano não muda o jogo', () => {
    const r = segundoTempo(prepararRodadaGridiron(save), save.plano);
    expect(eventos(pedirTempo(r, 2400, save.plano))).toEqual(eventos(r));
  });
});
