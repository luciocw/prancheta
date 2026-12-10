/** Paleta dos uniformes (doc 05, seção 4): os times usam só estas 16 cores. */
export const CORES_UNIFORME = {
  preto: '#1B1B1F',
  branco: '#FFFDF5',
  cinza: '#8C939B',
  vermelho: '#D23B2A',
  grena: '#7A1F2B',
  laranja: '#E8772E',
  amarelo: '#F2C230',
  ouro: '#C79A3A',
  verde: '#2E9E55',
  'verde-escuro': '#1F5A3A',
  celeste: '#6DB7E8',
  azul: '#2A5FC4',
  marinho: '#1B2A55',
  roxo: '#6A3FA0',
  rosa: '#E77FA8',
  marrom: '#7A4E2D',
} as const;

export type CorUniforme = keyof typeof CORES_UNIFORME;

const NOMES_CORES: ReadonlySet<string> = new Set(Object.keys(CORES_UNIFORME));

export const ehCorUniforme = (valor: string): valor is CorUniforme => NOMES_CORES.has(valor);

export const FORMATOS_ESCUDO = [
  'redondo',
  'classico',
  'suico',
  'losango',
  'hexagono',
  'flamula',
] as const;
export type FormatoEscudo = (typeof FORMATOS_ESCUDO)[number];

export const PADROES_ESCUDO = [
  'liso',
  'listrasVerticais',
  'listrasHorizontais',
  'faixaDiagonal',
  'metades',
  'quartos',
  'faixaCentral',
  'bordaGrossa',
] as const;
export type PadraoEscudo = (typeof PADROES_ESCUDO)[number];
