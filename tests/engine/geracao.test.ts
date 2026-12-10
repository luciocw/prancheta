import { describe, expect, it } from 'vitest';
import { BLOQUEADOS } from '../../src/data/gerado/nomes';
import { Rng } from '../../src/engine/core/rng';
import { forcaDoTime, gerarElenco, PLANO_ELENCO } from '../../src/engine/futebol/geracao';

describe('geração de elencos', () => {
  let n = 0;
  const novoId = (): string => `j${++n}`;

  it('gera 22 jogadores na distribuição do doc 02 e bate a Força pedida', () => {
    const rng = Rng.daSemente(9);
    for (const alvo of [45, 60, 80]) {
      const elenco = gerarElenco({ rng, pais: 'BR', forcaAlvo: alvo, temporada: 1, novoId });
      expect(elenco).toHaveLength(22);
      for (const pos of ['G', 'D', 'M', 'A'] as const) {
        expect(elenco.filter((j) => j.posicao === pos)).toHaveLength(PLANO_ELENCO[pos]);
      }
      expect(Math.abs(forcaDoTime(elenco) - alvo)).toBeLessThan(1);
    }
  });

  it('não repete apelido no clube e não usa nome bloqueado', () => {
    const rng = Rng.daSemente(10);
    const bloqueados = new Set(BLOQUEADOS);
    for (let k = 0; k < 30; k++) {
      const elenco = gerarElenco({ rng, pais: 'BR', forcaAlvo: 60, temporada: 1, novoId });
      const apelidos = elenco.map((j) => j.nome).filter((nome) => !nome.includes(' '));
      expect(new Set(apelidos).size).toBe(apelidos.length);
      for (const j of elenco) expect(bloqueados.has(j.nome.toLowerCase())).toBe(false);
    }
  });

  it('a maioria é do país do clube', () => {
    const rng = Rng.daSemente(11);
    const elenco = Array.from({ length: 20 }, () =>
      gerarElenco({ rng, pais: 'IT', forcaAlvo: 60, temporada: 1, novoId }),
    ).flat();
    const locais = elenco.filter((j) => j.nacionalidade === 'IT').length / elenco.length;
    expect(locais).toBeGreaterThan(0.78);
    expect(locais).toBeLessThan(0.92);
  });
});
