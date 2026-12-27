import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  timeout: 60_000,
  use: { baseURL: 'http://localhost:4173/prancheta/', trace: 'off' },
  snapshotPathTemplate: '{testDir}/imagens/{arg}{ext}',
  // Um texto que muda de lugar passa disto; a diferença de fontes entre computadores, não.
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  projects: [
    { name: 'celular', testDir: 'tests/e2e', use: { ...devices['Pixel 7'] } },
    // O mesmo fluxo no motor do Safari, no tamanho de um iPhone. Precisa do WebKit instalado.
    { name: 'iphone', testDir: 'tests/e2e', use: { ...devices['iPhone 15'] } },
    // Compara as telas principais com `tests/telas/imagens`. Para gravar as novas:
    // `npm run telas -- --update-snapshots`.
    {
      name: 'telas',
      testDir: 'tests/telas',
      use: {
        colorScheme: 'light',
        locale: 'pt-BR',
        timezoneId: 'America/Sao_Paulo',
        // Letras desenhadas do mesmo jeito em qualquer computador, sem os ajustes do sistema.
        launchOptions: { args: ['--font-render-hinting=none', '--disable-lcd-text'] },
      },
    },
  ],
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/prancheta/',
    reuseExistingServer: true,
  },
});
