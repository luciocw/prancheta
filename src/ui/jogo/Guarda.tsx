import { Navigate, Outlet } from 'react-router';
import { useJogo } from '../../state/jogo';
import { meuJogoDe } from './contexto';

/** Sem jogo carregado (recarregou a página numa tela interna), volta para a Abertura. */
export const Guarda = () => {
  const save = useJogo((s) => s.save);
  if (meuJogoDe(save) === null) return <Navigate to="/" replace />;
  return <Outlet />;
};
