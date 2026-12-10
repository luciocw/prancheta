import {
  bonusDoTecnico,
  carreiraDepoisDaData,
  ordemDaData,
  type PontosDaData,
} from '../carreira/carreira';
import { Rng, type EstadoRng } from '../../core/rng';
import { escalacaoDaIA, melhorEscalacao } from '../escalacao';
import { forcaDoTime } from '../geracao';
import {
  relogioDe,
  simularPartida,
  type Lado,
  type Mudanca,
  type ResultadoPartida,
  type TimeNaPartida,
} from '../partida';
import type { Escalacao, JogadorFutebol } from '../tipos';
import { bilheteriaDoJogo, fecharSemanas, moralDoClube } from '../economia/semana';
import { depoisDaSemana } from '../economia/mercado';
import { elencoDe } from './consultas';
import { efeitosDaPartida, passarSemana } from './jogadores';
import type {
  CategoriaDoCaixa,
  ClubeFutebol,
  DataDoCalendario,
  JogoDisputado,
  Marcador,
  SaveFutebol,
} from './tipos';

export type PartidaPreparada = {
  competicaoId: string;
  rodada: number;
  mandante: string;
  visitante: string;
  /** Lado do técnico humano neste jogo, se houver. */
  humano: Lado | null;
  times: readonly [TimeNaPartida, TimeNaPartida];
  semente: EstadoRng;
};

export type RodadaPreparada = { data: DataDoCalendario; partidas: PartidaPreparada[] };

const ehHumano = (save: SaveFutebol, clube: ClubeFutebol): boolean =>
  save.tecnicos[clube.tecnicoId]?.controle.tipo === 'humano';

/** A escalação do humano só vale com jogadores do elenco e disponíveis. */
export const escalacaoValida = (save: SaveFutebol, clube: ClubeFutebol, e: Escalacao): boolean => {
  const elenco = new Set(clube.elenco);
  const ids = [...e.titulares.map((t) => t.jogadorId), ...e.banco];
  return (
    e.titulares.length === 11 &&
    new Set(ids).size === ids.length &&
    ids.every((id) => elenco.has(id)) &&
    e.titulares.every((t) => save.jogadores[t.jogadorId]?.situacao.tipo === 'disponivel')
  );
};

/** Lesionado ou suspenso no banco não bloqueia o jogo: só fica de fora desta partida. */
const semIndisponiveisNoBanco = (save: SaveFutebol, e: Escalacao): Escalacao => ({
  ...e,
  banco: e.banco.filter((id) => save.jogadores[id]?.situacao.tipo === 'disponivel'),
});

const montarTime = (
  rng: Rng,
  save: SaveFutebol,
  clube: ClubeFutebol,
  adversario: ClubeFutebol,
  emCasa: boolean,
): TimeNaPartida => {
  const elenco = elencoDe(save, clube);
  const humano = ehHumano(save, clube);
  const tecnico = save.tecnicos[clube.tecnicoId];
  const escalacao: Escalacao =
    humano && clube.escalacao !== null && escalacaoValida(save, clube, clube.escalacao)
      ? semIndisponiveisNoBanco(save, clube.escalacao)
      : humano
        ? melhorEscalacao(
            elenco,
            clube.escalacao?.formacao ?? '4-4-2',
            clube.escalacao?.postura ?? 'equilibrada',
          )
        : escalacaoDaIA(
            rng,
            elenco,
            tecnico?.estilo ?? { postura: 'equilibrada', formacao: '4-4-2' },
            forcaDoTime(elenco),
            forcaDoTime(elencoDe(save, adversario)),
            emCasa,
          );
  return {
    clubeId: clube.id,
    jogadores: new Map(elenco.map((j): [string, JogadorFutebol] => [j.id, j])),
    escalacao,
    moral: clube.moral,
    bonus: bonusDoTecnico(save, clube),
    ia: !humano,
  };
};

/** Prepara todos os jogos da data atual: escalações da IA e semente de cada partida. */
export const prepararRodada = (save: SaveFutebol): RodadaPreparada | null => {
  const data = save.calendario[save.dataAtual];
  if (data === undefined || save.situacao !== 'emAndamento') return null;
  const base = new Rng(save.rng);
  const partidas: PartidaPreparada[] = [];
  for (const c of data.compromissos) {
    const comp = save.competicoes[c.competicaoId];
    const jogos = comp?.rodadas[c.rodada] ?? [];
    jogos.forEach((jogo, i) => {
      const m = save.clubes[jogo.mandante];
      const v = save.clubes[jogo.visitante];
      if (m === undefined || v === undefined) return;
      const rotulo = `${save.temporada}:${save.dataAtual}:${c.competicaoId}:${i}`;
      const rngEscalacao = base.derivar(`esc:${rotulo}`);
      const humano: Lado | null = ehHumano(save, m) ? 0 : ehHumano(save, v) ? 1 : null;
      partidas.push({
        competicaoId: c.competicaoId,
        rodada: c.rodada,
        mandante: m.id,
        visitante: v.id,
        humano,
        times: [
          montarTime(rngEscalacao, save, m, v, true),
          montarTime(rngEscalacao, save, v, m, false),
        ],
        semente: base.derivar(`jogo:${rotulo}`).estado(),
      });
    });
  }
  return { data, partidas };
};

export const jogarPartida = (
  p: PartidaPreparada,
  mudancas: readonly Mudanca[] = [],
): ResultadoPartida =>
  simularPartida(p.times, { mando: true, mataMata: false }, new Rng(p.semente), mudancas);

export type PartidaJogada = { partida: PartidaPreparada; resultado: ResultadoPartida };

/** Registra os resultados da data e avança o calendário. */
export const concluirRodada = (
  save: SaveFutebol,
  jogadas: readonly PartidaJogada[],
): SaveFutebol => {
  const competicoes = { ...save.competicoes };
  const ultimosJogos = { ...save.ultimosJogos };
  const jogadores = { ...save.jogadores };
  const rng = new Rng(save.rng).derivar(`efeitos:${save.temporada}:${save.dataAtual}`);
  const renda = new Map<string, Partial<Record<CategoriaDoCaixa, number>>>();
  const pontos: PontosDaData = new Map();
  const publico = new Map<string, number>();
  for (const { partida, resultado } of jogadas) {
    const b = bilheteriaDoJogo(save, partida.mandante, partida.visitante);
    renda.set(partida.mandante, { bilheteria: b.renda, tv: b.tv });
    publico.set(partida.mandante, b.publico);
    const elencos = [
      save.clubes[partida.mandante]?.elenco ?? [],
      save.clubes[partida.visitante]?.elenco ?? [],
    ] as const;
    efeitosDaPartida(jogadores, elencos, resultado, rng);
    const comp = competicoes[partida.competicaoId];
    if (comp === undefined) continue;
    const jogo: JogoDisputado = {
      rodada: partida.rodada,
      mandante: partida.mandante,
      visitante: partida.visitante,
      golsMandante: resultado.gols[0],
      golsVisitante: resultado.gols[1],
    };
    const artilharia = { ...comp.artilharia };
    const marcadores: Marcador[] = [];
    for (const e of resultado.eventos) {
      if (e.tipo !== 'gol' || e.jogadorId === '') continue;
      artilharia[e.jogadorId] = (artilharia[e.jogadorId] ?? 0) + 1;
      const r = relogioDe(e.t, resultado.duracao);
      marcadores.push({
        jogadorId: e.jogadorId,
        minuto: r.minuto + r.acrescimo,
        lado: e.lado,
        penalti: e.penalti,
      });
    }
    competicoes[comp.id] = { ...comp, jogos: [...comp.jogos, jogo], artilharia };
    const [gm, gv] = resultado.gols;
    const rodadas = comp.rodadas.length;
    pontos.set(partida.mandante, {
      pontos: gm > gv ? 3 : gm === gv ? 1 : 0,
      rodada: partida.rodada,
      rodadas,
    });
    pontos.set(partida.visitante, {
      pontos: gv > gm ? 3 : gm === gv ? 1 : 0,
      rodada: partida.rodada,
      rodadas,
    });
    for (const clubeId of [partida.mandante, partida.visitante]) {
      const tecnicoId = save.clubes[clubeId]?.tecnicoId;
      if (tecnicoId !== undefined && save.tecnicos[tecnicoId]?.controle.tipo === 'humano') {
        ultimosJogos[tecnicoId] = {
          competicaoId: comp.id,
          rodada: partida.rodada,
          mandante: partida.mandante,
          visitante: partida.visitante,
          gols: resultado.gols,
          marcadores,
        };
      }
    }
  }
  const dataAtual = save.dataAtual + 1;
  for (const [id, j] of Object.entries(jogadores)) jogadores[id] = passarSemana(j);
  const semana = save.calendario[save.dataAtual]?.semana ?? save.semanaPaga;
  const comPublico: Record<string, ClubeFutebol> = {};
  for (const [id, c] of Object.entries(save.clubes)) {
    const p = publico.get(id);
    comPublico[id] = p === undefined ? c : { ...c, financas: { ...c.financas, ultimoPublico: p } };
  }
  const jogado = fecharSemanas(
    { ...save, competicoes, ultimosJogos, jogadores, clubes: comPublico },
    semana,
    renda,
  );
  const clubes: Record<string, ClubeFutebol> = {};
  for (const [id, c] of Object.entries(jogado.clubes))
    clubes[id] = { ...c, moral: moralDoClube(jogado, c) };
  const comCarreira = carreiraDepoisDaData({ ...jogado, clubes }, pontos, save);
  const depois = depoisDaSemana({
    ...comCarreira,
    dataAtual,
    situacao: dataAtual >= save.calendario.length ? 'fimDeTemporada' : 'emAndamento',
  });
  // A próxima data começa com o primeiro da fila dos técnicos humanos.
  return { ...depois, vez: ordemDaData(depois)[0] ?? save.vez };
};

/** Joga a data atual inteira sem interface (IA e humano com a escalação salva). */
export const simularDataInteira = (save: SaveFutebol): SaveFutebol => {
  const rodada = prepararRodada(save);
  if (rodada === null) return save;
  return concluirRodada(
    save,
    rodada.partidas.map((partida) => ({ partida, resultado: jogarPartida(partida) })),
  );
};
