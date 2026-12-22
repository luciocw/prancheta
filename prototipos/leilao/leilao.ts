/**
 * Regra do leilão em teste (não faz parte do jogo publicado). TypeScript puro, como o motor:
 * todo sorteio usa o Rng com semente.
 */
import { Rng } from '../../src/engine/core/rng';
import { dispensar } from '../../src/engine/futebol/economia/acoes';
import { lancarAvulso, receitaSemanalEstimada } from '../../src/engine/futebol/economia/financas';
import { ehHumano, transferir } from '../../src/engine/futebol/economia/mercado';
import { ECONOMIA } from '../../src/engine/futebol/economia/parametros';
import { folhaDoClube } from '../../src/engine/futebol/economia/semana';
import { criarJogador, XI_REFERENCIA } from '../../src/engine/futebol/geracao';
import { elencoDe, ligaDoClube } from '../../src/engine/futebol/jogo/consultas';
import type { ClubeFutebol, SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import { faixaDoClube, nivelDoClube } from '../../src/engine/futebol/mundo/piramide';
import type { JogadorFutebol, PosicaoFutebol } from '../../src/engine/futebol/tipos';
import { salarioPedido } from '../../src/engine/futebol/valores';

export const REGRA = {
  lotes: 2,
  /** Chance de cada rival da divisão se interessar por um jogador que o melhora. */
  interesse: 0.5,
  /** O primeiro lance, sobre o salário normal da Força do jogador. */
  abertura: 0.7,
  /** Cada lance sobe no mínimo 5%. */
  passo: 1.05,
  /** No leilão a IA aceita passar um pouco do teto normal da folha (65% da receita). */
  tetoFolhaIA: 0.72,
  /** Quem leva paga na hora este número de semanas do salário. */
  luvasSemanas: 4,
} as const;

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
    c.financas.saldo / REGRA.luvasSemanas,
  );
};

/** Os jogadores da rodada: sem clube, na faixa de Força da divisão do técnico. */
export const lotesDaRodada = (save: SaveFutebol, clube: ClubeFutebol): Lote[] => {
  const base = new Rng(save.rng).derivar(`leilao:${save.temporada}:${save.dataAtual}`);
  const [min, max] = faixaDoClube(save, clube);
  const rivais = (ligaDoClube(save, clube)?.clubes ?? [])
    .map((id) => save.clubes[id])
    .filter((c): c is ClubeFutebol => c !== undefined && !ehHumano(save, c));
  return Array.from({ length: REGRA.lotes }, (_, i) => {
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
  valor < lanceMinimo(lote, d) || d.batidas >= 3
    ? d
    : { lance: redondo(valor), lider: clubeId, batidas: 0 };

/** Um instante do leilão: um rival cobre ou o martelo bate. */
export const andar = (lote: Lote, d: Disputa, rng: Rng): Disputa => {
  if (d.batidas >= 3) return d;
  const minimo = lanceMinimo(lote, d);
  const dispostos = lote.rivais.filter((r) => r.clubeId !== d.lider && r.teto >= minimo);
  if (dispostos.length === 0 || rng.chance(0.2)) return { ...d, batidas: d.batidas + 1 };
  return cobrir(lote, d, rng.escolher(dispostos).clubeId, minimo);
};

/** Resolve o resto de uma vez, quando o técnico passa. */
export const ateOMartelo = (lote: Lote, d: Disputa, rng: Rng): Disputa => {
  let x = d;
  while (x.batidas < 3) x = andar(lote, x, rng);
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
export const entregar = (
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
  const novo = transferir(comJogador, jogador.id, d.lider, luvas(d.lance), d.lance, 1);
  const dono = novo.clubes[d.lider];
  return {
    jogador,
    save:
      dono === undefined || ehHumano(novo, dono) || dono.elenco.length <= ECONOMIA.elencoMinimoIA
        ? novo
        : abrirVaga(novo, d.lider, jogador),
  };
};

/**
 * Sem esta trava, arrematar por 4 semanas de salário e revender por 90 daria dinheiro infinito.
 * Devolve o save com o dinheiro da venda de jogadores de leilão retirado do caixa do vendedor.
 */
export const semLucroNaRevenda = (
  antes: SaveFutebol,
  depois: SaveFutebol,
  deLeilao: ReadonlySet<string>,
): SaveFutebol => {
  let s = depois;
  for (const c of Object.values(antes.clubes)) {
    const novo = depois.clubes[c.id];
    if (novo === undefined || !ehHumano(antes, c)) continue;
    const saiu = c.elenco.some((id) => deLeilao.has(id) && !novo.elenco.includes(id));
    const ganho = novo.financas.saldo - c.financas.saldo;
    if (!saiu || ganho <= 0) continue;
    s = {
      ...s,
      clubes: {
        ...s.clubes,
        [c.id]: { ...novo, financas: lancarAvulso(novo.financas, { vendas: -ganho }) },
      },
    };
  }
  return s;
};

/** Por que o técnico não pode dar este lance (null quando pode). */
export const impedimento = (clube: ClubeFutebol, valor: number): 'elenco' | 'caixa' | null => {
  if (clube.elenco.length >= ECONOMIA.elencoMaximo) return 'elenco';
  return luvas(valor) > clube.financas.saldo ? 'caixa' : null;
};
