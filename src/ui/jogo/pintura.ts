import type { CSSProperties } from 'react';
import { CORES_UNIFORME, type CorUniforme } from '../../data/paleta';

const luminancia = (hex: string): number => {
  const canal = (i: number): number => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
};

/** Contraste entre duas cores, de 1 a 21 (WCAG). */
export const contraste = (a: string, b: string): number => {
  const [x, y] = [luminancia(a), luminancia(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

export type CoresDaFaixa = { fundo: string; borda: string; nome: string; texto: string };

/**
 * Cores do clube na tela: fundo na cor 1, letra na cor 2. Quando o par não dá leitura, a letra
 * vira preto ou branco. O nome do time é grande e aceita 3:1; o texto pequeno pede 4,5:1.
 */
export const coresDaFaixa = (cores: readonly [CorUniforme, CorUniforme]): CoresDaFaixa => {
  const fundo = CORES_UNIFORME[cores[0]];
  const borda = CORES_UNIFORME[cores[1]];
  const { preto, branco } = CORES_UNIFORME;
  const neutro = contraste(fundo, preto) > contraste(fundo, branco) ? preto : branco;
  const par = contraste(fundo, borda);
  return { fundo, borda, nome: par >= 3 ? borda : neutro, texto: par >= 4.5 ? borda : neutro };
};

/** As mesmas cores como variáveis de CSS, para uma tela inteira vestir o clube. */
export const pintura = (cores: readonly [CorUniforme, CorUniforme]): CSSProperties => {
  const c = coresDaFaixa(cores);
  return Object.fromEntries([
    ['--clube-fundo', c.fundo],
    ['--clube-borda', c.borda],
    ['--clube-nome', c.nome],
    ['--clube-texto', c.texto],
  ]);
};
