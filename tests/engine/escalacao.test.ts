import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/engine/core/rng';
import {
  melhorEscalacao,
  reorganizarFormacao,
  trocarNaEscalacao,
  vagasDaFormacao,
} from '../../src/engine/futebol/escalacao';
import { gerarElenco } from '../../src/engine/futebol/geracao';

const elenco = (() => {
  let n = 0;
  return gerarElenco({
    rng: Rng.daSemente(3),
    pais: 'BR',
    forcaAlvo: 55,
    temporada: 1,
    novoId: () => `j${++n}`,
  });
})();

describe('mexer na escalação', () => {
  const base = melhorEscalacao(elenco, '4-4-2', 'equilibrada');

  it('mudar a formação mantém os mesmos 11 nas vagas da formação nova', () => {
    const nova = reorganizarFormacao(elenco, base, '3-5-2');
    expect(new Set(nova.titulares.map((t) => t.jogadorId))).toEqual(
      new Set(base.titulares.map((t) => t.jogadorId)),
    );
    expect(nova.titulares.map((t) => t.lugar).sort()).toEqual(vagasDaFormacao('3-5-2').sort());
    expect(nova.banco).toEqual(base.banco);
  });

  it('trocar titular com reserva põe o reserva na vaga e o titular no banco', () => {
    const titular = base.titulares[3];
    const reserva = base.banco[2];
    if (titular === undefined || reserva === undefined) throw new Error('escalação incompleta');
    const nova = trocarNaEscalacao(base, titular.jogadorId, reserva);
    expect(nova.titulares[3]).toEqual({ jogadorId: reserva, lugar: titular.lugar });
    expect(nova.banco[2]).toBe(titular.jogadorId);
  });

  it('trocar com quem está fora tira o jogador da lista', () => {
    const fora = elenco.find(
      (j) => !base.banco.includes(j.id) && !base.titulares.some((t) => t.jogadorId === j.id),
    );
    const titular = base.titulares[0];
    if (fora === undefined || titular === undefined) throw new Error('sem jogador fora');
    const nova = trocarNaEscalacao(base, fora.id, titular.jogadorId);
    expect(nova.titulares[0]?.jogadorId).toBe(fora.id);
    expect(nova.banco.includes(titular.jogadorId)).toBe(false);
  });
});
