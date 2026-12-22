import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import estilos from './Janela.module.css';

type Props = {
  titulo: string;
  /** Sem esta ação, a janela só se fecha pelo botão do rodapé (intervalo). */
  aoFechar?: () => void;
  rodape?: ReactNode;
  /** Modal cobre a tela inteira; sem modal, abre por cima da mesa e deixa o menu e o JOGAR à mão. */
  modal?: boolean;
  children: ReactNode;
};

/** A janela modal recebe o foco ao abrir, para o teclado e o leitor de tela seguirem nela. */
const focar = (el: HTMLElement | null): void => {
  el?.focus();
};

/** Janela com barra de título, no jeito dos programas antigos (doc 06, seção 1). */
export const Janela = ({ titulo, aoFechar, rodape, modal = false, children }: Props) => {
  const { t } = useTranslation();
  return (
    <div className={modal ? `${estilos.fundo} ${estilos.modal}` : estilos.fundo}>
      <section
        className={estilos.janela}
        aria-label={titulo}
        {...(modal ? { role: 'dialog', 'aria-modal': true, tabIndex: -1, ref: focar } : {})}
      >
        <header className={estilos.barra}>
          <h2>{titulo}</h2>
          {aoFechar !== undefined && (
            <button
              type="button"
              className={estilos.fechar}
              aria-label={t('janela.fechar')}
              onClick={aoFechar}
            >
              ✕
            </button>
          )}
        </header>
        <div className={estilos.conteudo}>{children}</div>
        {rodape !== undefined && <footer className={estilos.rodape}>{rodape}</footer>}
      </section>
    </div>
  );
};
