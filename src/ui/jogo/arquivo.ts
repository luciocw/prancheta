/** Baixa um objeto como arquivo JSON (exportar save e pacote de edições). */
export const baixarJson = (dados: unknown, nome: string): void => {
  const blob = new Blob([JSON.stringify(dados)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
};

/** Lê um arquivo escolhido pelo jogador. Texto que não é JSON vira null. */
export const lerArquivoJson = async (arquivo: File): Promise<unknown> => {
  try {
    const dados: unknown = JSON.parse(await arquivo.text());
    return dados;
  } catch {
    return null;
  }
};
