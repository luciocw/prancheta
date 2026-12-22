/**
 * Protótipo do leilão entre rodadas: o jogo inteiro de `src/`, sem mudança, com a janela do
 * leilão por cima da mesa. Não faz parte do app publicado. Ver README.md desta pasta.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/ui/tema/fontes';
import '../../src/ui/tema/tokens.css';
import '../../src/ui/tema/global.css';
import { iniciarTraducao } from '../../src/i18n';
import { useJogo } from '../../src/state/jogo';
import { usePreferencias } from '../../src/state/preferencias';
import { App } from '../../src/ui/App';
import { semLucroNaRevenda } from './leilao';
import { LeilaoEntreRodadas } from './Leilao';
import { lerMemoria } from './memoria';

// Toda gravação do jogo passa pela trava da revenda (ver README).
const definirDoJogo = useJogo.getState().definir;
useJogo.setState({
  definir: (depois) => {
    const antes = useJogo.getState().save;
    const mesmaTemporada = antes !== null && antes.temporada === depois.temporada;
    definirDoJogo(
      mesmaTemporada ? semLucroNaRevenda(antes, depois, new Set(lerMemoria().deLeilao)) : depois,
    );
  },
});

const iniciar = async (): Promise<void> => {
  usePreferencias.getState();
  await iniciarTraducao();
  const raiz = document.getElementById('raiz');
  if (raiz === null) return;
  createRoot(raiz).render(
    <StrictMode>
      <App />
      <LeilaoEntreRodadas />
    </StrictMode>,
  );
};

void iniciar();
