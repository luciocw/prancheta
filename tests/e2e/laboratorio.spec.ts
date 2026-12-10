import { expect, test } from '@playwright/test';

test('o laboratório simula a temporada do Brasil e mostra a tabela', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Laboratório do motor' }).click();
  await page.getByRole('button', { name: 'Simular temporada' }).click();
  await expect(page.getByRole('table')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('row')).toHaveCount(17);
  await page.getByRole('tab', { name: 'Série D' }).click();
  await expect(page.getByText('Acesso')).toBeVisible();
});
