import { expect, test } from '@playwright/test';

test('a abertura carrega no celular e o app é instalável', async ({ page }) => {
  await page.goto('./');
  await expect(
    page.getByRole('img', { name: 'Prancheta. Você escala. A rodada decide.' }),
  ).toBeVisible();

  const manifesto = await page.request.get('manifest.webmanifest');
  expect(manifesto.ok()).toBe(true);
  const dados: unknown = await manifesto.json();
  expect(dados).toMatchObject({
    name: 'Prancheta',
    display: 'standalone',
    start_url: '/prancheta/',
  });

  const controlado = await page.evaluate(async () => {
    const registro = await navigator.serviceWorker.ready;
    return registro.active !== null;
  });
  expect(controlado).toBe(true);
});

test('funciona offline depois da primeira visita', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole('img', { name: 'Prancheta. Você escala. A rodada decide.' }),
  ).toBeVisible();
});
