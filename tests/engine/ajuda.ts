import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';

const sem = (o: object, chaves: string[]): Record<string, unknown> =>
  Object.fromEntries(Object.entries(o).filter(([k]) => !chaves.includes(k)));

/** Um save atual escrito no formato da versão 6 (Fase 13): sem peneira, empréstimos, cláusulas e recordes. */
export const comoV6 = (s: SaveFutebol): Record<string, unknown> => ({
  ...sem(s, ['peneiras', 'emprestimos', 'clausulas', 'historia', 'retrospectos', 'desafio']),
  versao: 6,
  modo: sem(s.modo, ['continental']),
});

/** Um save atual escrito no formato da versão 4 (Fase 5): sem leilão. */
export const comoV4 = (s: SaveFutebol): Record<string, unknown> => ({
  ...sem(s, ['leiloes']),
  versao: 4,
  jogadores: Object.fromEntries(
    Object.entries(s.jogadores).map(([id, j]) => [id, sem(j, ['deLeilao'])]),
  ),
});

/** Um save atual escrito no formato da versão 3 (Fase 4), para testar as migrações. */
export const comoV3 = (s: SaveFutebol): Record<string, unknown> => ({
  ...sem(comoV4(s), ['copas']),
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
