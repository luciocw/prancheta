import { Rng, type EstadoRng } from '../../core/rng';
import type { ResultadoGridiron } from '../classificacao';
import { planoDaIA } from '../ia';
import {
  encerrarPartidaGridiron,
  iniciarPartidaGridiron,
  jogarTempo,
  simularPartidaGridiron,
  type EstadoPartidaGridiron,
  type EventoGridiron,
  type Lado,
} from '../partida';
import type { PlanoDeJogo, TimeGridiron } from '../tipos';
import { unidadesDoTime } from '../unidades';
import { jogosDaMinhaDivisao, rngDaRodada, type JogoDaSemana, type JogoPronto } from './semana';
import type { SaveGridiron } from './tipos';

/** Um jogo da rodada ao vivo: os eventos que já existem e, no fim, o placar final. */
export type JogoAoVivo = {
  jogo: JogoDaSemana;
  eventos: readonly EventoGridiron[];
  placar: readonly [number, number];
  prorrogacao: boolean;
};

/**
 * A rodada da divisão do técnico. Os outros jogos já vêm completos; o do técnico é jogado
 * tempo a tempo para o plano poder mudar no intervalo.
 */
export type RodadaGridiron = {
  jogos: JogoAoVivo[];
  /** Índice do jogo do técnico (null: folga ou eliminado). */
  meu: number | null;
  /** O técnico joga em casa (lado 0) ou fora (lado 1). */
  meuLado: Lado;
  /** Partida do técnico em andamento (null depois do fim). */
  andamento: EstadoPartidaGridiron | null;
  planoDele: PlanoDeJogo;
  rng: EstadoRng;
  /** Começo do tempo em curso: o pedido de tempo joga de novo a partir daqui. */
  largada: { estado: EstadoPartidaGridiron; rng: EstadoRng; plano: PlanoDeJogo } | null;
  /** O pedido de tempo deste tempo já foi gasto. */
  pediuTempo: boolean;
  /** Plano com que o time do técnico está jogando. */
  vigente: PlanoDeJogo;
};

const porId = (save: SaveGridiron): Map<string, TimeGridiron> =>
  new Map(save.times.map((t) => [t.id, t]));

const planos = (
  lado: Lado,
  meu: PlanoDeJogo,
  dele: PlanoDeJogo,
): readonly [PlanoDeJogo, PlanoDeJogo] => (lado === 0 ? [meu, dele] : [dele, meu]);

/** Monta a rodada e joga o primeiro tempo do jogo do técnico. */
export const prepararRodadaGridiron = (save: SaveGridiron): RodadaGridiron => {
  const rng = rngDaRodada(save);
  const times = porId(save);
  const meuId = save.tecnico.timeId;
  let meu: number | null = null;
  let meuLado: Lado = 0;
  let andamento: EstadoPartidaGridiron | null = null;
  let planoDele = save.plano;
  let largada: RodadaGridiron['largada'] = null;
  const rngMeu = rng.derivar('meu');
  const jogos = jogosDaMinhaDivisao(save).map((jogo, i): JogoAoVivo => {
    const a = times.get(jogo.casa);
    const b = times.get(jogo.fora);
    if (a === undefined || b === undefined) throw new Error('time desconhecido na rodada');
    const ua = unidadesDoTime(a);
    const ub = unidadesDoTime(b);
    if (jogo.casa === meuId || jogo.fora === meuId) {
      meu = i;
      meuLado = jogo.casa === meuId ? 0 : 1;
      planoDele = meuLado === 0 ? planoDaIA(rngMeu, ub, ua) : planoDaIA(rngMeu, ua, ub);
      andamento = iniciarPartidaGridiron(rngMeu, ua, ub, !jogo.neutro);
      largada = {
        estado: structuredClone(andamento),
        rng: rngMeu.estado(),
        plano: save.plano,
      };
      jogarTempo(rngMeu, andamento, planos(meuLado, save.plano, planoDele));
      return { jogo, eventos: [...andamento.eventos], placar: [0, 0], prorrogacao: false };
    }
    const r = rng.derivar(`jogo-${String(i)}`);
    const p = simularPartidaGridiron(r, ua, ub, {
      planos: [planoDaIA(r, ua, ub), planoDaIA(r, ub, ua)],
      mando: !jogo.neutro,
      prorrogacao: jogo.prorrogacao,
    });
    return { jogo, eventos: p.eventos, placar: p.placar, prorrogacao: p.prorrogacao };
  });
  return {
    jogos,
    meu,
    meuLado,
    andamento,
    planoDele,
    rng: rngMeu.estado(),
    largada,
    pediuTempo: false,
    vigente: save.plano,
  };
};

/** Joga do começo do segundo tempo ao fim, com ou sem mudança de plano no meio. */
const ateOFim = (
  r: RodadaGridiron,
  largada: NonNullable<RodadaGridiron['largada']>,
  mudanca: { segundo: number; plano: PlanoDeJogo } | null,
): RodadaGridiron => {
  const meu = r.meu === null ? undefined : r.jogos[r.meu];
  if (meu === undefined) return r;
  const rng = new Rng(largada.rng);
  const p = encerrarPartidaGridiron(
    rng,
    structuredClone(largada.estado),
    meu.jogo.prorrogacao,
    planos(r.meuLado, largada.plano, r.planoDele),
    mudanca === null
      ? null
      : { segundo: mudanca.segundo, planos: planos(r.meuLado, mudanca.plano, r.planoDele) },
  );
  const jogos = r.jogos.map((j, i) =>
    i === r.meu ? { ...j, eventos: p.eventos, placar: p.placar, prorrogacao: p.prorrogacao } : j,
  );
  return { ...r, jogos, andamento: null, rng: rng.estado(), largada };
};

/** Segundo tempo (e prorrogação) do jogo do técnico, com o plano escolhido no intervalo. */
export const segundoTempo = (r: RodadaGridiron, plano: PlanoDeJogo): RodadaGridiron =>
  r.meu === null || r.andamento === null
    ? r
    : {
        ...ateOFim(r, { estado: r.andamento, rng: r.rng, plano }, null),
        pediuTempo: false,
        vigente: plano,
      };

/** Um pedido por tempo de jogo; na prorrogação não há. */
export const podePedirTempo = (r: RodadaGridiron, segundo: number): boolean =>
  r.largada !== null && !r.pediuTempo && segundo < (r.andamento === null ? 3600 : 1800);

/**
 * Pedido de tempo no segundo dado: o que já apareceu na tela fica como está, a campanha em curso
 * termina com o plano antigo, e as seguintes usam o novo.
 */
export const pedirTempo = (
  r: RodadaGridiron,
  segundo: number,
  plano: PlanoDeJogo,
): RodadaGridiron => {
  const { largada } = r;
  if (largada === null || !podePedirTempo(r, segundo)) return r;
  if (r.andamento === null)
    return { ...ateOFim(r, largada, { segundo, plano }), pediuTempo: true, vigente: plano };
  const rng = new Rng(largada.rng);
  const estado = structuredClone(largada.estado);
  jogarTempo(rng, estado, planos(r.meuLado, largada.plano, r.planoDele), {
    segundo,
    planos: planos(r.meuLado, plano, r.planoDele),
  });
  const jogos = r.jogos.map((j, i) => (i === r.meu ? { ...j, eventos: [...estado.eventos] } : j));
  return { ...r, jogos, andamento: estado, rng: rng.estado(), pediuTempo: true, vigente: plano };
};

/** Placar de um jogo até o segundo `t` de jogo. */
export const placarAte = (j: JogoAoVivo, t: number): readonly [number, number] => {
  let placar: readonly [number, number] = [0, 0];
  for (const e of j.eventos) {
    if (e.segundo > t) break;
    placar = e.placar;
  }
  return placar;
};

/** Eventos que valem relato (pontos e perdas de bola) até o segundo `t`. */
export const lancesAte = (j: JogoAoVivo, t: number): EventoGridiron[] =>
  j.eventos.filter(
    (e) => e.segundo <= t && (e.tipo === 'td' || e.tipo === 'fg' || e.tipo === 'turnover'),
  );

/** Última campanha encerrada até `t` (a faixa de campo mostra onde ela parou). */
export const ultimaCampanha = (j: JogoAoVivo, t: number): EventoGridiron | undefined =>
  j.eventos.filter((e) => e.segundo <= t).at(-1);

/** Fim do jogo mais longo da rodada, em segundos (prorrogação passa de 3600). */
export const duracaoDaRodada = (r: RodadaGridiron): number =>
  Math.max(3600, ...r.jogos.flatMap((j) => j.eventos.map((e) => e.segundo)));

/** Resultados da rodada no formato da tabela. */
export const resultadosDaRodada = (r: RodadaGridiron): ResultadoGridiron[] =>
  r.jogos.map((j) => ({
    mandante: j.jogo.casa,
    visitante: j.jogo.fora,
    pontosMandante: j.placar[0],
    pontosVisitante: j.placar[1],
  }));

/** Os jogos da rodada com as campanhas, para fechar a semana. */
export const jogosProntos = (r: RodadaGridiron): JogoPronto[] =>
  resultadosDaRodada(r).map((x, i) => ({ ...x, eventos: r.jogos[i]?.eventos ?? [] }));
