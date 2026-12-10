import type { CorUniforme, FormatoEscudo, PadraoEscudo } from './paleta';

export const PAISES_FUTEBOL = ['BR', 'EN', 'ES', 'IT', 'DE', 'PT', 'AR', 'UY', 'CL', 'CO'] as const;
export type PaisFutebol = (typeof PAISES_FUTEBOL)[number];

export const LIGAS_GRIDIRON = ['US1', 'US2', 'MX', 'DE', 'AT', 'BR'] as const;
export type LigaGridiron = (typeof LIGAS_GRIDIRON)[number];

export const NACIONALIDADES = [
  'brasileiro',
  'portugues',
  'espanhol',
  'ingles',
  'italiano',
  'alemao',
  'centro-europeu',
] as const;
export type Nacionalidade = (typeof NACIONALIDADES)[number];

export type Escudo = { formato: FormatoEscudo; padrao: PadraoEscudo };

export type TimeBase = {
  id: string;
  nome: string;
  sigla: string;
  cidade: string;
  divisao: number;
  /** Posição dentro da divisão (ou do grupo): 1 é o mais forte. */
  ordem: number;
  cores: readonly [CorUniforme, CorUniforme];
  escudo: Escudo;
};

export type TimeFutebolDados = TimeBase & { pais: PaisFutebol; regiao: string };

export type TimeGridironDados = TimeBase & { liga: LigaGridiron; grupo: string | null };

export type ClubeClassicoDados = { divisao: number; ordem: number; timeId: string };

export type ListaNomes = { prenomes: readonly string[]; sobrenomes: readonly string[] };
