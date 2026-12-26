import type { LigaGridiron } from '../../data/tipos';
import type { Rng } from '../core/rng';
import type { Rodada } from '../core/tipos';
import {
  conferencias,
  conferenciasCruzadas,
  regionais,
  tabelaNacional,
  turnoMaisTres,
  type VagaNacional,
} from './calendario';
import { turno } from '../core/calendario';
import {
  classificarGridiron,
  type InfoDesempate,
  type LinhaGridiron,
  type ResultadoGridiron,
} from './classificacao';
import { planoDaIA } from './ia';
import { DIVISOES_GRIDIRON, type DefinicaoDivisao } from './ligas';
import { LESAO } from './parametros';
import { simularPartidaGridiron, type EventoGridiron } from './partida';
import {
  classificadosPorChave,
  desfecho,
  proximaFase,
  vencedoresDaFase,
  type FaseJogada,
  type Sementes,
} from './playoffs';
import type { PlanoDeJogo, Prorrogacao, TimeGridiron } from './tipos';
import { titulares, unidadesDoTime } from './unidades';

const ORDEM_NACIONAL = [
  'Americana Leste',
  'Americana Norte',
  'Americana Sul',
  'Americana Oeste',
  'Nacional Leste',
  'Nacional Norte',
  'Nacional Sul',
  'Nacional Oeste',
] as const;
const ORDEM_REGIONAIS = ['Sul', 'Sudeste', 'Nordeste', 'Centro-Norte'] as const;

export type GrupoDaDivisao = { nome: string | null; ids: string[] };

/** Grupos da divisão em ordem fixa (conferências, divisões da NFL ou regiões). */
export const gruposDaDivisao = (
  times: readonly TimeGridiron[],
  def: DefinicaoDivisao,
): GrupoDaDivisao[] => {
  const daDivisao = times.filter((t) => t.liga === def.liga && t.divisao === def.divisao);
  const nomes = [...new Set(daDivisao.map((t) => t.grupo))];
  const ordem: readonly string[] =
    def.formato.tipo === 'nacional'
      ? ORDEM_NACIONAL
      : def.formato.tipo === 'regionais'
        ? ORDEM_REGIONAIS
        : [];
  nomes.sort((a, b) => {
    const ia = ordem.indexOf(a ?? '');
    const ib = ordem.indexOf(b ?? '');
    return ia !== ib ? ia - ib : (a ?? '').localeCompare(b ?? '');
  });
  return nomes.map((nome) => ({
    nome,
    ids: daDivisao.filter((t) => t.grupo === nome).map((t) => t.id),
  }));
};

const infoNacional = (grupos: readonly GrupoDaDivisao[]): Map<string, InfoDesempate> =>
  new Map(
    grupos.flatMap((g) =>
      g.ids.map(
        (id) =>
          [id, { divisao: g.nome ?? '', conferencia: (g.nome ?? '').split(' ')[0] ?? '' }] as const,
      ),
    ),
  );

/** Semanas da temporada regular de uma divisão. */
export const semanasDaDivisao = (
  rng: Rng,
  def: DefinicaoDivisao,
  grupos: readonly GrupoDaDivisao[],
  ano: number,
  posicaoAnterior: ReadonlyMap<string, number>,
): Rodada[] => {
  const ids = (i: number): string[] => grupos[i]?.ids ?? [];
  switch (def.formato.tipo) {
    case 'nacional': {
      const vagas: VagaNacional[] = grupos.flatMap((g, i) => {
        const ordenados = [...g.ids].sort(
          (a, b) => (posicaoAnterior.get(a) ?? 0) - (posicaoAnterior.get(b) ?? 0),
        );
        return ordenados.map((id, posicao) => ({
          id,
          conferencia: Math.floor(i / 4),
          divisao: i % 4,
          posicao,
        }));
      });
      return tabelaNacional(rng, vagas, ano);
    }
    case 'unicaMaisTres':
      return turnoMaisTres(ids(0));
    case 'turno':
      return turno(ids(0));
    case 'conferencias':
    case 'regionais':
      return (def.formato.tipo === 'regionais' ? regionais : conferencias)(
        grupos.map((g) => g.ids),
      );
    case 'conferenciasCruzadas':
      return conferenciasCruzadas(ids(0), ids(1));
  }
};

export type ResumoDivisao = {
  liga: LigaGridiron;
  divisao: number;
  grupos: { nome: string | null; classificacao: LinhaGridiron[] }[];
  resultados: ResultadoGridiron[];
  fases: FaseJogada[];
  campeao: string | null;
  vice: string | null;
  sobem: string[];
  caem: string[];
};

export type Jogar = (
  casa: string,
  fora: string,
  neutro: boolean,
  prorrogacao: Prorrogacao,
) => ResultadoGridiron;

/** Conta o jogo dos titulares e sorteia as lesões depois da partida (doc 04, seção 8). */
export const lesionarTitulares = (rng: Rng, t: TimeGridiron, semanasNaTemporada: number): void => {
  for (const j of titulares(t.elenco)) {
    j.jogos++;
    if (!rng.chance(LESAO.chance)) continue;
    const x = rng.proximo();
    const fora =
      x < LESAO.curta
        ? rng.inteiro(1, 2)
        : x < LESAO.curta + LESAO.media
          ? rng.inteiro(3, 6)
          : semanasNaTemporada;
    j.lesao = fora + 1;
  }
};

/**
 * Partida entre dois times (planos da IA, ou o plano fixo do humano), com lesões dos titulares.
 */
export const jogadorDePartidas = (
  rng: Rng,
  times: ReadonlyMap<string, TimeGridiron>,
  semanasNaTemporada: number,
  planoFixo?: { timeId: string; plano: PlanoDeJogo },
  /** Chamado antes das lesões, com os titulares que jogaram. */
  aoJogar?: (casa: TimeGridiron, fora: TimeGridiron, eventos: readonly EventoGridiron[]) => void,
): Jogar => {
  return (casa, fora, neutro, prorrogacao) => {
    const a = times.get(casa);
    const b = times.get(fora);
    if (a === undefined || b === undefined) throw new Error('time desconhecido na partida');
    const ua = unidadesDoTime(a);
    const ub = unidadesDoTime(b);
    const pa = planoFixo?.timeId === casa ? planoFixo.plano : planoDaIA(rng, ua, ub);
    const pb = planoFixo?.timeId === fora ? planoFixo.plano : planoDaIA(rng, ub, ua);
    const p = simularPartidaGridiron(rng, ua, ub, {
      planos: [pa, pb],
      mando: !neutro,
      prorrogacao,
    });
    aoJogar?.(a, b, p.eventos);
    lesionarTitulares(rng, a, semanasNaTemporada);
    lesionarTitulares(rng, b, semanasNaTemporada);
    return {
      mandante: casa,
      visitante: fora,
      pontosMandante: p.placar[0],
      pontosVisitante: p.placar[1],
    };
  };
};

/** Passa uma semana: cada lesão tem uma semana a menos. */
export const passarSemana = (times: Iterable<TimeGridiron>): void => {
  for (const t of times) for (const j of t.elenco) if (j.lesao > 0) j.lesao--;
};

/** Classificação de cada grupo (com os desempates da NFL na Liga Nacional). */
export const classificarDivisao = (
  def: DefinicaoDivisao,
  grupos: readonly GrupoDaDivisao[],
  resultados: readonly ResultadoGridiron[],
  semente: number,
): { nome: string | null; classificacao: LinhaGridiron[] }[] => {
  const info = def.formato.tipo === 'nacional' ? infoNacional(grupos) : undefined;
  return grupos.map((g) => ({
    nome: g.nome,
    classificacao: classificarGridiron(
      g.ids,
      resultados,
      info === undefined ? { semente } : { info, semente },
    ),
  }));
};

/** Cabeças de chave do mata-mata a partir da classificação. */
export const sementesDaDivisao = (
  def: DefinicaoDivisao,
  grupos: readonly GrupoDaDivisao[],
  tabelas: readonly { classificacao: readonly LinhaGridiron[] }[],
  resultados: readonly ResultadoGridiron[],
  semente: number,
): Sementes => {
  const n = classificadosPorChave(def.formato);
  if (def.formato.tipo !== 'nacional') {
    return tabelas.map((t) => t.classificacao.slice(0, n).map((l) => l.timeId));
  }
  const info = infoNacional(grupos);
  return [0, 1].map((c) => {
    const divisoes = tabelas.slice(c * 4, c * 4 + 4);
    const campeoes = divisoes.flatMap((d) =>
      d.classificacao[0] === undefined ? [] : [d.classificacao[0].timeId],
    );
    const ordemCampeoes = classificarGridiron(campeoes, resultados, { info, semente }).map(
      (l) => l.timeId,
    );
    const resto = divisoes.flatMap((d) => d.classificacao.slice(1).map((l) => l.timeId));
    const wildCards = classificarGridiron(resto, resultados, { info, semente })
      .slice(0, 3)
      .map((l) => l.timeId);
    return [...ordemCampeoes, ...wildCards];
  });
};

/** Quem sobe e quem cai, conforme o formato (doc 04, seção 2). */
const acessos = (
  def: DefinicaoDivisao,
  tabelas: readonly { classificacao: readonly LinhaGridiron[] }[],
  fases: readonly FaseJogada[],
  campeao: string | null,
): { sobem: string[]; caem: string[] } => {
  const caem =
    def.caem === 0
      ? []
      : tabelas.flatMap((t) => {
          const ultimo = t.classificacao[t.classificacao.length - 1];
          return ultimo === undefined ? [] : [ultimo.timeId];
        });
  if (def.sobem === 0) return { sobem: [], caem };
  switch (def.formato.tipo) {
    case 'conferencias':
      return {
        sobem: tabelas.flatMap((t) =>
          t.classificacao[0] === undefined ? [] : [t.classificacao[0].timeId],
        ),
        caem,
      };
    case 'conferenciasCruzadas':
      return { sobem: vencedoresDaFase(fases, 'finalConferencia'), caem };
    case 'regionais':
      return { sobem: vencedoresDaFase(fases, 'decisaoAcesso'), caem };
    default:
      return { sobem: campeao === null ? [] : [campeao], caem };
  }
};

/** Joga o mata-mata inteiro de uma divisão. */
export const jogarPlayoffs = (
  def: DefinicaoDivisao,
  sementes: Sementes,
  jogar: Jogar,
  aoFimDaFase: () => void,
): FaseJogada[] => {
  const fases: FaseJogada[] = [];
  for (
    let confrontos = proximaFase(def.formato, sementes, fases);
    confrontos !== null;
    confrontos = proximaFase(def.formato, sementes, fases)
  ) {
    const vencedores = confrontos.map((c) => {
      const r = jogar(c.casa, c.fora, c.neutro, 'ateVencer');
      return r.pontosMandante > r.pontosVisitante ? c.casa : c.fora;
    });
    fases.push({ confrontos, vencedores });
    aoFimDaFase();
  }
  return fases;
};

/** Fecha uma divisão: classificação, campeão, vice, quem sobe e quem cai. */
export const resumirDivisao = (
  def: DefinicaoDivisao,
  grupos: readonly GrupoDaDivisao[],
  resultados: ResultadoGridiron[],
  fases: FaseJogada[],
  semente: number,
): ResumoDivisao => {
  const tabelas = classificarDivisao(def, grupos, resultados, semente);
  const { campeao, vice } = desfecho(fases);
  return {
    liga: def.liga,
    divisao: def.divisao,
    grupos: tabelas,
    resultados,
    fases,
    campeao,
    vice,
    ...acessos(def, tabelas, fases, campeao),
  };
};

/**
 * Temporada completa das seis ligas, todos com a IA: tabela, lesões, classificação, mata-mata,
 * campeões e acessos. Não mexe em divisões (ver `aplicarAcessos`).
 */
export const simularTemporadaGridiron = (
  rng: Rng,
  times: readonly TimeGridiron[],
  ano: number,
  posicaoAnterior: ReadonlyMap<string, number> = new Map(),
): ResumoDivisao[] => {
  const porId = new Map(times.map((t) => [t.id, t]));
  return DIVISOES_GRIDIRON.map((def) => {
    const r = rng.derivar(`${def.liga}-${String(def.divisao)}-${String(ano)}`);
    const grupos = gruposDaDivisao(times, def);
    const semanas = semanasDaDivisao(r, def, grupos, ano, posicaoAnterior);
    const daDivisao = times.filter((t) => t.liga === def.liga && t.divisao === def.divisao);
    const jogar = jogadorDePartidas(r, porId, semanas.length);
    const resultados: ResultadoGridiron[] = [];
    for (const semana of semanas) {
      for (const j of semana)
        resultados.push(jogar(j.mandante, j.visitante, false, def.prorrogacao));
      passarSemana(daDivisao);
    }
    const tabelas = classificarDivisao(def, grupos, resultados, ano);
    const sementes = sementesDaDivisao(def, grupos, tabelas, resultados, ano);
    const fases = jogarPlayoffs(def, sementes, jogar, () => {
      passarSemana(daDivisao);
    });
    for (const t of daDivisao) for (const j of t.elenco) j.lesao = 0;
    return resumirDivisao(def, grupos, resultados, fases, ano);
  });
};

/**
 * Acesso e rebaixamento: quem sobe ocupa o grupo de quem cai e vice-versa, em pares na ordem
 * dos grupos. Da D3 do Brasil, o vencedor da final Sul × Sudeste vai para a conferência Sul da D2.
 */
export const aplicarAcessos = (
  times: readonly TimeGridiron[],
  resumos: readonly ResumoDivisao[],
): void => {
  const porId = new Map(times.map((t) => [t.id, t]));
  for (const baixo of resumos) {
    if (baixo.sobem.length === 0) continue;
    const cima = resumos.find((r) => r.liga === baixo.liga && r.divisao === baixo.divisao - 1);
    if (cima === undefined) continue;
    const caem = baixo.liga === 'BR' && baixo.divisao === 3 ? [...cima.caem].reverse() : cima.caem;
    baixo.sobem.forEach((idSobe, i) => {
      const sobe = porId.get(idSobe);
      const cai = porId.get(caem[i] ?? '');
      if (sobe === undefined || cai === undefined) return;
      const grupoDeCima = cai.grupo;
      cai.grupo = sobe.grupo;
      cai.divisao = baixo.divisao;
      sobe.grupo = grupoDeCima;
      sobe.divisao = cima.divisao;
    });
  }
};

/** Posição de cada time da Liga Nacional na sua divisão (para a tabela do ano seguinte). */
export const posicoesNacional = (resumos: readonly ResumoDivisao[]): Map<string, number> => {
  const nacional = resumos.find((r) => r.liga === 'US1');
  return new Map(
    nacional?.grupos.flatMap((g) => g.classificacao.map((l, i) => [l.timeId, i] as const)) ?? [],
  );
};
