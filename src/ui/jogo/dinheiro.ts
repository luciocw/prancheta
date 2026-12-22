/** Moeda fictícia do jogo: "$", em mil (k) e milhão (M), como pede o doc 02. */
export const dinheiro = (valor: number): string => {
  const sinal = valor < 0 ? '−' : '';
  const a = Math.abs(valor);
  if (a >= 1_000_000) {
    const casas = a >= 10_000_000 ? 0 : 1;
    return `${sinal}$ ${(a / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: casas })}M`;
  }
  if (a >= 1000) return `${sinal}$ ${Math.round(a / 1000).toLocaleString('pt-BR')}k`;
  return `${sinal}$ ${Math.round(a).toLocaleString('pt-BR')}`;
};

/** Número de pessoas com separador de milhar. */
export const pessoas = (n: number): string => Math.round(n).toLocaleString('pt-BR');

/** Lê um valor digitado ("1.200.000", "1200000"); devolve null se não for número. */
export const lerValor = (texto: string): number | null => {
  const n = Number(texto.replace(/[^\d]/g, ''));
  return texto.trim() === '' || !Number.isFinite(n) ? null : n;
};

/** O valor inteiro, sem abreviar: para lances de salário, em que 50 de diferença importam. */
export const dinheiroExato = (valor: number): string =>
  `${valor < 0 ? '−' : ''}$ ${pessoas(Math.abs(valor))}`;
