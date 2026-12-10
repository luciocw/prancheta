import type { Rng } from '../core/rng';
import { LINHAS, fatorCondicao, fatorPosicao } from './parametros';
import {
  FORMACOES,
  POSTURAS,
  type Escalacao,
  type EstiloFutebol,
  type Formacao,
  type JogadorFutebol,
  type PosicaoFutebol,
  type Postura,
  type Titular,
} from './tipos';

export const MAX_BANCO = 9;

export const disponivel = (j: JogadorFutebol): boolean => j.situacao.tipo === 'disponivel';

/** Rendimento esperado de um jogador num lugar: Força × condição × posição. */
export const rendimento = (j: JogadorFutebol, lugar: PosicaoFutebol): number =>
  j.forca * fatorCondicao(j.condicao) * fatorPosicao(j.posicao, lugar);

export const vagasDaFormacao = (formacao: Formacao): PosicaoFutebol[] => {
  const l = LINHAS[formacao];
  return [
    'G',
    ...Array.from({ length: l.D }, (): PosicaoFutebol => 'D'),
    ...Array.from({ length: l.M }, (): PosicaoFutebol => 'M'),
    ...Array.from({ length: l.A }, (): PosicaoFutebol => 'A'),
  ];
};

/**
 * Melhor escalação: o time mais forte disponível na formação (doc 02, seção 3).
 * Primeiro cada vaga recebe o melhor da própria posição; as que sobram recebem o melhor
 * rendimento fora de posição. O banco leva os melhores restantes, com um goleiro.
 */
export const melhorEscalacao = (
  elenco: readonly JogadorFutebol[],
  formacao: Formacao,
  postura: Postura,
): Escalacao => {
  const livres = new Set(elenco.filter(disponivel).map((j) => j.id));
  const porId = new Map(elenco.map((j) => [j.id, j]));
  const titulares: Titular[] = [];
  const vagas = vagasDaFormacao(formacao);
  const abertas: PosicaoFutebol[] = [];
  for (const lugar of ['G', 'D', 'M', 'A'] as const) {
    const quantas = vagas.filter((v) => v === lugar).length;
    const candidatos = [...livres]
      .map((id) => porId.get(id))
      .filter((j): j is JogadorFutebol => j !== undefined && j.posicao === lugar)
      .sort((a, b) => rendimento(b, lugar) - rendimento(a, lugar))
      .slice(0, quantas);
    for (const j of candidatos) {
      titulares.push({ jogadorId: j.id, lugar });
      livres.delete(j.id);
    }
    for (let i = candidatos.length; i < quantas; i++) abertas.push(lugar);
  }
  for (const lugar of abertas) {
    const melhor = [...livres]
      .map((id) => porId.get(id))
      .filter((j): j is JogadorFutebol => j !== undefined)
      .sort((a, b) => rendimento(b, lugar) - rendimento(a, lugar))[0];
    if (melhor === undefined) break;
    titulares.push({ jogadorId: melhor.id, lugar });
    livres.delete(melhor.id);
  }
  const restantes = [...livres]
    .map((id) => porId.get(id))
    .filter((j): j is JogadorFutebol => j !== undefined)
    .sort((a, b) => b.forca * fatorCondicao(b.condicao) - a.forca * fatorCondicao(a.condicao));
  const goleiro = restantes.find((j) => j.posicao === 'G');
  const banco = [
    ...(goleiro === undefined ? [] : [goleiro.id]),
    ...restantes.filter((j) => j !== goleiro).map((j) => j.id),
  ].slice(0, MAX_BANCO);
  const ordem: Record<PosicaoFutebol, number> = { G: 0, D: 1, M: 2, A: 3 };
  titulares.sort((a, b) => ordem[a.lugar] - ordem[b.lugar]);
  return { formacao, postura, titulares, banco };
};

/** Força média de uma escalação, pesando condição e posição. */
export const forcaDaEscalacao = (elenco: readonly JogadorFutebol[], e: Escalacao): number => {
  const porId = new Map(elenco.map((j) => [j.id, j]));
  let soma = 0;
  for (const t of e.titulares) {
    const j = porId.get(t.jogadorId);
    if (j !== undefined) soma += rendimento(j, t.lugar);
  }
  return e.titulares.length === 0 ? 0 : soma / e.titulares.length;
};

/** Formações que a IA mais usa, com o peso de cada uma no sorteio do estilo. */
const PESO_FORMACAO: Readonly<Record<Formacao, number>> = {
  '4-4-2': 5,
  '4-3-3': 4,
  '3-5-2': 3,
  '3-4-3': 2,
  '4-5-1': 2,
  '5-3-2': 2,
  '5-4-1': 1,
  '4-2-4': 1,
};

/** Estilo sorteado na criação do técnico: postura e formação preferidas. */
export const sortearEstilo = (rng: Rng): EstiloFutebol => {
  const x = rng.proximo();
  const postura: Postura = x < 0.3 ? 'retranca' : x < 0.7 ? 'equilibrada' : 'ofensiva';
  const i = rng.indicePonderado(FORMACOES.map((f) => PESO_FORMACAO[f]));
  return { postura, formacao: FORMACOES[i] ?? '4-4-2' };
};

/** Regra geral da IA: favorito em casa ataca, azarão fora fecha, equilibrada no resto. */
export const posturaPelaRegraGeral = (
  minhaForca: number,
  forcaDele: number,
  emCasa: boolean,
): Postura => {
  if (emCasa && minhaForca > forcaDele + 2) return 'ofensiva';
  if (!emCasa && minhaForca < forcaDele - 2) return 'retranca';
  return 'equilibrada';
};

/**
 * Escolha da IA para um jogo: em 70% dos jogos segue o próprio estilo; nos outros 30%,
 * a regra geral, com a melhor entre três formações comuns (doc 02, seção 3; doc 07, seção 7).
 */
export const escalacaoDaIA = (
  rng: Rng,
  elenco: readonly JogadorFutebol[],
  estilo: EstiloFutebol,
  minhaForca: number,
  forcaDele: number,
  emCasa: boolean,
): Escalacao => {
  if (rng.chance(0.7)) return melhorEscalacao(elenco, estilo.formacao, estilo.postura);
  const postura = posturaPelaRegraGeral(minhaForca, forcaDele, emCasa);
  const opcoes = [...new Set<Formacao>([estilo.formacao, '4-4-2', '4-3-3'])].map((f) =>
    melhorEscalacao(elenco, f, postura),
  );
  return opcoes.reduce((melhor, e) =>
    forcaDaEscalacao(elenco, e) > forcaDaEscalacao(elenco, melhor) ? e : melhor,
  );
};

export const ehPostura = (v: string): v is Postura => POSTURAS.some((p) => p === v);

/**
 * Muda a formação mantendo os mesmos 11: cada vaga nova recebe, setor por setor, quem rende
 * mais nela. Sobrando gente de um setor, ela vai para a vaga que faltar.
 */
export const reorganizarFormacao = (
  elenco: readonly JogadorFutebol[],
  e: Escalacao,
  formacao: Formacao,
): Escalacao => {
  const porId = new Map(elenco.map((j) => [j.id, j]));
  const livres = e.titulares
    .map((t) => porId.get(t.jogadorId))
    .filter((j): j is JogadorFutebol => j !== undefined);
  const titulares: Titular[] = [];
  const abertas: PosicaoFutebol[] = [];
  for (const lugar of ['G', 'D', 'M', 'A'] as const) {
    const quantas = vagasDaFormacao(formacao).filter((v) => v === lugar).length;
    const daPosicao = livres
      .filter((j) => j.posicao === lugar)
      .sort((a, b) => rendimento(b, lugar) - rendimento(a, lugar))
      .slice(0, quantas);
    for (const j of daPosicao) {
      titulares.push({ jogadorId: j.id, lugar });
      livres.splice(livres.indexOf(j), 1);
    }
    for (let i = daPosicao.length; i < quantas; i++) abertas.push(lugar);
  }
  for (const lugar of abertas) {
    const melhor = [...livres].sort((a, b) => rendimento(b, lugar) - rendimento(a, lugar))[0];
    if (melhor === undefined) break;
    titulares.push({ jogadorId: melhor.id, lugar });
    livres.splice(livres.indexOf(melhor), 1);
  }
  const ordem: Record<PosicaoFutebol, number> = { G: 0, D: 1, M: 2, A: 3 };
  titulares.sort((a, b) => ordem[a.lugar] - ordem[b.lugar]);
  return { ...e, formacao, titulares };
};

/** Onde o jogador está na escalação. */
export type Grupo = 'titular' | 'banco' | 'fora';

export const grupoNaEscalacao = (e: Escalacao, id: string): Grupo => {
  if (e.titulares.some((t) => t.jogadorId === id)) return 'titular';
  if (e.banco.includes(id)) return 'banco';
  return 'fora';
};

/**
 * Troca dois jogadores de lugar (tocar num e depois no outro). Quem entra no time herda a
 * vaga de quem sai; banco e "fora" trocam entre si.
 */
export const trocarNaEscalacao = (e: Escalacao, a: string, b: string): Escalacao => {
  if (a === b) return e;
  const ga = grupoNaEscalacao(e, a);
  const gb = grupoNaEscalacao(e, b);
  const troca = (id: string): string => (id === a ? b : id === b ? a : id);
  if (ga === 'fora' && gb === 'fora') return e;
  return {
    ...e,
    titulares: e.titulares.map((t) => ({ ...t, jogadorId: troca(t.jogadorId) })),
    banco: e.banco.map(troca),
  };
};
