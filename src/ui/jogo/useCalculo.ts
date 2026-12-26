import { useTransition } from 'react';
import { flushSync } from 'react-dom';
import type { SaveFutebol } from '../../engine/futebol/jogo/tipos';
import type { SaveGridiron } from '../../engine/gridiron/jogo/tipos';
import { useGridiron } from '../../state/gridiron';
import { useJogo } from '../../state/jogo';

type Calculo<S> = {
  /** Verdadeiro enquanto a conta roda: o botão mostra o aviso e não aceita outro toque. */
  ocupado: boolean;
  calcular: (conta: () => Promise<S>, depois?: (novo: S) => void) => void;
};

const useCalculo = <S>(atual: () => S | null, definir: (s: S) => void): Calculo<S> => {
  const [ocupado, iniciar] = useTransition();
  return {
    ocupado,
    calcular: (conta, depois) => {
      if (ocupado) return;
      const antes = atual();
      iniciar(async () => {
        const novo = await conta();
        // Se o jogador trocou de carreira no meio da conta, o resultado não vale mais.
        if (atual() !== antes) return;
        // Tudo num desenho só: a tela nunca aparece com o save novo no passo antigo.
        flushSync(() => {
          definir(novo);
          depois?.(novo);
        });
      });
    },
  };
};

/** Conta pesada do futebol, fora da tela; o save novo entra quando ela termina. */
export const useCalculoFutebol = (): Calculo<SaveFutebol> =>
  useCalculo(() => useJogo.getState().save, useJogo.getState().definir);

/** Conta pesada do futebol americano, fora da tela. */
export const useCalculoGridiron = (): Calculo<SaveGridiron> =>
  useCalculo(() => useGridiron.getState().save, useGridiron.getState().definir);
