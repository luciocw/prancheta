import { Rng } from '../../core/rng';
import type { Moral } from '../../core/tipos';
import { tabelaDaLiga, ultimosResultados } from '../jogo/consultas';
import type { CategoriaDoCaixa, ClubeFutebol, FinancasClube, SaveFutebol } from '../jogo/tipos';
import {
  interesseDoPublico,
  lancar,
  patrocinioSemanal,
  receitaSemanalEstimada,
  registrarNoExtrato,
  somarLancamentos,
} from './financas';
import { nivelDoClube } from '../mundo/piramide';
import { ECONOMIA, ingressoSugerido, tvPorJogo } from './parametros';

type Lancamentos = Partial<Record<CategoriaDoCaixa, number>>;

export const folhaDoClube = (save: SaveFutebol, clube: ClubeFutebol): number =>
  clube.elenco.reduce((soma, id) => soma + (save.jogadores[id]?.salario ?? 0), 0);

/** Posição na tabela como fração: 1 é o líder, 0 o lanterna. */
const fracaoDaPosicao = (save: SaveFutebol, clubeId: string): number => {
  const liga = Object.values(save.competicoes).find((c) => c.clubes.includes(clubeId));
  if (liga === undefined) return 0.5;
  const tabela = tabelaDaLiga(save, liga);
  const i = tabela.findIndex((l) => l.clubeId === clubeId);
  return tabela.length <= 1 || i < 0 ? 0.5 : 1 - i / (tabela.length - 1);
};

export type Bilheteria = { publico: number; renda: number; tv: number };

/** Público e renda de um jogo em casa. A mesma data e o mesmo jogo dão sempre o mesmo público. */
export const bilheteriaDoJogo = (
  save: SaveFutebol,
  mandanteId: string,
  visitanteId: string,
): Bilheteria => {
  const mandante = save.clubes[mandanteId];
  if (mandante === undefined) return { publico: 0, renda: 0, tv: 0 };
  const rng = new Rng(save.rng).derivar(
    `publico:${save.temporada}:${save.dataAtual}:${mandanteId}`,
  );
  const f = mandante.financas;
  const interesse = interesseDoPublico(
    fracaoDaPosicao(save, mandanteId),
    fracaoDaPosicao(save, visitanteId),
    rng.proximo() * 0.15 - 0.05,
    f.ingresso,
    ingressoSugerido(nivelDoClube(save, mandante)),
  );
  const publico = Math.round(f.capacidade * interesse);
  return {
    publico,
    renda: Math.round(publico * f.ingresso),
    tv: tvPorJogo(nivelDoClube(save, mandante)),
  };
};

/** Contas de uma semana: patrocínio, salários, manutenção, custos operacionais e juros. */
export const contasDaSemana = (
  save: SaveFutebol,
  clube: ClubeFutebol,
  f: FinancasClube,
): Lancamentos => ({
  patrocinio: Math.round(patrocinioSemanal(clube.prestigio)),
  salarios: -Math.round(folhaDoClube(save, clube)),
  manutencao: -Math.round(f.capacidade * ECONOMIA.manutencao),
  operacional: -Math.round(
    ECONOMIA.operacional *
      receitaSemanalEstimada(clube.prestigio, f.capacidade, nivelDoClube(save, clube)),
  ),
  juros: -Math.round(ECONOMIA.juros * (f.divida + Math.max(0, -f.saldo))),
});

/** Uma semana de obra: ao fim do prazo, os lugares novos entram no estádio. */
const andarObra = (f: FinancasClube): FinancasClube => {
  if (f.obra === null) return f;
  const semanas = f.obra.semanas - 1;
  return semanas <= 0
    ? { ...f, capacidade: f.capacidade + f.obra.lugares, obra: null }
    : { ...f, obra: { ...f.obra, semanas } };
};

/**
 * Fecha as contas de todos os clubes até a semana dada, somando a renda dos jogos da data.
 * Cada clube ganha uma linha no extrato.
 */
export const fecharSemanas = (
  save: SaveFutebol,
  ate: number,
  jogos: ReadonlyMap<string, Lancamentos>,
): SaveFutebol => {
  const semanas = Math.max(0, ate - save.semanaPaga);
  const clubes: Record<string, ClubeFutebol> = {};
  for (const [id, clube] of Object.entries(save.clubes)) {
    let f = clube.financas;
    const renda = jogos.get(id) ?? {};
    f = lancar(f, renda);
    let total: Lancamentos = somarLancamentos(f.pendentes, renda);
    f = { ...f, pendentes: {} };
    for (let s = 0; s < semanas; s++) {
      const contas = contasDaSemana(save, clube, f);
      f = andarObra(lancar(f, contas));
      total = somarLancamentos(total, contas);
    }
    const semanasNoVermelho = f.saldo < 0 ? f.semanasNoVermelho + semanas : 0;
    f = registrarNoExtrato(
      { ...f, semanasNoVermelho },
      { temporada: save.temporada, semana: ate, lancamentos: total },
    );
    clubes[id] = { ...clube, financas: f };
  }
  return { ...save, clubes, semanaPaga: Math.max(save.semanaPaga, ate) };
};

/** Moral do time: duas vitórias nas três últimas sobe; duas derrotas ou salário atrasado derruba. */
export const moralDoClube = (save: SaveFutebol, clube: ClubeFutebol): Moral => {
  if (clube.financas.semanasNoVermelho >= 2) return 'baixa';
  const ultimos = ultimosResultados(save, clube.id, 3);
  if (ultimos.filter((r) => r === 'V').length >= 2) return 'alta';
  if (ultimos.filter((r) => r === 'D').length >= 2) return 'baixa';
  return 'normal';
};
