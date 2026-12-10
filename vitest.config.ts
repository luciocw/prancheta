import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: { __VERSAO__: JSON.stringify('teste') },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    exclude: ['tests/calibragem/**', 'tests/e2e/**'],
    setupFiles: ['tests/setup.ts'],
  },
});
