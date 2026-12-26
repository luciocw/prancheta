import type { SaveFutebol } from './tipos';

/** Conquistas do futebol (doc 02, seção 7). Saem do histórico: nada a mais fica no save. */
export const CONQUISTAS_FUTEBOL = [
  'primeiraVitoria',
  'classico',
  'goleada',
  'acesso',
  'titulo',
  'copa',
  'elite',
  'campeaoDaElite',
  'daUltimaAoTopo',
  'continental',
  'mundo',
  'tri',
  'dezTemporadas',
  'centena',
] as const;
export type ConquistaFutebol = (typeof CONQUISTAS_FUTEBOL)[number];

/** Maior sequência de verdadeiros. */
const sequencia = (xs: readonly boolean[]): number => {
  let atual = 0;
  let maior = 0;
  for (const x of xs) {
    atual = x ? atual + 1 : 0;
    maior = Math.max(maior, atual);
  }
  return maior;
};

/** O que o técnico já conquistou nesta carreira. */
export const conquistasDoTecnico = (save: SaveFutebol, tecnicoId: string): ConquistaFutebol[] => {
  const h = save.historico.filter((x) => x.tecnicoId === tecnicoId);
  const r = save.retrospectos[tecnicoId];
  const copas = h.flatMap((x) => x.copas);
  const paisDe = (clubeId: string): string =>
    save.modo.tipo === 'classico' ? 'CLASSICO' : (save.clubes[clubeId]?.pais ?? '');
  const ultimaDivisao = (clubeId: string): number =>
    Math.max(
      ...Object.values(save.competicoes)
        .filter((l) => l.piramide === paisDe(clubeId))
        .map((l) => l.divisao),
    );
  const naElite = h.findIndex((x) => x.divisao === 1 && x.posicao === 1);
  const comecouEmbaixo = h.findIndex(
    (x) => x.divisao > 1 && x.divisao === ultimaDivisao(x.clubeId),
  );
  const tem: Record<ConquistaFutebol, boolean> = {
    primeiraVitoria: (r?.vitorias ?? 0) > 0,
    classico: (r?.classicos[0] ?? 0) > 0,
    goleada: r?.melhor != null && r.melhor.pro - r.melhor.contra >= 5,
    acesso: h.some((x) => x.divisao > 1 && x.desfecho === 'acesso'),
    titulo: h.some((x) => x.posicao === 1),
    copa: copas.some((c) => c === 'nacional' || c === 'grande'),
    elite: h.some((x, i) => x.divisao === 1 && h.slice(0, i).some((y) => y.divisao > 1)),
    campeaoDaElite: naElite >= 0,
    daUltimaAoTopo:
      comecouEmbaixo >= 0 &&
      h.some((x, i) => i > comecouEmbaixo && x.divisao === 1 && x.posicao === 1),
    continental: copas.some((c) => c === 'americas' || c === 'campeoes'),
    mundo: copas.includes('intercontinental'),
    tri: sequencia(h.map((x) => x.posicao === 1)) >= 3,
    dezTemporadas: h.length >= 10,
    centena: (r?.vitorias ?? 0) >= 100,
  };
  return CONQUISTAS_FUTEBOL.filter((c) => tem[c]);
};
