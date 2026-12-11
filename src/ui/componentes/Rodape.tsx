import type { ReactNode } from 'react';
import estilos from './Rodape.module.css';

/** Rodapé fixo com o botão de avançar (doc 06, seção 4: um botão principal, sempre no rodapé). */
export const Rodape = ({ children, escuro = false }: { children: ReactNode; escuro?: boolean }) => (
  <div className={escuro ? `${estilos.rodape} ${estilos.escuro}` : estilos.rodape}>{children}</div>
);

/** Reserva o espaço do rodapé no fim da página, para nada ficar escondido atrás dele. */
export const RespiroDoRodape = () => <div className={estilos.respiro} aria-hidden="true" />;

/** Folha que sobe de baixo: o conteúdo rola por dentro e o botão (pé) fica sempre à vista. */
export const FolhaDeBaixo = ({
  titulo,
  idDoTitulo,
  children,
  pe,
}: {
  titulo: string;
  idDoTitulo: string;
  children: ReactNode;
  pe: ReactNode;
}) => (
  <div className={estilos.fundo}>
    <div className={estilos.folha} role="dialog" aria-modal="true" aria-labelledby={idDoTitulo}>
      <div className={estilos.cabeca}>
        <h2 id={idDoTitulo}>{titulo}</h2>
      </div>
      <div className={estilos.corpo}>{children}</div>
      <div className={estilos.pe}>{pe}</div>
    </div>
  </div>
);
