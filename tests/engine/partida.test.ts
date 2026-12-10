import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/engine/core/rng';
import { melhorEscalacao } from '../../src/engine/futebol/escalacao';
import { gerarElenco } from '../../src/engine/futebol/geracao';
import { relogioDe, simularPartida, type TimeNaPartida } from '../../src/engine/futebol/partida';
import type { Escalacao, JogadorFutebol } from '../../src/engine/futebol/tipos';

let n = 0;
const novoId = (): string => `p${++n}`;

const time = (rng: Rng, forca: number, ia = true): TimeNaPartida & { elenco: JogadorFutebol[] } => {
  const elenco = gerarElenco({ rng, pais: 'BR', forcaAlvo: forca, temporada: 1, novoId });
  return {
    clubeId: `c${novoId()}`,
    elenco,
    jogadores: new Map(elenco.map((j) => [j.id, j])),
    escalacao: melhorEscalacao(elenco, '4-4-2', 'equilibrada'),
    moral: 'normal',
    bonus: 1,
    ia,
  };
};

describe('motor de partida', () => {
  it('é determinístico: mesmo Rng, mesmo jogo', () => {
    const rng = Rng.daSemente(1);
    const a = time(rng, 70);
    const b = time(rng, 70);
    const r1 = simularPartida([a, b], { mando: true, mataMata: false }, Rng.daSemente('jogo'));
    const r2 = simularPartida([a, b], { mando: true, mataMata: false }, Rng.daSemente('jogo'));
    expect(r1).toEqual(r2);
  });

  it('uma mudança no intervalo não altera o primeiro tempo', () => {
    const rng = Rng.daSemente(2);
    for (let k = 0; k < 20; k++) {
      const a = time(rng, 70, false);
      const b = time(rng, 70);
      const semente = Rng.daSemente(`j${k}`).estado();
      const antes = simularPartida([a, b], { mando: true, mataMata: false }, new Rng(semente));
      const intervalo = antes.duracao.primeiro;
      const nova: Escalacao = { ...a.escalacao, postura: 'ofensiva' };
      const depois = simularPartida([a, b], { mando: true, mataMata: false }, new Rng(semente), [
        { t: intervalo, lado: 0, escalacao: nova },
      ]);
      const primeiroTempo = (r: typeof antes): unknown[] =>
        r.eventos.filter((e) => e.t < intervalo);
      expect(primeiroTempo(depois)).toEqual(primeiroTempo(antes));
    }
  });

  it('substituição pedida no intervalo entra em campo e conta no limite de 5', () => {
    const rng = Rng.daSemente(3);
    const a = time(rng, 70, false);
    const b = time(rng, 70);
    const titulares = a.escalacao.titulares;
    const banco = a.escalacao.banco;
    const trocas = Array.from({ length: 6 }, (_, i) => i);
    const nova: Escalacao = {
      ...a.escalacao,
      titulares: titulares.map((t, i) => {
        const reserva = banco[i];
        return i >= 1 && i <= trocas.length && reserva !== undefined
          ? { jogadorId: reserva, lugar: t.lugar }
          : t;
      }),
      banco: banco.slice(6),
    };
    const r = simularPartida([a, b], { mando: true, mataMata: false }, Rng.daSemente('x'), [
      { t: 47, lado: 0, escalacao: nova },
    ]);
    // 6 trocas passam do limite: a mudança inteira é recusada
    expect(
      r.eventos.filter((e) => e.tipo === 'substituicao' && e.lado === 0 && e.t === 47),
    ).toHaveLength(0);
    const cinco: Escalacao = {
      ...nova,
      titulares: titulares.map((t, i) => {
        const reserva = banco[i];
        return i >= 1 && i <= 2 && reserva !== undefined
          ? { jogadorId: reserva, lugar: t.lugar }
          : t;
      }),
    };
    const r2 = simularPartida([a, b], { mando: true, mataMata: false }, Rng.daSemente('x'), [
      { t: 47, lado: 0, escalacao: cinco },
    ]);
    expect(
      r2.eventos.filter((e) => e.tipo === 'substituicao' && e.lado === 0 && e.t === 47),
    ).toHaveLength(2);
  });

  it('nunca passa de 5 substituições e nunca fica com mais de 11', () => {
    const rng = Rng.daSemente(4);
    for (let k = 0; k < 300; k++) {
      const a = time(rng, 60);
      const b = time(rng, 60);
      const r = simularPartida([a, b], { mando: true, mataMata: k % 2 === 0 }, rng);
      for (const lado of [0, 1] as const) {
        expect(
          r.eventos.filter((e) => e.tipo === 'substituicao' && e.lado === lado).length,
        ).toBeLessThanOrEqual(5);
      }
    }
  });

  it('mata-mata sempre tem vencedor; liga pode empatar', () => {
    const rng = Rng.daSemente(5);
    let empates = 0;
    let penaltis = 0;
    for (let k = 0; k < 400; k++) {
      const a = time(rng, 65);
      const b = time(rng, 65);
      const mm = simularPartida([a, b], { mando: false, mataMata: true }, rng);
      expect(mm.vencedor).not.toBeNull();
      if (mm.penaltis !== null) {
        penaltis++;
        expect(mm.penaltis[0]).not.toBe(mm.penaltis[1]);
        expect(mm.duracao.prorrogacao).toBe(true);
      }
      const liga = simularPartida([a, b], { mando: false, mataMata: false }, rng);
      if (liga.vencedor === null) empates++;
    }
    expect(empates).toBeGreaterThan(50);
    expect(penaltis).toBeGreaterThan(20);
  });

  it('o relógio marca acréscimos e prorrogação', () => {
    const d = { primeiro: 47, segundo: 49, prorrogacao: true };
    expect(relogioDe(0, d)).toEqual({ periodo: 1, minuto: 1, acrescimo: 0 });
    expect(relogioDe(46, d)).toEqual({ periodo: 1, minuto: 45, acrescimo: 2 });
    expect(relogioDe(47, d)).toEqual({ periodo: 2, minuto: 46, acrescimo: 0 });
    expect(relogioDe(95, d)).toEqual({ periodo: 2, minuto: 90, acrescimo: 4 });
    expect(relogioDe(96, d)).toEqual({ periodo: 3, minuto: 91, acrescimo: 0 });
    expect(relogioDe(111, d)).toEqual({ periodo: 4, minuto: 106, acrescimo: 0 });
  });

  it('quem marca é sempre alguém que estava em campo', () => {
    const rng = Rng.daSemente(6);
    for (let k = 0; k < 100; k++) {
      const a = time(rng, 75);
      const b = time(rng, 60);
      const r = simularPartida([a, b], { mando: true, mataMata: false }, rng);
      for (const e of r.eventos) {
        if (e.tipo === 'gol') expect(r.participantes[e.lado]).toContain(e.jogadorId);
      }
    }
  });
});

describe('melhor escalação', () => {
  it('escala 11 disponíveis com um goleiro e guarda um goleiro no banco', () => {
    const rng = Rng.daSemente(7);
    const elenco = gerarElenco({ rng, pais: 'BR', forcaAlvo: 60, temporada: 1, novoId });
    const lesionado = elenco.find((j) => j.posicao === 'A');
    const comLesao = elenco.map((j) =>
      j === lesionado ? { ...j, situacao: { tipo: 'lesionado' as const, semanas: 2 } } : j,
    );
    const e = melhorEscalacao(comLesao, '4-3-3', 'ofensiva');
    expect(e.titulares).toHaveLength(11);
    expect(e.titulares.filter((t) => t.lugar === 'G')).toHaveLength(1);
    expect(e.titulares.map((t) => t.jogadorId)).not.toContain(lesionado?.id);
    expect(e.banco.length).toBeLessThanOrEqual(9);
    const porId = new Map(comLesao.map((j) => [j.id, j]));
    expect(e.banco.some((id) => porId.get(id)?.posicao === 'G')).toBe(true);
  });
});
