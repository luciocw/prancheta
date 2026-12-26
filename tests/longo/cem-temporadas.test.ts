import { describe, expect, it } from 'vitest';
import { forcaDoTime } from '../../src/engine/futebol/geracao';
import { elencoDe, tabelaDaLiga } from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { ModoFutebol, SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import { forcaDoTime as forcaGridiron } from '../../src/engine/gridiron/jogo/consultas';
import { novoJogoGridiron, timesDaCarreiraClassica } from '../../src/engine/gridiron/jogo/novo';
import { concluirSemana, resumosDaTemporada } from '../../src/engine/gridiron/jogo/semana';
import { virarTemporada } from '../../src/engine/gridiron/jogo/escolhas';
import type { SaveGridiron } from '../../src/engine/gridiron/jogo/tipos';
import { folhaDoTime } from '../../src/engine/gridiron/economia';

const TEMPORADAS = 100;
const media = (xs: readonly number[]): number =>
  xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

const soIA = (save: SaveFutebol): SaveFutebol => {
  const h = save.tecnicos[ID_HUMANO];
  if (h === undefined) return save;
  return {
    ...save,
    tecnicos: { ...save.tecnicos, [ID_HUMANO]: { ...h, controle: { tipo: 'ia' } } },
  };
};

const forcaPorDivisao = (s: SaveFutebol, piramide: string, divisoes: number): number[] =>
  Array.from({ length: divisoes }, (_, i) =>
    media(
      Object.values(s.clubes)
        .filter(
          (c) =>
            c.divisao === i + 1 &&
            Object.values(s.competicoes).some(
              (l) => l.piramide === piramide && l.divisao === i + 1 && l.clubes.includes(c.id),
            ),
        )
        .map((c) => forcaDoTime(elencoDe(s, c))),
    ),
  );

/** 100 temporadas só com a IA: Força de cada divisão, falências e variedade de campeões. */
const futebol = (modo: ModoFutebol, piramide: string, divisoes: number) => {
  let s = soIA(
    novoJogo({
      semente: 9100,
      tecnicos: [{ nome: 'IA', inicio: { tipo: 'sorteio' } }],
      modo,
      duracao: 'completa',
    }),
  );
  const inicio = forcaPorDivisao(s, piramide, divisoes);
  const campeoes = new Map<string, number>();
  let quebrados = 0;
  let somaQuebrados = 0;
  const linhas: string[] = [];
  for (let t = 1; t <= TEMPORADAS; t++) {
    while (s.situacao === 'emAndamento') s = simularDataInteira(s);
    const primeira = Object.values(s.competicoes).find(
      (l) => l.piramide === piramide && l.divisao === 1,
    );
    if (primeira !== undefined) {
      const campeao = tabelaDaLiga(s, primeira)[0]?.clubeId ?? '';
      campeoes.set(campeao, (campeoes.get(campeao) ?? 0) + 1);
    }
    const noVermelho = Object.values(s.clubes).filter(
      (c) => c.financas.semanasNoVermelho >= 12,
    ).length;
    quebrados = Math.max(quebrados, noVermelho);
    somaQuebrados += noVermelho;
    s = iniciarNovaTemporada(s);
    if (t % 20 === 0)
      linhas.push(
        `T${String(t)}: ${forcaPorDivisao(s, piramide, divisoes)
          .map((f) => f.toFixed(1))
          .join(' · ')}`,
      );
  }
  return {
    inicio,
    fim: forcaPorDivisao(s, piramide, divisoes),
    campeoes,
    quebrados,
    somaQuebrados,
    linhas,
  };
};

describe('100 temporadas de cada modo (Fase 9)', () => {
  it('futebol, Modo Mundo (Brasil)', () => {
    const r = futebol({ tipo: 'mundo', pais: 'BR' }, 'BR', 4);
    console.log(
      'Mundo BR · Força por divisão no início:',
      r.inicio.map((f) => f.toFixed(1)).join(' · '),
    );
    for (const l of r.linhas) console.log(l);
    console.log('pior caso de clubes com 12+ semanas no vermelho:', r.quebrados);
    console.log('média por temporada:', (r.somaQuebrados / TEMPORADAS).toFixed(2));
    console.log('campeões diferentes da Série A em 100 anos:', r.campeoes.size);
    r.fim.forEach((f, i) => {
      expect(Math.abs(f - (r.inicio[i] ?? 0))).toBeLessThan(8);
    });
  });

  it('futebol, Modo Clássico de 8 divisões', () => {
    const r = futebol({ tipo: 'classico', divisoes: 8, continental: false }, 'CLASSICO', 8);
    console.log(
      'Clássico · Força por divisão no início:',
      r.inicio.map((f) => f.toFixed(1)).join(' · '),
    );
    for (const l of r.linhas) console.log(l);
    console.log('pior caso de clubes com 12+ semanas no vermelho:', r.quebrados);
    console.log('média por temporada:', (r.somaQuebrados / TEMPORADAS).toFixed(2));
    console.log('campeões diferentes da 1ª divisão em 100 anos:', r.campeoes.size);
    r.fim.forEach((f, i) => {
      expect(Math.abs(f - (r.inicio[i] ?? 0))).toBeLessThan(8);
    });
  });

  it('gridiron, as seis ligas', () => {
    const primeiro = timesDaCarreiraClassica()[0];
    if (primeiro === undefined) throw new Error('sem D3');
    let s: SaveGridiron = novoJogoGridiron({
      nomeTecnico: 'IA',
      timeId: primeiro.id,
      semente: 'cem',
    });
    const forcaDaLiga = (x: SaveGridiron): Record<string, number> =>
      Object.fromEntries(
        x.divisoes.map((d) => [
          `${d.liga}${String(d.divisao)}`,
          media(
            x.times.filter((t) => t.liga === d.liga && t.divisao === d.divisao).map(forcaGridiron),
          ),
        ]),
      );
    const inicio = forcaDaLiga(s);
    const campeoes = new Set<string>();
    let acimaDoTeto = 0;
    let negativos = 0;
    for (let t = 1; t <= TEMPORADAS; t++) {
      for (let i = 0; i < 40 && s.fase === 'temporada'; i++) s = concluirSemana(s);
      const nacional = resumosDaTemporada(s).find((r) => r.liga === 'US1');
      if (nacional?.campeao != null) campeoes.add(nacional.campeao);
      s = virarTemporada(s);
      // Sem convite aceito, o técnico segue (ou fica sem time); a simulação só mede o mundo.
      const teto = s.tetos.US1 ?? Infinity;
      acimaDoTeto = Math.max(
        acimaDoTeto,
        s.times.filter((x) => x.liga === 'US1' && folhaDoTime(x) > teto * 1.001).length,
      );
      negativos = Math.max(negativos, s.times.filter((x) => x.caixa < 0).length);
      if (t % 20 === 0)
        console.log(
          `T${String(t)}:`,
          Object.entries(forcaDaLiga(s))
            .map(([k, v]) => `${k} ${v.toFixed(1)}`)
            .join(' · '),
        );
    }
    console.log(
      'Gridiron início:',
      Object.entries(inicio)
        .map(([k, v]) => `${k} ${v.toFixed(1)}`)
        .join(' · '),
    );
    console.log('campeões diferentes da Liga Nacional em 100 anos:', campeoes.size);
    console.log('pior caso de times da Liga Nacional acima do teto:', acimaDoTeto);
    console.log('pior caso de times com caixa negativo:', negativos);
    const fim = forcaDaLiga(s);
    for (const [k, v] of Object.entries(inicio))
      expect(Math.abs((fim[k] ?? 0) - v)).toBeLessThan(6);
  });
});
