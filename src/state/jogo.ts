import { create } from 'zustand';
import { humanosEmOrdem } from '../engine/futebol/carreira/carreira';
import { conquistasDoTecnico, type ConquistaFutebol } from '../engine/futebol/jogo/conquistas';
import type { SaveFutebol } from '../engine/futebol/jogo/tipos';
import { esquecerLeituras } from './leitura';
import { salvarAutomatico } from './persistencia';

type EstadoDoJogo = {
  save: SaveFutebol | null;
  /** Troca o estado do jogo e salva no espaço automático. */
  definir: (save: SaveFutebol) => void;
  /** Troca sem salvar (ao carregar um save que acabou de ser lido). */
  carregar: (save: SaveFutebol) => void;
  /** Conquistas que saíram desde a última vez que o técnico olhou a lista. */
  novas: { tecnicoId: string; conquista: ConquistaFutebol }[];
  verNovas: () => void;
  sair: () => void;
};

/** As que ainda não foram vistas e valem nesta partida, mais as que acabaram de sair. */
const conquistasNovas = (
  { save: antes, novas }: Pick<EstadoDoJogo, 'save' | 'novas'>,
  depois: SaveFutebol,
): EstadoDoJogo['novas'] =>
  humanosEmOrdem(depois).flatMap(({ id }) => {
    const vistas = new Set(antes === null ? [] : conquistasDoTecnico(antes, id));
    for (const n of novas) if (n.tecnicoId === id) vistas.delete(n.conquista);
    return conquistasDoTecnico(depois, id)
      .filter((c) => antes !== null && !vistas.has(c))
      .map((conquista) => ({ tecnicoId: id, conquista }));
  });

export const useJogo = create<EstadoDoJogo>((set, get) => ({
  save: null,
  novas: [],
  verNovas: () => {
    set({ novas: [] });
  },
  definir: (save) => {
    set({ save, novas: conquistasNovas(get(), save) });
    void salvarAutomatico(save).then(esquecerLeituras);
  },
  carregar: (save) => {
    set({ save, novas: [] });
  },
  sair: () => {
    set({ save: null });
  },
}));
