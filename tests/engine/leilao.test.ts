import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/engine/core/rng';
import {
  dispensar,
  porAVenda,
  renovarContrato,
  venderParaExterior,
} from '../../src/engine/futebol/economia/acoes';
import {
  abrirVaga,
  ateOMartelo,
  baterMartelo,
  cobrir,
  DISPUTA_NOVA,
  impedimento,
  lanceMinimo,
  loteAtual,
  luvas,
  restamNoLeilao,
  sairDoLeilao,
} from '../../src/engine/futebol/economia/leilao';
import { transferir } from '../../src/engine/futebol/economia/mercado';
import { ECONOMIA } from '../../src/engine/futebol/economia/parametros';
import { folhaDoClube } from '../../src/engine/futebol/economia/semana';
import { clubeDoTecnico } from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { lerSave } from '../../src/engine/futebol/jogo/save';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import { comoV4 } from './ajuda';

const inicial = novoJogo({
  semente: 7,
  tecnicos: [{ nome: 'T', inicio: { tipo: 'sorteio' } }],
  modo: { tipo: 'mundo', pais: 'BR' },
  duracao: 'curta',
});
const save = simularDataInteira(inicial);

const meu = (s: SaveFutebol, id = ID_HUMANO) => {
  const c = clubeDoTecnico(s, id);
  if (c === undefined) throw new Error('sem clube');
  return c;
};
const lote = (s: SaveFutebol, id = ID_HUMANO) => {
  const l = loteAtual(s, id);
  if (l === null) throw new Error('sem leilão');
  return l.lote;
};
const comprar = (s: SaveFutebol) => {
  const l = lote(s);
  const minimo = lanceMinimo(l, DISPUTA_NOVA);
  const r = baterMartelo(s, ID_HUMANO, l, cobrir(l, DISPUTA_NOVA, meu(s).id, minimo));
  if (r.jogador === null) throw new Error('não entregou');
  return { save: r.save, jogador: r.jogador, salario: minimo };
};

describe('leilão entre rodadas (Fase 10)', () => {
  it('só existe depois de uma data jogada, e o mesmo save traz os mesmos jogadores', () => {
    expect(restamNoLeilao(inicial, ID_HUMANO)).toBe(0);
    expect(restamNoLeilao(save, ID_HUMANO)).toBe(ECONOMIA.leilao.jogadores);
    expect(lote(save)).toEqual(lote(save));
  });

  it('nenhum rival passa do próprio teto', () => {
    const l = lote(save);
    for (let k = 0; k < 50; k++) {
      const d = ateOMartelo(l, DISPUTA_NOVA, Rng.daSemente(k));
      expect(d.batidas).toBe(ECONOMIA.leilao.batidas);
      const teto = l.rivais.find((r) => r.clubeId === d.lider)?.teto ?? 0;
      if (d.lider !== null) expect(d.lance).toBeLessThanOrEqual(teto);
    }
  });

  it('quem leva paga as luvas, soma o salário na folha e vê o próximo jogador', () => {
    const { save: depois, jogador, salario } = comprar(save);
    expect(meu(depois).elenco).toContain(jogador.id);
    expect(meu(depois).financas.saldo).toBe(meu(save).financas.saldo - luvas(salario));
    expect(folhaDoClube(depois, meu(depois))).toBe(folhaDoClube(save, meu(save)) + salario);
    expect(depois.jogadores[jogador.id]?.contratoAte).toBe(save.temporada);
    expect(restamNoLeilao(depois, ID_HUMANO)).toBe(ECONOMIA.leilao.jogadores - 1);
    const vaga = abrirVaga(depois, meu(depois).id, jogador);
    expect(meu(vaga).elenco).toHaveLength(meu(save).elenco.length);
    expect(meu(vaga).elenco).toContain(jogador.id);
  });

  it('lance abaixo do mínimo não vale, e sem caixa ou sem vaga não há lance', () => {
    const l = lote(save);
    const minimo = lanceMinimo(l, DISPUTA_NOVA);
    expect(cobrir(l, DISPUTA_NOVA, meu(save).id, minimo - 10)).toBe(DISPUTA_NOVA);
    const c = meu(save);
    expect(impedimento(c, minimo)).toBeNull();
    expect(impedimento({ ...c, financas: { ...c.financas, saldo: 0 } }, minimo)).toBe('caixa');
    const cheio = Array.from({ length: ECONOMIA.elencoMaximo }, (_, i) => `x${String(i)}`);
    expect(impedimento({ ...c, elenco: cheio }, minimo)).toBe('elenco');
  });

  it('jogador de leilão não pode ser vendido, nem depois de renovar', () => {
    const { save: depois, jogador } = comprar(save);
    const renovado = renovarContrato(depois, jogador.id, 3);
    if (!renovado.ok) throw new Error(renovado.motivo);
    for (const s of [depois, renovado.save]) {
      expect(porAVenda(s, jogador.id, 1000)).toEqual({ ok: false, motivo: 'deLeilao' });
      expect(venderParaExterior(s, jogador.id)).toEqual({ ok: false, motivo: 'deLeilao' });
      expect(dispensar(s, jogador.id).ok).toBe(true);
    }
    // Quem compra pelo mercado normal pode vender.
    const outro = Object.keys(save.clubes).find((id) => id !== meu(save).id) ?? '';
    const vendido = transferir(depois, jogador.id, outro, 1000, 1000, 2);
    expect(vendido.jogadores[jogador.id]?.deLeilao).toBe(false);
  });

  it('sair do leilão deixa os rivais decidirem; quem não abre dá no mesmo ao jogar', () => {
    const fora = sairDoLeilao(save, ID_HUMANO);
    expect(restamNoLeilao(fora, ID_HUMANO)).toBe(0);
    expect(meu(fora)).toEqual(meu(save));
    const proxima = simularDataInteira(save);
    expect(proxima.leiloes).toEqual({});
    const deLeilao = Object.values(proxima.clubes)
      .flatMap((c) => c.elenco)
      .filter((id) => proxima.jogadores[id]?.deLeilao === true);
    expect(deLeilao.length).toBeGreaterThan(0);
    // São os mesmos jogadores que o aviso da mesa oferecia.
    const nomes = [
      lote(save).jogador.nome,
      lote({ ...save, leiloes: { [ID_HUMANO]: 1 } }).jogador.nome,
    ];
    for (const id of deLeilao) expect(nomes).toContain(proxima.jogadores[id]?.nome);
    expect(meu(proxima).elenco.some((id) => deLeilao.includes(id))).toBe(false);
  });

  it('cada técnico humano tem o próprio leilão, sem disputar com outro humano', () => {
    const dois = simularDataInteira(
      novoJogo({
        semente: 8,
        tecnicos: [
          { nome: 'A', inicio: { tipo: 'sorteio' } },
          { nome: 'B', inicio: { tipo: 'sorteio' } },
        ],
        modo: { tipo: 'classico', divisoes: 4, continental: false },
        duracao: 'curta',
      }),
    );
    const [a, b] = [lote(dois, 'humano-1'), lote(dois, 'humano-2')];
    expect(a.jogador.nome).not.toBe(b.jogador.nome);
    const humanos = [meu(dois, 'humano-1').id, meu(dois, 'humano-2').id];
    for (const l of [a, b]) expect(l.rivais.some((r) => humanos.includes(r.clubeId))).toBe(false);
    const depois = sairDoLeilao(dois, 'humano-1');
    expect(restamNoLeilao(depois, 'humano-1')).toBe(0);
    expect(restamNoLeilao(depois, 'humano-2')).toBe(ECONOMIA.leilao.jogadores);
  });
});

describe('save: migração da versão 4', () => {
  it('um save sem leilão é lido e continua jogando', () => {
    const lido = lerSave(JSON.parse(JSON.stringify(comoV4(save))));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.valor).toEqual({ ...save, leiloes: {}, retrospectos: {} });
    expect(restamNoLeilao(lido.valor, ID_HUMANO)).toBe(ECONOMIA.leilao.jogadores);
    expect(simularDataInteira(lido.valor).dataAtual).toBeGreaterThan(save.dataAtual);
  });

  it('o save com um leilão pela metade volta igual', () => {
    const { save: depois } = comprar(save);
    const lido = lerSave(JSON.parse(JSON.stringify(depois)));
    expect(lido.ok && lido.valor).toEqual(depois);
  });
});
