export type LinhaCsv = { numero: number; campos: Record<string, string> };

export class ErroDados extends Error {
  constructor(arquivo: string, mensagem: string, linha?: number) {
    super(linha === undefined ? `${arquivo}: ${mensagem}` : `${arquivo}:${linha}: ${mensagem}`);
    this.name = 'ErroDados';
  }
}

/** Lê um CSV separado por ponto e vírgula e confere o cabeçalho. */
export const lerCsv = (
  arquivo: string,
  conteudo: string,
  colunasEsperadas: readonly string[],
): LinhaCsv[] => {
  const linhas = conteudo.replace(/^\uFEFF/, '').split(/\r?\n/);
  const cabecalho = linhas[0]?.trim() ?? '';
  if (cabecalho !== colunasEsperadas.join(';')) {
    throw new ErroDados(
      arquivo,
      `cabeçalho "${cabecalho}" diferente de "${colunasEsperadas.join(';')}"`,
      1,
    );
  }
  const resultado: LinhaCsv[] = [];
  for (let i = 1; i < linhas.length; i++) {
    const bruta = linhas[i] ?? '';
    if (bruta.trim() === '') continue;
    const valores = bruta.split(';').map((v) => v.trim());
    if (valores.length !== colunasEsperadas.length) {
      throw new ErroDados(
        arquivo,
        `esperava ${colunasEsperadas.length} colunas e achou ${valores.length}`,
        i + 1,
      );
    }
    const campos: Record<string, string> = {};
    colunasEsperadas.forEach((coluna, j) => {
      campos[coluna] = valores[j] ?? '';
    });
    resultado.push({ numero: i + 1, campos });
  }
  return resultado;
};

export const campo = (arquivo: string, linha: LinhaCsv, nome: string): string => {
  const valor = linha.campos[nome];
  if (valor === undefined || valor === '') {
    throw new ErroDados(arquivo, `coluna "${nome}" vazia`, linha.numero);
  }
  return valor;
};

export const inteiro = (arquivo: string, linha: LinhaCsv, nome: string): number => {
  const texto = campo(arquivo, linha, nome);
  const n = Number(texto);
  if (!Number.isInteger(n) || n < 1) {
    throw new ErroDados(
      arquivo,
      `coluna "${nome}" deveria ser inteiro positivo: "${texto}"`,
      linha.numero,
    );
  }
  return n;
};

export const lerLista = (conteudo: string): string[] =>
  conteudo
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '' && !l.startsWith('#'));
