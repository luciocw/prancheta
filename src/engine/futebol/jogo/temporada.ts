import { zerarParaTemporada } from './jogadores';
import { Rng } from '../../core/rng';
import type { LinhaTabela } from '../../core/tabela';
import { criarCompeticaoLiga, montarCalendario } from './calendario';
import { tabelaDaLiga } from './consultas';
import { mercadoDoInicio } from '../economia/mercado';
import { viradaEconomica } from '../economia/virada';
import type { CompeticaoLiga, RegistroTemporada, SaveFutebol } from './tipos';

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
    .sort((a, b) => a.divisao - b.divisao)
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
  const historico: RegistroTemporada[] = [...save.historico];
  for (const f of fim) {
    f.tabela.forEach((linha, i) => {
      const c = save.clubes[linha.clubeId];
      if (c === undefined || save.tecnicos[c.tecnicoId]?.controle.tipo !== 'humano') return;
      historico.push({
        temporada: save.temporada,
        clubeId: c.id,
        tecnicoId: c.tecnicoId,
        divisao: f.liga.divisao,
        posicao: i + 1,
        pontos: linha.pontos,
        campeaoDaDivisao: f.tabela[0]?.clubeId ?? '',
      });
    });
  }
  const virada = viradaEconomica(
    save,
    fim.map((f) => ({
      divisao: f.liga.divisao,
      ordem: f.tabela.map((l) => l.clubeId),
      sobem: f.sobem,
    })),
    novaDivisao,
  );
  const ultima = Math.max(...fim.map((f) => f.liga.divisao));
  const competicoes: Record<string, CompeticaoLiga> = {};
  for (let divisao = 1; divisao <= ultima; divisao++) {
    const ids = Object.values(virada.clubes)
      .filter((c) => c.pais === save.modo.pais && c.divisao === divisao)
      .map((c) => c.id);
    const liga = criarCompeticaoLiga(
      rng,
      save.modo.pais,
      divisao,
      ids,
      save.duracao,
      divisao === ultima,
    );
    competicoes[liga.id] = liga;
  }
  const nova: SaveFutebol = {
    ...virada,
    rng: rng.estado(),
    temporada: save.temporada + 1,
    dataAtual: 0,
    situacao: 'emAndamento',
    competicoes,
    calendario: montarCalendario(Object.values(competicoes), save.duracao),
    jogadores: Object.fromEntries(
      Object.entries(virada.jogadores).map(([id, j]) => [id, zerarParaTemporada(j)]),
    ),
    ultimosJogos: {},
    historico,
  };
  return mercadoDoInicio(nova);
};
