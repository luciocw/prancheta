import { defineConfig } from '@playwright/test';

/** Capturas para a loja: telas de 1080×2000 (432×800 a 2,5×), tema claro. */
export default defineConfig({
  testDir: 'tests/loja',
  timeout: 240_000,
  use: {
    baseURL: 'http://localhost:4173/prancheta/',
    trace: 'off',
    viewport: { width: 432, height: 800 },
    deviceScaleFactor: 2.5,
    isMobile: true,
    hasTouch: true,
    colorScheme: 'light',
  },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/prancheta/',
    reuseExistingServer: true,
  },
});
