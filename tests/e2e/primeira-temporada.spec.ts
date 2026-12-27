import { expect, test, type Page } from '@playwright/test';
import { novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import { gravarSave } from './ajuda';

const carreira = (): SaveFutebol =>
  novoJogo({
    semente: 7,
    tecnicos: [{ nome: 'Lucio', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'mundo', pais: 'BR' },
    duracao: 'curta',
  });

const fimDaTemporada = (): SaveFutebol => {
  let s = carreira();
  while (s.situacao === 'emAndamento') s = simularDataInteira(s);
  return s;
};

const abrirVirada = async (page: Page): Promise<void> => {
  await gravarSave(page, fimDaTemporada());
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByRole('link', { name: 'Fim de temporada' }).click();
  await page.getByRole('button', { name: 'Próximo' }).click();
  await page.getByRole('button', { name: 'Próximo' }).click();
};

test('a dica aparece no lugar do assunto, some ao ser lida e volta pelas Opções', async ({
  page,
}) => {
  await gravarSave(page, carreira());
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByRole('link', { name: 'Mercado', exact: true }).click();
  const dica = page.getByRole('complementary', { name: 'Dica do auxiliar' });
  await expect(dica).toBeVisible();
  await dica.getByRole('button', { name: 'Entendi' }).click();
  await expect(dica).toBeHidden();

  await page.goto('./#/opcoes');
  await page.reload();
  await page.getByRole('button', { name: 'Mostrar as dicas de novo' }).click();
  await expect(page.getByRole('button', { name: 'Dicas ligadas' })).toBeDisabled();
});

test('a tela responde enquanto a temporada vira num aparelho lento', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Só o Chromium deixa simular um processador lento.');
  await abrirVirada(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  // Conta os quadros desenhados com o aviso na tela: com a conta na própria tela, seria nenhum.
  await page.evaluate(() => {
    const conta = { quadros: 0 };
    const olhar = (): void => {
      if (document.querySelector('[aria-busy="true"]') !== null) conta.quadros++;
      document.body.dataset.quadros = String(conta.quadros);
      requestAnimationFrame(olhar);
    };
    requestAnimationFrame(olhar);
  });
  await page.getByRole('button', { name: 'Começar a próxima temporada' }).click();
  await expect(page.getByRole('region', { name: 'Próximo jogo' })).toBeVisible();
  expect(Number(await page.locator('body').getAttribute('data-quadros'))).toBeGreaterThan(3);
});

test('sem o worker, a temporada vira do mesmo jeito', async ({ page }) => {
  await page.route('**/motor.worker*', (r) => r.abort());
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'Worker');
  });
  await abrirVirada(page);
  await page.getByRole('button', { name: 'Começar a próxima temporada' }).click();
  await expect(page.getByRole('region', { name: 'Próximo jogo' })).toBeVisible();
});

test('no computador, o atalho trocado nas Opções vale no jogo', async ({ browser }) => {
  const contexto = await browser.newContext({
    baseURL: 'http://localhost:4173/prancheta/',
    viewport: { width: 1280, height: 800 },
    isMobile: false,
    hasTouch: false,
  });
  const page = await contexto.newPage();
  await gravarSave(page, carreira());
  await page.goto('./#/opcoes');
  await page.getByLabel('Mercado').selectOption('x');
  await page.goto('./');
  await page.reload();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Próximo jogo' })).toBeVisible();
  await page.keyboard.press('m');
  await expect(page.getByRole('heading', { name: 'Mercado' })).toBeHidden();
  await page.keyboard.press('x');
  await expect(page.getByRole('heading', { name: 'Mercado' })).toBeVisible();
  await contexto.close();
});
