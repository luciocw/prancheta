import type { SaveGridiron } from './tipos';

/** Conquistas do gridiron (doc 04, seção 8). Saem do histórico: nada a mais fica no save. */
export const CONQUISTAS_GRIDIRON = [
  'primeiraVitoria',
  'classico',
  'atropelo',
  'titulo',
  'daD3AoTitulo',
  'exterior',
  'ligaNacional',
  'campeaoNacional',
  'invicto',
  'bi',
  'dezTemporadas',
  'centena',
] as const;
export type ConquistaGridiron = (typeof CONQUISTAS_GRIDIRON)[number];

export const conquistasDoGridiron = (save: SaveGridiron): ConquistaGridiron[] => {
  const h = save.tecnico.historico;
  const r = save.retrospecto;
  const d3 = h.findIndex((x) => x.liga === 'BR' && x.divisao === 3);
  const tem: Record<ConquistaGridiron, boolean> = {
    primeiraVitoria: r.vitorias > 0,
    classico: r.classicos[0] > 0,
    atropelo: r.melhor !== null && r.melhor.pro - r.melhor.contra >= 35,
    titulo: h.some((x) => x.titulo),
    daD3AoTitulo:
      d3 >= 0 && h.some((x, i) => i > d3 && x.liga === 'BR' && x.divisao === 1 && x.titulo),
    exterior: h.some((x) => x.liga !== h[0]?.liga),
    ligaNacional: h.some((x) => x.liga === 'US1'),
    campeaoNacional: h.some((x) => x.liga === 'US1' && x.titulo),
    invicto: h.some((x) => x.aproveitamento === 1),
    bi: h.some((x, i) => x.titulo && h[i - 1]?.titulo === true),
    dezTemporadas: h.length >= 10,
    centena: r.vitorias >= 100,
  };
  return CONQUISTAS_GRIDIRON.filter((c) => tem[c]);
};
