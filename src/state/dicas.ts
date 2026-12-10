import { create } from 'zustand';

type EstadoDasDicas = {
  /** Quantos recados do auxiliar o jogador já tocou nesta sessão. */
  vistas: number;
  avancar: (ate: number) => void;
  zerar: () => void;
};

/** Recados do auxiliar na primeira semana, um por vez (doc 06, seção 4). */
export const useDicas = create<EstadoDasDicas>((set, get) => ({
  vistas: 0,
  avancar: (ate) => {
    set({ vistas: Math.max(get().vistas, ate) });
  },
  zerar: () => {
    set({ vistas: 0 });
  },
}));
