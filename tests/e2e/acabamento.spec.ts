import { expect, test } from '@playwright/test';

test('editor de times: a edição aparece no novo jogo', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Editor de times' }).click();
  await expect(page.getByText('As edições valem para novos jogos.')).toBeVisible();
  await page.getByRole('button', { name: /Corcovado FC/ }).click();
  const nome = page.getByRole('textbox', { name: 'Nome' });
  await nome.fill('Alviverde Paulista');
  await expect(page.getByText('Já existe um time com esse nome.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  await nome.fill('Unidos da Prancheta');
  await page.getByRole('button', { name: 'Losango' }).click();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Edição salva.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Unidos da Prancheta/ })).toBeVisible();

  await page.goto('./');
  await page.getByRole('link', { name: 'Novo jogo' }).click();
  await page.getByRole('textbox', { name: 'Seu nome de técnico' }).fill('Lucio');
  await page.getByRole('button', { name: 'Escolha livre' }).click();
  await page.getByRole('tab', { name: 'Série A' }).click();
  await expect(page.getByRole('button', { name: /Unidos da Prancheta/ })).toBeVisible();
});

test('opções: tema escuro e velocidade padrão ficam gravados', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Opções' }).click();
  await page.getByRole('button', { name: 'Escuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await page.getByRole('button', { name: '4×' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await expect(page.getByRole('button', { name: '4×' })).toHaveAttribute('aria-pressed', 'true');
});
