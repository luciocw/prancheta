import { faixasDaPiramide, nivelDoClube, piramideDoClube } from '../mundo/piramide';
import type { ClubeFutebol, SaveFutebol } from '../jogo/tipos';
import type { JogadorFutebol } from '../tipos';
import { salarioPedido } from '../valores';
import { lancarAvulso, receitaAnualEstimada } from './financas';
import { quitarClausula, transferir, valorDoJogador } from './mercado';
import { ECONOMIA, ingressoSugerido } from './parametros';
import { estruturaComAporte, proximaAmpliacao } from './virada';

/**
 * Ações do técnico humano na gestão (doc 02, seções 5 e 6). Cada uma devolve o save novo ou
 * o motivo da recusa, que a interface traduz.
 */
export type Motivo =
  | 'semCaixa'
  | 'elencoCheio'
  | 'elencoMinimo'
  | 'ofertaBaixa'
  | 'salarioBaixo'
  | 'foraDoLimite'
  | 'obraEmAndamento'
  | 'estadioNoMaximo'
  | 'deLeilao'
  | 'emprestado'
  | 'limiteDeEmprestimos'
  | 'janelaFechada'
  | 'soJovens'
  | 'naoEncontrado';

export type Acao = { ok: true; save: SaveFutebol } | { ok: false; motivo: Motivo };

const recusa = (motivo: Motivo): Acao => ({ ok: false, motivo });

const comFinancas = (
  save: SaveFutebol,
  clube: ClubeFutebol,
  financas: ClubeFutebol['financas'],
): SaveFutebol => ({
  ...save,
  clubes: { ...save.clubes, [clube.id]: { ...clube, financas } },
});

const donoDe = (save: SaveFutebol, jogadorId: string): ClubeFutebol | undefined =>
  Object.values(save.clubes).find((c) => c.elenco.includes(jogadorId));

/** Divisão "natural" do jogador: a mais alta cuja faixa de Força ele alcança. */
const nivelDoJogador = (save: SaveFutebol, j: JogadorFutebol, clube: ClubeFutebol): number => {
  const faixas = faixasDaPiramide(piramideDoClube(save.modo, clube));
  const i = faixas.findIndex(([min]) => j.forca >= min);
  return i < 0 ? faixas.length : i + 1;
};

/** Salário que o jogador pede para assinar: mais caro para descer de divisão (doc 02, seção 5). */
export const salarioParaAssinar = (
  save: SaveFutebol,
  j: JogadorFutebol,
  comprador: ClubeFutebol,
): number => {
  const desce = Math.max(0, comprador.divisao - nivelDoJogador(save, j, comprador));
  return Math.round(salarioPedido(j.forca) * (1 + 0.15 * desce));
};

export type RespostaOferta =
  | { tipo: 'aceita'; save: SaveFutebol }
  | { tipo: 'contraproposta'; valor: number }
  | { tipo: 'recusada'; motivo: Motivo };

/**
 * Oferta por um jogador da lista. O clube aceita a partir do preço pedido; de 80% do preço
 * para cima devolve uma contraproposta. O jogador aceita se o salário cobre o que ele pede.
 */
export const fazerOferta = (
  save: SaveFutebol,
  compradorId: string,
  jogadorId: string,
  valor: number,
  salario: number,
  temporadas: number,
): RespostaOferta => {
  const comprador = save.clubes[compradorId];
  const item = save.mercado.find((m) => m.jogadorId === jogadorId);
  const j = save.jogadores[jogadorId];
  if (comprador === undefined || item === undefined || j === undefined)
    return { tipo: 'recusada', motivo: 'naoEncontrado' };
  if (comprador.elenco.length >= ECONOMIA.elencoMaximo)
    return { tipo: 'recusada', motivo: 'elencoCheio' };
  if (valor > comprador.financas.saldo) return { tipo: 'recusada', motivo: 'semCaixa' };
  if (valor < item.preco) {
    return valor >= item.preco * 0.8
      ? { tipo: 'contraproposta', valor: item.preco }
      : { tipo: 'recusada', motivo: 'ofertaBaixa' };
  }
  if (salario < salarioParaAssinar(save, j, comprador))
    return { tipo: 'recusada', motivo: 'salarioBaixo' };
  return {
    tipo: 'aceita',
    save: transferir(save, jogadorId, compradorId, valor, salario, temporadas),
  };
};

/** Põe à venda com preço (ou tira, com null). */
export const porAVenda = (save: SaveFutebol, jogadorId: string, preco: number | null): Acao => {
  const j = save.jogadores[jogadorId];
  if (j === undefined) return recusa('naoEncontrado');
  if (j.deLeilao && preco !== null) return recusa('deLeilao');
  if (save.emprestimos[jogadorId] !== undefined) return recusa('emprestado');
  return {
    ok: true,
    save: {
      ...save,
      jogadores: {
        ...save.jogadores,
        [jogadorId]: { ...j, aVenda: preco === null ? null : Math.max(1, Math.round(preco)) },
      },
      propostas:
        preco === null ? save.propostas.filter((p) => p.jogadorId !== jogadorId) : save.propostas,
    },
  };
};

/** Quanto o técnico abre mão agora para ter a cláusula de venda futura, pela idade do jogador. */
export const descontoDaClausula = (idade: number): number => {
  const { ate21, ate24, depois } = ECONOMIA.clausula.desconto;
  return idade <= 21 ? ate21 : idade <= 24 ? ate24 : depois;
};

export const valorComClausula = (valor: number, idade: number): number =>
  Math.round(valor * (1 - descontoDaClausula(idade)));

/** Vende para quem fez a proposta: pelo valor cheio, ou por menos e uma parte da próxima venda. */
export const aceitarProposta = (
  save: SaveFutebol,
  propostaId: string,
  comClausula = false,
): Acao => {
  const p = save.propostas.find((x) => x.id === propostaId);
  const j = p === undefined ? undefined : save.jogadores[p.jogadorId];
  const vendedor = p === undefined ? undefined : donoDe(save, p.jogadorId);
  if (p === undefined || j === undefined || vendedor === undefined) return recusa('naoEncontrado');
  if (vendedor.elenco.length <= ECONOMIA.elencoMinimo) return recusa('elencoMinimo');
  const valor = comClausula ? valorComClausula(p.valor, j.idade) : p.valor;
  const vendido = transferir(save, p.jogadorId, p.clubeId, valor, salarioPedido(j.forca), 3);
  return {
    ok: true,
    save: comClausula
      ? {
          ...vendido,
          clausulas: {
            ...vendido.clausulas,
            [j.id]: { clubeId: vendedor.id, parte: ECONOMIA.clausula.parte },
          },
        }
      : vendido,
  };
};

export const recusarProposta = (save: SaveFutebol, propostaId: string): SaveFutebol => ({
  ...save,
  propostas: save.propostas.filter((p) => p.id !== propostaId),
});

const saida = (
  save: SaveFutebol,
  jogadorId: string,
  valor: number,
  categoria: 'vendas' | 'multas',
): Acao => {
  const clube = donoDe(save, jogadorId);
  const j = save.jogadores[jogadorId];
  if (clube === undefined || j === undefined) return recusa('naoEncontrado');
  if (save.emprestimos[jogadorId] !== undefined) return recusa('emprestado');
  if (clube.elenco.length <= ECONOMIA.elencoMinimo) return recusa('elencoMinimo');
  const elenco = clube.elenco.filter((id) => id !== jogadorId);
  const escalacao =
    clube.escalacao === null
      ? null
      : {
          ...clube.escalacao,
          titulares: clube.escalacao.titulares.filter((t) => t.jogadorId !== jogadorId),
          banco: clube.escalacao.banco.filter((id) => id !== jogadorId),
        };
  const jogadores = { ...save.jogadores };
  Reflect.deleteProperty(jogadores, jogadorId);
  const clausulas = { ...save.clausulas };
  Reflect.deleteProperty(clausulas, jogadorId);
  return {
    ok: true,
    save: {
      ...save,
      jogadores,
      clausulas,
      clubes: {
        ...save.clubes,
        [clube.id]: {
          ...clube,
          elenco,
          escalacao,
          financas: lancarAvulso(clube.financas, { [categoria]: Math.round(valor) }),
        },
      },
      mercado: save.mercado.filter((m) => m.jogadorId !== jogadorId),
      propostas: save.propostas.filter((p) => p.jogadorId !== jogadorId),
    },
  };
};

/** Venda de emergência para o exterior: 60% do valor, na hora. */
export const valorNoExterior = (j: JogadorFutebol): number =>
  Math.round(valorDoJogador(j) * ECONOMIA.vendaExterior);
export const venderParaExterior = (save: SaveFutebol, jogadorId: string): Acao => {
  const j = save.jogadores[jogadorId];
  if (j === undefined) return recusa('naoEncontrado');
  if (j.deLeilao) return recusa('deLeilao');
  return saida(
    quitarClausula(save, jogadorId, valorNoExterior(j)),
    jogadorId,
    valorNoExterior(j),
    'vendas',
  );
};

/** Dispensa: multa de 4 semanas de salário. */
export const multaDeDispensa = (j: JogadorFutebol): number =>
  j.salario * ECONOMIA.multaDispensaSemanas;
export const dispensar = (save: SaveFutebol, jogadorId: string): Acao => {
  const j = save.jogadores[jogadorId];
  return j === undefined
    ? recusa('naoEncontrado')
    : saida(save, jogadorId, -multaDeDispensa(j), 'multas');
};

/** Renovação: o jogador pede o salário da Força atual, com 10% de aumento sobre o que ganha hoje no mínimo. */
export const salarioParaRenovar = (j: JogadorFutebol): number =>
  Math.round(Math.max(salarioPedido(j.forca), j.salario * 1.1));

export const renovarContrato = (save: SaveFutebol, jogadorId: string, temporadas: number): Acao => {
  const j = save.jogadores[jogadorId];
  if (j === undefined) return recusa('naoEncontrado');
  const anos = Math.max(1, Math.min(4, Math.round(temporadas)));
  return {
    ok: true,
    save: {
      ...save,
      jogadores: {
        ...save.jogadores,
        [jogadorId]: { ...j, salario: salarioParaRenovar(j), contratoAte: save.temporada + anos },
      },
    },
  };
};

/** Banco: empréstimo de até 50% da receita anual estimada. */
export const limiteDeEmprestimo = (save: SaveFutebol, clube: ClubeFutebol): number =>
  Math.max(
    0,
    Math.round(
      receitaAnualEstimada(clube.prestigio, clube.financas.capacidade, nivelDoClube(save, clube)) *
        ECONOMIA.limiteEmprestimo -
        clube.financas.divida,
    ),
  );

export const pegarEmprestimo = (save: SaveFutebol, clubeId: string, valor: number): Acao => {
  const clube = save.clubes[clubeId];
  if (clube === undefined) return recusa('naoEncontrado');
  const v = Math.round(valor);
  if (v <= 0 || v > limiteDeEmprestimo(save, clube)) return recusa('foraDoLimite');
  const f = clube.financas;
  return {
    ok: true,
    save: comFinancas(save, clube, { ...f, saldo: f.saldo + v, divida: f.divida + v }),
  };
};

export const pagarEmprestimo = (save: SaveFutebol, clubeId: string, valor: number): Acao => {
  const clube = save.clubes[clubeId];
  if (clube === undefined) return recusa('naoEncontrado');
  const f = clube.financas;
  const v = Math.round(Math.min(valor, f.divida));
  if (v <= 0) return recusa('foraDoLimite');
  if (v > f.saldo) return recusa('semCaixa');
  return {
    ok: true,
    save: comFinancas(save, clube, { ...f, saldo: f.saldo - v, divida: f.divida - v }),
  };
};

/** Estádio: um bloco de 10% por vez, pago na hora, pronto em 8 semanas. */
export const ampliarEstadio = (save: SaveFutebol, clubeId: string): Acao => {
  const clube = save.clubes[clubeId];
  if (clube === undefined) return recusa('naoEncontrado');
  const f = clube.financas;
  if (f.obra !== null) return recusa('obraEmAndamento');
  const obra = proximaAmpliacao(f.capacidade);
  if (obra === null) return recusa('estadioNoMaximo');
  if (obra.custo > f.saldo) return recusa('semCaixa');
  return {
    ok: true,
    save: comFinancas(save, clube, {
      ...lancarAvulso(f, { obras: -obra.custo }),
      obra: { lugares: obra.lugares, semanas: ECONOMIA.obraSemanas },
    }),
  };
};

export const INGRESSO_MINIMO_FATOR = 0.2;
export const INGRESSO_MAXIMO_FATOR = 4;

export const definirIngresso = (save: SaveFutebol, clubeId: string, preco: number): Acao => {
  const clube = save.clubes[clubeId];
  if (clube === undefined) return recusa('naoEncontrado');
  const sugerido = ingressoSugerido(nivelDoClube(save, clube));
  const p = Math.round(
    Math.max(sugerido * INGRESSO_MINIMO_FATOR, Math.min(sugerido * INGRESSO_MAXIMO_FATOR, preco)),
  );
  return { ok: true, save: comFinancas(save, clube, { ...clube.financas, ingresso: p }) };
};

/** Estrutura (CT e base): o aporte vira nível, até +4 na Força dos juvenis. */
export const investirEstrutura = (save: SaveFutebol, clubeId: string, valor: number): Acao => {
  const clube = save.clubes[clubeId];
  if (clube === undefined) return recusa('naoEncontrado');
  const f = clube.financas;
  const v = Math.round(valor);
  if (v <= 0) return recusa('foraDoLimite');
  if (v > f.saldo) return recusa('semCaixa');
  if (f.estrutura >= ECONOMIA.estruturaMaxima) return recusa('foraDoLimite');
  const receita = receitaAnualEstimada(clube.prestigio, f.capacidade, nivelDoClube(save, clube));
  return {
    ok: true,
    save: comFinancas(save, clube, {
      ...lancarAvulso(f, { estrutura: -v }),
      estrutura: estruturaComAporte(f.estrutura, v, receita),
      investiuNaTemporada: true,
    }),
  };
};
