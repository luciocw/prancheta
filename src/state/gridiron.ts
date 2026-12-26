import { create } from 'zustand';
import { conquistasDoGridiron, type ConquistaGridiron } from '../engine/gridiron/jogo/conquistas';
import type { SaveGridiron } from '../engine/gridiron/jogo/tipos';
import { esquecerLeituras } from './leitura';
import { salvarGridiron } from './persistencia';

type EstadoGridiron = {
  save: SaveGridiron | null;
  /** Troca o estado da carreira e salva no aparelho. */
  definir: (save: SaveGridiron) => void;
  /** Troca sem salvar (ao carregar um save que acabou de ser lido). */
  carregar: (save: SaveGridiron) => void;
  /** Conquistas que saíram desde a última vez que o técnico olhou a lista. */
  novas: ConquistaGridiron[];
  verNovas: () => void;
  sair: () => void;
};

/** As que ainda não foram vistas e valem nesta partida, mais as que acabaram de sair. */
const conquistasNovas = (
  { save: antes, novas }: Pick<EstadoGridiron, 'save' | 'novas'>,
  depois: SaveGridiron,
): ConquistaGridiron[] => {
  if (antes === null) return [];
  const vistas = new Set(conquistasDoGridiron(antes).filter((c) => !novas.includes(c)));
  return conquistasDoGridiron(depois).filter((c) => !vistas.has(c));
};

export const useGridiron = create<EstadoGridiron>((set, get) => ({
  save: null,
  novas: [],
  verNovas: () => {
    set({ novas: [] });
  },
  definir: (save) => {
    set({ save, novas: conquistasNovas(get(), save) });
    void salvarGridiron(save).then(esquecerLeituras);
  },
  carregar: (save) => {
    set({ save, novas: [] });
  },
  sair: () => {
    set({ save: null });
  },
}));
