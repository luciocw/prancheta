import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/engine/core/rng';

describe('Rng', () => {
  it('a mesma semente dá a mesma sequência', () => {
    const a = Rng.daSemente(42);
    const b = Rng.daSemente(42);
    for (let i = 0; i < 100; i++) expect(a.proximo()).toBe(b.proximo());
  });

  it('o estado salvo continua a sequência', () => {
    const a = Rng.daSemente('save');
    a.proximo();
    const copia = new Rng(a.estado());
    expect(copia.proximo()).toBe(a.proximo());
  });

  it('derivar não consome o original', () => {
    const a = Rng.daSemente(1);
    const b = Rng.daSemente(1);
    a.derivar('x').proximo();
    expect(a.proximo()).toBe(b.proximo());
  });

  it('inteiro fica dentro do intervalo e cobre as pontas', () => {
    const r = Rng.daSemente(3);
    const vistos = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      const n = r.inteiro(1, 3);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(3);
      vistos.add(n);
    }
    expect(vistos.size).toBe(3);
  });

  it('a média do Poisson bate', () => {
    const r = Rng.daSemente(5);
    let soma = 0;
    for (let i = 0; i < 20_000; i++) soma += r.poisson(1.3);
    expect(soma / 20_000).toBeCloseTo(1.3, 1);
  });
});
