import type { CorUniforme } from '../../data/paleta';
import type { Escudo, LigaGridiron } from '../../data/tipos';
import type { PaisOrigem } from '../core/tipos';

export const POSICOES_GRIDIRON = [
  'QB',
  'RB',
  'WR',
  'TE',
  'OL',
  'DL',
  'LB',
  'DB',
  'K',
  'P',
] as const;
export type PosicaoGridiron = (typeof POSICOES_GRIDIRON)[number];

/** Quem o técnico fixa no time ou no banco; em 'auto', entra o mais forte disponível. */
export const ESCALACOES = ['auto', 'titular', 'reserva'] as const;

export type JogadorGridiron = {
  id: string;
  esporte: 'gridiron';
  nome: string;
  nacionalidade: PaisOrigem;
  idade: number;
  posicao: PosicaoGridiron;
  /** 1 a 99. */
  forca: number;
  /** Importado (ligas fora dos EUA): mais forte e mais caro, com limite por elenco. */
  importado: boolean;
  /** Semanas fora por lesão (0 = disponível). */
  lesao: number;
  /** Salário por temporada, em milhões. */
  salario: number;
  /** Última temporada do contrato. */
  contratoAte: number;
  escalacao: (typeof ESCALACOES)[number];
  /** Jogos como titular nesta temporada (o jovem que joga evolui mais). */
  jogos: number;
};

export type TimeGridiron = {
  id: string;
  nome: string;
  sigla: string;
  cidade: string;
  cores: readonly [CorUniforme, CorUniforme];
  escudo: Escudo;
  liga: LigaGridiron;
  /** 1 = primeira divisão da liga. */
  divisao: number;
  /** Conferência, divisão da NFL ou região (ex.: "Americana Leste", "Norte"); null em tabela única. */
  grupo: string | null;
  elenco: JogadorGridiron[];
  /** Reputação do técnico dentro da liga, 0 a 100 (média 50). */
  reputacao: number;
  /** Nível do clube (Força de referência): define receita e o nível dos calouros. */
  prestigio: number;
  /** Saldo acumulado, em milhões. */
  caixa: number;
  /** Subiu de divisão nesta temporada: 2 importados a mais e técnico protegido. */
  recem: boolean;
  /** Temporadas ruins seguidas do técnico (duas demitem). */
  ruins: number;
};

export const ATAQUES = ['terrestre', 'equilibrado', 'aereo'] as const;
export const RITMOS = ['gastar', 'normal', 'acelerado'] as const;
export const QUARTAS = ['conservador', 'normal', 'agressivo'] as const;
export const DEFESAS = ['equilibrada', 'fecharCorrida', 'fecharPasse', 'blitz'] as const;

export type PlanoDeJogo = {
  ataque: (typeof ATAQUES)[number];
  ritmo: (typeof RITMOS)[number];
  quarta: (typeof QUARTAS)[number];
  defesa: (typeof DEFESAS)[number];
};

export const PLANO_PADRAO: PlanoDeJogo = {
  ataque: 'equilibrado',
  ritmo: 'normal',
  quarta: 'normal',
  defesa: 'equilibrada',
};

/** As quatro unidades do doc 04, seção 5.1, mais a Força do chutador e do punter. */
export type Unidades = {
  passe: number;
  corrida: number;
  defPasse: number;
  defCorrida: number;
  k: number;
  p: number;
};

/** Regra de prorrogação: empate direto, a da temporada regular da NFL (10 min, pode empatar) ou até haver vencedor. */
export type Prorrogacao = 'nenhuma' | 'nflRegular' | 'ateVencer';
