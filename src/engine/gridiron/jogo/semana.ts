import { somarJogo } from '../../core/historia';
import { ehClassico } from '../rivais';
import { historiaDaTemporada, saldoDeClassicos } from './recordes';
import { Rng } from '../../core/rng';
import type { ResultadoGridiron } from '../classificacao';
import {
  assumirClube,
  fecharTemporadaGridiron,
  preencherVagas,
  type MundoGridiron,
} from '../entressafra';
import { definicaoDe, type DefinicaoDivisao } from '../ligas';
import { autoriasDoJogo, somarCreditos, type Autoria } from '../numeros';
import type { EventoGridiron } from '../partida';
import { proximaFase, type Confronto } from '../playoffs';
import {
  classificarDivisao,
  gruposDaDivisao,
  jogadorDePartidas,
  lesionarTitulares,
  passarSemana,
  posicoesNacional,
  resumirDivisao,
  sementesDaDivisao,
  type ResumoDivisao,
} from '../temporada';
import type { PlanoDeJogo, Prorrogacao, TimeGridiron } from '../tipos';
import { abrirMercado, passarSemanaDoMercado } from './mercado';
import { semanaDeCaixa } from './caixa';
import { divisaoDoTime, meuTime, minhaDivisao } from './clube';
import { premiosDaDivisao, registrarCarreiras } from './premios';
import type { EstadoDivisao, SaveGridiron } from './tipos';

export type JogoDaSemana = {
  casa: string;
  fora: string;
  neutro: boolean;
  prorrogacao: Prorrogacao;
  /** Jogo de mata-mata (null na temporada regular). */
  confronto: Confronto | null;
};

export { divisaoDoTime, meuTime, minhaDivisao } from './clube';

const copiar = (save: SaveGridiron): SaveGridiron => structuredClone(save);

export const definicaoDoEstado = (d: Pick<EstadoDivisao, 'liga' | 'divisao'>): DefinicaoDivisao =>
  definicaoDe(d.liga, d.divisao);

/** Cabeças de chave da divisão (calculados quando acaba a temporada regular). */
export const sementesDe = (save: SaveGridiron, d: EstadoDivisao): string[][] => {
  if (d.sementes !== null) return d.sementes;
  const def = definicaoDoEstado(d);
  const grupos = gruposDaDivisao(save.times, def);
  const tabelas = classificarDivisao(def, grupos, d.resultados, save.ano);
  return sementesDaDivisao(def, grupos, tabelas, d.resultados, save.ano).map((g) => [...g]);
};

/** Jogos da divisão na semana atual; null quando a divisão já acabou. */
export const jogosDaSemana = (save: SaveGridiron, d: EstadoDivisao): JogoDaSemana[] | null => {
  if (d.fim) return null;
  const def = definicaoDoEstado(d);
  const rodada = d.semanas[save.semana];
  if (rodada !== undefined) {
    return rodada.map((j) => ({
      casa: j.mandante,
      fora: j.visitante,
      neutro: false,
      prorrogacao: def.prorrogacao,
      confronto: null,
    }));
  }
  if (save.semana < d.semanas.length) return [];
  const confrontos = proximaFase(def.formato, sementesDe(save, d), d.fases);
  if (confrontos === null) return null;
  return confrontos.map((c) => ({
    casa: c.casa,
    fora: c.fora,
    neutro: c.neutro,
    prorrogacao: 'ateVencer',
    confronto: c,
  }));
};

/** Os jogos da divisão do técnico nesta semana (os que a rodada ao vivo mostra). */
export const jogosDaMinhaDivisao = (save: SaveGridiron): JogoDaSemana[] => {
  const d = minhaDivisao(save);
  return d === undefined ? [] : (jogosDaSemana(save, d) ?? []);
};

export const meuJogo = (save: SaveGridiron): JogoDaSemana | null => {
  const id = save.tecnico.timeId;
  return jogosDaMinhaDivisao(save).find((j) => j.casa === id || j.fora === id) ?? null;
};

/** Jogo que a rodada ao vivo já jogou, com as campanhas (delas saem os números dos jogadores). */
export type JogoPronto = ResultadoGridiron & { eventos: readonly EventoGridiron[] };

/** Quem fez o quê em cada campanha do jogo: igual na rodada ao vivo e no fechamento da semana. */
export const autoriasDaPartida = (
  save: SaveGridiron,
  casa: TimeGridiron,
  fora: TimeGridiron,
  eventos: readonly EventoGridiron[],
): Autoria[] =>
  autoriasDoJogo(rngDaRodada(save).derivar(`numeros-${casa.id}`), casa, fora, eventos);

/** Sorteios da rodada ao vivo: derivados do estado do save, sem consumi-lo. */
export const rngDaRodada = (save: SaveGridiron): Rng =>
  new Rng(save.rng).derivar(`ao-vivo-${String(save.ano)}-${String(save.semana)}`);

/**
 * Fecha a semana: os jogos que a rodada ao vivo já jogou (`jogados`) entram como vieram; os
 * outros são simulados com o plano do técnico no time dele. Depois, lesões e o mata-mata.
 */
export const concluirSemana = (
  atual: SaveGridiron,
  jogados: readonly JogoPronto[] = [],
): SaveGridiron => {
  if (atual.fase !== 'temporada') return atual;
  const save = copiar(atual);
  const semana = semanaDeCaixa(atual);
  if (semana !== null) save.extrato.push(semana);
  const rng = new Rng(save.rng);
  const porId = new Map(save.times.map((t) => [t.id, t]));
  const planoFixo =
    save.tecnico.timeId === null ? undefined : { timeId: save.tecnico.timeId, plano: save.plano };
  for (const d of save.divisoes) {
    const jogos = jogosDaSemana(save, d);
    if (jogos === null) {
      d.fim = true;
      continue;
    }
    const regular = save.semana < d.semanas.length;
    if (!regular && d.sementes === null) d.sementes = sementesDe(save, d);
    // Como nos prêmios de verdade, só a temporada regular conta.
    const contar = (casa: TimeGridiron, fora: TimeGridiron, e: readonly EventoGridiron[]): void => {
      if (regular) somarCreditos(save.numeros, autoriasDaPartida(atual, casa, fora, e));
    };
    const jogar = jogadorDePartidas(rng, porId, d.semanas.length, planoFixo, contar);
    const resultados = jogos.map((j) => {
      const pronto = jogados.find((r) => r.mandante === j.casa && r.visitante === j.fora);
      if (pronto === undefined) return jogar(j.casa, j.fora, j.neutro, j.prorrogacao);
      const { eventos, ...resultado } = pronto;
      const [casa, fora] = [porId.get(j.casa), porId.get(j.fora)];
      if (casa !== undefined && fora !== undefined) {
        contar(casa, fora, eventos);
        lesionarTitulares(rng, casa, d.semanas.length);
        lesionarTitulares(rng, fora, d.semanas.length);
      }
      return resultado;
    });
    const meuResultado = resultados.find(
      (r) => r.mandante === save.tecnico.timeId || r.visitante === save.tecnico.timeId,
    );
    if (meuResultado !== undefined) {
      const { mandante, visitante, pontosMandante, pontosVisitante } = meuResultado;
      const emCasa = mandante === save.tecnico.timeId;
      save.retrospecto = somarJogo(save.retrospecto, {
        ano: save.ano,
        clubeId: emCasa ? mandante : visitante,
        adversarioId: emCasa ? visitante : mandante,
        pro: emCasa ? pontosMandante : pontosVisitante,
        contra: emCasa ? pontosVisitante : pontosMandante,
        classico: ehClassico(mandante, visitante),
      });
    }
    if (regular) {
      d.resultados.push(...resultados);
    } else {
      const confrontos = jogos.flatMap((j) => (j.confronto === null ? [] : [j.confronto]));
      const vencedores = resultados.map((r) =>
        r.pontosMandante > r.pontosVisitante ? r.mandante : r.visitante,
      );
      d.fases.push({ confrontos, vencedores });
      if (proximaFase(definicaoDoEstado(d).formato, d.sementes ?? [], d.fases) === null)
        d.fim = true;
    }
    if (
      regular &&
      save.semana + 1 >= d.semanas.length &&
      proximaFase(definicaoDoEstado(d).formato, sementesDe(save, d), []) === null
    ) {
      d.sementes = sementesDe(save, d);
      d.fim = true;
    }
    passarSemana(save.times.filter((t) => t.liga === d.liga && t.divisao === d.divisao));
  }
  save.semana++;
  save.rng = rng.estado();
  passarSemanaDoMercado(save);
  if (save.divisoes.every((d) => d.fim)) {
    save.fase = 'fim';
    for (const t of save.times) for (const j of t.elenco) j.lesao = 0;
  }
  return save;
};

/** O técnico não joga nesta semana (folga, eliminado ou divisão encerrada). */
export const semJogoNaSemana = (save: SaveGridiron): boolean => meuJogo(save) === null;

/** Simula as semanas seguidas em que o técnico não joga, até o próximo jogo dele ou o fim da temporada. */
export const pularSemanasSemJogo = (atual: SaveGridiron): SaveGridiron => {
  let save = atual;
  for (let i = 0; i < 40 && save.fase === 'temporada' && semJogoNaSemana(save); i++)
    save = concluirSemana(save);
  return save;
};

export const definirPlano = (save: SaveGridiron, plano: PlanoDeJogo): SaveGridiron => ({
  ...save,
  plano,
});

/** Resumo de cada divisão da temporada que acabou. */
export const resumosDaTemporada = (save: SaveGridiron): ResumoDivisao[] =>
  save.divisoes.map((d) => {
    const def = definicaoDoEstado(d);
    return resumirDivisao(def, gruposDaDivisao(save.times, def), d.resultados, d.fases, save.ano);
  });

/**
 * Encerra a temporada: finanças, acessos, renovações, história do técnico, demissão e convites.
 * Falta escolher os calouros (`escolhas.ts`). Só vale quando todas as divisões acabaram.
 */
export const encerrarTemporada = (atual: SaveGridiron): SaveGridiron => {
  if (atual.fase !== 'fim') return atual;
  const save = copiar(atual);
  const rng = new Rng(save.rng);
  const resumos = resumosDaTemporada(save);
  const tecnico = save.tecnico;
  const meu = meuTime(save);
  if (meu !== undefined) {
    const r = resumos.find((x) => x.liga === meu.liga && x.divisao === meu.divisao);
    const linhas = r?.grupos.flatMap((g) => g.classificacao) ?? [];
    const grupo = r?.grupos.find((g) => g.classificacao.some((l) => l.timeId === meu.id));
    const linha = linhas.find((l) => l.timeId === meu.id);
    const titulo = r?.campeao === meu.id;
    tecnico.historico.push({
      ano: save.ano,
      timeId: meu.id,
      liga: meu.liga,
      divisao: meu.divisao,
      posicao: (grupo?.classificacao.findIndex((l) => l.timeId === meu.id) ?? 0) + 1,
      aproveitamento:
        linha === undefined || linha.jogos === 0
          ? 0
          : (linha.vitorias + linha.empates / 2) / linha.jogos,
      titulo,
    });
    if (titulo)
      tecnico.titulos.push({ ano: save.ano, timeId: meu.id, liga: meu.liga, divisao: meu.divisao });
  }
  const campeoes = resumos.flatMap((r) => (r.campeao === null ? [] : [r.campeao]));
  const divisao = meu === undefined ? undefined : divisaoDoTime(save, meu);
  const premios = divisao === undefined ? null : premiosDaDivisao(save, divisao);
  if (premios !== null) save.premios.push(premios);
  registrarCarreiras(save, premios, new Set(campeoes));
  save.historia = historiaDaTemporada(save, resumos, meu?.liga ?? null);
  const classicos = meu === undefined ? 0 : saldoDeClassicos(save, meu.id);
  save.numeros = {};
  const antes = meu === undefined ? [] : [...meu.elenco];
  if (meu !== undefined) {
    // Os salários de quem foi dispensado também são pagos. A escalação à mão vale por uma temporada.
    meu.caixa -= save.multas;
    for (const j of meu.elenco) j.escalacao = 'auto';
  }
  const mundo: MundoGridiron = {
    ano: save.ano,
    times: save.times,
    tetos: save.tetos,
    estruturas: save.estruturas,
  };
  const { relatorio, vagas, ordem, livres } = fecharTemporadaGridiron(
    rng,
    mundo,
    resumos,
    tecnico.timeId,
  );
  if (meu !== undefined) {
    // Clássico pesa na reputação: um ponto por vitória ou derrota de saldo, até 3.
    meu.reputacao = Math.max(1, Math.min(99, meu.reputacao + classicos));
    tecnico.reputacao = meu.reputacao;
    tecnico.ruins = meu.ruins;
  }
  const anterior = tecnico.timeId;
  if (relatorio.demitido) tecnico.timeId = null;
  tecnico.convites = preencherVagas(rng, mundo, vagas, campeoes, tecnico, anterior);
  save.ano = mundo.ano;
  save.semana = 0;
  save.fase = 'escolhas';
  save.posicoesNacional = Object.fromEntries(posicoesNacional(resumos));
  save.relatorio = relatorio;
  save.entressafra = { clube: anterior, antes, ordem, livres, escolha: null };
  save.livres = [];
  save.multas = 0;
  save.extrato = [];
  save.rng = rng.estado();
  return save;
};

/** Aceita um convite: o técnico assume o clube (e recomeça perto de 45 se mudou de liga). */
export const aceitarConvite = (atual: SaveGridiron, timeId: string): SaveGridiron => {
  if (!atual.tecnico.convites.some((c) => c.timeId === timeId)) return atual;
  const save = copiar(atual);
  const rng = new Rng(save.rng);
  assumirClube(rng, { ano: save.ano, times: save.times, tetos: save.tetos }, save.tecnico, timeId);
  save.rng = rng.estado();
  save.extrato = [];
  // Nas escolhas, o mercado só abre depois dos calouros.
  if (save.fase === 'temporada') abrirMercado(save);
  return save;
};

/** Recusa os convites (só quem tem clube pode recusar todos). */
export const recusarConvites = (save: SaveGridiron): SaveGridiron =>
  save.tecnico.timeId === null ? save : { ...save, tecnico: { ...save.tecnico, convites: [] } };
