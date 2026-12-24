import { Navigate, Outlet, useLocation } from 'react-router';
import { useGridiron } from '../../state/gridiron';
import { meuGridironDe } from './contexto';

/**
 * Sem carreira carregada volta para a Abertura; fim de temporada, calouros por escolher ou
 * técnico sem time (demitido) vão para a tela de fim.
 */
export const GuardaGridiron = () => {
  const save = useGridiron((s) => s.save);
  const { pathname } = useLocation();
  if (save === null) return <Navigate to="/" replace />;
  const naFim = pathname === '/gridiron/fim';
  if ((save.fase !== 'temporada' || meuGridironDe(save) === null) && !naFim)
    return <Navigate to="/gridiron/fim" replace />;
  return <Outlet />;
};
