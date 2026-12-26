import { createHashRouter, Navigate, RouterProvider } from 'react-router';
import { Guarda } from './jogo/Guarda';
import { ClubeGridiron } from './gridiron/ClubeGridiron';
import { ElencoGridiron } from './gridiron/ElencoGridiron';
import { FimGridiron } from './gridiron/FimGridiron';
import { GuardaGridiron } from './gridiron/Guarda';
import { HistoriaGridiron } from './gridiron/HistoriaGridiron';
import { LayoutGridiron } from './gridiron/LayoutGridiron';
import { MercadoGridiron } from './gridiron/MercadoGridiron';
import { Plano } from './gridiron/Plano';
import { Quadro } from './gridiron/Quadro';
import { RodadaGridiron } from './gridiron/RodadaGridiron';
import { TabelaGridiron } from './gridiron/TabelaGridiron';
import { Abertura } from './telas/abertura/Abertura';
import { Carregar } from './telas/carregar/Carregar';
import { Editor } from './telas/editor/Editor';
import { Clube } from './telas/clube/Clube';
import { Desafio } from './telas/desafio/Desafio';
import { Historia } from './telas/historia/Historia';
import { Laboratorio } from './telas/depuracao/Laboratorio';
import { Ficha } from './telas/jogador/Ficha';
import { FimDeTemporada } from './telas/fim/FimDeTemporada';
import { LayoutDoJogo } from './telas/layout/LayoutDoJogo';
import { Base } from './telas/base/Base';
import { Leilao } from './telas/leilao/Leilao';
import { Mercado } from './telas/mercado/Mercado';
import { NovoJogo } from './telas/novo/NovoJogo';
import { Opcoes } from './telas/opcoes/Opcoes';
import { Passe } from './telas/passe/Passe';
import { RodadaAoVivo } from './telas/rodada/RodadaAoVivo';
import { SemClube } from './telas/semclube/SemClube';
import { Sorteio } from './telas/sorteio/Sorteio';
import { Tabela } from './telas/tabela/Tabela';

// Rotas com "#" para o GitHub Pages não dar erro ao recarregar uma tela interna.
const roteador = createHashRouter([
  { path: '/', element: <Abertura /> },
  { path: '/novo', element: <NovoJogo /> },
  { path: '/carregar', element: <Carregar /> },
  { path: '/laboratorio', element: <Laboratorio /> },
  { path: '/editor', element: <Editor /> },
  { path: '/opcoes', element: <Opcoes /> },
  { path: '/desafio', element: <Desafio /> },
  {
    element: <Guarda />,
    children: [
      { path: '/sorteio', element: <Sorteio /> },
      { path: '/rodada', element: <RodadaAoVivo /> },
      { path: '/fim', element: <FimDeTemporada /> },
      { path: '/passe', element: <Passe /> },
      { path: '/sem-clube', element: <SemClube /> },
      {
        path: '/jogo',
        element: <LayoutDoJogo />,
        children: [
          // A mesa fica sempre montada no layout; as rotas abaixo abrem janelas por cima dela.
          { index: true, element: null },
          // Recados de saves antigos ainda apontam para a tela Elenco, que virou parte da mesa.
          { path: 'elenco', element: <Navigate to="/jogo" replace /> },
          { path: 'tabela', element: <Tabela /> },
          { path: 'mercado', element: <Mercado /> },
          { path: 'clube', element: <Clube /> },
          { path: 'jogador/:id', element: <Ficha /> },
          { path: 'base', element: <Base /> },
          { path: 'leilao', element: <Leilao /> },
          { path: 'historia', element: <Historia /> },
        ],
      },
    ],
  },
  {
    element: <GuardaGridiron />,
    children: [
      { path: '/gridiron/rodada', element: <RodadaGridiron /> },
      { path: '/gridiron/fim', element: <FimGridiron /> },
      {
        path: '/gridiron',
        element: <LayoutGridiron />,
        children: [
          { index: true, element: <Quadro /> },
          { path: 'elenco', element: <ElencoGridiron /> },
          { path: 'plano', element: <Plano /> },
          { path: 'mercado', element: <MercadoGridiron /> },
          { path: 'tabela', element: <TabelaGridiron /> },
          { path: 'clube', element: <ClubeGridiron /> },
          { path: 'historia', element: <HistoriaGridiron /> },
        ],
      },
    ],
  },
]);

export const App = () => <RouterProvider router={roteador} />;
