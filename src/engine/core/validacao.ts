/**
 * Validação na borda (leitura de save e de arquivos): pequenos validadores combináveis
 * que devolvem o valor já tipado, sem `as` nem `any`.
 */
export type Resultado<T> = { ok: true; valor: T } | { ok: false; erro: string };

export type Validador<T> = (valor: unknown, caminho: string) => Resultado<T>;

const falha = (caminho: string, esperado: string): { ok: false; erro: string } => ({
  ok: false,
  erro: `${caminho || 'raiz'}: esperava ${esperado}`,
});

export const numero: Validador<number> = (v, c) =>
  typeof v === 'number' && Number.isFinite(v) ? { ok: true, valor: v } : falha(c, 'número');

export const texto: Validador<string> = (v, c) =>
  typeof v === 'string' ? { ok: true, valor: v } : falha(c, 'texto');

export const booleano: Validador<boolean> = (v, c) =>
  typeof v === 'boolean' ? { ok: true, valor: v } : falha(c, 'verdadeiro ou falso');

export const literal =
  <const L extends string | number | boolean>(esperado: L): Validador<L> =>
  (v, c) =>
    v === esperado ? { ok: true, valor: esperado } : falha(c, JSON.stringify(esperado));

export const umDe =
  <const L extends string | number>(opcoes: readonly L[]): Validador<L> =>
  (v, c) => {
    const achado = opcoes.find((o) => o === v);
    return achado === undefined ? falha(c, opcoes.join(' | ')) : { ok: true, valor: achado };
  };

export const nulo: Validador<null> = (v, c) =>
  v === null ? { ok: true, valor: null } : falha(c, 'null');

export const ouNulo =
  <T>(interno: Validador<T>): Validador<T | null> =>
  (v, c) =>
    v === null ? { ok: true, valor: null } : interno(v, c);

export const lista =
  <T>(item: Validador<T>): Validador<T[]> =>
  (v, c) => {
    if (!Array.isArray(v)) return falha(c, 'lista');
    const saida: T[] = [];
    for (let i = 0; i < v.length; i++) {
      const r = item(v[i], `${c}[${i}]`);
      if (!r.ok) return r;
      saida.push(r.valor);
    }
    return { ok: true, valor: saida };
  };

export const par =
  <A, B>(a: Validador<A>, b: Validador<B>): Validador<[A, B]> =>
  (v, c) => {
    if (!Array.isArray(v) || v.length !== 2) return falha(c, 'par');
    const ra = a(v[0], `${c}[0]`);
    if (!ra.ok) return ra;
    const rb = b(v[1], `${c}[1]`);
    if (!rb.ok) return rb;
    return { ok: true, valor: [ra.valor, rb.valor] };
  };

export const quadra =
  <T>(item: Validador<T>): Validador<[T, T, T, T]> =>
  (v, c) => {
    if (!Array.isArray(v) || v.length !== 4) return falha(c, 'lista de 4');
    const r = lista(item)(v, c);
    if (!r.ok) return r;
    const [a, b, d, e] = r.valor;
    if (a === undefined || b === undefined || d === undefined || e === undefined)
      return falha(c, 'lista de 4');
    return { ok: true, valor: [a, b, d, e] };
  };

const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const registro =
  <T>(item: Validador<T>): Validador<Record<string, T>> =>
  (v, c) => {
    if (!ehObjeto(v)) return falha(c, 'objeto');
    const saida: Record<string, T> = {};
    for (const [k, x] of Object.entries(v)) {
      const r = item(x, `${c}.${k}`);
      if (!r.ok) return r;
      saida[k] = r.valor;
    }
    return { ok: true, valor: saida };
  };

class ErroDeValidacao extends Error {}

/** Lê um campo do objeto com o validador dado; se falhar, interrompe a montagem. */
export type Leitor = <T>(chave: string, validador: Validador<T>) => T;

/**
 * Valida um objeto montando o valor final campo a campo:
 * `objeto((ler) => ({ id: ler('id', texto), forca: ler('forca', numero) }))`.
 */
export const objeto =
  <T>(montar: (ler: Leitor) => T): Validador<T> =>
  (v, c) => {
    if (!ehObjeto(v)) return falha(c, 'objeto');
    const ler: Leitor = (chave, validador) => {
      const r = validador(v[chave], `${c}.${chave}`);
      if (!r.ok) throw new ErroDeValidacao(r.erro);
      return r.valor;
    };
    try {
      return { ok: true, valor: montar(ler) };
    } catch (e) {
      if (e instanceof ErroDeValidacao) return { ok: false, erro: e.message };
      throw e;
    }
  };

export const uniao =
  <T>(opcoes: readonly Validador<T>[]): Validador<T> =>
  (v, c) => {
    let ultimo = falha(c, 'uma das opções');
    for (const o of opcoes) {
      const r = o(v, c);
      if (r.ok) return r;
      ultimo = r;
    }
    return ultimo;
  };
