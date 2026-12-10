import { salarioPedido } from '../valores';
import { CATEGORIAS_DO_CAIXA } from '../jogo/tipos';
import type { CategoriaDoCaixa, FinancasClube, LinhaDoExtrato } from '../jogo/tipos';
import type { NivelEconomico } from '../mundo/piramide';
import { ECONOMIA, ingressoSugerido, tvPorJogo } from './parametros';

/** Folha de referência do clube: 22 × salário(prestígio − 3,5). Base do patrocínio. */
export const folhaDeReferencia = (prestigio: number): number => 22 * salarioPedido(prestigio - 3.5);

export const patrocinioSemanal = (prestigio: number): number =>
  ECONOMIA.patrocinio * folhaDeReferencia(prestigio);

/** Capacidade do estádio de partida: 3.000 × 1,08^(prestígio − 40), até 75 mil. */
export const capacidadePeloPrestigio = (prestigio: number): number =>
  Math.min(
    ECONOMIA.capacidadeMaxima,
    ECONOMIA.capacidadeBase *
      ECONOMIA.capacidadeCrescimento ** (prestigio - ECONOMIA.capacidadeReferencia),
  );

/** Receita semanal estimada: patrocínio mais jogos em casa com 60% de público (meia temporada em casa). */
export const receitaSemanalEstimada = (
  prestigio: number,
  capacidade: number,
  nivel: NivelEconomico,
): number => {
  const jogo = capacidade * 0.6 * ingressoSugerido(nivel) + tvPorJogo(nivel);
  return patrocinioSemanal(prestigio) + (jogo * nivel.jogosEmCasa) / nivel.semanas;
};

export const receitaAnualEstimada = (
  prestigio: number,
  capacidade: number,
  nivel: NivelEconomico,
): number => receitaSemanalEstimada(prestigio, capacidade, nivel) * nivel.semanas;

/** Finanças de um clube no começo do jogo: caixa de 4 semanas de receita. */
export const financasIniciais = (prestigio: number, nivel: NivelEconomico): FinancasClube => {
  const capacidade = Math.round(capacidadePeloPrestigio(prestigio));
  const saldo = Math.round(receitaSemanalEstimada(prestigio, capacidade, nivel) * 4);
  return {
    saldo,
    divida: 0,
    capacidade,
    ingresso: ingressoSugerido(nivel),
    estrutura: 0,
    obra: null,
    semanasNoVermelho: 0,
    receitaNaTemporada: 0,
    saldoNoInicio: saldo,
    ultimoPublico: 0,
    investiuNaTemporada: false,
    extrato: [],
    pendentes: {},
  };
};

/**
 * Interesse do público (doc 02, seção 6): 30% + 40% × posição do mandante + 15% × posição do
 * visitante, mais acaso; posição de 1 (líder) a 0 (lanterna). O ingresso acima do sugerido
 * derruba o público; abaixo, enche o estádio.
 */
export const interesseDoPublico = (
  posicaoMandante: number,
  posicaoVisitante: number,
  acaso: number,
  ingresso: number,
  sugerido: number,
): number => {
  const base = 0.3 + 0.4 * posicaoMandante + 0.15 * posicaoVisitante + acaso;
  const preco = (sugerido / Math.max(1, ingresso)) ** ECONOMIA.elasticidadeIngresso;
  return Math.max(0.15, Math.min(1, base * preco));
};

/** Soma lançamentos ao caixa e registra no extrato da data. */
export const lancar = (
  f: FinancasClube,
  lancamentos: Partial<Record<CategoriaDoCaixa, number>>,
): FinancasClube => {
  let saldo = f.saldo;
  let receita = f.receitaNaTemporada;
  for (const v of Object.values(lancamentos)) {
    saldo += v;
    if (v > 0) receita += v;
  }
  return { ...f, saldo, receitaNaTemporada: receita };
};

export const somarLancamentos = (
  a: Partial<Record<CategoriaDoCaixa, number>>,
  b: Partial<Record<CategoriaDoCaixa, number>>,
): Partial<Record<CategoriaDoCaixa, number>> => {
  const r = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const chave = CATEGORIAS_DO_CAIXA.find((c) => c === k);
    if (chave !== undefined) r[chave] = (r[chave] ?? 0) + v;
  }
  return r;
};

/** Guarda a linha da data no extrato (as últimas 10). */
export const registrarNoExtrato = (
  f: FinancasClube,
  linha: Omit<LinhaDoExtrato, 'saldo'>,
): FinancasClube => ({
  ...f,
  extrato: [...f.extrato, { ...linha, saldo: Math.round(f.saldo) }].slice(-10),
});

/** Lançamento fora da rodada (compra, venda, obra): entra no saldo e na próxima linha do extrato. */
export const lancarAvulso = (
  f: FinancasClube,
  lancamentos: Partial<Record<CategoriaDoCaixa, number>>,
): FinancasClube => ({
  ...lancar(f, lancamentos),
  pendentes: somarLancamentos(f.pendentes, lancamentos),
});
