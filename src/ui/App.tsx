import { createHashRouter, RouterProvider } from 'react-router';
import { Abertura } from './telas/abertura/Abertura';
import { Laboratorio } from './telas/depuracao/Laboratorio';

// Rotas com "#" para o GitHub Pages não dar erro ao recarregar uma tela interna.
const roteador = createHashRouter([
  { path: '/', element: <Abertura /> },
  { path: '/laboratorio', element: <Laboratorio /> },
]);

export const App = () => <RouterProvider router={roteador} />;
