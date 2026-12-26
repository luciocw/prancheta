import { aproveitamento } from '../classificacao';
import { pontosDeAtaque, pontosDeDefesa, type Estatistica, type Numeros } from '../numeros';
import { TITULARES } from '../parametros';
import {
  POSICOES_GRIDIRON,
  type JogadorGridiron,
  type PosicaoGridiron,
  type TimeGridiron,
} from '../tipos';
import { tabelaDaDivisao } from './consultas';
import type { EstadoDivisao, Homenageado, PremiosDaDivisao, SaveGridiron } from './tipos';

/** Prêmios de fim de temporada (doc 04, seção 5.4): valem os números da temporada regular. */
export const IDADE_DA_REVELACAO = 23;
/** Posições que ficam fora da revelação: não têm números, ou só têm chutes. */
const SEM_NUMEROS: ReadonlySet<PosicaoGridiron> = new Set(['OL', 'K', 'P']);

type Concorrente = { j: JogadorGridiron; time: TimeGridiron; n: Numeros };

const concorrentes = (save: SaveGridiron, d: EstadoDivisao): Concorrente[] =>
  save.times
    .filter((t) => t.liga === d.liga && t.divisao === d.divisao)
    .flatMap((time) => time.elenco.map((j) => ({ j, time, n: save.numeros[j.id] ?? {} })));

const homenagear = ({ j, time }: Concorrente): Homenageado => ({
  jogadorId: j.id,
  nome: j.nome,
  posicao: j.posicao,
  timeId: time.id,
});

const melhorPor = (
  lista: readonly Concorrente[],
  nota: (c: Concorrente) => number,
): Concorrente | undefined => {
  let melhor: { c: Concorrente; nota: number } | undefined;
  for (const c of lista) {
    const n = nota(c);
    if (n > 0 && (melhor === undefined || n > melhor.nota)) melhor = { c, nota: n };
  }
  return melhor?.c;
};

/** Nota dentro da posição: os números e, com peso menor, a Força (linha e punter só têm Força). */
const notaNaPosicao = ({ j, n }: Concorrente): number =>
  j.jogos === 0 ? 0 : pontosDeAtaque(n) + pontosDeDefesa(n) * 3 + (n.fg ?? 0) * 2 + j.forca * 0.5;

/** Os prêmios da divisão; null se ela ainda não teve jogos. */
export const premiosDaDivisao = (save: SaveGridiron, d: EstadoDivisao): PremiosDaDivisao | null => {
  const todos = concorrentes(save, d);
  const campanha = new Map(
    tabelaDaDivisao(save, d).flatMap((g) =>
      g.classificacao.map((l) => [l.timeId, aproveitamento(l)] as const),
    ),
  );
  // O melhor jogador sai de quem produziu num time que venceu.
  const melhor = melhorPor(
    todos,
    ({ n, time }) => pontosDeAtaque(n) * (0.5 + (campanha.get(time.id) ?? 0)),
  );
  const defensor = melhorPor(todos, ({ n }) => pontosDeDefesa(n));
  if (melhor === undefined || defensor === undefined) return null;
  const porPosicao = new Map<PosicaoGridiron, Concorrente[]>(
    POSICOES_GRIDIRON.map((p) => [
      p,
      todos.filter((c) => c.j.posicao === p).sort((a, b) => notaNaPosicao(b) - notaNaPosicao(a)),
    ]),
  );
  // A revelação é o jovem que chegou mais perto do melhor da própria posição.
  const revelacao = melhorPor(
    todos.filter(({ j }) => j.idade <= IDADE_DA_REVELACAO && !SEM_NUMEROS.has(j.posicao)),
    (c) => {
      const lider = porPosicao.get(c.j.posicao)?.[0];
      return lider === undefined ? 0 : notaNaPosicao(c) / Math.max(1, notaNaPosicao(lider));
    },
  );
  return {
    ano: save.ano,
    liga: d.liga,
    divisao: d.divisao,
    melhor: homenagear(melhor),
    defensor: homenagear(defensor),
    revelacao: revelacao === undefined ? null : homenagear(revelacao),
    selecao: POSICOES_GRIDIRON.flatMap((p) =>
      (porPosicao.get(p) ?? []).slice(0, TITULARES[p]).map(homenagear),
    ),
  };
};

/** Os líderes da divisão numa estatística. */
export const lideres = (
  save: SaveGridiron,
  d: EstadoDivisao,
  estatistica: Estatistica,
  quantos = 5,
): { jogador: JogadorGridiron; time: TimeGridiron; valor: number }[] =>
  concorrentes(save, d)
    .map(({ j, time, n }) => ({ jogador: j, time, valor: n[estatistica] ?? 0 }))
    .filter((l) => l.valor > 0)
    .sort((a, b) => b.valor - a.valor)
    .slice(0, quantos);

/**
 * Guarda a temporada na ficha de quem está no clube do técnico e de quem já passou por ele. Os
 * outros não têm ficha: são milhares, e o save ficaria pesado.
 */
export const registrarCarreiras = (
  save: SaveGridiron,
  premios: PremiosDaDivisao | null,
  campeoes: ReadonlySet<string>,
): void => {
  for (const t of save.times)
    for (const j of t.elenco) {
      if (t.id !== save.tecnico.timeId && save.carreiras[j.id] === undefined) continue;
      const ehMinhaDivisao =
        premios !== null && premios.liga === t.liga && premios.divisao === t.divisao;
      (save.carreiras[j.id] ??= []).push({
        ano: save.ano,
        timeId: t.id,
        jogos: j.jogos,
        forca: j.forca,
        numeros: { ...save.numeros[j.id] },
        titulo: campeoes.has(t.id),
        premios: !ehMinhaDivisao
          ? []
          : [
              ...(premios.melhor.jogadorId === j.id ? (['melhor'] as const) : []),
              ...(premios.defensor.jogadorId === j.id ? (['defensor'] as const) : []),
              ...(premios.revelacao?.jogadorId === j.id ? (['revelacao'] as const) : []),
              ...(premios.selecao.some((h) => h.jogadorId === j.id) ? (['selecao'] as const) : []),
            ],
      });
    }
};

/** Quem parou de jogar perde a ficha, para o save não crescer sem fim. */
export const limparCarreiras = (save: SaveGridiron): void => {
  const ativos = new Set([
    ...save.times.flatMap((t) => t.elenco.map((j) => j.id)),
    ...save.livres.map((j) => j.id),
  ]);
  save.carreiras = Object.fromEntries(
    Object.entries(save.carreiras).filter(([id]) => ativos.has(id)),
  );
};
