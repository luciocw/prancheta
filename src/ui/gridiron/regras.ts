import type { LigaGridiron } from '../../data/tipos';

/** Divisões com texto próprio de regras em `gridiron.regras`. */
export const chaveDasRegras = (
  liga: LigaGridiron,
  divisao: number,
): 'US1' | 'US2' | 'MX' | 'DE1' | 'DE2' | 'AT1' | 'AT2' | 'BR1' | 'BR2' | 'BR3' => {
  switch (liga) {
    case 'US1':
    case 'US2':
    case 'MX':
      return liga;
    case 'DE':
      return divisao === 1 ? 'DE1' : 'DE2';
    case 'AT':
      return divisao === 1 ? 'AT1' : 'AT2';
    case 'BR':
      return divisao === 1 ? 'BR1' : divisao === 2 ? 'BR2' : 'BR3';
  }
};
