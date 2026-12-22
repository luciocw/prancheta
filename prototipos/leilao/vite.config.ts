import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** Build do protótipo, com o banco de dados do navegador separado do jogo publicado. */
export default defineConfig({
  root: import.meta.dirname,
  base: './',
  define: { __VERSAO__: JSON.stringify('protótipo do leilão') },
  plugins: [
    react(),
    {
      name: 'banco-do-prototipo',
      enforce: 'pre',
      transform: (codigo, id) =>
        id.endsWith('src/state/persistencia.ts')
          ? codigo.replace("openDB<Banco>('prancheta'", "openDB<Banco>('prancheta-leilao'")
          : null,
    },
  ],
  worker: { format: 'es' },
  build: { outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 200_000 },
});
