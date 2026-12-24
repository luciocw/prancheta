import type { LinhaGridiron } from '../classificacao';
import { folhaDoTime, limiteDeFolha, temTeto } from '../economia';
import { classificarDivisao, gruposDaDivisao } from '../temporada';
import type { TimeGridiron, Unidades } from '../tipos';
import { forcaTitulares, unidadesDoTime } from '../unidades';
import { definicaoDoEstado, divisaoDoTime, meuJogo, meuTime } from './semana';
import type { EstadoDivisao, SaveGridiron } from './tipos';

export type GrupoClassificado = { nome: string | null; classificacao: LinhaGridiron[] };

/** Classificação de cada grupo de uma divisão, com a temporada até aqui. */
export const tabelaDaDivisao = (save: SaveGridiron, d: EstadoDivisao): GrupoClassificado[] => {
  const def = definicaoDoEstado(d);
  return classificarDivisao(def, gruposDaDivisao(save.times, def), d.resultados, save.ano);
};

export type Campanha = {
  vitorias: number;
  derrotas: number;
  empates: number;
  /** Posição dentro do grupo (conferência, divisão ou região). */
  posicao: number;
  grupo: string | null;
};

/** Campanha do time na temporada: V-D-E e posição no grupo. */
export const campanhaDo = (save: SaveGridiron, t: TimeGridiron): Campanha => {
  const d = divisaoDoTime(save, t);
  const grupos = d === undefined ? [] : tabelaDaDivisao(save, d);
  for (const g of grupos) {
    const i = g.classificacao.findIndex((l) => l.timeId === t.id);
    const l = g.classificacao[i];
    if (l !== undefined)
      return {
        vitorias: l.vitorias,
        derrotas: l.derrotas,
        empates: l.empates,
        posicao: i + 1,
        grupo: g.nome,
      };
  }
  return { vitorias: 0, derrotas: 0, empates: 0, posicao: 0, grupo: null };
};

export const forcaDoTime = (t: TimeGridiron): number => Math.round(forcaTitulares(t.elenco));

export type PontoForte = 'aereo' | 'terrestre' | 'equilibrado';

/** O que o cartão do adversário mostra: o ponto forte do ataque e o da defesa (doc 06). */
export const pontosFortes = (t: TimeGridiron): { ataque: PontoForte; defesa: PontoForte } => {
  const u: Unidades = unidadesDoTime(t);
  const a = u.passe - u.corrida;
  const d = u.defPasse - u.defCorrida;
  return {
    ataque: a > 4 ? 'aereo' : a < -4 ? 'terrestre' : 'equilibrado',
    defesa: d > 4 ? 'aereo' : d < -4 ? 'terrestre' : 'equilibrado',
  };
};

/** O próximo adversário e o mando, do ponto de vista do técnico. */
export const proximoAdversario = (
  save: SaveGridiron,
): { time: TimeGridiron; casa: boolean; neutro: boolean; mataMata: boolean } | null => {
  const j = meuJogo(save);
  const eu = meuTime(save);
  if (j === null || eu === undefined) return null;
  const casa = j.casa === eu.id;
  const time = save.times.find((t) => t.id === (casa ? j.fora : j.casa));
  return time === undefined
    ? null
    : { time, casa, neutro: j.neutro, mataMata: j.confronto !== null };
};

export type Folha = { folha: number; limite: number; teto: boolean };

/**
 * Folha salarial e o limite: o teto nas ligas dos EUA, o limite da liga nas outras. Valores
 * em milhões por temporada.
 */
export const folhaETeto = (save: SaveGridiron, t: TimeGridiron): Folha => ({
  // Quem o técnico dispensou neste ano continua na folha até o fim da temporada.
  folha: folhaDoTime(t) + (t.id === save.tecnico.timeId ? save.multas : 0),
  limite: limiteDeFolha(
    t,
    save.times.filter((x) => x.liga === t.liga && x.divisao === t.divisao),
    save.tetos,
  ),
  teto: temTeto(t.liga),
});
