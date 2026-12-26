import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/engine/core/rng';
import {
  ateOMartelo,
  baterMartelo,
  DISPUTA_NOVA,
  lotesDaRodada,
} from '../../src/engine/futebol/economia/leilao';
import { forcaDoTime } from '../../src/engine/futebol/geracao';
import { elencoDe } from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { ModoFutebol, SaveFutebol } from '../../src/engine/futebol/jogo/tipos';

/** Mais temporadas ou sem leilão, para comparar: LEILAO=0 TEMPORADAS=20 npm run calibrar. */
const COM_LEILAO = process.env.LEILAO !== '0';
const TEMPORADAS = Number(process.env.TEMPORADAS ?? 6);

const media = (xs: readonly number[]): number =>
  xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

/** O caso mais pesado: um leilão por data em cada divisão do país, só entre clubes da IA. */
const leilaoEmTodas = (
  save: SaveFutebol,
  pais: string | null,
  divisoes: number,
): { save: SaveFutebol; vendas: number; precos: number[] } => {
  let s = save;
  const precos: number[] = [];
  for (let d = 1; d <= divisoes; d++) {
    const dono = Object.values(s.clubes).find(
      (c) => (pais === null || c.pais === pais) && c.divisao === d,
    );
    if (dono === undefined) continue;
    lotesDaRodada(s, dono).forEach((_, i) => {
      const lote = lotesDaRodada(s, dono)[i];
      if (lote === undefined) return;
      const rng = new Rng(s.rng).derivar(`cal:${s.temporada}:${s.dataAtual}:${d}:${String(i)}`);
      const fim = ateOMartelo(lote, DISPUTA_NOVA, rng);
      if (fim.lider !== null) precos.push(fim.lance / lote.pedido);
      s = baterMartelo(s, dono.tecnicoId, lote, fim).save;
    });
  }
  return { save: { ...s, leiloes: {} }, vendas: precos.length, precos };
};

const medir = (modo: ModoFutebol, divisoes: number, semente: number) => {
  let s = novoJogo({
    semente,
    tecnicos: [{ nome: 'IA', inicio: { tipo: 'sorteio' } }],
    modo,
    duracao: 'completa',
  });
  const h = s.tecnicos[ID_HUMANO];
  if (h !== undefined)
    s = { ...s, tecnicos: { ...s.tecnicos, [ID_HUMANO]: { ...h, controle: { tipo: 'ia' } } } };
  const pais = modo.tipo === 'mundo' ? modo.pais : null;
  const forcas = (): number[] =>
    Array.from({ length: divisoes }, (_, i) =>
      media(
        Object.values(s.clubes)
          .filter((c) => (pais === null || c.pais === pais) && c.divisao === i + 1)
          .map((c) => forcaDoTime(elencoDe(s, c))),
      ),
    );
  const inicio = forcas();
  const precos: number[] = [];
  const lista: number[] = [];
  let noVermelho = 0;
  let caixa = 0;
  let trocas = 0;
  for (let t = 1; t <= TEMPORADAS; t++) {
    while (s.situacao === 'emAndamento') {
      const donos = new Map(
        Object.values(s.clubes).flatMap((c) => c.elenco.map((id): [string, string] => [id, c.id])),
      );
      s = simularDataInteira(s);
      // Compras pela lista normal: quem chegou a um clube nesta data.
      for (const c of Object.values(s.clubes))
        for (const id of c.elenco) if (donos.get(id) !== c.id) trocas += 1;
      lista.push(s.mercado.length);
      if (COM_LEILAO && s.situacao === 'emAndamento') {
        const r = leilaoEmTodas(s, pais, divisoes);
        s = r.save;
        precos.push(...r.precos);
      }
    }
    const clubes = Object.values(s.clubes);
    noVermelho = Math.max(
      noVermelho,
      clubes.filter((c) => c.financas.semanasNoVermelho >= 12).length,
    );
    s = iniciarNovaTemporada(s);
    // As contas da temporada estão no save anterior; a receita de cada clube, também.
    for (const c of clubes)
      caixa = Math.max(
        caixa,
        (s.clubes[c.id]?.financas.saldo ?? 0) / Math.max(1, c.financas.receitaNaTemporada),
      );
  }
  const fim = forcas();
  const elencos = Object.values(s.clubes).map((c) => c.elenco.length);
  const n = (xs: readonly number[]): string => xs.map((x) => x.toFixed(1)).join(' / ');
  console.log(
    [
      '',
      `${COM_LEILAO ? 'Com' : 'Sem'} leilão em todas as divisões, ${modo.tipo}, ${String(TEMPORADAS)} temporadas:`,
      `Força ${n(inicio)} → ${n(fim)}`,
      `Clubes com 12+ semanas no vermelho: ${String(noVermelho)} de ${String(elencos.length)} · maior caixa ${caixa.toFixed(2)}× · elencos de ${String(Math.min(...elencos))} a ${String(Math.max(...elencos))}`,
      `Leilão: ${(precos.length / TEMPORADAS / divisoes).toFixed(1)} vendas por divisão e temporada, a ${media(precos).toFixed(2)}× o pedido · lista: ${media(lista).toFixed(0)} nomes, ${(trocas / TEMPORADAS).toFixed(0)} compras por temporada`,
    ].join('\n'),
  );
  return { inicio, fim, noVermelho, caixa, elencos, trocas, vendas: precos.length };
};

describe('leilão em todas as divisões (Pronto quando da Fase 10)', () => {
  it.each([
    { modo: { tipo: 'mundo', pais: 'BR' } as const, divisoes: 4, sementes: [2026, 1, 2] },
    {
      modo: { tipo: 'classico', divisoes: 8, continental: false } as const,
      divisoes: 8,
      sementes: [77],
    },
  ])('$modo.tipo: as metas de economia continuam passando', ({ modo, divisoes, sementes }) => {
    const rs = sementes.map((semente) => medir(modo, divisoes, semente));
    // A Força de uma divisão balança até 3 pontos de uma sorte para outra: a meta vale na média.
    for (let i = 0; i < divisoes; i++)
      expect(
        Math.abs(media(rs.map((r) => (r.fim[i] ?? 0) - (r.inicio[i] ?? 0)))),
      ).toBeLessThanOrEqual(2.5);
    for (const r of rs) {
      expect(r.noVermelho).toBeLessThan(r.elencos.length * 0.05);
      expect(r.caixa).toBeLessThan(1.5);
      expect(Math.min(...r.elencos)).toBeGreaterThanOrEqual(18);
      expect(Math.max(...r.elencos)).toBeLessThanOrEqual(30);
      expect(r.trocas).toBeGreaterThan(0);
    }
  });
});
