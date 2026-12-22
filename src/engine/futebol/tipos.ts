import type { Disciplina, Moral, PaisOrigem, Situacao } from '../core/tipos';

export type PosicaoFutebol = 'G' | 'D' | 'M' | 'A';

export const FORMACOES = [
  '4-4-2',
  '4-3-3',
  '4-5-1',
  '3-5-2',
  '3-4-3',
  '5-3-2',
  '5-4-1',
  '4-2-4',
] as const;
export type Formacao = (typeof FORMACOES)[number];

export const POSTURAS = ['retranca', 'equilibrada', 'ofensiva'] as const;
export type Postura = (typeof POSTURAS)[number];

export type JogadorFutebol = {
  id: string;
  esporte: 'futebol';
  nome: string;
  nacionalidade: PaisOrigem;
  idade: number;
  posicao: PosicaoFutebol;
  /** 1 a 99: o único atributo técnico. */
  forca: number;
  /** 0 a 100. */
  condicao: number;
  moral: Moral;
  disciplina: Disciplina;
  /** Salário semanal em $. */
  salario: number;
  /** Última temporada do contrato. */
  contratoAte: number;
  situacao: Situacao;
  /** Amarelos acumulados na competição (a cada 3, um jogo de suspensão). */
  amarelos: number;
  /** Preço pedido quando o técnico humano põe o jogador à venda. */
  aVenda: number | null;
  /** Arrematado em leilão pelo clube atual: não pode ser vendido (doc 02, seção 5). */
  deLeilao: boolean;
  /** Jogos e gols na temporada (ficha do jogador e evolução dos jovens). */
  jogos: number;
  gols: number;
};

/** Onde cada titular joga. A posição do lugar pode ser diferente da posição do jogador. */
export type Titular = { jogadorId: string; lugar: PosicaoFutebol };

export type Escalacao = {
  formacao: Formacao;
  postura: Postura;
  titulares: readonly Titular[];
  banco: readonly string[];
};

/** Postura e formação preferidas de um técnico (doc 02, seção 3). */
export type EstiloFutebol = { postura: Postura; formacao: Formacao };
