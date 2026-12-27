import { useEffect, useLayoutEffect, useRef } from 'react';

const INTERATIVOS = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A']);

const focavel = (li: Element | null): HTMLElement | null => {
  if (li === null) return null;
  const alvo = li.querySelector<HTMLElement>('a, button, [tabindex]');
  return alvo;
};

/**
 * Teclado no desktop (doc 06, seção 5): Espaço joga a rodada; setas para cima e para baixo
 * andam entre os itens de uma lista; Enter abre (comportamento nativo de links e botões).
 */
export const useTeclado = (jogar: (() => void) | null): void => {
  useLayoutEffect(() => {
    const aoTeclar = (e: KeyboardEvent): void => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const alvo = e.target instanceof HTMLElement ? e.target : null;
      if (e.key === ' ' && jogar !== null && (alvo === null || !INTERATIVOS.has(alvo.tagName))) {
        e.preventDefault();
        jogar();
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const item = alvo?.closest('li');
      if (item === null || item === undefined || alvo === null || alvo.tagName === 'SELECT') return;
      const vizinho = e.key === 'ArrowDown' ? item.nextElementSibling : item.previousElementSibling;
      const proximo = focavel(vizinho);
      if (proximo === null) return;
      e.preventDefault();
      proximo.focus();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => {
      window.removeEventListener('keydown', aoTeclar);
    };
  }, [jogar]);
};

const DIGITANDO = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/**
 * Atalhos de uma letra ou número para quem joga no desktop. Não valem enquanto se digita num
 * campo, nem com Ctrl, Alt ou Cmd (para não brigar com os atalhos do navegador).
 */
export const useAtalhos = (mapa: Readonly<Record<string, (() => void) | null>>): void => {
  // O mapa muda a cada desenho; o ouvinte fica um só e lê sempre o mapa mais recente.
  const atual = useRef(mapa);
  // Troca junto com a tela: uma janela recém-aberta já desliga os atalhos de baixo dela.
  useLayoutEffect(() => {
    atual.current = mapa;
  });
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent): void => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const alvo = e.target instanceof HTMLElement ? e.target : null;
      if (alvo !== null && (DIGITANDO.has(alvo.tagName) || alvo.isContentEditable)) return;
      // Espaço e Enter num botão ou link acionam o próprio elemento, não o atalho.
      if (alvo !== null && (e.key === ' ' || e.key === 'Enter') && INTERATIVOS.has(alvo.tagName))
        return;
      const acao = atual.current[e.key.toLowerCase()];
      if (acao === undefined || acao === null) return;
      e.preventDefault();
      acao();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => {
      window.removeEventListener('keydown', aoTeclar);
    };
  }, []);
};
