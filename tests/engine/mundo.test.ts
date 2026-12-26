import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/engine/core/rng';
import {
  criarCopaDeTodos,
  criarCopaSegundoEscalao,
  depoisDaEtapa,
  jogosDaEtapa,
  registrarNaCopa,
  SEMANAS_DAS_COPAS,
} from '../../src/engine/futebol/copas/copas';
import { clubeDoTecnico } from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import {
  jogarPartida,
  prepararRodada,
  concluirRodada,
  simularDataInteira,
} from '../../src/engine/futebol/jogo/rodada';
import { lerSave } from '../../src/engine/futebol/jogo/save';
import { fimDasLigas, iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { CompeticaoCopa, SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import { comoV3 } from './ajuda';

const jogarTemporada = (save: SaveFutebol): SaveFutebol => {
  let s = save;
  while (s.situacao === 'emAndamento') s = simularDataInteira(s);
  return s;
};

const existe = <T>(x: T | undefined | null): T => {
  if (x === undefined || x === null) throw new Error('esperava um valor');
  return x;
};

const ids = (n: number): string[] => Array.from({ length: n }, (_, i) => `c${i + 1}`);
const divisaoPeloNumero = (id: string): number => Math.ceil(Number(id.slice(1)) / 8);

/** Joga a copa inteira com um placar escolhido por jogo. */
const jogarCopa = (
  copa0: CompeticaoCopa,
  placar: (
    etapa: number,
    jogo: number,
  ) => {
    gols: [number, number];
    penaltis: [number, number] | null;
  },
): CompeticaoCopa => {
  let copa = copa0;
  const rng = Rng.daSemente('copa');
  copa.etapas.forEach((_, etapa) => {
    jogosDaEtapa(copa, etapa).forEach((j, k) => {
      copa = registrarNaCopa(copa, etapa, j, placar(etapa, k));
    });
    copa = depoisDaEtapa(copa, etapa, rng, divisaoPeloNumero).copa;
  });
  return copa;
};

describe('copas: mata-mata', () => {
  it('com número de clubes fora de potência de 2, os mais fracos jogam uma preliminar', () => {
    const copa = criarCopaDeTodos({
      id: 'copa-xx',
      copa: 'nacional',
      pais: 'BR',
      clubes: ids(24),
      rng: Rng.daSemente(1),
      divisaoDe: divisaoPeloNumero,
      fator: 1,
      semanas: SEMANAS_DAS_COPAS.nacional,
    });
    expect(copa.fases.map((f) => f.clubes)).toEqual([16, 16, 8, 4, 2]);
    expect(copa.fases[0]?.preliminar).toBe(true);
    // A preliminar é dos 16 mais fracos; os 8 mais fortes entram na fase seguinte.
    expect(copa.fases[0]?.confrontos).toHaveLength(8);
    expect(copa.fases[1]?.entram).toEqual(ids(8));
    // Nas primeiras fases, o time de divisão mais baixa joga em casa.
    for (const c of copa.fases[0]?.confrontos ?? [])
      expect(divisaoPeloNumero(c.mandante)).toBeGreaterThanOrEqual(divisaoPeloNumero(c.visitante));
    const fim = jogarCopa(copa, () => ({ gols: [1, 1], penaltis: [5, 4] }));
    expect(fim.campeao).not.toBeNull();
    expect(fim.fases.every((f) => f.confrontos.every((c) => c.vencedor !== null))).toBe(true);
  });

  it('em ida e volta, decide pelo agregado e, empatado, pelos pênaltis da volta', () => {
    const copa = criarCopaSegundoEscalao({
      id: 'sulamericana',
      copa: 'sulamericana',
      pais: null,
      clubes: ids(16),
      rng: Rng.daSemente(2),
      divisaoDe: divisaoPeloNumero,
      fator: 1,
    });
    // Ida: mandante vence por 2 a 0. Volta: o outro (agora mandante) vence por 3 a 0.
    let ida = registrarNaCopa(copa, 0, existe(jogosDaEtapa(copa, 0)[0]), {
      gols: [2, 0],
      penaltis: null,
    });
    const volta = existe(jogosDaEtapa(ida, 1)[0]);
    expect(volta.agregado).toEqual([0, 2]);
    ida = registrarNaCopa(ida, 1, volta, { gols: [3, 0], penaltis: null });
    const c = existe(existe(ida.fases[0]).confrontos[0]);
    expect(c.placares).toEqual([
      [2, 0],
      [0, 3],
    ]);
    expect(c.vencedor).toBe(c.visitante);

    // Agregado empatado (1 a 0 e 0 a 1): os pênaltis da volta decidem.
    const outro = existe(jogosDaEtapa(copa, 0)[1]);
    let empate = registrarNaCopa(copa, 0, outro, { gols: [1, 0], penaltis: null });
    const voltaEmpate = existe(jogosDaEtapa(empate, 1).find((j) => j.visitante === outro.mandante));
    empate = registrarNaCopa(empate, 1, voltaEmpate, { gols: [1, 0], penaltis: [3, 4] });
    const ce = existe(existe(empate.fases[0]).confrontos[1]);
    expect(ce.penaltis).toEqual([4, 3]);
    expect(ce.vencedor).toBe(ce.mandante);
  });
});

describe('Modo Mundo: uma temporada com todos os países e copas', () => {
  it('roda em menos de 5 segundos e define todos os campeões', () => {
    const inicial = novoJogo({
      semente: 11,
      tecnicos: [{ nome: 'A', inicio: { tipo: 'sorteio' } }],
      modo: { tipo: 'mundo', pais: 'BR' },
      duracao: 'completa',
    });
    // Sem a pré-temporada da Supercopa: a primeira copa a jogar é a nacional.
    expect(Object.keys(inicial.copas).length).toBeGreaterThanOrEqual(14);
    const t0 = performance.now();
    const fim = jogarTemporada(inicial);
    const tempo = performance.now() - t0;
    expect(tempo).toBeLessThan(5000);
    for (const copa of Object.values(fim.copas)) expect(copa.campeao).not.toBeNull();
    const nova = iniciarNovaTemporada(fim);
    expect(nova.historico.at(-1)?.temporada).toBe(1);
    expect(Object.keys(nova.copas)).toContain('intercontinental');
  }, 20_000);

  it('o humano disputa um mata-mata que pode ir aos pênaltis', () => {
    let s = novoJogo({
      semente: 5,
      tecnicos: [{ nome: 'A', inicio: { tipo: 'sorteio' } }],
      modo: { tipo: 'mundo', pais: 'BR' },
      duracao: 'completa',
    });
    const meu = existe(clubeDoTecnico(s, ID_HUMANO)).id;
    let jogouCopa = false;
    while (s.situacao === 'emAndamento' && !jogouCopa) {
      const rodada = existe(prepararRodada(s));
      const jogadas = rodada.partidas.map((p) => ({
        partida: p,
        resultado: jogarPartida(p),
      }));
      const minha = jogadas.find(
        (j) =>
          j.partida.copa !== null && (j.partida.mandante === meu || j.partida.visitante === meu),
      );
      if (minha !== undefined) {
        jogouCopa = true;
        expect(minha.partida.rapida).toBe(false);
        if (minha.partida.copa?.mataMata === true) expect(minha.resultado.vencedor).not.toBeNull();
        if (
          minha.resultado.gols[0] === minha.resultado.gols[1] &&
          minha.partida.copa?.agregado === null
        )
          expect(minha.resultado.penaltis).not.toBeNull();
      }
      s = concluirRodada(s, jogadas);
    }
    expect(jogouCopa).toBe(true);
  });
});

describe('Modo Clássico', () => {
  for (const divisoes of [4, 8] as const)
    it(`${divisoes} divisões: temporada com acesso, rebaixamento e Grande Copa`, () => {
      const inicial = novoJogo({
        semente: 3,
        tecnicos: [{ nome: 'A', inicio: { tipo: 'sorteio' } }],
        modo: { tipo: 'classico', divisoes, continental: false },
        duracao: 'completa',
      });
      expect(Object.keys(inicial.clubes)).toHaveLength(20 * divisoes);
      expect(Object.keys(inicial.competicoes)).toHaveLength(divisoes);
      expect(Object.keys(inicial.copas)).toEqual(['grande-copa']);
      expect(clubeDoTecnico(inicial, ID_HUMANO)?.divisao).toBe(divisoes);

      const fim = jogarTemporada(inicial);
      expect(fim.copas['grande-copa']?.campeao).not.toBeNull();
      const ligas = fimDasLigas(fim);
      for (const l of ligas) {
        expect(l.sobem).toHaveLength(l.liga.divisao === 1 ? 0 : 3);
        expect(l.caem).toHaveLength(l.liga.divisao === divisoes ? 0 : 3);
      }
      const nova = iniciarNovaTemporada(fim);
      const subiu = existe(existe(ligas.find((l) => l.liga.divisao === 2)).sobem[0]);
      expect(nova.clubes[subiu]?.divisao).toBe(1);
      for (const l of Object.values(nova.competicoes)) expect(l.clubes).toHaveLength(20);
      expect(nova.historico.at(-1)?.copas).toBeDefined();
    });
});

describe('Modo Clássico com copas continentais', () => {
  it('16 clubes de cada continente, sem duas copas no mesmo dia, até a Taça dos Dois Mundos', () => {
    const inicial = novoJogo({
      semente: 3,
      tecnicos: [{ nome: 'A', inicio: { tipo: 'sorteio' } }],
      modo: { tipo: 'classico', divisoes: 4, continental: true },
      duracao: 'completa',
    });
    expect(Object.keys(inicial.copas).sort()).toEqual([
      'americas',
      'campeoes',
      'grande-copa',
      'intercontinental',
    ]);
    const americas = ['BR', 'AR', 'UY', 'CL', 'CO'];
    for (const [id, daAmerica] of [
      ['americas', true],
      ['campeoes', false],
    ] as const) {
      const clubes = existe(inicial.copas[id]).grupos.flatMap((g) => g.clubes);
      expect(new Set(clubes).size).toBe(16);
      for (const c of clubes)
        expect(americas.includes(existe(inicial.clubes[c]).pais)).toBe(daAmerica);
    }
    for (const d of inicial.calendario) {
      const ids = d.compromissos.map((c) => c.competicaoId);
      expect(ids.includes('grande-copa') && ids.includes('americas')).toBe(false);
      expect(ids.some((x) => x.startsWith('liga')) && ids.includes('intercontinental')).toBe(false);
    }
    const fim = jogarTemporada(inicial);
    for (const c of Object.values(fim.copas)) expect(c.campeao).not.toBeNull();
    expect(Object.keys(iniciarNovaTemporada(fim).copas)).toHaveLength(4);
  });
});

describe('save: migração da versão 3', () => {
  it('lê o formato da Fase 4 e continua jogando', () => {
    const atual = novoJogo({
      semente: 9,
      tecnicos: [{ nome: 'A', inicio: { tipo: 'sorteio' } }],
      modo: { tipo: 'mundo', pais: 'BR' },
      duracao: 'curta',
    });
    const lido = lerSave(comoV3(atual));
    expect(lido.ok).toBe(true);
    if (!lido.ok) return;
    expect(lido.valor.versao).toBe(7);
    expect(lido.valor.modo).toEqual({ tipo: 'mundo', pais: 'BR' });
    expect(lido.valor.copas).toEqual({});
    for (const l of Object.values(lido.valor.competicoes)) expect(l.piramide).toBeDefined();
    const depois = simularDataInteira(lido.valor);
    expect(depois.dataAtual).toBeGreaterThan(lido.valor.dataAtual);
  });
});
