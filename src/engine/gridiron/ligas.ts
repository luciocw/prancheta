import type { LigaGridiron } from '../../data/tipos';
import type { Prorrogacao } from './tipos';

/**
 * Formato de cada divisão (doc 04, seção 2).
 * - nacional: tabela da NFL, 17 jogos em 18 semanas, 14 nos playoffs.
 * - unicaMaisTres: tabela única em turno + 3 rodadas de returno, semifinal com os 4 melhores.
 * - turno: tabela única em turno; `finalistas` decide se há semifinal (4) ou final direta (2).
 * - conferencias: duas conferências em turno e returno (Alemanha).
 * - conferenciasCruzadas: duas conferências de 8 em turno + 3 jogos contra a outra (Brasil D1 e D2).
 * - regionais: quatro grupos de 6 em turno e returno (Brasil D3).
 */
export type FormatoDivisao =
  | { tipo: 'nacional' }
  | { tipo: 'unicaMaisTres' }
  | { tipo: 'turno'; finalistas: 2 | 4 }
  | { tipo: 'conferencias'; decisao: 'quartas' | 'campeaoSobe' }
  | { tipo: 'conferenciasCruzadas'; decisao: 'semifinais' | 'finalDeConferencia' }
  | { tipo: 'regionais' };

export type DefinicaoDivisao = {
  liga: LigaGridiron;
  divisao: number;
  formato: FormatoDivisao;
  /** Faixa de Força média dos titulares (doc 04, seção 3). */
  faixa: readonly [number, number];
  /** Importados por elenco (0 nos EUA). */
  importados: number;
  /** Prestígio na escada de carreira (doc 04, seção 1). */
  degrau: number;
  /** Times que sobem para a divisão de cima e que caem para a de baixo. */
  sobem: number;
  caem: number;
  prorrogacao: Prorrogacao;
};

export const DIVISOES_GRIDIRON: readonly DefinicaoDivisao[] = [
  {
    liga: 'US1',
    divisao: 1,
    formato: { tipo: 'nacional' },
    faixa: [78, 90],
    importados: 0,
    degrau: 6,
    sobem: 0,
    caem: 0,
    prorrogacao: 'nflRegular',
  },
  {
    liga: 'US2',
    divisao: 1,
    formato: { tipo: 'unicaMaisTres' },
    faixa: [68, 76],
    importados: 0,
    degrau: 5,
    sobem: 0,
    caem: 0,
    prorrogacao: 'ateVencer',
  },
  {
    liga: 'MX',
    divisao: 1,
    formato: { tipo: 'turno', finalistas: 4 },
    faixa: [52, 62],
    importados: 6,
    degrau: 3,
    sobem: 0,
    caem: 0,
    prorrogacao: 'ateVencer',
  },
  {
    liga: 'DE',
    divisao: 1,
    formato: { tipo: 'conferencias', decisao: 'quartas' },
    faixa: [58, 68],
    importados: 6,
    degrau: 4,
    sobem: 0,
    caem: 2,
    prorrogacao: 'ateVencer',
  },
  {
    liga: 'DE',
    divisao: 2,
    formato: { tipo: 'conferencias', decisao: 'campeaoSobe' },
    faixa: [46, 58],
    importados: 3,
    degrau: 2,
    sobem: 2,
    caem: 0,
    prorrogacao: 'ateVencer',
  },
  {
    liga: 'AT',
    divisao: 1,
    formato: { tipo: 'unicaMaisTres' },
    faixa: [52, 62],
    importados: 4,
    degrau: 3,
    sobem: 0,
    caem: 1,
    prorrogacao: 'ateVencer',
  },
  {
    liga: 'AT',
    divisao: 2,
    formato: { tipo: 'turno', finalistas: 2 },
    faixa: [40, 52],
    importados: 2,
    degrau: 2,
    sobem: 1,
    caem: 0,
    prorrogacao: 'ateVencer',
  },
  {
    liga: 'BR',
    divisao: 1,
    formato: { tipo: 'conferenciasCruzadas', decisao: 'semifinais' },
    faixa: [48, 56],
    importados: 3,
    degrau: 2,
    sobem: 0,
    caem: 2,
    prorrogacao: 'ateVencer',
  },
  {
    liga: 'BR',
    divisao: 2,
    formato: { tipo: 'conferenciasCruzadas', decisao: 'finalDeConferencia' },
    faixa: [44, 52],
    importados: 1,
    degrau: 1,
    sobem: 2,
    caem: 2,
    prorrogacao: 'ateVencer',
  },
  {
    liga: 'BR',
    divisao: 3,
    formato: { tipo: 'regionais' },
    faixa: [38, 46],
    importados: 1,
    degrau: 0,
    sobem: 2,
    caem: 0,
    prorrogacao: 'ateVencer',
  },
];

export const definicaoDe = (liga: LigaGridiron, divisao: number): DefinicaoDivisao => {
  const d = DIVISOES_GRIDIRON.find((x) => x.liga === liga && x.divisao === divisao);
  if (d === undefined) throw new Error(`divisão desconhecida: ${liga} ${String(divisao)}`);
  return d;
};

/** Chave única de uma divisão (ex.: "BR-2"). */
export const chaveDivisao = (liga: LigaGridiron, divisao: number): string =>
  `${liga}-${String(divisao)}`;
