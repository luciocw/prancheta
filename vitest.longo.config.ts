import { defineConfig } from 'vitest/config';

/** Simulações longas da Fase 9 (100 temporadas de cada modo). Não entram no `npm test`. */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/longo/**/*.test.ts'],
    disableConsoleIntercept: true,
    testTimeout: 3_600_000,
  },
});
