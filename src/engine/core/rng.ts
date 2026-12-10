/**
 * Gerador pseudoaleatório com semente (sfc32). Todo sorteio do motor passa por aqui:
 * mesmo estado inicial + mesmas decisões = mesmo resultado (doc 07, seção 3).
 */
export type EstadoRng = readonly [number, number, number, number];

const misturar = (texto: string): number => {
  let h = 1779033703 ^ texto.length;
  for (let i = 0; i < texto.length; i++) {
    h = Math.imul(h ^ texto.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
};

export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(estado: EstadoRng) {
    [this.a, this.b, this.c, this.d] = estado;
  }

  static daSemente(semente: number | string): Rng {
    const texto = String(semente);
    const rng = new Rng([
      misturar(`${texto}#a`),
      misturar(`${texto}#b`),
      misturar(`${texto}#c`),
      1,
    ]);
    for (let i = 0; i < 15; i++) rng.proximo();
    return rng;
  }

  /** Um Rng novo e independente, derivado deste estado e de um rótulo (não consome este). */
  derivar(rotulo: string): Rng {
    return Rng.daSemente(`${this.a}:${this.b}:${this.c}:${this.d}:${rotulo}`);
  }

  estado(): EstadoRng {
    return [this.a, this.b, this.c, this.d];
  }

  /** Número em [0, 1). */
  proximo(): number {
    this.a >>>= 0;
    this.b >>>= 0;
    this.c >>>= 0;
    this.d >>>= 0;
    let t = (this.a + this.b) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.d = (this.d + 1) | 0;
    t = (t + this.d) | 0;
    this.c = (this.c + t) | 0;
    return (t >>> 0) / 4294967296;
  }

  chance(p: number): boolean {
    return this.proximo() < p;
  }

  /** Inteiro entre min e max, inclusive. */
  inteiro(min: number, max: number): number {
    return min + Math.floor(this.proximo() * (max - min + 1));
  }

  escolher<T>(lista: readonly T[]): T {
    const item = lista[Math.floor(this.proximo() * lista.length)];
    if (item === undefined) throw new Error('escolher: lista vazia');
    return item;
  }

  /** Índice sorteado com peso proporcional; devolve -1 se todos os pesos forem zero. */
  indicePonderado(pesos: readonly number[]): number {
    let total = 0;
    for (const p of pesos) total += p;
    if (total <= 0) return -1;
    let alvo = this.proximo() * total;
    for (let i = 0; i < pesos.length; i++) {
      alvo -= pesos[i] ?? 0;
      if (alvo < 0) return i;
    }
    return pesos.length - 1;
  }

  /** Normal (Box-Muller). */
  gauss(media: number, desvio: number): number {
    const u = 1 - this.proximo();
    const v = this.proximo();
    return media + desvio * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /** Poisson (método de Knuth; serve para médias pequenas, como gols). */
  poisson(media: number): number {
    const limite = Math.exp(-media);
    let k = 0;
    let p = 1;
    for (;;) {
      p *= this.proximo();
      if (p <= limite) return k;
      k++;
    }
  }

  embaralhar<T>(lista: readonly T[]): T[] {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(this.proximo() * (i + 1));
      const tmp = copia[i];
      const outro = copia[j];
      if (tmp === undefined || outro === undefined) continue;
      copia[i] = outro;
      copia[j] = tmp;
    }
    return copia;
  }
}
