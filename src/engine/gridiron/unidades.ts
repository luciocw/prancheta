import type { LigaGridiron } from '../../data/tipos';
import { REPUTACAO, TITULARES } from './parametros';
import {
  POSICOES_GRIDIRON,
  type JogadorGridiron,
  type PosicaoGridiron,
  type TimeGridiron,
  type Unidades,
} from './tipos';

/** Força que um time sem ninguém na posição põe em campo. */
const FORCA_VAGA = 30;

const PREFERENCIA = { titular: 0, auto: 1, reserva: 2 } as const;

/**
 * Os escolhidos da posição, sem lesionados: primeiro quem o técnico fixou de titular, depois os
 * mais fortes e, só se faltar gente, quem ele pôs no banco.
 */
export const melhoresDaPosicao = (
  elenco: readonly JogadorGridiron[],
  posicao: PosicaoGridiron,
  n: number,
): JogadorGridiron[] =>
  elenco
    .filter((j) => j.posicao === posicao && j.lesao === 0)
    .sort((a, b) => PREFERENCIA[a.escalacao] - PREFERENCIA[b.escalacao] || b.forca - a.forca)
    .slice(0, n);

/** Os 24 titulares: os escolhidos do técnico e, no resto, os mais fortes disponíveis. */
export const titulares = (elenco: readonly JogadorGridiron[]): JogadorGridiron[] =>
  POSICOES_GRIDIRON.flatMap((p) => melhoresDaPosicao(elenco, p, TITULARES[p]));

/** Força média dos titulares da posição; vaga sem ninguém conta como 30. */
export const mediaDaPosicao = (
  elenco: readonly JogadorGridiron[],
  posicao: PosicaoGridiron,
): number => {
  const n = TITULARES[posicao];
  const js = melhoresDaPosicao(elenco, posicao, n);
  let soma = 0;
  for (const j of js) soma += j.forca;
  return (soma + FORCA_VAGA * (n - js.length)) / n;
};

/** Força média dos 24 titulares (sem lesionados). */
export const forcaTitulares = (elenco: readonly JogadorGridiron[]): number => {
  let soma = 0;
  let n = 0;
  for (const p of POSICOES_GRIDIRON) {
    soma += mediaDaPosicao(elenco, p) * TITULARES[p];
    n += TITULARES[p];
  }
  return soma / n;
};

/**
 * Bônus de rendimento pela reputação do técnico (doc 04, seção 8): ±9% a cada 15 pontos na
 * Liga Nacional, ±6% nas outras, sempre limitado a ±12%.
 */
export const bonusReputacao = (reputacao: number, liga: LigaGridiron): number => {
  const efeito = liga === 'US1' ? REPUTACAO.efeitoNacional : REPUTACAO.efeitoMenores;
  const passos = Math.max(-2, Math.min(2, (reputacao - 50) / REPUTACAO.passo));
  return Math.max(-REPUTACAO.limite, Math.min(REPUTACAO.limite, efeito * passos));
};

/** Unidades do doc 04, seção 5.1, com o bônus de reputação (o mando e o plano entram na partida). */
export const unidadesDoTime = (time: TimeGridiron): Unidades => {
  const m = (p: PosicaoGridiron): number => mediaDaPosicao(time.elenco, p);
  const [qb, rb, wr, te, ol, dl, lb, db] = [
    m('QB'),
    m('RB'),
    m('WR'),
    m('TE'),
    m('OL'),
    m('DL'),
    m('LB'),
    m('DB'),
  ];
  const k = 1 + bonusReputacao(time.reputacao, time.liga);
  return {
    passe: k * (0.45 * qb + 0.3 * wr + 0.05 * te + 0.2 * ol),
    corrida: k * (0.45 * rb + 0.45 * ol + 0.1 * te),
    defPasse: k * (0.55 * db + 0.3 * dl + 0.15 * lb),
    defCorrida: k * (0.5 * dl + 0.4 * lb + 0.1 * db),
    k: m('K'),
    p: m('P'),
  };
};

/** Unidades iguais em todos os setores (testes e calibragem). */
export const unidadesUniformes = (forca: number): Unidades => ({
  passe: forca,
  corrida: forca,
  defPasse: forca,
  defCorrida: forca,
  k: forca,
  p: forca,
});
