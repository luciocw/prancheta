import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';

const sem = (o: object, chaves: string[]): Record<string, unknown> =>
  Object.fromEntries(Object.entries(o).filter(([k]) => !chaves.includes(k)));

/** Um save atual escrito no formato da versão 3 (Fase 4), para testar as migrações. */
export const comoV3 = (s: SaveFutebol): Record<string, unknown> => ({
  ...sem(s, ['copas']),
  versao: 3,
  competicoes: Object.fromEntries(
    Object.entries(s.competicoes).map(([id, l]) => [
      id,
      { ...sem(l, ['piramide']), pais: l.piramide },
    ]),
  ),
  calendario: s.calendario
    .filter((d) => !d.meio)
    .map((d) => ({
      ...sem(d, ['meio']),
      compromissos: d.compromissos.filter((c) => c.competicaoId in s.competicoes),
    })),
  ultimosJogos: Object.fromEntries(
    Object.entries(s.ultimosJogos).map(([id, r]) => [id, sem(r, ['penaltis'])]),
  ),
  historico: s.historico.map((h) => sem(h, ['copas'])),
});

export { sem };
