import { expect, test, type Page } from '@playwright/test';

const comecar = async (page: Page, esporte: 'Futebol' | 'Futebol americano'): Promise<void> => {
  await page.goto('./#/desafio');
  await page.getByRole('textbox', { name: 'Seu nome de técnico' }).fill('Lucio');
  await page
    .getByRole('region', { name: esporte, exact: true })
    .getByRole('button', { name: 'Começar o desafio' })
    .click();
};

/** Nome do clube no topo da mesa. */
const clube = async (page: Page): Promise<string> =>
  (await page.locator('header strong').first().textContent()) ?? '';

test('o mesmo desafio dá o mesmo time em dois aparelhos e não mexe na carreira', async ({
  page,
  browser,
}) => {
  await page.goto('./#/novo');
  await page.getByRole('button', { name: 'Futebol americano' }).click();
  await page.getByRole('textbox', { name: 'Seu nome de técnico' }).fill('Lucio');
  await page.getByRole('button', { name: 'Começar' }).click();
  await expect(page.getByText('Grande Liga Brasileira D3').first()).toBeVisible();
  const daCarreira = await clube(page);

  await comecar(page, 'Futebol americano');
  await expect(page.getByText('5 por vitória, +20 pelo título')).toBeVisible();
  const doDesafio = await clube(page);

  const contexto = await browser.newContext();
  const outro = await contexto.newPage();
  await comecar(outro, 'Futebol americano');
  await expect(outro.getByText('5 por vitória, +20 pelo título')).toBeVisible();
  expect(await clube(outro)).toBe(doDesafio);
  await contexto.close();

  // Recarregar volta pela Abertura: a carreira continua lá, e o desafio também.
  await page.goto('./');
  await page.reload();
  await page.getByRole('button', { name: 'Continuar · futebol americano' }).click();
  expect(await clube(page)).toBe(daCarreira);
  await page.goto('./#/desafio');
  await page.getByRole('button', { name: 'Continuar o desafio' }).click();
  expect(await clube(page)).toBe(doDesafio);
});

test('futebol: desafio, recordes e a campanha em imagem', async ({ page }) => {
  await comecar(page, 'Futebol');
  await page.getByRole('button', { name: 'Assumir o cargo' }).click({ timeout: 10_000 });
  await expect(page.getByText('pontos da liga, +10 pelo acesso')).toBeVisible();
  await page.getByRole('link', { name: 'Clube', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Espaço 1' })).toHaveCount(0);
  const baixa = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Compartilhar imagem' }).click();
  expect((await baixa).suggestedFilename()).toBe('prancheta.png');
  await expect(page.getByText('Imagem salva nos downloads.')).toBeVisible();
  await page.getByRole('link', { name: 'Conquistas e recordes' }).click();
  await expect(page.getByText('Conquistas · 0 de 14')).toBeVisible();
  await page.getByRole('button', { name: 'Recordes', exact: true }).click();
  await expect(page.getByText('Seu retrospecto')).toBeVisible();
});
