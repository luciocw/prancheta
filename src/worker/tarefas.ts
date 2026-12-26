import { simularDataInteira } from '../engine/futebol/jogo/rodada';
import { iniciarNovaTemporada } from '../engine/futebol/jogo/temporada';
import type { SaveFutebol } from '../engine/futebol/jogo/tipos';
import { concluirEscolhas, iniciarEscolhas } from '../engine/gridiron/jogo/escolhas';
import {
  concluirSemana,
  encerrarTemporada,
  pularSemanasSemJogo,
} from '../engine/gridiron/jogo/semana';
import type { SaveGridiron } from '../engine/gridiron/jogo/tipos';

/** As contas pesadas dos dois esportes: recebem o save e devolvem o próximo. */
export const tarefas = {
  novaTemporada: (save: SaveFutebol): SaveFutebol => iniciarNovaTemporada(save),
  dataInteira: (save: SaveFutebol): SaveFutebol => simularDataInteira(save),
  encerrarGridiron: (save: SaveGridiron): SaveGridiron => encerrarTemporada(save),
  abrirEscolhas: (save: SaveGridiron): SaveGridiron => iniciarEscolhas(save),
  concluirEscolhas: (save: SaveGridiron, ids: readonly string[] | null): SaveGridiron =>
    concluirEscolhas(save, ids),
  passarSemana: (
    save: SaveGridiron,
    jogados: Parameters<typeof concluirSemana>[1] = [],
  ): SaveGridiron => pularSemanasSemJogo(concluirSemana(save, jogados)),
};
