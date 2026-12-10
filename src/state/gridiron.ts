import { create } from 'zustand';
import type { SaveGridiron } from '../engine/gridiron/jogo/tipos';
import { esquecerLeituras } from './leitura';
import { salvarGridiron } from './persistencia';

type EstadoGridiron = {
  save: SaveGridiron | null;
  /** Troca o estado da carreira e salva no aparelho. */
  definir: (save: SaveGridiron) => void;
  /** Troca sem salvar (ao carregar um save que acabou de ser lido). */
  carregar: (save: SaveGridiron) => void;
  sair: () => void;
};

export const useGridiron = create<EstadoGridiron>((set) => ({
  save: null,
  definir: (save) => {
    set({ save });
    void salvarGridiron(save).then(esquecerLeituras);
  },
  carregar: (save) => {
    set({ save });
  },
  sair: () => {
    set({ save: null });
  },
}));
