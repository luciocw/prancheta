import { expect, it } from 'vitest';
import { novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';

// Roda sozinho, depois dos outros: dividindo o processador, o tempo medido não é o do motor.
it('Modo Mundo: uma temporada com todos os países e copas roda em menos de 5 segundos', () => {
  let s = novoJogo({
    semente: 11,
    tecnicos: [{ nome: 'A', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'mundo', pais: 'BR' },
    duracao: 'completa',
  });
  const t0 = performance.now();
  while (s.situacao === 'emAndamento') s = simularDataInteira(s);
  expect(performance.now() - t0).toBeLessThan(5000);
}, 20_000);
