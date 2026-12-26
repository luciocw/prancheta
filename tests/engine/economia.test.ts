import { describe, expect, it } from 'vitest';
import { comoV3, sem } from './ajuda';
import {
  aceitarProposta,
  ampliarEstadio,
  definirIngresso,
  dispensar,
  fazerOferta,
  investirEstrutura,
  limiteDeEmprestimo,
  pegarEmprestimo,
  porAVenda,
  renovarContrato,
  salarioParaAssinar,
  venderParaExterior,
} from '../../src/engine/futebol/economia/acoes';
import { escalaDoMundo } from '../../src/engine/futebol/economia/mercado';
import { bilheteriaDoJogo } from '../../src/engine/futebol/economia/semana';
import { clubeDoTecnico } from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { lerSave } from '../../src/engine/futebol/jogo/save';
import { iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { ClubeFutebol, SaveFutebol } from '../../src/engine/futebol/jogo/tipos';

const inicial = novoJogo({
  semente: 9,
  tecnicos: [{ nome: 'T', inicio: { tipo: 'sorteio' } }],
  modo: { tipo: 'mundo', pais: 'BR' },
  duracao: 'completa',
});
const meu = (s: SaveFutebol): ClubeFutebol => {
  const c = clubeDoTecnico(s, ID_HUMANO);
  if (c === undefined) throw new Error('sem clube');
  return c;
};
const ok = (r: { ok: true; save: SaveFutebol } | { ok: false; motivo: string }): SaveFutebol => {
  if (!r.ok) throw new Error(r.motivo);
  return r.save;
};

describe('save: migração da versão 1', () => {
  it('um save v1 é lido, ganha finanças e mercado e chega à versão atual', () => {
    const v3 = comoV3(inicial);
    const v1 = {
      ...sem(v3, ['semanaPaga', 'mercado', 'propostas', 'noticias']),
      versao: 1,
      clubes: Object.fromEntries(
        Object.entries(inicial.clubes).map(([id, c]) => [id, sem(c, ['financas'])]),
      ),
      jogadores: Object.fromEntries(
        Object.entries(inicial.jogadores).map(([id, j]) => [
          id,
          sem(j, ['aVenda', 'deLeilao', 'jogos', 'gols']),
        ]),
      ),
    };
    const lido = lerSave(JSON.parse(JSON.stringify(v1)));
    expect(lido.ok).toBe(true);
    if (!lido.ok) return;
    expect(lido.valor.versao).toBe(8);
    expect(meu(lido.valor).financas.capacidade).toBeGreaterThan(1000);
    expect(
      Object.values(lido.valor.jogadores).every((j) => j.aVenda === null && j.jogos === 0),
    ).toBe(true);
    // O save migrado joga normalmente.
    expect(simularDataInteira(lido.valor).dataAtual).toBe(1);
  });

  it('o save v2 passa por JSON e volta igual', () => {
    const s = simularDataInteira(inicial);
    const lido = lerSave(JSON.parse(JSON.stringify(s)));
    expect(lido.ok && lido.valor).toEqual(s);
  });
});

describe('caixa e público', () => {
  it('uma rodada paga salários e cobra contas, e o extrato registra a data', () => {
    const depois = simularDataInteira(inicial);
    const c = meu(depois);
    const linha = c.financas.extrato.at(-1);
    expect(linha?.semana).toBe(3);
    expect(linha?.lancamentos.salarios).toBeLessThan(0);
    expect(linha?.lancamentos.patrocinio).toBeGreaterThan(0);
  });

  it('ingresso caro afasta o público', () => {
    const c = meu(inicial);
    const caro = ok(definirIngresso(inicial, c.id, 60));
    const outro =
      inicial.competicoes[Object.keys(inicial.competicoes)[3] ?? '']?.clubes.find(
        (id) => id !== c.id,
      ) ?? '';
    expect(bilheteriaDoJogo(caro, c.id, outro).publico).toBeLessThan(
      bilheteriaDoJogo(inicial, c.id, outro).publico,
    );
  });
});

describe('mercado do técnico humano', () => {
  const item = inicial.mercado.find((m) => m.clubeId === null);
  if (item === undefined) throw new Error('lista vazia');
  const jogador = inicial.jogadores[item.jogadorId];
  if (jogador === undefined) throw new Error('jogador da lista sumiu');
  const rico: SaveFutebol = {
    ...inicial,
    clubes: {
      ...inicial.clubes,
      [meu(inicial).id]: {
        ...meu(inicial),
        financas: { ...meu(inicial).financas, saldo: item.preco * 3 },
      },
    },
  };
  const salario = salarioParaAssinar(rico, jogador, meu(rico));

  it('a lista tem de 30 a 60 jogadores a cada 64 clubes do mundo', () => {
    const e = escalaDoMundo(inicial);
    expect(inicial.mercado.length).toBeGreaterThanOrEqual(Math.round(30 * e));
    expect(inicial.mercado.length).toBeLessThanOrEqual(Math.round(60 * e));
  });

  it('oferta baixa é recusada, perto do preço vira contraproposta, no preço fecha', () => {
    expect(fazerOferta(rico, meu(rico).id, item.jogadorId, item.preco * 0.5, salario, 3)).toEqual({
      tipo: 'recusada',
      motivo: 'ofertaBaixa',
    });
    expect(fazerOferta(rico, meu(rico).id, item.jogadorId, item.preco * 0.9, salario, 3)).toEqual({
      tipo: 'contraproposta',
      valor: item.preco,
    });
    expect(fazerOferta(rico, meu(rico).id, item.jogadorId, item.preco, salario - 100, 3)).toEqual({
      tipo: 'recusada',
      motivo: 'salarioBaixo',
    });
    const r = fazerOferta(rico, meu(rico).id, item.jogadorId, item.preco, salario, 3);
    expect(r.tipo).toBe('aceita');
    if (r.tipo !== 'aceita') return;
    expect(meu(r.save).elenco).toContain(item.jogadorId);
    expect(meu(r.save).financas.saldo).toBe(item.preco * 2);
    expect(r.save.mercado.some((m) => m.jogadorId === item.jogadorId)).toBe(false);
  });

  it('sem caixa não compra', () => {
    const pobre: SaveFutebol = {
      ...inicial,
      clubes: {
        ...inicial.clubes,
        [meu(inicial).id]: { ...meu(inicial), financas: { ...meu(inicial).financas, saldo: 0 } },
      },
    };
    expect(fazerOferta(pobre, meu(pobre).id, item.jogadorId, item.preco, salario, 3)).toEqual({
      tipo: 'recusada',
      motivo: 'semCaixa',
    });
  });

  it('jogador à venda pelo valor recebe proposta em poucas semanas, e aceitar vende', () => {
    const alvo = meu(inicial).elenco[5] ?? '';
    let s = ok(porAVenda(inicial, alvo, 1));
    for (let k = 0; k < 6 && s.propostas.length === 0; k++) s = simularDataInteira(s);
    const p = s.propostas[0];
    expect(p).toBeDefined();
    if (p === undefined) return;
    const saldo = meu(s).financas.saldo;
    const vendido = ok(aceitarProposta(s, p.id));
    expect(meu(vendido).elenco).not.toContain(alvo);
    expect(meu(vendido).financas.saldo).toBe(saldo + p.valor);
    expect(vendido.clubes[p.clubeId]?.elenco).toContain(alvo);
  });

  it('vender para fora, dispensar e o limite mínimo de 16 no elenco', () => {
    let s = inicial;
    const ids = [...meu(s).elenco];
    s = ok(venderParaExterior(s, ids[0] ?? ''));
    s = ok(dispensar(s, ids[1] ?? ''));
    expect(meu(s).elenco).toHaveLength(ids.length - 2);
    for (const id of ids.slice(2)) {
      const r = venderParaExterior(s, id);
      if (!r.ok) {
        expect(r.motivo).toBe('elencoMinimo');
        break;
      }
      s = r.save;
    }
    expect(meu(s).elenco).toHaveLength(16);
  });

  it('renovar estende o contrato e pede aumento', () => {
    const j = inicial.jogadores[meu(inicial).elenco[0] ?? ''];
    if (j === undefined) throw new Error('sem jogador');
    const s = ok(renovarContrato(inicial, j.id, 3));
    expect(s.jogadores[j.id]?.contratoAte).toBe(inicial.temporada + 3);
    expect(s.jogadores[j.id]?.salario).toBeGreaterThanOrEqual(Math.round(j.salario * 1.1));
  });
});

describe('banco, estádio e estrutura', () => {
  it('empréstimo respeita o limite', () => {
    const c = meu(inicial);
    const limite = limiteDeEmprestimo(inicial, c);
    expect(pegarEmprestimo(inicial, c.id, limite + 1)).toEqual({
      ok: false,
      motivo: 'foraDoLimite',
    });
    const s = ok(pegarEmprestimo(inicial, c.id, limite));
    expect(meu(s).financas.divida).toBe(limite);
  });

  it('a obra fica pronta em 8 semanas e aumenta a capacidade', () => {
    const c = meu(inicial);
    const rico: SaveFutebol = {
      ...inicial,
      clubes: {
        ...inicial.clubes,
        [c.id]: { ...c, financas: { ...c.financas, saldo: 50_000_000 } },
      },
    };
    let s = ok(ampliarEstadio(rico, c.id));
    expect(ampliarEstadio(s, c.id)).toEqual({ ok: false, motivo: 'obraEmAndamento' });
    while (s.semanaPaga < 8) s = simularDataInteira(s);
    expect(meu(s).financas.obra).toBeNull();
    expect(meu(s).financas.capacidade).toBeGreaterThan(c.financas.capacidade);
  });

  it('investir em estrutura sobe o nível', () => {
    const c = meu(inicial);
    const s = ok(investirEstrutura(inicial, c.id, Math.round(c.financas.saldo / 2)));
    expect(meu(s).financas.estrutura).toBeGreaterThan(0);
  });
});

describe('virada de temporada', () => {
  it('envelhece o elenco, abre a peneira da base e paga prêmios', () => {
    // Semente em que o técnico, sem mexer no time, chega ao fim da temporada empregado.
    let s = novoJogo({
      semente: 10,
      tecnicos: [{ nome: 'T', inicio: { tipo: 'sorteio' } }],
      modo: { tipo: 'mundo', pais: 'BR' },
      duracao: 'completa',
    });
    while (s.situacao === 'emAndamento') s = simularDataInteira(s);
    const antes = meu(s);
    const nova = iniciarNovaTemporada(s);
    const depois = meu(nova);
    expect(nova.peneiras[depois.id]?.map((g) => g.jogador.idade <= 19)).toEqual(
      Array(6).fill(true),
    );
    const veterano = antes.elenco.find((id) => depois.elenco.includes(id)) ?? '';
    expect(nova.jogadores[veterano]?.idade).toBe((s.jogadores[veterano]?.idade ?? 0) + 1);
    expect(
      depois.financas.extrato.some((l) => l.temporada === 1 && (l.lancamentos.premios ?? 0) > 0),
    ).toBe(true);
    // Sem escolha, o auxiliar sobe dois depois do primeiro jogo.
    const jogou = simularDataInteira(nova);
    expect(jogou.peneiras).toEqual({});
    expect(jogou.noticias.filter((n) => n.chave === 'recado.juvenil')).toHaveLength(2);
  });
});
