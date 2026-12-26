import { hashTexto } from '../../data/escudo';

/** A mesma semana dá a mesma semente em qualquer aparelho. */
export const sementeDoDesafio = (semana: string, esporte: 'futebol' | 'gridiron'): number =>
  hashTexto(`prancheta-desafio:${esporte}:${semana}`);
