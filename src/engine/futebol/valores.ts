/** Salário semanal pedido: 1.300 × 1,12^(Força − 40) (doc 02, seção 5). */
export const salarioPedido = (forca: number): number => 1300 * 1.12 ** (forca - 40);

/** Fator de idade do valor de mercado (doc 02, seção 5). */
export const fatorIdade = (idade: number): number => {
  if (idade <= 21) return 1.25;
  if (idade <= 23) return 1.15;
  if (idade <= 27) return 1;
  if (idade <= 29) return 0.8;
  if (idade <= 31) return 0.55;
  if (idade <= 33) return 0.3;
  return 0.12;
};

/** Valor de mercado: salário semanal × 90 × fator de idade. */
export const valorDeMercado = (forca: number, idade: number): number =>
  salarioPedido(forca) * 90 * fatorIdade(idade);

/** Força média dos titulares pela posição na divisão (doc 09, seção 3). */
export const forcaPelaOrdem = (posicao: number, n: number, min: number, max: number): number =>
  n <= 1 ? max : max - (max - min) * (posicao / (n - 1)) ** 0.85;
