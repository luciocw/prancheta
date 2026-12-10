import { create } from 'zustand';
import type { SaveFutebol } from '../engine/futebol/jogo/tipos';
import { esquecerLeituras } from './leitura';
import { salvarJogo } from './persistencia';

type EstadoDoJogo = {
  save: SaveFutebol | null;
  /** Troca o estado do jogo e salva no espaço automático. */
  definir: (save: SaveFutebol) => void;
  /** Troca sem salvar (ao carregar um save que acabou de ser lido). */
  carregar: (save: SaveFutebol) => void;
  sair: () => void;
};

export const useJogo = create<EstadoDoJogo>((set) => ({
  save: null,
  definir: (save) => {
    set({ save });
    void salvarJogo('auto', save).then(esquecerLeituras);
  },
  carregar: (save) => {
    set({ save });
  },
  sair: () => {
    set({ save: null });
  },
}));
