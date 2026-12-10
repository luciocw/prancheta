import { semanaDaRodada } from '../economia/parametros';
import { turno, turnoEReturno } from '../../core/calendario';
import type { Rng } from '../../core/rng';
import type { CompeticaoLiga, DataDoCalendario, SaveFutebol } from './tipos';

export const idDaLiga = (pais: string, divisao: number): string =>
  `liga-${pais.toLowerCase()}-${divisao}`;

/** Monta a liga de uma divisão com tabela nova (turno e returno, ou turno único na temporada curta). */
export const criarCompeticaoLiga = (
  rng: Rng,
  pais: SaveFutebol['modo']['pais'],
  divisao: number,
  clubes: readonly string[],
  duracao: SaveFutebol['duracao'],
  ultimaDivisao: boolean,
): CompeticaoLiga => {
  const ordem = rng.embaralhar(clubes);
  return {
    id: idDaLiga(pais, divisao),
    tipo: 'liga',
    pais,
    divisao,
    clubes: [...clubes],
    rodadas: duracao === 'completa' ? turnoEReturno(ordem) : turno(ordem),
    jogos: [],
    artilharia: {},
    sobem: divisao === 1 ? 0 : 3,
    caem: ultimaDivisao ? 0 : 3,
  };
};

/** Uma data por rodada de liga, todas as divisões no mesmo fim de semana. */
export const montarCalendario = (
  competicoes: readonly CompeticaoLiga[],
  duracao: 'completa' | 'curta',
): DataDoCalendario[] => {
  const rodadas = Math.max(0, ...competicoes.map((c) => c.rodadas.length));
  return Array.from({ length: rodadas }, (_, r) => ({
    semana: semanaDaRodada(duracao, r),
    compromissos: competicoes
      .filter((c) => r < c.rodadas.length)
      .map((c) => ({ competicaoId: c.id, rodada: r })),
  }));
};
