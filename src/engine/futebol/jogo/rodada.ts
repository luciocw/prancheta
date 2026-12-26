import {
  bonusDoTecnico,
  carreiraDepoisDaData,
  ordemDaData,
  type PontosDaData,
} from '../carreira/carreira';
import { retrospectoVazio, somarJogo } from '../../core/historia';
import { ehClassico } from '../rivais';
import { Rng, type EstadoRng } from '../../core/rng';
import { escalacaoDaIA, melhorEscalacao } from '../escalacao';
import { forcaDoTime } from '../geracao';
import {
  relogioDe,
  simularPartida,
  type Lado,
  type Mudanca,
  type OpcoesPartida,
  type ResultadoPartida,
  type TimeNaPartida,
} from '../partida';
import type { Escalacao, JogadorFutebol } from '../tipos';
import { bilheteriaDoJogo, fecharSemanas, moralDoClube } from '../economia/semana';
import {
  clubesDaCopa,
  depoisDaEtapa,
  inscreverNaFinal,
  premiosDeEntrada,
  registrarNaCopa,
  type JogoDaCopa,
} from '../copas/copas';
import { ID_INTERCONTINENTAL } from '../mundo/competicoes';
import { simularRapida } from '../rapida';
import { encerrarPeneiras } from '../economia/base';
import { encerrarLeiloes } from '../economia/leilao';
import { depoisDaSemana } from '../economia/mercado';
import { somarLancamentos } from '../economia/financas';
import { elencoDe, jogosDaData } from './consultas';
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
  opcoes: OpcoesPartida;
  /** Jogo de copa: como registrá-lo. */
  copa: JogoDaCopa | null;
  /** Jogos longe dos humanos vão pela simulação rápida (doc 02, seção 4.5). */
  rapida: boolean;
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

/** Clubes dirigidos por técnicos humanos. */
export const clubesHumanos = (save: SaveFutebol): Set<string> =>
  new Set(
    Object.values(save.tecnicos)
      .filter((t) => t.controle.tipo === 'humano' && t.clubeId !== null)
      .map((t) => t.clubeId ?? ''),
  );

/**
 * Competições que vão pelo motor completo: as que têm clube de humano e todas as divisões
 * do mesmo país (a rodada ao vivo mostra a pirâmide inteira, com gols e expulsões).
 */
const competicoesHumanas = (save: SaveFutebol, humanos: ReadonlySet<string>): Set<string> => {
  const ids = new Set<string>();
  const ligas = Object.values(save.competicoes);
  const piramides = new Set(
    ligas.filter((l) => l.clubes.some((c) => humanos.has(c))).map((l) => l.piramide),
  );
  for (const l of ligas) if (piramides.has(l.piramide)) ids.add(l.id);
  for (const c of Object.values(save.copas))
    if (clubesDaCopa(c).some((id) => humanos.has(id))) ids.add(c.id);
  return ids;
};

/** Prepara todos os jogos da data atual: escalações da IA e semente de cada partida. */
export const prepararRodada = (save: SaveFutebol): RodadaPreparada | null => {
  const data = save.calendario[save.dataAtual];
  if (data === undefined || save.situacao !== 'emAndamento') return null;
  const base = new Rng(save.rng);
  const humanos = clubesHumanos(save);
  const completas = competicoesHumanas(save, humanos);
  const partidas: PartidaPreparada[] = [];
  jogosDaData(save, data).forEach((jogo, i) => {
    const m = save.clubes[jogo.mandante];
    const v = save.clubes[jogo.visitante];
    if (m === undefined || v === undefined) return;
    const rotulo = `${save.temporada}:${save.dataAtual}:${jogo.competicaoId}:${i}`;
    const rngEscalacao = base.derivar(`esc:${rotulo}`);
    const humano: Lado | null = ehHumano(save, m) ? 0 : ehHumano(save, v) ? 1 : null;
    const neutro = jogo.copa?.neutro ?? false;
    const agregado = jogo.copa?.agregado ?? null;
    partidas.push({
      competicaoId: jogo.competicaoId,
      rodada: jogo.rodada,
      mandante: m.id,
      visitante: v.id,
      humano,
      times: [
        montarTime(rngEscalacao, save, m, v, !neutro),
        montarTime(rngEscalacao, save, v, m, false),
      ],
      semente: base.derivar(`jogo:${rotulo}`).estado(),
      opcoes: {
        mando: !neutro,
        mataMata: jogo.copa?.mataMata ?? false,
        ...(agregado === null ? {} : { agregado }),
      },
      copa: jogo.copa,
      rapida: humano === null && !completas.has(jogo.competicaoId),
    });
  });
  return { data, partidas };
};

export const jogarPartida = (
  p: PartidaPreparada,
  mudancas: readonly Mudanca[] = [],
): ResultadoPartida =>
  p.rapida
    ? simularRapida(p.times, p.opcoes, new Rng(p.semente))
    : simularPartida(p.times, p.opcoes, new Rng(p.semente), mudancas);

export type PartidaJogada = { partida: PartidaPreparada; resultado: ResultadoPartida };

type Lancamentos = Partial<Record<CategoriaDoCaixa, number>>;

const somar = (m: Map<string, Lancamentos>, id: string, l: Lancamentos): void => {
  m.set(id, somarLancamentos(m.get(id) ?? {}, l));
};

const marcadoresDe = (resultado: ResultadoPartida): Marcador[] =>
  resultado.eventos.flatMap((e) => {
    if (e.tipo !== 'gol' || e.jogadorId === '') return [];
    const r = relogioDe(e.t, resultado.duracao);
    return [
      { jogadorId: e.jogadorId, minuto: r.minuto + r.acrescimo, lado: e.lado, penalti: e.penalti },
    ];
  });

const comArtilharia = (
  artilharia: Record<string, number>,
  marcadores: readonly Marcador[],
): Record<string, number> => {
  const nova = { ...artilharia };
  for (const m of marcadores) nova[m.jogadorId] = (nova[m.jogadorId] ?? 0) + 1;
  return nova;
};

/** Registra os resultados da data e avança o calendário (uma data só). */
const concluirData = (save: SaveFutebol, jogadas: readonly PartidaJogada[]): SaveFutebol => {
  const competicoes = { ...save.competicoes };
  const copas = { ...save.copas };
  const ultimosJogos = { ...save.ultimosJogos };
  const jogadores = { ...save.jogadores };
  const rng = new Rng(save.rng).derivar(`efeitos:${save.temporada}:${save.dataAtual}`);
  const renda = new Map<string, Lancamentos>();
  const pontos: PontosDaData = new Map();
  const retrospectos = { ...save.retrospectos };
  const publico = new Map<string, number>();
  const data = save.calendario[save.dataAtual];
  const divisaoDe = (id: string): number => save.clubes[id]?.divisao ?? 1;

  // Prêmio de participação das copas que estreiam nesta data.
  for (const c of data?.compromissos ?? []) {
    const copa = copas[c.competicaoId];
    if (copa === undefined) continue;
    for (const [id, v] of premiosDeEntrada(copa, c.rodada)) somar(renda, id, { premios: v });
  }

  for (const { partida, resultado } of jogadas) {
    const b = bilheteriaDoJogo(save, partida.mandante, partida.visitante);
    const neutro = partida.copa?.neutro ?? false;
    if (partida.copa === null) {
      somar(renda, partida.mandante, { bilheteria: b.renda, tv: b.tv });
    } else if (neutro) {
      const metade = Math.round(b.renda / 2);
      somar(renda, partida.mandante, { bilheteria: metade });
      somar(renda, partida.visitante, { bilheteria: metade });
    } else {
      somar(renda, partida.mandante, { bilheteria: b.renda });
    }
    if (!neutro) publico.set(partida.mandante, b.publico);
    const elencos = [
      save.clubes[partida.mandante]?.elenco ?? [],
      save.clubes[partida.visitante]?.elenco ?? [],
    ] as const;
    efeitosDaPartida(jogadores, elencos, resultado, rng);
    const marcadores = marcadoresDe(resultado);
    const classico = ehClassico(partida.mandante, partida.visitante);
    const liga = competicoes[partida.competicaoId];
    const copa = copas[partida.competicaoId];
    if (liga !== undefined) {
      const jogo: JogoDisputado = {
        rodada: partida.rodada,
        mandante: partida.mandante,
        visitante: partida.visitante,
        golsMandante: resultado.gols[0],
        golsVisitante: resultado.gols[1],
      };
      competicoes[liga.id] = {
        ...liga,
        jogos: [...liga.jogos, jogo],
        artilharia: comArtilharia(liga.artilharia, marcadores),
      };
      const [gm, gv] = resultado.gols;
      const rodadas = liga.rodadas.length;
      pontos.set(partida.mandante, {
        pontos: gm > gv ? 3 : gm === gv ? 1 : 0,
        rodada: partida.rodada,
        rodadas,
        classico,
      });
      pontos.set(partida.visitante, {
        pontos: gv > gm ? 3 : gm === gv ? 1 : 0,
        rodada: partida.rodada,
        rodadas,
        classico,
      });
    } else if (copa !== undefined && partida.copa !== null) {
      copas[copa.id] = {
        ...registrarNaCopa(copa, partida.rodada, partida.copa, resultado),
        artilharia: comArtilharia(copa.artilharia, marcadores),
      };
    } else {
      continue;
    }
    for (const clubeId of [partida.mandante, partida.visitante]) {
      const tecnicoId = save.clubes[clubeId]?.tecnicoId;
      if (tecnicoId !== undefined && save.tecnicos[tecnicoId]?.controle.tipo === 'humano') {
        const lado = clubeId === partida.mandante ? 0 : 1;
        retrospectos[tecnicoId] = somarJogo(retrospectos[tecnicoId] ?? retrospectoVazio(), {
          ano: save.temporada,
          clubeId,
          adversarioId: lado === 0 ? partida.visitante : partida.mandante,
          pro: resultado.gols[lado],
          contra: resultado.gols[lado === 0 ? 1 : 0],
          classico,
        });
        ultimosJogos[tecnicoId] = {
          competicaoId: partida.competicaoId,
          rodada: partida.rodada,
          mandante: partida.mandante,
          visitante: partida.visitante,
          gols: resultado.gols,
          penaltis: resultado.penaltis,
          marcadores,
        };
      }
    }
  }

  // Copas: classificação dos grupos, sorteio da fase seguinte, campeões e prêmios.
  for (const c of data?.compromissos ?? []) {
    const copa = copas[c.competicaoId];
    if (copa === undefined) continue;
    const sorteio = new Rng(save.rng).derivar(
      `sorteio:${save.temporada}:${save.dataAtual}:${copa.id}`,
    );
    const depois = depoisDaEtapa(copa, c.rodada, sorteio, divisaoDe);
    copas[copa.id] = depois.copa;
    for (const [id, v] of depois.premios) somar(renda, id, { premios: v });
    const inter = copas[ID_INTERCONTINENTAL];
    const campeao = depois.copa.campeao;
    const continental = depois.copa.copa === 'americas' || depois.copa.copa === 'campeoes';
    if (continental && campeao !== null && copa.campeao === null && inter !== undefined)
      copas[inter.id] = inscreverNaFinal(inter, campeao, sorteio, divisaoDe);
  }

  const dataAtual = save.dataAtual + 1;
  // A condição volta por semana que passa; no meio de semana não há descanso.
  const semana = data?.semana ?? save.semanaPaga;
  const proxima = save.calendario[dataAtual]?.semana ?? semana + 1;
  for (let k = 0; k < proxima - semana; k++)
    for (const [id, j] of Object.entries(jogadores)) jogadores[id] = passarSemana(j);
  const comPublico: Record<string, ClubeFutebol> = {};
  for (const [id, c] of Object.entries(save.clubes)) {
    const p = publico.get(id);
    comPublico[id] = p === undefined ? c : { ...c, financas: { ...c.financas, ultimoPublico: p } };
  }
  const jogado = fecharSemanas(
    { ...save, competicoes, copas, ultimosJogos, retrospectos, jogadores, clubes: comPublico },
    semana,
    renda,
  );
  const clubes: Record<string, ClubeFutebol> = {};
  for (const [id, c] of Object.entries(jogado.clubes))
    clubes[id] = { ...c, moral: moralDoClube(jogado, c) };
  // O leilão que o técnico não abriu se resolve depois dos jogos: as partidas usaram os elencos de antes.
  const comLeilao = encerrarLeiloes({ ...jogado, clubes });
  // A peneira espera o primeiro jogo do técnico; as datas que passam sozinhas não a fecham.
  const base = dataTemHumano(save)
    ? encerrarPeneiras(comLeilao)
    : { save: comLeilao, noticias: [] };
  const comCarreira = carreiraDepoisDaData(base.save, pontos, save);
  const depois = depoisDaSemana({
    ...comCarreira,
    dataAtual,
    situacao: dataAtual >= save.calendario.length ? 'fimDeTemporada' : 'emAndamento',
  });
  // A próxima data começa com o primeiro da fila dos técnicos humanos.
  return {
    ...depois,
    noticias: [...base.noticias, ...depois.noticias],
    vez: ordemDaData(depois)[0] ?? save.vez,
  };
};

const jogarTudo = (save: SaveFutebol): SaveFutebol => {
  const rodada = prepararRodada(save);
  if (rodada === null) return save;
  return concluirData(
    save,
    rodada.partidas.map((partida) => ({ partida, resultado: jogarPartida(partida) })),
  );
};

/** A data atual tem jogo de algum técnico humano? */
export const dataTemHumano = (save: SaveFutebol): boolean => {
  const data = save.calendario[save.dataAtual];
  if (data === undefined) return false;
  const humanos = clubesHumanos(save);
  return jogosDaData(save, data).some((j) => humanos.has(j.mandante) || humanos.has(j.visitante));
};

/**
 * Datas em que nenhum humano joga (copas dos outros, outros países) passam sozinhas,
 * desde que todos os técnicos humanos estejam empregados.
 */
export const pularDatasSemHumanos = (save: SaveFutebol): SaveFutebol => {
  let s = save;
  // Só pula com algum humano no jogo e todos empregados (sem clube, cada data traz convites).
  const empregados = (x: SaveFutebol): boolean => {
    const hs = Object.values(x.tecnicos).filter((t) => t.controle.tipo === 'humano');
    return hs.length > 0 && hs.every((t) => t.clubeId !== null);
  };
  while (s.situacao === 'emAndamento' && empregados(s) && !dataTemHumano(s)) {
    const depois = jogarTudo(s);
    if (depois === s) break;
    // Os recados das datas puladas se somam aos da data que o humano viu.
    s = { ...depois, noticias: [...s.noticias, ...depois.noticias] };
  }
  return s;
};

/** Registra os resultados da data, avança o calendário e passa as datas sem jogo de humano. */
export const concluirRodada = (save: SaveFutebol, jogadas: readonly PartidaJogada[]): SaveFutebol =>
  pularDatasSemHumanos(concluirData(save, jogadas));

/** Joga a data atual inteira sem interface (IA e humano com a escalação salva). */
export const simularDataInteira = (save: SaveFutebol): SaveFutebol =>
  pularDatasSemHumanos(jogarTudo(save));
