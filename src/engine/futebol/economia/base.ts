import type { Rng } from '../../core/rng';
import { criarJogador, PLANO_ELENCO, POSICOES } from '../geracao';
import type { ClubeFutebol, GarotoDaBase, Noticia, SaveFutebol } from '../jogo/tipos';
import type { JogadorFutebol, PosicaoFutebol } from '../tipos';
import { ECONOMIA } from './parametros';

/**
 * Peneira da base (doc 02, seção 2, Fase 16): na virada, o clube do técnico recebe seis garotos
 * e fica com dois. A Força aparece numa faixa, pela opinião de um olheiro que erra. Quem não
 * escolher até o primeiro jogo deixa a escolha com o auxiliar.
 */
const REGRA = ECONOMIA.peneira;

const POSICOES_DA_BASE: readonly PosicaoFutebol[] = ['G', 'D', 'D', 'M', 'M', 'A', 'A'];

/** Posições mais vazias do elenco, da mais urgente à menos. */
const carencias = (elenco: readonly JogadorFutebol[]): PosicaoFutebol[] => {
  const falta = (p: PosicaoFutebol): number =>
    PLANO_ELENCO[p] - elenco.filter((j) => j.posicao === p).length;
  return [...POSICOES].sort((a, b) => falta(b) - falta(a));
};

/** Os garotos do ano. `alvo` é a Força de referência do clube; `novoId` numera os jogadores. */
export const garotosDaBase = (
  rng: Rng,
  clube: ClubeFutebol,
  elenco: readonly JogadorFutebol[],
  alvo: number,
  temporada: number,
  novoId: () => string,
): GarotoDaBase[] => {
  const urgentes = carencias(elenco).slice(0, 2);
  const apelidos = new Set<string>();
  return Array.from({ length: REGRA.garotos }, (_, i) => {
    const jogador = criarJogador({
      rng,
      id: novoId(),
      pais: clube.pais,
      posicao: urgentes[i] ?? rng.escolher(POSICOES_DA_BASE),
      forca: rng.gauss(alvo - REGRA.abaixo + clube.financas.estrutura, ECONOMIA.juvenilDesvio),
      idade: rng.inteiro(17, 19),
      temporada,
      apelidos,
    });
    return {
      jogador: { ...jogador, contratoAte: temporada + 2 },
      centro: Math.max(1, Math.round(jogador.forca + rng.gauss(0, REGRA.erro))),
    };
  }).sort((a, b) => b.centro - a.centro);
};

/** Faixa de Força que o olheiro enxerga. */
export const faixaDoGaroto = (g: GarotoDaBase): readonly [number, number] => [
  Math.max(1, g.centro - REGRA.margem),
  Math.min(99, g.centro + REGRA.margem),
];

/** O auxiliar fica com os de melhor opinião. */
export const escolhaDoAuxiliar = (garotos: readonly GarotoDaBase[]): string[] =>
  garotos.slice(0, ECONOMIA.juvenis).map((g) => g.jogador.id);

/** Sobe os escolhidos (até dois) para o elenco; os outros vão embora. */
export const promoverDaBase = (
  save: SaveFutebol,
  clubeId: string,
  ids: readonly string[],
): SaveFutebol => {
  const garotos = save.peneiras[clubeId];
  const clube = save.clubes[clubeId];
  if (garotos === undefined || clube === undefined) return save;
  const sobem = garotos
    .filter((g) => ids.includes(g.jogador.id))
    .slice(0, ECONOMIA.juvenis)
    .map((g) => g.jogador);
  const peneiras = { ...save.peneiras };
  Reflect.deleteProperty(peneiras, clubeId);
  return {
    ...save,
    peneiras,
    jogadores: { ...save.jogadores, ...Object.fromEntries(sobem.map((j) => [j.id, j])) },
    clubes: {
      ...save.clubes,
      [clubeId]: { ...clube, elenco: [...clube.elenco, ...sobem.map((j) => j.id)] },
    },
  };
};

/** Depois do primeiro jogo, o auxiliar decide as peneiras que ninguém abriu. */
export const encerrarPeneiras = (save: SaveFutebol): { save: SaveFutebol; noticias: Noticia[] } => {
  let s = save;
  const noticias: Noticia[] = [];
  for (const [clubeId, garotos] of Object.entries(save.peneiras)) {
    const ids = escolhaDoAuxiliar(garotos);
    s = promoverDaBase(s, clubeId, ids);
    const tecnicoId = save.clubes[clubeId]?.tecnicoId ?? '';
    for (const id of ids)
      noticias.push({
        tecnicoId,
        chave: 'recado.juvenil',
        vars: { jogador: s.jogadores[id]?.nome ?? '' },
        para: `/jogo/jogador/${id}`,
      });
  }
  return { save: s, noticias };
};
