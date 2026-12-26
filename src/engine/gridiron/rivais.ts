import { TIMES_GRIDIRON } from '../../data/gerado/gridiron-times';
import { montarRivais } from '../core/rivais';

/** Rivais do gridiron: a mesma cidade, ou o vizinho de força no grupo e na divisão. */
const RIVAIS = montarRivais(
  [...TIMES_GRIDIRON]
    .sort((a, b) => a.divisao - b.divisao || a.ordem - b.ordem)
    .map((t) => ({
      id: t.id,
      escopos: [
        `${t.liga}:${t.cidade}`,
        `${t.liga}:${String(t.divisao)}:${t.grupo ?? ''}`,
        `${t.liga}:${String(t.divisao)}`,
        t.liga,
      ],
    })),
);

export const rivaisDo = (timeId: string): ReadonlySet<string> => RIVAIS.get(timeId) ?? new Set();

export const ehClassico = (a: string, b: string): boolean => rivaisDo(a).has(b);
