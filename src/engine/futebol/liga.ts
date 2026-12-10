import { TIMES_FUTEBOL } from '../../data/gerado/futebol-times';
import type { PaisFutebol, TimeFutebolDados } from '../../data/tipos';
import { turnoEReturno } from '../core/calendario';
import { Rng } from '../core/rng';
import { classificar, type LinhaTabela, type ResultadoJogo } from '../core/tabela';
import type { Moral } from '../core/tipos';
import { escalacaoDaIA, sortearEstilo } from './escalacao';
import { forcaDoTime, gerarElenco } from './geracao';
import { simularPartida, type TimeNaPartida } from './partida';
import { simularRapida } from './rapida';
import type { EstiloFutebol, JogadorFutebol } from './tipos';
import { forcaPelaOrdem } from './valores';

/** Faixa de Força média dos titulares por divisão (doc 02, seção 2; doc 03, seção 1). */
export const FAIXAS_FORCA: Readonly<Record<PaisFutebol, readonly (readonly [number, number])[]>> = {
  BR: [
    [68, 86],
    [58, 68],
    [50, 59],
    [42, 51],
  ],
  EN: [
    [68, 86],
    [56, 68],
  ],
  ES: [
    [68, 86],
    [56, 68],
  ],
  IT: [
    [68, 86],
    [56, 68],
  ],
  DE: [
    [68, 86],
    [56, 68],
  ],
  PT: [
    [60, 82],
    [50, 60],
  ],
  AR: [
    [62, 82],
    [52, 62],
  ],
  UY: [[54, 72]],
  CL: [[54, 72]],
  CO: [[54, 72]],
};

export type ClubeDeLiga = {
  id: string;
  dados: TimeFutebolDados;
  elenco: JogadorFutebol[];
  estilo: EstiloFutebol;
  moral: Moral;
};

export type Liga = { pais: PaisFutebol; divisoes: string[][]; clubes: Map<string, ClubeDeLiga> };

/** Cria as divisões de um país com elencos gerados na Força de cada posição da tabela. */
export const criarLiga = (rng: Rng, pais: PaisFutebol, temporada: number): Liga => {
  const faixas = FAIXAS_FORCA[pais];
  const clubes = new Map<string, ClubeDeLiga>();
  const divisoes: string[][] = faixas.map(() => []);
  let contador = 0;
  const novoId = (): string => `${pais.toLowerCase()}j${++contador}`;
  for (const dados of TIMES_FUTEBOL.filter((t) => t.pais === pais)) {
    const faixa = faixas[dados.divisao - 1];
    const lista = divisoes[dados.divisao - 1];
    if (faixa === undefined || lista === undefined) continue;
    const n = TIMES_FUTEBOL.filter((t) => t.pais === pais && t.divisao === dados.divisao).length;
    const forcaAlvo = forcaPelaOrdem(dados.ordem - 1, n, faixa[0], faixa[1]);
    const elenco = gerarElenco({ rng, pais, forcaAlvo, temporada, novoId });
    clubes.set(dados.id, {
      id: dados.id,
      dados,
      elenco,
      estilo: sortearEstilo(rng),
      moral: 'normal',
    });
    lista.push(dados.id);
  }
  return { pais, divisoes, clubes };
};

export const timeNaPartida = (
  rng: Rng,
  clube: ClubeDeLiga,
  adversario: ClubeDeLiga,
  emCasa: boolean,
): TimeNaPartida => ({
  clubeId: clube.id,
  jogadores: new Map(clube.elenco.map((j) => [j.id, j])),
  escalacao: escalacaoDaIA(
    rng,
    clube.elenco,
    clube.estilo,
    forcaDoTime(clube.elenco),
    forcaDoTime(adversario.elenco),
    emCasa,
  ),
  moral: clube.moral,
  bonus: 1,
  ia: true,
});

export type TemporadaDivisao = { resultados: ResultadoJogo[]; tabela: LinhaTabela[] };

/** Joga todas as rodadas de uma divisão, em turno e returno, só com técnicos da IA. */
export const simularDivisao = (
  rng: Rng,
  liga: Liga,
  ids: readonly string[],
  modo: 'completa' | 'rapida' = 'completa',
): TemporadaDivisao => {
  const rodadas = turnoEReturno(rng.embaralhar(ids));
  const resultados: ResultadoJogo[] = [];
  for (const rodada of rodadas) {
    for (const jogo of rodada) {
      const m = liga.clubes.get(jogo.mandante);
      const v = liga.clubes.get(jogo.visitante);
      if (m === undefined || v === undefined) continue;
      const times = [timeNaPartida(rng, m, v, true), timeNaPartida(rng, v, m, false)] as const;
      const r =
        modo === 'completa'
          ? simularPartida(times, { mando: true, mataMata: false }, rng)
          : simularRapida(times, { mando: true, mataMata: false }, rng);
      resultados.push({
        mandante: m.id,
        visitante: v.id,
        golsMandante: r.gols[0],
        golsVisitante: r.gols[1],
      });
    }
  }
  return { resultados, tabela: classificar(ids, resultados, rng.inteiro(0, 1e9)) };
};

/**
 * Acesso e rebaixamento entre divisões vizinhas: os `vagas` primeiros sobem e os `vagas`
 * últimos caem. Na última divisão ninguém cai.
 */
export const aplicarAcessos = (
  tabelas: readonly (readonly LinhaTabela[])[],
  vagas: number,
): string[][] => {
  const novas = tabelas.map((t) => t.map((l) => l.clubeId));
  for (let d = 0; d < tabelas.length - 1; d++) {
    const cima = novas[d];
    const baixo = novas[d + 1];
    const tabCima = tabelas[d];
    const tabBaixo = tabelas[d + 1];
    if (
      cima === undefined ||
      baixo === undefined ||
      tabCima === undefined ||
      tabBaixo === undefined
    )
      continue;
    const caem = tabCima.slice(-vagas).map((l) => l.clubeId);
    const sobem = tabBaixo.slice(0, vagas).map((l) => l.clubeId);
    novas[d] = [...cima.filter((id) => !caem.includes(id)), ...sobem];
    novas[d + 1] = [...caem, ...baixo.filter((id) => !sobem.includes(id))];
  }
  return novas;
};

export type ResumoTemporada = { tabelas: LinhaTabela[][]; divisoesSeguintes: string[][] };

/** Uma temporada inteira de todas as divisões de uma liga, com acesso e rebaixamento. */
export const simularTemporadaDaLiga = (
  rng: Rng,
  liga: Liga,
  modo: 'completa' | 'rapida' = 'completa',
): ResumoTemporada => {
  const tabelas = liga.divisoes.map(
    (ids, i) => simularDivisao(rng.derivar(`div${i}`), liga, ids, modo).tabela,
  );
  return { tabelas, divisoesSeguintes: aplicarAcessos(tabelas, 3) };
};
