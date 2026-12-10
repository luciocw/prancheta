import { FORMATOS_ESCUDO, PADROES_ESCUDO } from './paleta';
import type { Escudo } from './tipos';

/** Hash FNV-1a de 32 bits: o escudo sai sempre igual para o mesmo nome (doc 05, seção 6). */
export const hashTexto = (texto: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

export const escudoDoNome = (nome: string): Escudo => {
  const h = hashTexto(nome);
  const formato = FORMATOS_ESCUDO[h % FORMATOS_ESCUDO.length] ?? 'classico';
  const padrao = PADROES_ESCUDO[Math.floor(h / 7) % PADROES_ESCUDO.length] ?? 'liso';
  return { formato, padrao };
};
