import { createHashRouter, RouterProvider } from 'react-router';
import { Guarda } from './jogo/Guarda';
import { ClubeGridiron } from './gridiron/ClubeGridiron';
import { ElencoGridiron } from './gridiron/ElencoGridiron';
import { FimGridiron } from './gridiron/FimGridiron';
import { GuardaGridiron } from './gridiron/Guarda';
import { LayoutGridiron } from './gridiron/LayoutGridiron';
import { Plano } from './gridiron/Plano';
import { InicioGridiron } from './gridiron/InicioGridiron';
import { MercadoGridiron } from './gridiron/MercadoGridiron';
import { RodadaGridiron } from './gridiron/RodadaGridiron';
import { TabelaGridiron } from './gridiron/TabelaGridiron';
import { Abertura } from './telas/abertura/Abertura';
import { Carregar } from './telas/carregar/Carregar';
import { Editor } from './telas/editor/Editor';
import { Clube } from './telas/clube/Clube';
import { Laboratorio } from './telas/depuracao/Laboratorio';
import { Elenco } from './telas/elenco/Elenco';
import { Inicio } from './telas/inicio/Inicio';
import { Ficha } from './telas/jogador/Ficha';
import { FimDeTemporada } from './telas/fim/FimDeTemporada';
import { LayoutDoJogo } from './telas/layout/LayoutDoJogo';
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
          { index: true, element: <Inicio /> },
          { path: 'elenco', element: <Elenco /> },
          { path: 'tabela', element: <Tabela /> },
          { path: 'mercado', element: <Mercado /> },
          { path: 'clube', element: <Clube /> },
          { path: 'jogador/:id', element: <Ficha /> },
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
          { index: true, element: <InicioGridiron /> },
          { path: 'elenco', element: <ElencoGridiron /> },
          { path: 'plano', element: <Plano /> },
          { path: 'mercado', element: <MercadoGridiron /> },
          { path: 'tabela', element: <TabelaGridiron /> },
          { path: 'clube', element: <ClubeGridiron /> },
        ],
      },
    ],
  },
]);

export const App = () => <RouterProvider router={roteador} />;
