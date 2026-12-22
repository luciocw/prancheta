import { expect, test } from 'vitest';
import { CORES_UNIFORME, ehCorUniforme } from '../../src/data/paleta';
import { contraste, coresDaFaixa } from '../../src/ui/jogo/pintura';

const PALETA = Object.keys(CORES_UNIFORME).filter(ehCorUniforme);

test('toda combinação de cores de clube dá leitura: nome 3:1, texto pequeno 4,5:1', () => {
  for (const a of PALETA)
    for (const b of PALETA) {
      const c = coresDaFaixa([a, b]);
      expect(contraste(c.fundo, c.nome), `${a}/${b}`).toBeGreaterThanOrEqual(3);
      expect(contraste(c.fundo, c.texto), `${a}/${b}`).toBeGreaterThanOrEqual(4.5);
    }
});

test('par legível mantém a cor 2 do clube na letra', () => {
  const c = coresDaFaixa(['preto', 'amarelo']);
  expect(c.nome).toBe(c.borda);
  expect(c.texto).toBe(c.borda);
});
