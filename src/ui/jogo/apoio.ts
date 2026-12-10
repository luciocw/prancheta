import type { LinhaDepuracao } from '../../engine/futebol/depuracao';
import type { LinhaTabela } from '../../engine/core/tabela';
import type { SaveFutebol } from '../../engine/futebol/jogo/tipos';

/** Linhas da tabela com nome, sigla e cores para o componente TabelaLiga. */
export const linhasComNomes = (
  save: SaveFutebol,
  linhas: readonly LinhaTabela[],
): LinhaDepuracao[] =>
  linhas.flatMap((l) => {
    const c = save.clubes[l.clubeId];
    if (c === undefined) return [];
    return [
      {
        ...l,
        saldo: l.golsPro - l.golsContra,
        nome: c.nome,
        sigla: c.sigla,
        cores: c.cores,
        escudo: c.escudo,
        forca: c.prestigio,
        ordemInicial: 0,
      },
    ];
  });

/** Semente para escolher frases: muda a cada semana, igual ao recarregar. */
export const sementeDaSemana = (save: SaveFutebol, extra = ''): string =>
  `${save.temporada}:${save.dataAtual}:${extra}`;
