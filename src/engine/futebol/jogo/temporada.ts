import {
  ordemDaData,
  reputacaoDaTemporada,
  rodaDosTecnicos,
  variacaoDaTemporada,
  type FimDeLiga,
} from '../carreira/carreira';
import type { JogadorFutebol } from '../tipos';
import { historiaDaTemporada } from './recordes';
import { zerarParaTemporada } from './jogadores';
import { fichasDaTemporada, semFichasPerdidas } from './fichas';
import { Rng } from '../../core/rng';
import type { LinhaTabela } from '../../core/tabela';
import {
  criarCopas,
  criarLigas,
  montarCalendario,
  type HerancaDaTemporada,
} from '../mundo/competicoes';
import type { PaisFutebol } from '../../../data/tipos';
import { tabelaDaLiga } from './consultas';
import { pularDatasSemHumanos } from './rodada';
import { mercadoDoInicio } from '../economia/mercado';
import { viradaEconomica } from '../economia/virada';
import type { CompeticaoLiga, RegistroTemporada, SaveFutebol, TipoDeCopa } from './tipos';

export type DesfechoDaTemporada = 'campeao' | 'acesso' | 'meio' | 'rebaixado';

export type FimDaLiga = {
  liga: CompeticaoLiga;
  tabela: LinhaTabela[];
  sobem: string[];
  caem: string[];
};

/** Tabelas finais de todas as ligas, com quem sobe e quem cai. */
export const fimDasLigas = (save: SaveFutebol): FimDaLiga[] =>
  Object.values(save.competicoes)
    .sort((a, b) => a.piramide.localeCompare(b.piramide) || a.divisao - b.divisao)
    .map((liga) => {
      const tabela = tabelaDaLiga(save, liga);
      return {
        liga,
        tabela,
        sobem: tabela.slice(0, liga.sobem).map((l) => l.clubeId),
        caem: liga.caem === 0 ? [] : tabela.slice(-liga.caem).map((l) => l.clubeId),
      };
    });

export const desfechoDoClube = (
  fim: readonly FimDaLiga[],
  clubeId: string,
): DesfechoDaTemporada => {
  const daLiga = fim.find((f) => f.liga.clubes.includes(clubeId));
  if (daLiga === undefined) return 'meio';
  if (daLiga.tabela[0]?.clubeId === clubeId)
    return daLiga.liga.divisao === 1 || daLiga.liga.sobem === 0 ? 'campeao' : 'acesso';
  if (daLiga.sobem.includes(clubeId)) return 'acesso';
  if (daLiga.caem.includes(clubeId)) return 'rebaixado';
  return 'meio';
};

/** A classificação final no formato que a carreira usa. */
export const fimParaCarreira = (fim: readonly FimDaLiga[]): FimDeLiga[] =>
  fim.map((f) => ({
    divisao: f.liga.divisao,
    ordem: f.tabela.map((l) => l.clubeId),
    sobem: f.sobem,
    caem: f.caem,
    temAcima: f.liga.divisao > 1,
  }));

/** Copas ganhas na temporada, por clube. */
export const titulosDeCopa = (save: SaveFutebol): Map<string, TipoDeCopa[]> => {
  const t = new Map<string, TipoDeCopa[]>();
  for (const c of Object.values(save.copas))
    if (c.campeao !== null) t.set(c.campeao, [...(t.get(c.campeao) ?? []), c.copa]);
  return t;
};

/** Quanto a reputação de cada técnico vai mudar pela campanha (para a tela de fim de temporada). */
export const previaDaReputacao = (save: SaveFutebol): Map<string, number> =>
  variacaoDaTemporada(save, fimParaCarreira(fimDasLigas(save)), titulosDeCopa(save));

/** O que a temporada que acaba deixa para as copas da próxima. */
const herancaDe = (save: SaveFutebol, fim: readonly FimDaLiga[]): HerancaDaTemporada => {
  const primeiraDivisao = new Map<PaisFutebol, string[]>();
  for (const f of fim) {
    if (f.liga.divisao !== 1 || f.liga.piramide === 'CLASSICO') continue;
    primeiraDivisao.set(
      f.liga.piramide,
      f.tabela.map((l) => l.clubeId),
    );
  }
  const campeaoDaCopa = new Map<PaisFutebol, string>();
  for (const c of Object.values(save.copas))
    if (c.copa === 'nacional' && c.pais !== null && c.campeao !== null)
      campeaoDaCopa.set(c.pais, c.campeao);
  return {
    primeiraDivisao,
    campeaoDaCopa,
    campeaoDasAmericas:
      Object.values(save.copas).find((c) => c.copa === 'americas')?.campeao ?? null,
    classificacaoGeral: [...fim]
      .sort((a, b) => a.liga.divisao - b.liga.divisao)
      .flatMap((f) => f.tabela.map((l) => l.clubeId)),
  };
};

/** Aplica acessos e rebaixamentos, guarda o histórico e monta a temporada seguinte. */
export const iniciarNovaTemporada = (save: SaveFutebol): SaveFutebol => {
  if (save.situacao !== 'fimDeTemporada') return save;
  const fim = fimDasLigas(save);
  const rng = new Rng(save.rng);
  const novaDivisao = new Map<string, number>();
  for (const f of fim) {
    for (const id of f.liga.clubes) novaDivisao.set(id, f.liga.divisao);
    for (const id of f.sobem) novaDivisao.set(id, f.liga.divisao - 1);
    for (const id of f.caem) novaDivisao.set(id, f.liga.divisao + 1);
  }
  const copasGanhas = titulosDeCopa(save);
  const comReputacao = reputacaoDaTemporada(save, fimParaCarreira(fim), copasGanhas);
  const historico: RegistroTemporada[] = [...save.historico];
  for (const f of fim) {
    f.tabela.forEach((linha, i) => {
      const c = save.clubes[linha.clubeId];
      const t = c === undefined ? undefined : comReputacao.tecnicos[c.tecnicoId];
      if (c === undefined || t?.controle.tipo !== 'humano') return;
      const artilheiro = c.elenco
        .map((id) => save.jogadores[id])
        .reduce<JogadorFutebol | undefined>(
          (a, j) => (j !== undefined && j.gols > 0 && (a === undefined || j.gols > a.gols) ? j : a),
          undefined,
        );
      historico.push({
        temporada: save.temporada,
        clubeId: c.id,
        tecnicoId: c.tecnicoId,
        divisao: f.liga.divisao,
        posicao: i + 1,
        pontos: linha.pontos,
        campeaoDaDivisao: f.tabela[0]?.clubeId ?? '',
        desfecho: desfechoDoClube(fim, c.id),
        reputacao: Math.round(t.reputacao),
        artilheiro:
          artilheiro === undefined ? null : { nome: artilheiro.nome, gols: artilheiro.gols },
        copas: copasGanhas.get(c.id) ?? [],
      });
    });
  }
  const campeoes = new Set([
    ...fim.flatMap((f) => (f.tabela[0] === undefined ? [] : [f.tabela[0].clubeId])),
    ...copasGanhas.keys(),
  ]);
  const virada = viradaEconomica(
    { ...comReputacao, carreiras: fichasDaTemporada(save, campeoes) },
    fim.map((f) => ({
      piramide: f.liga.piramide,
      divisao: f.liga.divisao,
      ordem: f.tabela.map((l) => l.clubeId),
      sobem: f.sobem,
    })),
    novaDivisao,
  );
  const clubesNovos = Object.values(virada.clubes);
  const competicoes = criarLigas(rng, save.modo, clubesNovos, save.duracao);
  const copas = criarCopas(rng, save.modo, clubesNovos, save.duracao, herancaDe(save, fim));
  const nova: SaveFutebol = {
    ...virada,
    rng: rng.estado(),
    temporada: save.temporada + 1,
    dataAtual: 0,
    situacao: 'emAndamento',
    competicoes,
    copas,
    calendario: montarCalendario(
      save.modo,
      save.duracao,
      Object.values(competicoes),
      Object.values(copas),
    ),
    jogadores: Object.fromEntries(
      Object.entries(virada.jogadores).map(([id, j]) => [id, zerarParaTemporada(j)]),
    ),
    ultimosJogos: {},
    historico,
    carreiras: semFichasPerdidas(virada),
    historia: historiaDaTemporada(
      save,
      fim.flatMap((f) =>
        f.tabela[0] === undefined ? [] : [{ liga: f.liga, clubeId: f.tabela[0].clubeId }],
      ),
    ),
  };
  const comTecnicos = rodaDosTecnicos(nova);
  return pularDatasSemHumanos(
    mercadoDoInicio({ ...comTecnicos, vez: ordemDaData(comTecnicos)[0] ?? save.vez }),
  );
};

/** A diretoria julga a temporada pelo objetivo do início (doc 02, seção 7). */
export const objetivoCumprido = (
  objetivo: 'titulo' | 'acesso' | 'meio' | 'permanencia',
  posicao: number,
  n: number,
  desfecho: DesfechoDaTemporada,
): boolean => {
  if (objetivo === 'titulo') return desfecho === 'campeao';
  if (objetivo === 'acesso') return desfecho === 'campeao' || desfecho === 'acesso';
  if (objetivo === 'meio') return desfecho !== 'rebaixado' && posicao <= Math.ceil(n / 2) + 2;
  return desfecho !== 'rebaixado';
};
