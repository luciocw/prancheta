import { create } from 'zustand';

/** Dicas da primeira temporada (doc 06, seção 4): cada uma aparece até ser lida, uma vez só. */
export const DICAS = [
  'boas_vindas',
  'escalacao',
  'adversario',
  'jogar',
  'condicao',
  'classico',
  'mercado',
  'clube',
  'gridiron_inicio',
  'gridiron_elenco',
  'gridiron_plano',
  'gridiron_mercado',
  'gridiron_clube',
] as const;
export type Dica = (typeof DICAS)[number];

const CHAVE = 'prancheta:dicas';

const carregar = (): Dica[] => {
  if (typeof localStorage === 'undefined') return [];
  try {
    const lido: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    return Array.isArray(lido) ? DICAS.filter((d) => lido.includes(d)) : [];
  } catch {
    return [];
  }
};

type EstadoDasDicas = {
  lidas: readonly Dica[];
  ler: (dica: Dica) => void;
  /** Mostra todas de novo. */
  zerar: () => void;
};

export const useDicas = create<EstadoDasDicas>((set, get) => {
  const guardar = (lidas: readonly Dica[]): void => {
    set({ lidas });
    try {
      localStorage.setItem(CHAVE, JSON.stringify(lidas));
    } catch {
      // Sem armazenamento (navegação privada): vale só nesta sessão.
    }
  };
  return {
    lidas: carregar(),
    ler: (dica) => {
      if (!get().lidas.includes(dica)) guardar([...get().lidas, dica]);
    },
    zerar: () => {
      guardar([]);
    },
  };
});
