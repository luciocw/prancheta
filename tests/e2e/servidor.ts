import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const TIPOS: Readonly<Record<string, string>> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

export type Servidor = { url: string; desligar: () => Promise<void> };

/** Serve a pasta `dist` numa porta livre, para um teste poder desligar o servidor de verdade. */
export const ligarServidor = async (): Promise<Servidor> => {
  const servidor = createServer((pedido, resposta) => {
    const caminho = new URL(pedido.url ?? '/', 'http://localhost').pathname;
    const pedaco = normalize(caminho.replace(/^\/prancheta\//u, '')).replace(/^(\.\.[/\\])+/u, '');
    const arquivo = pedaco === '.' || pedaco === '' ? 'index.html' : pedaco;
    readFile(join('dist', arquivo)).then(
      (corpo) => {
        resposta.setHeader('Content-Type', TIPOS[extname(arquivo)] ?? 'application/octet-stream');
        resposta.end(corpo);
      },
      () => {
        resposta.statusCode = 404;
        resposta.end();
      },
    );
  });
  await new Promise<void>((pronto) => {
    servidor.listen(0, 'localhost', pronto);
  });
  const endereco = servidor.address();
  if (endereco === null || typeof endereco === 'string') throw new Error('servidor sem porta');
  return {
    url: `http://localhost:${String(endereco.port)}/prancheta/`,
    desligar: () =>
      new Promise<void>((pronto) => {
        servidor.close(() => {
          pronto();
        });
        servidor.closeAllConnections();
      }),
  };
};
