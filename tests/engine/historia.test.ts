import { describe, expect, it } from 'vitest';
import { TIMES_FUTEBOL } from '../../src/data/gerado/futebol-times';
import { TIMES_GRIDIRON } from '../../src/data/gerado/gridiron-times';
import {
  historiaVazia,
  LIMITE_DE_RECORDES,
  maioresCampeoes,
  retrospectoVazio,
  somarJogo,
  somarTemporada,
} from '../../src/engine/core/historia';
import { CARREIRA } from '../../src/engine/futebol/carreira/carreira';
import { conquistasDoTecnico } from '../../src/engine/futebol/jogo/conquistas';
import { notaDoDesafio, novoDesafio } from '../../src/engine/futebol/jogo/desafio';
import { ID_HUMANO } from '../../src/engine/futebol/jogo/novo';
import {
  concluirRodada,
  jogarPartida,
  prepararRodada,
  simularDataInteira,
} from '../../src/engine/futebol/jogo/rodada';
import { lerSave } from '../../src/engine/futebol/jogo/save';
import { fimDasLigas, iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import * as futebol from '../../src/engine/futebol/rivais';
import {
  notaDoDesafio as notaDoGridiron,
  novoDesafio as novoGridiron,
} from '../../src/engine/gridiron/jogo/desafio';
import { conquistasDoGridiron } from '../../src/engine/gridiron/jogo/conquistas';
import { saldoDeClassicos } from '../../src/engine/gridiron/jogo/recordes';
import { lerSaveGridiron } from '../../src/engine/gridiron/jogo/save';
import {
  concluirSemana,
  encerrarTemporada,
  pularSemanasSemJogo,
} from '../../src/engine/gridiron/jogo/semana';
import type { SaveGridiron } from '../../src/engine/gridiron/jogo/tipos';
import * as gridiron from '../../src/engine/gridiron/rivais';
import { comNota, lerNotas } from '../../src/state/desafio';
import { semanaDoDesafio } from '../../src/state/semana';
import { sem } from './ajuda';

const copia = (x: unknown): unknown => JSON.parse(JSON.stringify(x));

const existe = <T>(x: T | undefined | null): T => {
  if (x === undefined || x === null) throw new Error('faltou');
  return x;
};

const ateOFim = (inicio: SaveFutebol): SaveFutebol => {
  let s = inicio;
  while (s.situacao === 'emAndamento') s = simularDataInteira(s);
  return s;
};

const ateOFimG = (inicio: SaveGridiron): SaveGridiron => {
  let s = inicio;
  while (s.fase !== 'fim') s = pularSemanasSemJogo(concluirSemana(s));
  return s;
};

const fimFutebol = ateOFim(novoDesafio('2026-S52', 'Ana'));
const fimGridiron = ateOFimG(novoGridiron('2026-S52', 'Ana'));

describe('rivais', () => {
  const casos = [
    { nome: 'futebol', times: TIMES_FUTEBOL.map((t) => ({ ...t, onde: t.pais })), m: futebol },
    { nome: 'gridiron', times: TIMES_GRIDIRON.map((t) => ({ ...t, onde: t.liga })), m: gridiron },
  ];
  it.each(casos)('$nome: todo time tem rival, no mesmo país, e a rivalidade é mútua', (caso) => {
    const onde = new Map<string, string>(caso.times.map((t) => [t.id, t.onde]));
    for (const t of caso.times) {
      const rivais = [...caso.m.rivaisDo(t.id)];
      expect(rivais.length, t.id).toBeGreaterThan(0);
      for (const r of rivais) {
        expect(r).not.toBe(t.id);
        expect(onde.get(r)).toBe(t.onde);
        expect(caso.m.ehClassico(r, t.id)).toBe(true);
      }
    }
  });

  it('clubes da mesma cidade são todos rivais entre si', () => {
    const rio = TIMES_FUTEBOL.filter((t) => t.cidade === 'Rio de Janeiro');
    expect(rio.length).toBeGreaterThan(1);
    for (const t of rio) expect(futebol.rivaisDo(t.id).size).toBe(rio.length - 1);
  });
});

describe('livro de recordes', () => {
  it('soma títulos e guarda só as maiores marcas e goleadas', () => {
    let h = historiaVazia();
    for (let ano = 1; ano <= 8; ano++)
      h = somarTemporada(h, {
        campeoes: [{ competicao: 'liga', clubeId: ano % 3 === 0 ? 'a' : 'b' }],
        marcas: [{ tipo: 'gols', nome: `J${String(ano)}`, clubeId: 'a', ano, valor: 10 + ano }],
        placares: [
          { ano, vencedor: 'a', perdedor: 'b', pro: ano, contra: 0 },
          { ano, vencedor: 'a', perdedor: 'b', pro: 2, contra: 2 },
        ],
      });
    expect(maioresCampeoes(h, 'liga')).toEqual([
      { clubeId: 'b', titulos: 6 },
      { clubeId: 'a', titulos: 2 },
    ]);
    expect(h.marcas.map((m) => m.valor)).toEqual([18, 17, 16, 15, 14]);
    expect(h.goleadas).toHaveLength(LIMITE_DE_RECORDES);
    expect(h.goleadas[0]?.pro).toBe(8);
  });

  it('o retrospecto separa clássicos e guarda a melhor e a pior partida', () => {
    const jogo = { ano: 1, clubeId: 'a', adversarioId: 'b', classico: false };
    let r = somarJogo(retrospectoVazio(), { ...jogo, pro: 4, contra: 0 });
    r = somarJogo(r, { ...jogo, pro: 1, contra: 1, classico: true });
    r = somarJogo(r, { ...jogo, pro: 0, contra: 3, classico: true });
    r = somarJogo(r, { ...jogo, pro: 1, contra: 0 });
    expect(r).toMatchObject({ vitorias: 2, empates: 1, derrotas: 1, classicos: [0, 1, 1] });
    expect(r.melhor).toEqual({ ano: 1, vencedor: 'a', perdedor: 'b', pro: 4, contra: 0 });
    expect(r.pior).toEqual({ ano: 1, vencedor: 'b', perdedor: 'a', pro: 3, contra: 0 });
  });

  it('futebol: a virada registra os campeões, os artilheiros e as goleadas da temporada', () => {
    const s = iniciarNovaTemporada(fimFutebol);
    for (const { liga, tabela } of fimDasLigas(fimFutebol))
      expect(s.historia.titulos[`liga:CLASSICO:${String(liga.divisao)}`]).toEqual({
        [existe(tabela[0]).clubeId]: 1,
      });
    expect(s.historia.marcas).toHaveLength(LIMITE_DE_RECORDES);
    expect(s.historia.marcas.every((m) => m.nome !== '' && m.clubeId !== '')).toBe(true);
    const maior = Math.max(
      ...Object.values(fimFutebol.competicoes).flatMap((l) =>
        l.jogos.map((j) => Math.abs(j.golsMandante - j.golsVisitante)),
      ),
    );
    const g = existe(s.historia.goleadas[0]);
    expect(g.pro - g.contra).toBe(maior);
  });

  it('gridiron: a virada registra as seis ligas e as marcas da liga do técnico', () => {
    const s = encerrarTemporada(fimGridiron);
    expect(Object.keys(s.historia.titulos)).toContain('US1:1');
    expect(s.historia.marcas.some((m) => m.tipo === 'BR:passe' && m.valor > 0)).toBe(true);
    expect(s.historia.marcas.every((m) => m.tipo.startsWith('BR:'))).toBe(true);
    expect(s.historia.goleadas).toHaveLength(LIMITE_DE_RECORDES);
  });
});

describe('clássicos', () => {
  it('vencer o rival rende mais confiança do que vencer outro clube, e perder custa mais', () => {
    let s = novoDesafio('2026-S52', 'Ana');
    let vistos = 0;
    while (s.situacao === 'emAndamento' && vistos < 3) {
      const rodada = existe(prepararRodada(s));
      for (const p of rodada.partidas) {
        if (!futebol.ehClassico(p.mandante, p.visitante)) continue;
        vistos++;
        const antes = existe(s.clubes[p.mandante]).diretoria.confianca;
        const com = (gols: [number, number]): number =>
          existe(
            concluirRodada(
              s,
              rodada.partidas.map((partida) => {
                const r = jogarPartida(partida);
                return { partida, resultado: partida === p ? { ...r, gols } : r };
              }),
            ).clubes[p.mandante],
          ).diretoria.confianca;
        const vitoria = com([2, 0]);
        const empate = com([1, 1]);
        const derrota = com([0, 2]);
        if (antes < 15 || antes > 85) continue;
        // Entre vitória e empate há 2 pontos de diferença; entre empate e derrota, 1.
        expect(vitoria - empate).toBeGreaterThan(CARREIRA.confiancaRival);
        expect(empate - derrota).toBeGreaterThan(CARREIRA.confiancaRival);
      }
      s = simularDataInteira(s);
    }
    expect(vistos).toBeGreaterThan(0);
  });

  it('no gridiron, o saldo de clássicos na temporada fica entre -3 e 3', () => {
    const saldos = fimGridiron.times.map((t) => saldoDeClassicos(fimGridiron, t.id));
    expect(Math.max(...saldos)).toBeGreaterThan(0);
    expect(Math.min(...saldos)).toBeLessThan(0);
    expect(saldos.every((x) => Math.abs(x) <= 3)).toBe(true);
  });
});

describe('desafio da semana', () => {
  it('a semana vira na segunda-feira, em UTC, e segue a ISO na passagem do ano', () => {
    expect(semanaDoDesafio(Date.UTC(2026, 11, 26, 13))).toBe('2026-S52');
    expect(semanaDoDesafio(Date.UTC(2026, 11, 27, 23, 59))).toBe('2026-S52');
    expect(semanaDoDesafio(Date.UTC(2026, 11, 28))).toBe('2026-S53');
    expect(semanaDoDesafio(Date.UTC(2027, 0, 3))).toBe('2026-S53');
    expect(semanaDoDesafio(Date.UTC(2027, 0, 4))).toBe('2027-S01');
    expect(semanaDoDesafio(Date.UTC(2024, 11, 30))).toBe('2025-S01');
  });

  it('dá o mesmo começo e a mesma sorte em dois aparelhos, com qualquer nome de técnico', () => {
    const semNome = (s: SaveFutebol): unknown => ({
      ...s,
      tecnicos: { ...s.tecnicos, [ID_HUMANO]: null },
      noticias: [],
    });
    const a = novoDesafio('2026-S52', 'Ana');
    const b = novoDesafio('2026-S52', 'Bernardo da Silva');
    expect(semNome(a)).toEqual(semNome(b));
    expect(semNome(simularDataInteira(a))).toEqual(semNome(simularDataInteira(b)));
    expect(existe(a.tecnicos[ID_HUMANO]).clubeId).toBe(existe(b.tecnicos[ID_HUMANO]).clubeId);
    expect(novoDesafio('2027-S01', 'Ana').rng).not.toEqual(a.rng);
    const g = novoGridiron('2026-S52', 'Ana');
    const h = novoGridiron('2026-S52', 'Bia');
    expect({ ...g, tecnico: null }).toEqual({ ...h, tecnico: null });
    expect(g.tecnico.timeId).toBe(h.tecnico.timeId);
  });

  it('só tem nota no fim: pontos e bônus no futebol, vitórias e título no gridiron', () => {
    expect(notaDoDesafio(novoDesafio('2026-S52', 'Ana'))).toBeNull();
    expect(notaDoGridiron(novoGridiron('2026-S52', 'Ana'))).toBeNull();
    const t = existe(fimFutebol.tecnicos[ID_HUMANO]);
    if (t.demissoes === 0) {
      const fim = existe(
        fimDasLigas(fimFutebol).find((f) => f.liga.clubes.includes(t.clubeId ?? '')),
      );
      const linha = existe(fim.tabela.find((l) => l.clubeId === t.clubeId));
      expect(existe(notaDoDesafio(fimFutebol)) - linha.pontos).toBeGreaterThanOrEqual(0);
    }
    const demitido = {
      ...fimFutebol,
      tecnicos: { ...fimFutebol.tecnicos, [ID_HUMANO]: { ...t, demissoes: 1 } },
    };
    expect(notaDoDesafio(demitido)).toBe(0);
    expect(existe(notaDoGridiron(fimGridiron)) % 5).toBe(0);
  });

  it('guarda a melhor nota da semana e ignora o que vier estranho do aparelho', () => {
    const nota = { semana: '2026-S52', esporte: 'futebol', nota: 30, clube: 'X' } as const;
    const uma = comNota([], nota);
    expect(comNota(uma, { ...nota, nota: 20 })).toEqual(uma);
    expect(comNota(uma, { ...nota, nota: 40 })).toEqual([{ ...nota, nota: 40 }]);
    expect(comNota(uma, { ...nota, semana: '2027-S01' })).toHaveLength(2);
    expect(lerNotas({ nome: 3, notas: [nota, { semana: 1 }, null] })).toEqual({
      nome: '',
      notas: [nota],
    });
    expect(lerNotas('lixo')).toEqual({ nome: '', notas: [] });
  });
});

describe('conquistas', () => {
  it('começam vazias e contam a carreira inteira', () => {
    expect(conquistasDoTecnico(novoDesafio('2026-S52', 'Ana'), ID_HUMANO)).toEqual([]);
    expect(conquistasDoGridiron(novoGridiron('2026-S52', 'Ana'))).toEqual([]);
    const clubeId = existe(existe(Object.values(fimFutebol.competicoes)[0]).clubes[0]);
    const base = {
      clubeId,
      tecnicoId: ID_HUMANO,
      pontos: 70,
      campeaoDaDivisao: clubeId,
      reputacao: 50,
      artilheiro: null,
      copas: [],
    };
    const s: SaveFutebol = {
      ...fimFutebol,
      historico: [
        { ...base, temporada: 1, divisao: 4, posicao: 1, desfecho: 'acesso' },
        { ...base, temporada: 2, divisao: 3, posicao: 1, desfecho: 'acesso' },
        { ...base, temporada: 3, divisao: 2, posicao: 1, desfecho: 'acesso' },
        { ...base, temporada: 4, divisao: 1, posicao: 1, desfecho: 'campeao' },
      ],
    };
    const tem = conquistasDoTecnico(s, ID_HUMANO);
    expect(tem).toEqual(expect.arrayContaining(['acesso', 'tri', 'daUltimaAoTopo']));
    expect(tem).not.toContain('mundo');
  });

  it('gridiron: da D3 ao título', () => {
    const h = { timeId: 'x', posicao: 1, aproveitamento: 1, liga: 'BR' } as const;
    const s: SaveGridiron = {
      ...fimGridiron,
      tecnico: {
        ...fimGridiron.tecnico,
        historico: [
          { ...h, ano: 1, divisao: 3, titulo: true },
          { ...h, ano: 2, divisao: 1, titulo: true },
        ],
      },
    };
    expect(conquistasDoGridiron(s)).toEqual(
      expect.arrayContaining(['daD3AoTitulo', 'bi', 'invicto']),
    );
  });
});

describe('saves', () => {
  const CAMPOS = ['historia', 'retrospectos', 'desafio'];

  it('futebol: o save atual volta igual, e o da versão 7 abre com os campeões do histórico', () => {
    const s = iniciarNovaTemporada(fimFutebol);
    expect(lerSave(copia(s))).toEqual({ ok: true, valor: s });
    const lido = lerSave(copia({ ...sem(s, CAMPOS), versao: 7 }));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.valor).toMatchObject({ versao: 8, retrospectos: {}, desafio: null });
    const h = s.historico[0];
    if (h !== undefined)
      expect(lido.valor.historia.titulos[`liga:CLASSICO:${String(h.divisao)}`]).toEqual({
        [h.campeaoDaDivisao]: 1,
      });
  });

  it('gridiron: o save atual volta igual, e o da versão 5 abre com os títulos do técnico', () => {
    const s = encerrarTemporada(fimGridiron);
    expect(lerSaveGridiron(copia(s))).toEqual({ ok: true, valor: s });
    const titulo = { ano: 1, liga: 'BR', divisao: 3, timeId: 'time-x' };
    const antigo = {
      ...sem(s, ['historia', 'retrospecto', 'desafio']),
      versao: 5,
      tecnico: { ...s.tecnico, titulos: [titulo] },
    };
    const lido = lerSaveGridiron(copia(antigo));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.valor.historia.titulos).toEqual({ 'BR:3': { 'time-x': 1 } });
    expect(lido.valor).toMatchObject({ versao: 6, retrospecto: retrospectoVazio() });
  });
});
