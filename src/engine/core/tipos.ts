import type { Nacionalidade } from '../../data/tipos';

/** Código do país de origem de um jogador (mais amplo que os países com liga). */
export type PaisOrigem =
  | 'BR'
  | 'EN'
  | 'ES'
  | 'IT'
  | 'DE'
  | 'PT'
  | 'AR'
  | 'UY'
  | 'CL'
  | 'CO'
  | 'US'
  | 'MX'
  | 'AT'
  | 'CZ'
  | 'HU'
  | 'SK';

export const LISTA_DE_NOMES: Record<PaisOrigem, Nacionalidade> = {
  BR: 'brasileiro',
  PT: 'portugues',
  ES: 'espanhol',
  AR: 'espanhol',
  UY: 'espanhol',
  CL: 'espanhol',
  CO: 'espanhol',
  MX: 'espanhol',
  EN: 'ingles',
  US: 'ingles',
  IT: 'italiano',
  DE: 'alemao',
  AT: 'alemao',
  CZ: 'centro-europeu',
  HU: 'centro-europeu',
  SK: 'centro-europeu',
};

export type Moral = 'baixa' | 'normal' | 'alta';
export type Disciplina = 'calmo' | 'normal' | 'esquentado';

export type Situacao =
  | { tipo: 'disponivel' }
  | { tipo: 'lesionado'; semanas: number }
  | { tipo: 'suspenso'; jogos: number };

export type Jogo = { mandante: string; visitante: string };
export type Rodada = readonly Jogo[];

export type Placar = readonly [number, number];
