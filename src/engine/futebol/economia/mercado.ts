import { Rng } from '../../core/rng';
import { melhorEscalacao } from '../escalacao';
import { criarJogador, POSICOES, XI_REFERENCIA } from '../geracao';
import { PAISES_FUTEBOL, type PaisFutebol } from '../../../data/tipos';
import { FAIXAS_CLASSICO, faixaDoClube, faixasDaPiramide, nivelDoClube } from '../mundo/piramide';
import type { ClubeFutebol, ItemDoMercado, Noticia, Proposta, SaveFutebol } from '../jogo/tipos';
import type { JogadorFutebol, PosicaoFutebol } from '../tipos';
import { salarioPedido, valorDeMercado } from '../valores';
import { lancarAvulso, receitaSemanalEstimada } from './financas';
import { ECONOMIA } from './parametros';
import { folhaDoClube } from './semana';

/**
 * Mercado (doc 02, seção 5): lista de transferências semanal, sessões de compra e venda da IA
 * no começo e no meio da temporada, propostas pelos jogadores que o técnico pôs à venda e a
 * venda forçada pela diretoria quando o caixa fica no vermelho.
 */

export const valorDoJogador = (j: JogadorFutebol): number =>
  Math.round(valorDeMercado(j.forca, j.idade));

export const ehHumano = (save: SaveFutebol, clube: ClubeFutebol): boolean =>
  save.tecnicos[clube.tecnicoId]?.controle.tipo === 'humano';

/** Cópia de trabalho: as funções daqui mudam só cópias novas e devolvem um save novo. */
type Rascunho = {
  save: SaveFutebol;
  clubes: Record<string, ClubeFutebol>;
  jogadores: Record<string, JogadorFutebol>;
  contador: number;
  clausulas: SaveFutebol['clausulas'];
  /** Recados que a sessão gera (cláusula de venda paga). */
  noticias: Noticia[];
};

const rascunho = (save: SaveFutebol): Rascunho => ({
  save,
  clubes: { ...save.clubes },
  jogadores: { ...save.jogadores },
  contador: save.contador,
  clausulas: { ...save.clausulas },
  noticias: [],
});

const fechar = (r: Rascunho, extra: Partial<SaveFutebol> = {}): SaveFutebol => ({
  ...r.save,
  clubes: r.clubes,
  jogadores: r.jogadores,
  contador: r.contador,
  clausulas: Object.fromEntries(
    Object.entries(r.clausulas).filter(([id]) => r.jogadores[id] !== undefined),
  ),
  ...extra,
});

const elencoDo = (r: Rascunho, c: ClubeFutebol): JogadorFutebol[] =>
  c.elenco.map((id) => r.jogadores[id]).filter((j): j is JogadorFutebol => j !== undefined);

const folha = (r: Rascunho, c: ClubeFutebol): number =>
  folhaDoClube({ ...r.save, jogadores: r.jogadores }, c);

const receitaSemanal = (r: Rascunho, c: ClubeFutebol): number =>
  receitaSemanalEstimada(c.prestigio, c.financas.capacidade, nivelDoClube(r.save, c));

/** Os 11 de referência por posição, do mais forte ao mais fraco. */
const titularesPorPosicao = (
  elenco: readonly JogadorFutebol[],
): Record<PosicaoFutebol, JogadorFutebol[]> => {
  const r: Record<PosicaoFutebol, JogadorFutebol[]> = { G: [], D: [], M: [], A: [] };
  for (const p of POSICOES) {
    r[p] = elenco
      .filter((j) => j.posicao === p)
      .sort((a, b) => b.forca - a.forca)
      .slice(0, XI_REFERENCIA[p]);
  }
  return r;
};

/** Posição mais fraca do time titular e a Força do pior titular dela. */
export const carencia = (
  elenco: readonly JogadorFutebol[],
): { posicao: PosicaoFutebol; pior: number } => {
  const xi = titularesPorPosicao(elenco);
  const media = (p: PosicaoFutebol): number =>
    xi[p].length === 0 ? 0 : xi[p].reduce((s, j) => s + j.forca, 0) / XI_REFERENCIA[p];
  const posicao = POSICOES.reduce((a, b) => (media(b) < media(a) ? b : a));
  return { posicao, pior: Math.min(...xi[posicao].map((j) => j.forca), 99) };
};

/** Quem veio de leilão ou está emprestado não pode ser vendido nem dispensado. */
const preso = (r: Rascunho, j: JogadorFutebol): boolean =>
  j.deLeilao || r.save.emprestimos[j.id] !== undefined;

export const titularesIds = (elenco: readonly JogadorFutebol[]): Set<string> =>
  new Set(Object.values(titularesPorPosicao(elenco)).flatMap((l) => l.map((j) => j.id)));

/** Tira o jogador do clube; se era do humano, refaz a escalação sem ele. */
const tirarDoClube = (r: Rascunho, clubeId: string, jogadorId: string): void => {
  const c = r.clubes[clubeId];
  if (c === undefined) return;
  const elenco = c.elenco.filter((id) => id !== jogadorId);
  let escalacao = c.escalacao;
  if (escalacao !== null) {
    const titular = escalacao.titulares.some((t) => t.jogadorId === jogadorId);
    escalacao = titular
      ? melhorEscalacao(
          elenco.map((id) => r.jogadores[id]).filter((j): j is JogadorFutebol => j !== undefined),
          escalacao.formacao,
          escalacao.postura,
        )
      : { ...escalacao, banco: escalacao.banco.filter((id) => id !== jogadorId) };
  }
  r.clubes[clubeId] = { ...c, elenco, escalacao };
};

const pagar = (
  r: Rascunho,
  clubeId: string,
  categoria: 'compras' | 'vendas' | 'multas',
  valor: number,
): void => {
  const c = r.clubes[clubeId];
  if (c === undefined) return;
  r.clubes[clubeId] = {
    ...c,
    financas: lancarAvulso(c.financas, { [categoria]: Math.round(valor) }),
  };
};

/** Numa venda com cláusula, o vendedor repassa a parte combinada a quem vendeu antes. */
const pagarClausula = (
  r: Rascunho,
  jogadorId: string,
  vendedorId: string,
  compradorId: string | null,
  preco: number,
): void => {
  const c = r.clausulas[jogadorId];
  if (c === undefined) return;
  Reflect.deleteProperty(r.clausulas, jogadorId);
  const valor = Math.round(preco * c.parte);
  const recebe = r.clubes[c.clubeId];
  // Quem recompra o próprio jogador não recebe nada.
  if (recebe === undefined || c.clubeId === compradorId || c.clubeId === vendedorId || valor <= 0)
    return;
  pagar(r, vendedorId, 'vendas', -valor);
  pagar(r, c.clubeId, 'vendas', valor);
  if (ehHumano(r.save, recebe))
    r.noticias.push({
      tecnicoId: recebe.tecnicoId,
      chave: 'recado.clausula',
      vars: { jogador: r.jogadores[jogadorId]?.nome ?? '', valor },
      para: '/jogo/clube',
    });
};

/** Venda para o exterior: 60% do valor, na hora. O jogador sai do jogo. */
const venderParaFora = (r: Rascunho, clubeId: string, jogadorId: string): number => {
  const j = r.jogadores[jogadorId];
  if (j === undefined) return 0;
  const valor = j.deLeilao ? 0 : Math.round(valorDoJogador(j) * ECONOMIA.vendaExterior);
  tirarDoClube(r, clubeId, jogadorId);
  pagar(r, clubeId, 'vendas', valor);
  pagarClausula(r, jogadorId, clubeId, null, valor);
  Reflect.deleteProperty(r.jogadores, jogadorId);
  return valor;
};

/** A cláusula numa venda que o próprio técnico faz para o exterior. */
export const quitarClausula = (
  save: SaveFutebol,
  jogadorId: string,
  preco: number,
): SaveFutebol => {
  const dono = Object.values(save.clubes).find((c) => c.elenco.includes(jogadorId));
  if (dono === undefined || save.clausulas[jogadorId] === undefined) return save;
  const r = rascunho(save);
  pagarClausula(r, jogadorId, dono.id, null, preco);
  return fechar(r, { noticias: [...save.noticias, ...r.noticias] });
};

/** Passa o jogador de um clube (ou de fora) para outro. */
export const transferir = (
  save: SaveFutebol,
  jogadorId: string,
  paraId: string,
  preco: number,
  salario: number,
  temporadas: number,
): SaveFutebol => {
  const r = rascunho(save);
  mover(r, jogadorId, paraId, preco, salario, temporadas);
  return fechar(r, {
    mercado: save.mercado.filter((m) => m.jogadorId !== jogadorId),
    propostas: save.propostas.filter((p) => p.jogadorId !== jogadorId),
    noticias: [...save.noticias, ...r.noticias],
  });
};

const mover = (
  r: Rascunho,
  jogadorId: string,
  paraId: string,
  preco: number,
  salario: number,
  temporadas: number,
): void => {
  const j = r.jogadores[jogadorId];
  const para = r.clubes[paraId];
  if (j === undefined || para === undefined) return;
  const de = Object.values(r.clubes).find((c) => c.elenco.includes(jogadorId));
  if (de !== undefined) {
    tirarDoClube(r, de.id, jogadorId);
    pagar(r, de.id, 'vendas', preco);
    pagarClausula(r, jogadorId, de.id, paraId, preco);
  }
  pagar(r, paraId, 'compras', -preco);
  const destino = r.clubes[paraId] ?? para;
  r.clubes[paraId] = { ...destino, elenco: [...destino.elenco, jogadorId] };
  r.jogadores[jogadorId] = {
    ...j,
    salario: Math.round(salario),
    contratoAte: r.save.temporada + temporadas - 1,
    aVenda: null,
    deLeilao: false,
  };
};

const novoJogadorDeFora = (
  r: Rascunho,
  rng: Rng,
  pais: PaisFutebol,
  posicao: PosicaoFutebol,
  forca: number,
  idade: number,
): JogadorFutebol => {
  r.contador += 1;
  const j = criarJogador({
    rng,
    id: `j${r.contador}`,
    pais,
    posicao,
    forca,
    idade,
    temporada: r.save.temporada,
    apelidos: new Set(),
  });
  r.jogadores[j.id] = j;
  return j;
};

/**
 * Depois de cada sessão, nenhum clube da IA fica abaixo do mínimo: completa com jogadores de
 * fora, um pouco abaixo da faixa da divisão (como na virada da temporada).
 */
const completarElencosDaIA = (r: Rascunho, rng: Rng): void => {
  for (const c0 of Object.values(r.clubes)) {
    if (ehHumano(r.save, c0)) continue;
    const [min, max] = faixaDoClube(r.save, c0);
    while ((r.clubes[c0.id]?.elenco.length ?? ECONOMIA.elencoMinimoIA) < ECONOMIA.elencoMinimoIA) {
      const novo = novoJogadorDeFora(
        r,
        rng,
        c0.pais,
        rng.escolher<PosicaoFutebol>(['D', 'D', 'M', 'M', 'A']),
        rng.gauss((min + max) / 2 - 8, 3),
        rng.inteiro(22, 29),
      );
      const atual = r.clubes[c0.id];
      if (atual === undefined) break;
      r.clubes[c0.id] = { ...atual, elenco: [...atual.elenco, novo.id] };
    }
  }
};

/** A lista de transferências cresce com o número de clubes (os números de base são para 64). */
export const escalaDoMundo = (save: SaveFutebol): number =>
  Math.max(1, Object.keys(save.clubes).length / 64);

const POSICOES_DE_FORA: readonly PosicaoFutebol[] = ['G', 'D', 'D', 'D', 'M', 'M', 'M', 'A', 'A'];

/** Acrescenta jogadores de fora em todas as faixas, no mínimo `porFaixa` por divisão, até a lista ter 30. */
const completarComDeFora = (
  r: Rascunho,
  rng: Rng,
  lista: ItemDoMercado[],
  porFaixa: number,
): void => {
  const modo = r.save.modo;
  // No Mundo, as faixas do Brasil cobrem da Série D ao topo; no Clássico, as divisões em jogo.
  const faixas =
    modo.tipo === 'classico' ? FAIXAS_CLASSICO.slice(0, modo.divisoes) : faixasDaPiramide('BR');
  const e = escalaDoMundo(r.save);
  const deFora = Math.max(
    Math.round(ECONOMIA.listaMinima * e) - lista.length,
    Math.round(faixas.length * porFaixa * e),
  );
  for (let k = 0; k < deFora; k++) {
    const [min, max] = faixas[k % faixas.length] ?? [40, 50];
    const j = novoJogadorDeFora(
      r,
      rng,
      modo.tipo === 'mundo' ? modo.pais : rng.escolher(PAISES_FUTEBOL),
      rng.escolher(POSICOES_DE_FORA),
      min - 2 + rng.proximo() * (max - min + 2),
      rng.inteiro(21, 30),
    );
    const preco = Math.round(valorDoJogador(j) * (0.9 + rng.proximo() * 0.4));
    lista.push({ jogadorId: j.id, clubeId: null, preco });
  }
};

/**
 * Lista de transferências da semana: excedentes e clubes no vermelho da IA, os jogadores que o
 * humano pôs à venda e jogadores de fora em todas as faixas de Força. Sempre de 30 a 60 nomes.
 */
const montarLista = (r: Rascunho, rng: Rng): ItemDoMercado[] => {
  // Os jogadores de fora que ninguém comprou saem do jogo.
  const comClube = new Set(Object.values(r.clubes).flatMap((c) => c.elenco));
  for (const m of r.save.mercado) {
    if (m.clubeId === null && !comClube.has(m.jogadorId))
      Reflect.deleteProperty(r.jogadores, m.jogadorId);
  }
  const lista: ItemDoMercado[] = [];
  const preco = (j: JogadorFutebol): number =>
    Math.round(valorDoJogador(j) * (0.9 + rng.proximo() * 0.4));
  for (const c of Object.values(r.clubes)) {
    const elenco = elencoDo(r, c);
    if (ehHumano(r.save, c)) {
      for (const j of elenco)
        if (j.aVenda !== null && !preso(r, j))
          lista.push({ jogadorId: j.id, clubeId: c.id, preco: j.aVenda });
      continue;
    }
    const vendaveis = elenco.filter((j) => !preso(r, j));
    const excesso = Math.min(elenco.length - 24, vendaveis.length);
    const baratos = [...vendaveis].sort((a, b) => valorDoJogador(a) - valorDoJogador(b));
    for (const j of baratos.slice(0, Math.max(0, excesso)))
      lista.push({ jogadorId: j.id, clubeId: c.id, preco: preco(j) });
    if (c.financas.saldo < 0) {
      let falta = -c.financas.saldo;
      // Conta quem já foi para a lista: o elenco não pode cair abaixo do mínimo da IA.
      let restantes = elenco.length - Math.max(0, excesso);
      for (const j of [...vendaveis].sort((a, b) => valorDoJogador(b) - valorDoJogador(a))) {
        if (falta <= 0 || restantes <= ECONOMIA.elencoMinimoIA) break;
        if (lista.some((m) => m.jogadorId === j.id)) continue;
        lista.push({ jogadorId: j.id, clubeId: c.id, preco: preco(j) });
        restantes -= 1;
        falta -= valorDoJogador(j) * ECONOMIA.vendaExterior;
      }
    }
  }
  completarComDeFora(r, rng, lista, ECONOMIA.estrangeirosPorDivisao);
  return lista.slice(0, Math.round(ECONOMIA.listaMaxima * escalaDoMundo(r.save)));
};

/** Sessão de mercado da IA (começo e meio da temporada), como em `economia_futebol.py`. */
const sessaoDaIA = (
  r: Rascunho,
  rng: Rng,
  lista: ItemDoMercado[],
  propostas: Proposta[],
): ItemDoMercado[] => {
  const ia = Object.values(r.clubes).filter((c) => !ehHumano(r.save, c));
  // Controle de folha: vende reservas caros para fora até caber no teto.
  for (const c0 of ia) {
    for (let k = 0; k < 12; k++) {
      const c = r.clubes[c0.id];
      if (c === undefined) break;
      const limite = ECONOMIA.tetoFolha * receitaSemanal(r, c);
      if (folha(r, c) <= limite) break;
      const elenco = elencoDo(r, c);
      const tit = titularesIds(elenco);
      const livres = elenco.filter((j) => r.save.emprestimos[j.id] === undefined);
      const reservas = livres.filter((j) => !tit.has(j.id));
      const cheio = elenco.length > ECONOMIA.elencoMinimoIA;
      const alvos = reservas.length > 0 && cheio ? reservas : livres;
      const caro = alvos.reduce<JogadorFutebol | undefined>(
        (a, j) => (a === undefined || j.salario > a.salario ? j : a),
        undefined,
      );
      if (caro === undefined) break;
      venderParaFora(r, c.id, caro.id);
      lista = lista.filter((m) => m.jogadorId !== caro.id);
      if (!cheio) {
        const [min, max] = faixaDoClube(r.save, c);
        const novo = novoJogadorDeFora(
          r,
          rng,
          c.pais,
          caro.posicao,
          rng.gauss((min + max) / 2 - 8, 3),
          rng.inteiro(22, 29),
        );
        const atual = r.clubes[c.id];
        if (atual !== undefined) r.clubes[c.id] = { ...atual, elenco: [...atual.elenco, novo.id] };
      }
    }
  }
  // Compras: quem tem mais caixa escolhe primeiro, até 3 reforços.
  for (const c0 of [...ia].sort((a, b) => b.financas.saldo - a.financas.saldo)) {
    for (let k = 0; k < 3; k++) {
      const c = r.clubes[c0.id];
      if (c === undefined) break;
      const verba = (c.financas.saldo - folha(r, c) * 4) * 0.6;
      if (verba <= 0 || c.elenco.length >= 28) break;
      const { posicao, pior } = carencia(elencoDo(r, c));
      const folga = ECONOMIA.tetoFolha * receitaSemanal(r, c) - folha(r, c);
      const candidatos = lista.filter((m) => {
        const j = r.jogadores[m.jogadorId];
        return (
          j !== undefined &&
          m.clubeId !== c.id &&
          j.posicao === posicao &&
          j.forca > pior + 1 &&
          m.preco <= verba &&
          salarioPedido(j.forca) <= folga &&
          !propostas.some((p) => p.jogadorId === m.jogadorId)
        );
      });
      const melhor = candidatos.reduce<ItemDoMercado | undefined>(
        (a, m) =>
          a === undefined ||
          (r.jogadores[m.jogadorId]?.forca ?? 0) > (r.jogadores[a.jogadorId]?.forca ?? 0)
            ? m
            : a,
        undefined,
      );
      if (melhor === undefined) break;
      const dono = melhor.clubeId === null ? undefined : r.clubes[melhor.clubeId];
      if (dono !== undefined && ehHumano(r.save, dono)) {
        // Jogador do humano: a IA não leva, faz proposta.
        r.contador += 1;
        propostas.push({
          id: `p${r.contador}`,
          jogadorId: melhor.jogadorId,
          clubeId: c.id,
          valor: melhor.preco,
          semana: semanaAtual(r.save),
        });
        continue;
      }
      const j = r.jogadores[melhor.jogadorId];
      if (j === undefined) break;
      mover(r, j.id, c.id, melhor.preco, salarioPedido(j.forca), rng.inteiro(1, 3));
      lista = lista.filter((m) => m.jogadorId !== j.id);
    }
  }
  // Quem não vendeu: clube no vermelho vende para fora; elenco inchado dispensa.
  for (const m of lista) {
    if (m.clubeId === null) continue;
    const c = r.clubes[m.clubeId];
    if (c === undefined || ehHumano(r.save, c) || !c.elenco.includes(m.jogadorId)) continue;
    if (c.financas.saldo < 0 && c.elenco.length > ECONOMIA.elencoMinimoIA) {
      venderParaFora(r, c.id, m.jogadorId);
    } else if (c.elenco.length > ECONOMIA.elencoMaximoIA) {
      const j = r.jogadores[m.jogadorId];
      tirarDoClube(r, c.id, m.jogadorId);
      pagar(r, c.id, 'multas', -(j?.salario ?? 0) * ECONOMIA.multaDispensaSemanas);
      Reflect.deleteProperty(r.jogadores, m.jogadorId);
    }
  }
  return lista.filter((m) => {
    if (m.clubeId === null) return r.jogadores[m.jogadorId] !== undefined;
    return r.clubes[m.clubeId]?.elenco.includes(m.jogadorId) === true;
  });
};

const semanaAtual = (save: SaveFutebol): number =>
  save.calendario[save.dataAtual]?.semana ?? save.semanaPaga;

/** Propostas da semana pelos jogadores que o humano pôs à venda: mais chance perto do valor. */
const propostasPelosAVenda = (r: Rascunho, rng: Rng, propostas: Proposta[]): void => {
  const compradores = Object.values(r.clubes).filter(
    (c) => !ehHumano(r.save, c) && c.elenco.length < 28,
  );
  for (const c of Object.values(r.clubes)) {
    if (!ehHumano(r.save, c)) continue;
    for (const id of c.elenco) {
      const j = r.jogadores[id];
      if (j === undefined || j.aVenda === null || propostas.some((p) => p.jogadorId === id))
        continue;
      const valor = valorDoJogador(j);
      const chance = 0.35 * Math.min(1, valor / Math.max(1, j.aVenda)) ** 3;
      if (!rng.chance(chance)) continue;
      const oferta = Math.round(Math.min(j.aVenda, valor * (0.95 + rng.proximo() * 0.3)));
      const podem = compradores.filter((x) => x.financas.saldo - folha(r, x) * 4 >= oferta);
      if (podem.length === 0) continue;
      const comprador = rng.escolher(podem);
      r.contador += 1;
      propostas.push({
        id: `p${r.contador}`,
        jogadorId: id,
        clubeId: comprador.id,
        valor: oferta,
        semana: semanaAtual(r.save),
      });
    }
  }
};

/** Caixa no vermelho por 6 semanas: a diretoria vende o jogador mais valioso do humano. */
const vendaForcada = (r: Rascunho, noticias: Noticia[]): void => {
  for (const c of Object.values(r.clubes)) {
    if (!ehHumano(r.save, c)) continue;
    const s = c.financas.semanasNoVermelho;
    if (s < ECONOMIA.semanasNoVermelhoVenda || s % ECONOMIA.semanasNoVermelhoVenda !== 0) continue;
    if (c.elenco.length <= ECONOMIA.elencoMinimo) continue;
    const elenco = elencoDo(r, c).filter((j) => !preso(r, j));
    if (elenco.length === 0) continue;
    const alvo = elenco.reduce((a, j) => (valorDoJogador(j) > valorDoJogador(a) ? j : a));
    const valor = venderParaFora(r, c.id, alvo.id);
    noticias.push({
      tecnicoId: c.tecnicoId,
      chave: 'recado.venda_forcada',
      vars: { jogador: alvo.nome, valor },
      para: '/jogo/clube',
    });
  }
};

/** Recados do humano na semana: propostas novas, caixa no vermelho e contratos no fim. */
const recados = (
  r: Rascunho,
  propostas: readonly Proposta[],
  novas: number,
  noticias: Noticia[],
): void => {
  for (const c of Object.values(r.clubes)) {
    if (!ehHumano(r.save, c)) continue;
    for (const p of propostas.slice(propostas.length - novas)) {
      const j = r.jogadores[p.jogadorId];
      const comprador = r.clubes[p.clubeId];
      if (j === undefined || comprador === undefined || !c.elenco.includes(j.id)) continue;
      noticias.push({
        tecnicoId: c.tecnicoId,
        chave: 'recado.proposta',
        vars: { jogador: j.nome, adversario: comprador.nome, valor: p.valor },
        para: '/jogo/mercado',
      });
    }
    if (c.financas.saldo < 0) {
      noticias.push({
        tecnicoId: c.tecnicoId,
        chave: 'recado.caixa_negativo',
        vars: { semanas: c.financas.semanasNoVermelho },
        para: '/jogo/clube',
      });
    }
  }
};

/**
 * Depois de cada data: nova lista de transferências, sessão da IA no meio da temporada,
 * propostas pelos jogadores à venda e venda forçada. Propostas valem por duas semanas.
 */
export const depoisDaSemana = (save: SaveFutebol): SaveFutebol => {
  const rng = new Rng(save.rng).derivar(`mercado:${save.temporada}:${save.dataAtual}`);
  const r = rascunho(save);
  const semana = save.calendario[save.dataAtual - 1]?.semana ?? save.semanaPaga;
  const propostas = save.propostas.filter(
    (p) => semana - p.semana < 2 && r.jogadores[p.jogadorId]?.aVenda !== null,
  );
  const antes = propostas.length;
  let lista = montarLista(r, rng);
  const meio = Math.floor(save.calendario.length / 2);
  if (save.dataAtual === meio) {
    lista = sessaoDaIA(r, rng, lista, propostas);
    completarElencosDaIA(r, rng);
    completarComDeFora(r, rng, lista, 0);
  }
  propostasPelosAVenda(r, rng, propostas);
  const noticias: Noticia[] = [];
  vendaForcada(r, noticias);
  recados(r, propostas, propostas.length - antes, noticias);
  const vivas = propostas.filter((p) => r.jogadores[p.jogadorId] !== undefined);
  return fechar(r, {
    mercado: lista.filter((m) => r.jogadores[m.jogadorId] !== undefined),
    propostas: vivas,
    noticias: [...r.noticias, ...noticias],
  });
};

/** Começo de temporada: sessão de mercado da IA com a lista nova. */
export const mercadoDoInicio = (save: SaveFutebol): SaveFutebol => {
  const rng = new Rng(save.rng).derivar(`mercado-inicio:${save.temporada}`);
  const r = rascunho(save);
  const propostas: Proposta[] = [];
  let lista = montarLista(r, rng);
  lista = sessaoDaIA(r, rng, lista, propostas);
  completarElencosDaIA(r, rng);
  // A IA comprou da lista: o técnico humano ainda encontra pelo menos 30 nomes.
  completarComDeFora(r, rng, lista, 0);
  return fechar(r, {
    mercado: lista.slice(0, Math.round(ECONOMIA.listaMaxima * escalaDoMundo(r.save))),
    propostas,
    noticias: [...save.noticias, ...r.noticias],
  });
};
