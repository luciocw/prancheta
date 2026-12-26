import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: { __VERSAO__: JSON.stringify('teste') },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    exclude: ['tests/calibragem/**', 'tests/e2e/**', 'tests/longo/**'],
    setupFiles: ['tests/setup.ts'],
    // Uma temporada inteira leva 3 a 4 s aqui e passa de 5 s em servidor lento.
    testTimeout: 20_000,
  },
});
