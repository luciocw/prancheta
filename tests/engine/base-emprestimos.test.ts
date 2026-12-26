import { describe, expect, it } from 'vitest';
import {
  aceitarProposta,
  dispensar,
  porAVenda,
  renovarContrato,
  valorComClausula,
  type Acao,
} from '../../src/engine/futebol/economia/acoes';
import { escolhaDoAuxiliar, promoverDaBase } from '../../src/engine/futebol/economia/base';
import {
  ceder,
  cedidosPor,
  interessadosEm,
  ofertasDeEmprestimo,
  pegarEmprestado,
  recebidosPor,
  taxaDoEmprestimo,
} from '../../src/engine/futebol/economia/emprestimos';
import { transferir } from '../../src/engine/futebol/economia/mercado';
import { clubeDoTecnico } from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { lerSave } from '../../src/engine/futebol/jogo/save';
import { iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { ClubeFutebol, SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import { comoV6 } from './ajuda';

const existe = <T>(x: T | undefined | null): T => {
  if (x === undefined || x === null) throw new Error('faltou');
  return x;
};
const ok = (a: Acao): SaveFutebol => {
  if (!a.ok) throw new Error(a.motivo);
  return a.save;
};
const meu = (s: SaveFutebol): ClubeFutebol => existe(clubeDoTecnico(s, ID_HUMANO));

/** Clássico curto, com dinheiro em caixa para o técnico não cair. */
const inicial = ((): SaveFutebol => {
  const s = novoJogo({
    semente: 21,
    tecnicos: [{ nome: 'T', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'classico', divisoes: 4, continental: false },
    duracao: 'curta',
  });
  const c = meu(s);
  return {
    ...s,
    clubes: { ...s.clubes, [c.id]: { ...c, financas: { ...c.financas, saldo: 50_000_000 } } },
  };
})();
const ateOFim = (s: SaveFutebol): SaveFutebol => {
  let x = s;
  while (x.situacao === 'emAndamento') x = simularDataInteira(x);
  return x;
};

describe('empréstimo de jogadores', () => {
  const oferta = existe(ofertasDeEmprestimo(inicial, meu(inicial))[0]);
  const com = ok(pegarEmprestado(inicial, meu(inicial).id, oferta.jogador.id));

  it('traz um jovem pela taxa, com o salário e o contrato do dono', () => {
    const j = existe(com.jogadores[oferta.jogador.id]);
    expect(j.idade).toBeLessThanOrEqual(23);
    expect([j.salario, j.contratoAte]).toEqual([
      oferta.jogador.salario,
      oferta.jogador.contratoAte,
    ]);
    expect(meu(com).elenco).toContain(j.id);
    expect(com.clubes[oferta.clube.id]?.elenco).not.toContain(j.id);
    expect(meu(inicial).financas.saldo - meu(com).financas.saldo).toBe(
      taxaDoEmprestimo(oferta.jogador),
    );
    expect(recebidosPor(com, meu(com))).toHaveLength(1);
  });

  it('emprestado não pode ser vendido nem dispensado, e o limite é de três', () => {
    const id = oferta.jogador.id;
    expect(porAVenda(com, id, 1000)).toEqual({ ok: false, motivo: 'emprestado' });
    expect(dispensar(com, id)).toEqual({ ok: false, motivo: 'emprestado' });
    let s = com;
    for (let k = 0; k < 2; k++)
      s = ok(pegarEmprestado(s, meu(s).id, existe(ofertasDeEmprestimo(s, meu(s))[0]).jogador.id));
    const outra = existe(ofertasDeEmprestimo(s, meu(s))[0]);
    expect(pegarEmprestado(s, meu(s).id, outra.jogador.id)).toEqual({
      ok: false,
      motivo: 'limiteDeEmprestimos',
    });
  });

  it('o cedido joga no outro clube e volta na virada, com recado', () => {
    const c = meu(inicial);
    const id = existe(c.elenco.find((x) => interessadosEm(inicial, c.id, x).length > 0));
    const destino = existe(interessadosEm(inicial, c.id, id)[0]);
    const fora = ok(renovarContrato(ok(ceder(inicial, c.id, id, destino.id)), id, 3));
    expect(cedidosPor(fora, c.id).map((x) => x.clube.id)).toEqual([destino.id]);
    const fim = ateOFim(fora);
    expect(fim.clubes[destino.id]?.elenco).toContain(id);
    expect(existe(fim.jogadores[id]).jogos).toBeGreaterThan(0);
    const nova = iniciarNovaTemporada(fim);
    expect(nova.emprestimos).toEqual({});
    expect(nova.clubes[c.id]?.elenco).toContain(id);
    expect(nova.clubes[destino.id]?.elenco).not.toContain(id);
    const ids = Object.values(nova.clubes).flatMap((x) => x.elenco);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('cláusula de venda futura', () => {
  const c = meu(inicial);
  const j = existe(inicial.jogadores[existe(c.elenco[0])]);
  const [compra, revende] = Object.values(inicial.clubes).filter((x) => x.id !== c.id);
  const comprador = existe(compra);
  const s: SaveFutebol = {
    ...inicial,
    propostas: [{ id: 'p', jogadorId: j.id, clubeId: comprador.id, valor: 1_000_000, semana: 1 }],
  };
  const vendido = ok(aceitarProposta(s, 'p', true));
  const saldo = (x: SaveFutebol): number => existe(x.clubes[c.id]).financas.saldo;

  it('entra menos agora e 20% na próxima venda, uma vez só', () => {
    expect(saldo(vendido) - saldo(s)).toBe(valorComClausula(1_000_000, j.idade));
    expect(valorComClausula(1_000_000, 20)).toBeLessThan(valorComClausula(1_000_000, 28));
    const outro = transferir(vendido, j.id, existe(revende).id, 2_000_000, 1000, 1);
    expect(saldo(outro) - saldo(vendido)).toBe(400_000);
    expect(outro.noticias.at(-1)?.chave).toBe('recado.clausula');
    const terceiro = transferir(outro, j.id, comprador.id, 2_000_000, 1000, 1);
    expect(saldo(terceiro)).toBe(saldo(outro));
  });

  it('recomprar o próprio jogador não devolve dinheiro', () => {
    const volta = transferir(vendido, j.id, c.id, 1_000_000, 1000, 1);
    expect(saldo(vendido) - saldo(volta)).toBe(1_000_000);
    expect(volta.clausulas).toEqual({});
  });
});

describe('peneira da base e save', () => {
  const nova = iniciarNovaTemporada(ateOFim(inicial));
  const clubeId = existe(Object.keys(nova.peneiras)[0]);
  const garotos = existe(nova.peneiras[clubeId]);

  it('sobem só os escolhidos, no máximo dois, uma vez', () => {
    const ids = garotos.slice(-3).map((g) => g.jogador.id);
    const s = promoverDaBase(nova, clubeId, ids);
    expect(existe(s.clubes[clubeId]).elenco.filter((id) => ids.includes(id))).toHaveLength(2);
    expect(promoverDaBase(s, clubeId, ids)).toBe(s);
    expect(escolhaDoAuxiliar(garotos)).toHaveLength(2);
  });

  it('o save guarda peneira, empréstimo e cláusula; o da versão 6 abre sem eles', () => {
    const cheio: SaveFutebol = {
      ...nova,
      emprestimos: { x: clubeId },
      clausulas: { x: { clubeId, parte: 0.2 } },
    };
    const lido = lerSave(JSON.parse(JSON.stringify(cheio)));
    expect(lido.ok && lido.valor).toEqual(cheio);
    const antigo = lerSave(JSON.parse(JSON.stringify(comoV6(cheio))));
    if (!antigo.ok) throw new Error(antigo.erro);
    // O livro de recordes é remontado pelo histórico (historia.test.ts).
    expect({ ...antigo.valor, historia: nova.historia }).toEqual({
      ...nova,
      peneiras: {},
      emprestimos: {},
      clausulas: {},
      retrospectos: {},
    });
  });
});
