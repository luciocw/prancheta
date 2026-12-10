import type { EsporteDasEdicoes, PacoteDeEdicoes } from '../../data/edicoes';

/**
 * Código de compartilhamento do pacote de edições: as edições viram uma lista compacta, são
 * comprimidas e escritas em base64 de URL. O código cabe num link (`#/editor?times=...`) e não
 * passa por servidor nenhum: quem recebe abre o link e o próprio jogo lê e valida.
 */
const PREFIXOS: Readonly<Record<EsporteDasEdicoes, string>> = { futebol: 'P1.', gridiron: 'G1.' };
const CODIGO = /[PG]1\.[A-Za-z0-9_-]+/u;

/** De que esporte é o código (pelo prefixo), ou null se não for um código do Prancheta. */
export const esporteDoCodigo = (codigo: string): EsporteDasEdicoes | null => {
  if (codigo.startsWith(PREFIXOS.futebol)) return 'futebol';
  if (codigo.startsWith(PREFIXOS.gridiron)) return 'gridiron';
  return null;
};

const passar = async (
  bytes: Uint8Array<ArrayBuffer>,
  fluxo: CompressionStream | DecompressionStream,
): Promise<Uint8Array> => {
  const saida = new Response(new Blob([bytes]).stream().pipeThrough(fluxo));
  return new Uint8Array(await saida.arrayBuffer());
};

const paraBase64Url = (bytes: Uint8Array): string => {
  let binario = '';
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
};

const deBase64Url = (texto: string): Uint8Array<ArrayBuffer> => {
  const binario = atob(texto.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
};

export const codificarPacote = async (pacote: PacoteDeEdicoes): Promise<string> => {
  const linhas = Object.entries(pacote.times).map(([id, e]) => [
    id,
    e.nome,
    e.sigla,
    e.cidade,
    e.cores[0],
    e.cores[1],
    e.formato,
    e.padrao,
  ]);
  const bytes = new TextEncoder().encode(JSON.stringify(linhas));
  return (
    PREFIXOS[pacote.esporte] +
    paraBase64Url(await passar(bytes, new CompressionStream('deflate-raw')))
  );
};

/** Acha o código num texto colado (o código sozinho ou o link inteiro). */
export const extrairCodigo = (texto: string): string | null => CODIGO.exec(texto)?.[0] ?? null;

/**
 * Volta o código para o formato do pacote exportado, ainda sem validar: quem chama passa o
 * resultado por `validarPacote`. Código danificado vira null.
 */
export const decodificarPacote = async (codigo: string): Promise<unknown> => {
  const esporte = esporteDoCodigo(codigo);
  if (esporte === null) return null;
  try {
    const bytes = await passar(
      deBase64Url(codigo.slice(PREFIXOS[esporte].length)),
      new DecompressionStream('deflate-raw'),
    );
    const linhas: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(linhas)) return null;
    const lista: readonly unknown[] = linhas;
    const times: Record<string, unknown> = {};
    for (const linha of lista) {
      if (!Array.isArray(linha)) return null;
      const l: readonly unknown[] = linha;
      const [id, nome, sigla, cidade, c1, c2, formato, padrao] = l;
      if (typeof id !== 'string') return null;
      times[id] = { nome, sigla, cidade, cores: [c1, c2], formato, padrao };
    }
    return { formato: 'prancheta-edicoes', versao: 1, esporte, times };
  } catch {
    return null;
  }
};

/** Link que abre o editor com o código (funciona no subcaminho /prancheta/). */
export const linkDoCodigo = (codigo: string): string =>
  `${window.location.origin}${window.location.pathname}#/editor?times=${codigo}`;
