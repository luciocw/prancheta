import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './ui/tema/fontes';
import './ui/tema/tokens.css';
import './ui/tema/global.css';
import { iniciarTraducao } from './i18n';
import { App } from './ui/App';

const iniciar = async (): Promise<void> => {
  await iniciarTraducao();
  const raiz = document.getElementById('raiz');
  if (raiz === null) return;
  createRoot(raiz).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
};

void iniciar();
