import type { ReactNode } from 'react';
import estilos from './Rodape.module.css';

/** Rodapé fixo com o botão de avançar (doc 06, seção 4: um botão principal, sempre no rodapé). */
export const Rodape = ({ children, escuro = false }: { children: ReactNode; escuro?: boolean }) => (
  <div className={escuro ? `${estilos.rodape} ${estilos.escuro}` : estilos.rodape}>{children}</div>
);

/** Reserva o espaço do rodapé no fim da página, para nada ficar escondido atrás dele. */
export const RespiroDoRodape = () => <div className={estilos.respiro} aria-hidden="true" />;
