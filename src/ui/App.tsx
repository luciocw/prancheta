import { createHashRouter, RouterProvider } from 'react-router';
import { Abertura } from './telas/abertura/Abertura';

// Rotas com "#" para o GitHub Pages não dar erro ao recarregar uma tela interna.
const roteador = createHashRouter([{ path: '/', element: <Abertura /> }]);

export const App = () => <RouterProvider router={roteador} />;
