import { Navigate, Outlet, useLocation } from 'react-router';
import { useJogo } from '../../state/jogo';
import { meuJogoDe } from './contexto';

/** Telas que o técnico da vez usa mesmo sem clube. */
const SEM_CLUBE = ['/sem-clube', '/passe', '/fim'];

/**
 * Sem jogo carregado (recarregou a página numa tela interna), volta para a Abertura. Técnico
 * da vez sem clube (demitido) vai para a tela de convites.
 */
export const Guarda = () => {
  const save = useJogo((s) => s.save);
  const { pathname } = useLocation();
  if (save === null) return <Navigate to="/" replace />;
  if (meuJogoDe(save) === null && !SEM_CLUBE.includes(pathname))
    return <Navigate to="/sem-clube" replace />;
  return <Outlet />;
};
