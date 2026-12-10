import { hashTexto } from '../../../data/escudo';
import { classificar, type LinhaTabela } from '../../core/tabela';
import { forcaDoTime } from '../geracao';
import type { JogadorFutebol } from '../tipos';
import type {
  ClubeFutebol,
  CompeticaoLiga,
  CompromissoDaData,
  JogoDisputado,
  SaveFutebol,
  TecnicoFutebol,
} from './tipos';

export const humanos = (save: SaveFutebol): TecnicoFutebol[] =>
  Object.values(save.tecnicos).filter((t) => t.controle.tipo === 'humano');

export const clubeDoTecnico = (save: SaveFutebol, tecnicoId: string): ClubeFutebol | undefined => {
  const t = save.tecnicos[tecnicoId];
  return t?.clubeId == null ? undefined : save.clubes[t.clubeId];
};

export const elencoDe = (save: SaveFutebol, clube: ClubeFutebol): JogadorFutebol[] =>
  clube.elenco.map((id) => save.jogadores[id]).filter((j): j is JogadorFutebol => j !== undefined);

export const forcaDoClube = (save: SaveFutebol, clube: ClubeFutebol): number =>
  forcaDoTime(elencoDe(save, clube));

const resultadosDaLiga = (liga: CompeticaoLiga) =>
  liga.jogos.map((j) => ({
    mandante: j.mandante,
    visitante: j.visitante,
    golsMandante: j.golsMandante,
    golsVisitante: j.golsVisitante,
  }));

export const tabelaDaLiga = (
  save: SaveFutebol,
  liga: CompeticaoLiga,
  extra: readonly JogoDisputado[] = [],
): LinhaTabela[] =>
  classificar(
    liga.clubes,
    [...resultadosDaLiga(liga), ...extra.map((j) => ({ ...j }))],
    hashTexto(`${save.temporada}:${liga.id}`),
  );

export const ligaDoClube = (save: SaveFutebol, clube: ClubeFutebol): CompeticaoLiga | undefined =>
  Object.values(save.competicoes).find((c) => c.clubes.includes(clube.id));

export type JogoMarcado = CompromissoDaData & {
  mandante: string;
  visitante: string;
  semana: number;
};

/** Próximo jogo de um clube a partir da data atual. */
export const proximoJogo = (save: SaveFutebol, clubeId: string): JogoMarcado | null => {
  for (let d = save.dataAtual; d < save.calendario.length; d++) {
    const data = save.calendario[d];
    if (data === undefined) continue;
    for (const c of data.compromissos) {
      const jogo = save.competicoes[c.competicaoId]?.rodadas[c.rodada]?.find(
        (j) => j.mandante === clubeId || j.visitante === clubeId,
      );
      if (jogo !== undefined) return { ...c, ...jogo, semana: data.semana };
    }
  }
  return null;
};

export type Desfecho = 'V' | 'E' | 'D';

/** Últimos resultados de um clube, do mais antigo para o mais recente. */
export const ultimosResultados = (save: SaveFutebol, clubeId: string, n = 5): Desfecho[] => {
  const jogos = Object.values(save.competicoes)
    .flatMap((c) => c.jogos)
    .filter((j) => j.mandante === clubeId || j.visitante === clubeId)
    .sort((a, b) => a.rodada - b.rodada);
  return jogos.slice(-n).map((j) => {
    const pro = j.mandante === clubeId ? j.golsMandante : j.golsVisitante;
    const contra = j.mandante === clubeId ? j.golsVisitante : j.golsMandante;
    return pro > contra ? 'V' : pro === contra ? 'E' : 'D';
  });
};

export type Objetivo = 'titulo' | 'acesso' | 'meio' | 'permanencia';

/** Objetivo da diretoria pela posição esperada (ordem de prestígio na divisão). */
export const objetivoDoClube = (save: SaveFutebol, clube: ClubeFutebol): Objetivo => {
  const liga = ligaDoClube(save, clube);
  if (liga === undefined) return 'meio';
  const ordem = [...liga.clubes]
    .map((id) => save.clubes[id])
    .filter((c): c is ClubeFutebol => c !== undefined)
    .sort((a, b) => b.prestigio - a.prestigio)
    .map((c) => c.id);
  const posicao = ordem.indexOf(clube.id);
  const n = ordem.length;
  if (posicao < 3) return liga.divisao === 1 ? 'titulo' : 'acesso';
  if (liga.caem > 0 && posicao >= n - 5) return 'permanencia';
  return 'meio';
};

export const posicaoNaTabela = (tabela: readonly LinhaTabela[], clubeId: string): number =>
  tabela.findIndex((l) => l.clubeId === clubeId) + 1;
