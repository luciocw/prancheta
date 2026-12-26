import { TIMES_FUTEBOL } from '../../data/gerado/futebol-times';
import { montarRivais } from '../core/rivais';

const REGIOES_BR: Readonly<Record<string, string>> = {
  AC: 'N',
  AP: 'N',
  AM: 'N',
  PA: 'N',
  RO: 'N',
  RR: 'N',
  TO: 'N',
  AL: 'NE',
  BA: 'NE',
  CE: 'NE',
  MA: 'NE',
  PB: 'NE',
  PE: 'NE',
  PI: 'NE',
  RN: 'NE',
  SE: 'NE',
  DF: 'CO',
  GO: 'CO',
  MT: 'CO',
  MS: 'CO',
  ES: 'SE',
  MG: 'SE',
  RJ: 'SE',
  SP: 'SE',
  PR: 'S',
  RS: 'S',
  SC: 'S',
};

/** Rivais pelos dados do jogo: editar a cidade de um time não muda os clássicos dele. */
const RIVAIS = montarRivais(
  [...TIMES_FUTEBOL]
    .sort((a, b) => a.divisao - b.divisao || a.ordem - b.ordem)
    .map((t) => ({
      id: t.id,
      escopos: [
        `${t.pais}:${t.cidade}`,
        `${t.pais}:${t.regiao}`,
        `${t.pais}:${REGIOES_BR[t.regiao] ?? ''}`,
        t.pais,
      ],
    })),
);

export const rivaisDo = (clubeId: string): ReadonlySet<string> => RIVAIS.get(clubeId) ?? new Set();

export const ehClassico = (a: string, b: string): boolean => rivaisDo(a).has(b);
