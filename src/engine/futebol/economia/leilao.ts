import { Rng } from '../../core/rng';
import { dispensar } from './acoes';
import { receitaSemanalEstimada } from './financas';
import { ehHumano, transferir } from './mercado';
import { ECONOMIA } from './parametros';
import { folhaDoClube } from './semana';
import { criarJogador, XI_REFERENCIA } from '../geracao';
import { clubeDoTecnico, elencoDe, ligaDoClube } from '../jogo/consultas';
import type { ClubeFutebol, SaveFutebol } from '../jogo/tipos';
import { faixaDoClube, nivelDoClube } from '../mundo/piramide';
import type { JogadorFutebol, PosicaoFutebol } from '../tipos';
import { salarioPedido } from '../valores';

/**
 * Leilão entre rodadas (doc 02, seção 5): jogadores sem clube, um por vez, disputados com
 * lances de salário pelos clubes da divisão do técnico humano. Os sorteados saem da semente e
 * da data, então o save só guarda quantos já foram decididos.
 */
const REGRA = ECONOMIA.leilao;

export type Rival = { clubeId: string; teto: number };
export type Lote = { jogador: JogadorFutebol; pedido: number; rivais: readonly Rival[] };
/** Três batidas do martelo sem lance novo encerram a disputa. */
export type Disputa = { lance: number; lider: string | null; batidas: number };

const POSICOES: readonly PosicaoFutebol[] = ['G', 'D', 'D', 'D', 'M', 'M', 'M', 'A', 'A'];

/** Salários redondos em dezenas, sempre para cima. */
const redondo = (v: number): number => Math.ceil(v / 10) * 10;

export const luvas = (salario: number): number => salario * REGRA.luvasSemanas;

/** Força do pior titular da posição: abaixo dela, o reforço não entra no time. */
export const piorTitular = (
  save: SaveFutebol,
  clube: ClubeFutebol,
  posicao: PosicaoFutebol,
): number =>
  elencoDe(save, clube)
    .filter((j) => j.posicao === posicao)
    .sort((a, b) => b.forca - a.forca)
    .slice(0, XI_REFERENCIA[posicao])
    .at(-1)?.forca ?? 0;

/** Receita semanal estimada menos custos fixos: o que sobra para pagar salários. */
export const verbaDeSalarios = (save: SaveFutebol, clube: ClubeFutebol): number => {
  const f = clube.financas;
  const receita = receitaSemanalEstimada(clube.prestigio, f.capacidade, nivelDoClube(save, clube));
  return receita * (1 - ECONOMIA.operacional) - f.capacidade * ECONOMIA.manutencao;
};

/** O mais fraco da posição, que sai para abrir vaga ao reforço. */
export const piorReserva = (
  save: SaveFutebol,
  clube: ClubeFutebol,
  chegou: JogadorFutebol,
): JogadorFutebol | undefined =>
  elencoDe(save, clube)
    .filter((j) => j.posicao === chegou.posicao && j.id !== chegou.id)
    .sort((a, b) => a.forca - b.forca)[0];

/** Até quanto um clube da IA vai: mais quando o jogador melhora o time, nunca além da folha. */
const tetoDoRival = (save: SaveFutebol, c: ClubeFutebol, j: JogadorFutebol, rng: Rng): number => {
  const sorte = rng.proximo();
  if (!rng.chance(REGRA.interesse)) return 0;
  const ganho = j.forca - piorTitular(save, c, j.posicao);
  if (ganho < 1 || c.elenco.length >= ECONOMIA.elencoMaximoIA) return 0;
  const receita = receitaSemanalEstimada(c.prestigio, c.financas.capacidade, nivelDoClube(save, c));
  return Math.min(
    salarioPedido(j.forca) * (0.8 + Math.min(ganho, 10) * 0.04 + sorte * 0.25),
    REGRA.tetoFolhaIA * receita - folhaDoClube(save, c) + (piorReserva(save, c, j)?.salario ?? 0),
    (c.financas.saldo - REGRA.reservaSemanasIA * folhaDoClube(save, c)) / REGRA.luvasSemanas,
  );
};

/** Os jogadores desta data para o clube de um técnico humano, na faixa de Força da divisão. */
export const lotesDaRodada = (save: SaveFutebol, clube: ClubeFutebol): Lote[] => {
  const base = new Rng(save.rng).derivar(
    `leilao:${save.temporada}:${save.dataAtual}:${clube.tecnicoId}`,
  );
  const [min, max] = faixaDoClube(save, clube);
  const rivais = (ligaDoClube(save, clube)?.clubes ?? [])
    .map((id) => save.clubes[id])
    .filter((c): c is ClubeFutebol => c !== undefined && !ehHumano(save, c));
  return Array.from({ length: REGRA.jogadores }, (_, i) => {
    const rng = base.derivar(`lote:${String(i)}`);
    const jogador = criarJogador({
      rng,
      id: `leilao-${String(i)}`,
      pais: clube.pais,
      posicao: rng.escolher(POSICOES),
      forca: min - 2 + rng.proximo() * (max - min + 2),
      idade: rng.inteiro(20, 33),
      temporada: save.temporada,
      apelidos: new Set(),
    });
    return {
      jogador,
      pedido: redondo(salarioPedido(jogador.forca)),
      rivais: rivais
        .map((c) => ({ clubeId: c.id, teto: tetoDoRival(save, c, jogador, rng) }))
        .filter((r) => r.teto > 0),
    };
  });
};

export const DISPUTA_NOVA: Disputa = { lance: 0, lider: null, batidas: 0 };

/** O menor lance aceito agora. */
export const lanceMinimo = (lote: Lote, d: Disputa): number =>
  redondo(d.lider === null ? lote.pedido * REGRA.abertura : d.lance * REGRA.passo);

export const cobrir = (lote: Lote, d: Disputa, clubeId: string, valor: number): Disputa =>
  valor < lanceMinimo(lote, d) || d.batidas >= REGRA.batidas
    ? d
    : { lance: redondo(valor), lider: clubeId, batidas: 0 };

/** Um instante do leilão: um rival cobre ou o martelo bate. */
export const andar = (lote: Lote, d: Disputa, rng: Rng): Disputa => {
  if (d.batidas >= REGRA.batidas) return d;
  const minimo = lanceMinimo(lote, d);
  const dispostos = lote.rivais.filter((r) => r.clubeId !== d.lider && r.teto >= minimo);
  if (dispostos.length === 0 || rng.chance(0.2)) return { ...d, batidas: d.batidas + 1 };
  return cobrir(lote, d, rng.escolher(dispostos).clubeId, minimo);
};

/** Resolve o resto de uma vez, quando o técnico passa. */
export const ateOMartelo = (lote: Lote, d: Disputa, rng: Rng): Disputa => {
  let x = d;
  while (x.batidas < REGRA.batidas) x = andar(lote, x, rng);
  return x;
};

/** Dispensa o mais fraco da posição, com a multa normal do jogo. */
export const abrirVaga = (
  save: SaveFutebol,
  clubeId: string,
  chegou: JogadorFutebol,
): SaveFutebol => {
  const clube = save.clubes[clubeId];
  const sai = clube === undefined ? undefined : piorReserva(save, clube, chegou);
  const r = sai === undefined ? undefined : dispensar(save, sai.id);
  return r?.ok === true ? r.save : save;
};

/**
 * Põe o jogador no elenco de quem ganhou e cobra as luvas. O contrato vai até o fim da
 * temporada. Clube da IA troca: dispensa o mais fraco da posição.
 */
const entregar = (
  save: SaveFutebol,
  lote: Lote,
  d: Disputa,
): { save: SaveFutebol; jogador: JogadorFutebol } | null => {
  if (d.lider === null) return null;
  const contador = save.contador + 1;
  const jogador = { ...lote.jogador, id: `j${String(contador)}` };
  const comJogador = {
    ...save,
    contador,
    jogadores: { ...save.jogadores, [jogador.id]: jogador },
  };
  const comprado = transferir(comJogador, jogador.id, d.lider, luvas(d.lance), d.lance, 1);
  const j = comprado.jogadores[jogador.id];
  const novo =
    j === undefined
      ? comprado
      : { ...comprado, jogadores: { ...comprado.jogadores, [j.id]: { ...j, deLeilao: true } } };
  const dono = novo.clubes[d.lider];
  return {
    jogador,
    save:
      dono === undefined || ehHumano(novo, dono) || dono.elenco.length <= ECONOMIA.elencoMinimoIA
        ? novo
        : abrirVaga(novo, d.lider, jogador),
  };
};

/** Por que o técnico não pode dar este lance (null quando pode). */
export const impedimento = (clube: ClubeFutebol, valor: number): 'elenco' | 'caixa' | null => {
  if (clube.elenco.length >= ECONOMIA.elencoMaximo) return 'elenco';
  return luvas(valor) > clube.financas.saldo ? 'caixa' : null;
};

/** Quantos jogadores o técnico ainda tem para disputar nesta data. */
export const restamNoLeilao = (save: SaveFutebol, tecnicoId: string): number =>
  save.dataAtual === 0 ||
  save.situacao !== 'emAndamento' ||
  clubeDoTecnico(save, tecnicoId) === undefined
    ? 0
    : Math.max(0, REGRA.jogadores - (save.leiloes[tecnicoId] ?? 0));

/** O jogador em disputa agora para este técnico, e o seu número na rodada (a partir de 1). */
export const loteAtual = (
  save: SaveFutebol,
  tecnicoId: string,
): { numero: number; lote: Lote } | null => {
  if (restamNoLeilao(save, tecnicoId) === 0) return null;
  const clube = clubeDoTecnico(save, tecnicoId);
  const feitos = save.leiloes[tecnicoId] ?? 0;
  const lote = clube === undefined ? undefined : lotesDaRodada(save, clube)[feitos];
  return lote === undefined ? null : { numero: feitos + 1, lote };
};

/** O sorteio dos lances de uma disputa. */
export const rngDoPregao = (save: SaveFutebol, tecnicoId: string, numero: number): Rng =>
  new Rng(save.rng).derivar(
    `pregao:${save.temporada}:${save.dataAtual}:${tecnicoId}:${String(numero)}`,
  );

/** Bate o martelo: entrega o jogador (se houve lance) e passa para o próximo. */
export const baterMartelo = (
  save: SaveFutebol,
  tecnicoId: string,
  lote: Lote,
  d: Disputa,
): { save: SaveFutebol; jogador: JogadorFutebol | null } => {
  const r = entregar(save, lote, d);
  const depois = r?.save ?? save;
  return {
    jogador: r?.jogador ?? null,
    save: {
      ...depois,
      leiloes: { ...depois.leiloes, [tecnicoId]: (save.leiloes[tecnicoId] ?? 0) + 1 },
    },
  };
};

/** O técnico não disputa o que falta: os rivais decidem entre si. */
export const sairDoLeilao = (save: SaveFutebol, tecnicoId: string): SaveFutebol => {
  let s = save;
  for (let a = loteAtual(s, tecnicoId); a !== null; a = loteAtual(s, tecnicoId)) {
    const d = ateOMartelo(a.lote, DISPUTA_NOVA, rngDoPregao(s, tecnicoId, a.numero));
    s = baterMartelo(s, tecnicoId, a.lote, d).save;
  }
  return s;
};

/** Fim da data: decide os leilões que ninguém abriu e zera a conta para a próxima. */
export const encerrarLeiloes = (save: SaveFutebol): SaveFutebol => {
  let s = save;
  for (const t of Object.values(save.tecnicos))
    if (t.controle.tipo === 'humano') s = sairDoLeilao(s, t.id);
  return { ...s, leiloes: {} };
};
