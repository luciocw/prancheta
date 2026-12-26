import { describe, expect, it } from 'vitest';
import { forcaDoTime } from '../../src/engine/futebol/geracao';
import { elencoDe } from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';

/** Todos os clubes com a IA: o humano vira técnico da IA, para medir a economia pura. */
const soIA = (save: SaveFutebol): SaveFutebol => {
  const h = save.tecnicos[ID_HUMANO];
  if (h === undefined) return save;
  return {
    ...save,
    tecnicos: { ...save.tecnicos, [ID_HUMANO]: { ...h, controle: { tipo: 'ia' } } },
  };
};

const DIVISOES = [1, 2, 3, 4] as const;
const media = (xs: readonly number[]): number =>
  xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const mediana = (xs: readonly number[]): number =>
  [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const porDivisao = (s: SaveFutebol, f: (id: string) => number): number[] =>
  DIVISOES.map((d) =>
    media(
      Object.values(s.clubes)
        .filter((c) => c.pais === 'BR' && c.divisao === d)
        .map((c) => f(c.id)),
    ),
  );
const forca =
  (s: SaveFutebol) =>
  (id: string): number => {
    const c = s.clubes[id];
    return c === undefined ? 0 : forcaDoTime(elencoDe(s, c));
  };
const mi = (n: number): string =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1000)}k`;
const pct = (n: number): string => `${n >= 0 ? '+' : ''}${Math.round(n * 100)}%`;

describe('economia em 10 temporadas (Pronto quando da Fase 3)', () => {
  it('nenhuma falência em massa, Força estável e números perto do protótipo', () => {
    const TEMPORADAS = 10;
    let s = soIA(
      novoJogo({
        semente: 2026,
        tecnicos: [{ nome: 'IA', inicio: { tipo: 'sorteio' } }],
        modo: { tipo: 'mundo', pais: 'BR' },
        duracao: 'completa',
      }),
    );
    const inicio = porDivisao(s, forca(s));
    const linhas: string[] = [];
    let maxNoVermelho = 0;
    let maiorCaixa = 0;
    let quemTemCaixa = '';
    const receitas: number[][] = [];
    const resultados: number[][] = [];
    const folhas: number[][] = [];
    for (let t = 1; t <= TEMPORADAS; t++) {
      while (s.situacao === 'emAndamento') s = simularDataInteira(s);
      maxNoVermelho = Math.max(
        maxNoVermelho,
        Object.values(s.clubes).filter((c) => c.financas.semanasNoVermelho >= 12).length,
      );
      const fimDoAno = s;
      s = iniciarNovaTemporada(s);
      // Lido depois das contas finais e dos prêmios, antes dos investimentos da IA.
      const divisaoAntiga = (id: string): number => fimDoAno.clubes[id]?.divisao ?? 0;
      const linha = (f: (id: string) => number, agregador: (xs: number[]) => number): number[] =>
        DIVISOES.map((d) =>
          agregador(
            Object.keys(fimDoAno.clubes)
              .filter((id) => fimDoAno.clubes[id]?.pais === 'BR' && divisaoAntiga(id) === d)
              .map(f),
          ),
        );
      receitas.push(linha((id) => receitaFinal(fimDoAno, s, id), media));
      resultados.push(
        linha((id) => {
          const r = receitaFinal(fimDoAno, s, id);
          const antes = fimDoAno.clubes[id]?.financas.saldoNoInicio ?? 0;
          return (saldoAntesDeInvestir(fimDoAno, s, id) - antes) / Math.max(1, r);
        }, mediana),
      );
      folhas.push(
        linha(
          (id) =>
            (fimDoAno.clubes[id]?.elenco ?? []).reduce(
              (y, j) => y + (fimDoAno.jogadores[j]?.salario ?? 0),
              0,
            ),
          media,
        ),
      );
      for (const id of Object.keys(s.clubes)) {
        const razao =
          (s.clubes[id]?.financas.saldo ?? 0) / Math.max(1, receitaFinal(fimDoAno, s, id));
        if (razao > maiorCaixa) quemTemCaixa = `${id} T${String(t)}`;
        maiorCaixa = Math.max(
          maiorCaixa,
          (s.clubes[id]?.financas.saldo ?? 0) / Math.max(1, receitaFinal(fimDoAno, s, id)),
        );
      }
      linhas.push(
        `T${t}: Força ${porDivisao(s, forca(s))
          .map((x) => x.toFixed(1))
          .join(
            ' / ',
          )} · receita ${receitas.at(-1)?.map(mi).join(' / ')} · resultado ${resultados.at(-1)?.map(pct).join(' / ')}`,
      );
    }
    const fim = porDivisao(s, forca(s));
    const elencos = Object.values(s.clubes).map((c) => c.elenco.length);
    const idades = Object.values(s.clubes).flatMap((c) => elencoDe(s, c).map((j) => j.idade));
    const receitaMedia = DIVISOES.map((_, i) => media(receitas.map((r) => r[i] ?? 0)));
    const folhaSobreReceita = DIVISOES.map(
      (_, i) => (media(folhas.map((f) => f[i] ?? 0)) * 34) / (receitaMedia[i] ?? 1),
    );
    console.log(
      [
        '',
        'Economia, 10 temporadas, todos os clubes com a IA (A / B / C / D):',
        ...linhas,
        `Força dos titulares: início ${inicio.map((x) => x.toFixed(1)).join(' / ')} · fim ${fim.map((x) => x.toFixed(1)).join(' / ')}`,
        `Receita média por temporada ${receitaMedia.map(mi).join(' / ')} · folha sobre a receita ${folhaSobreReceita.map((x) => `${Math.round(x * 100)}%`).join(' / ')}`,
        `Clubes com 12+ semanas no vermelho (pior temporada): ${maxNoVermelho} · maior caixa depois dos investimentos: ${maiorCaixa.toFixed(2)}× a receita (${quemTemCaixa})`,
        `Elenco médio ${media(elencos).toFixed(1)} (${Math.min(...elencos)} a ${Math.max(...elencos)}) · idade média ${media(idades).toFixed(1)}`,
      ].join('\n'),
    );

    expect(maxNoVermelho).toBeLessThanOrEqual(14); // menos de 5% dos 292 clubes
    fim.forEach((f, i) => {
      expect(Math.abs(f - (inicio[i] ?? f))).toBeLessThanOrEqual(2.5);
    });
    for (const r of resultados.slice(2)) for (const x of r) expect(x).toBeGreaterThan(-0.15);
    expect(maiorCaixa).toBeLessThan(1.5);
    expect(media(idades)).toBeGreaterThan(24.5);
    expect(media(idades)).toBeLessThan(27.5);
    expect(Math.min(...elencos)).toBeGreaterThanOrEqual(18);
    expect(Math.max(...elencos)).toBeLessThanOrEqual(30);
  });
});

describe('economia do Modo Clássico (8 divisões, 6 temporadas)', () => {
  it('as divisões de baixo sobrevivem e a Força de cada divisão fica estável', () => {
    let s = soIA(
      novoJogo({
        semente: 77,
        tecnicos: [{ nome: 'IA', inicio: { tipo: 'sorteio' } }],
        modo: { tipo: 'classico', divisoes: 8, continental: false },
        duracao: 'completa',
      }),
    );
    const forcas = (x: SaveFutebol): number[] =>
      [1, 2, 3, 4, 5, 6, 7, 8].map((d) =>
        media(
          Object.values(x.clubes)
            .filter((c) => c.divisao === d)
            .map((c) => forcaDoTime(elencoDe(x, c))),
        ),
      );
    const inicio = forcas(s);
    let maxNoVermelho = 0;
    for (let t = 1; t <= 6; t++) {
      while (s.situacao === 'emAndamento') s = simularDataInteira(s);
      maxNoVermelho = Math.max(
        maxNoVermelho,
        Object.values(s.clubes).filter((c) => c.financas.semanasNoVermelho >= 12).length,
      );
      s = iniciarNovaTemporada(s);
    }
    const fim = forcas(s);
    const elencos = Object.values(s.clubes).map((c) => c.elenco.length);
    console.log(
      [
        '',
        'Modo Clássico, 8 divisões, 6 temporadas:',
        `Força: início ${inicio.map((x) => x.toFixed(1)).join(' / ')}`,
        `       fim    ${fim.map((x) => x.toFixed(1)).join(' / ')}`,
        `Clubes com 12+ semanas no vermelho (pior temporada): ${maxNoVermelho} de 160 · elencos ${Math.min(...elencos)} a ${Math.max(...elencos)}`,
      ].join('\n'),
    );
    expect(maxNoVermelho).toBeLessThanOrEqual(8); // 5% dos 160 clubes
    fim.forEach((f, i) => {
      expect(Math.abs(f - (inicio[i] ?? f))).toBeLessThanOrEqual(3);
    });
    expect(Math.min(...elencos)).toBeGreaterThanOrEqual(18);
  }, 120_000);
});

/** Receita da temporada que acabou: o acumulado mais o que entrou no fechamento (últimas semanas e prêmios). */
/** Linha do extrato do fechamento da temporada (depois dela, a Supercopa pode já ter sido jogada). */
const fechamento = (fim: SaveFutebol, novo: SaveFutebol, id: string) =>
  novo.clubes[id]?.financas.extrato.filter((l) => l.temporada === fim.temporada).at(-1);

const receitaFinal = (fim: SaveFutebol, novo: SaveFutebol, id: string): number => {
  const ultima = fechamento(fim, novo, id);
  const entradas = Object.values(ultima?.lancamentos ?? {})
    .filter((v) => v > 0)
    .reduce((a, b) => a + b, 0);
  return (fim.clubes[id]?.financas.receitaNaTemporada ?? 0) + entradas;
};

/** Saldo no fechamento (contas finais e prêmios), antes de obra, estrutura e do mercado novo. */
const saldoAntesDeInvestir = (fim: SaveFutebol, novo: SaveFutebol, id: string): number =>
  fechamento(fim, novo, id)?.saldo ?? 0;
