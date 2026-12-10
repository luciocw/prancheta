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

test('editor de times: o link compartilhado leva as edições para outro aparelho', async ({
  page,
  browser,
}) => {
  await page.goto('./#/editor');
  await page.getByRole('button', { name: /Corcovado FC/ }).click();
  await page.getByRole('textbox', { name: 'Nome' }).fill('Time do Link');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await page.getByRole('button', { name: 'Gerar link' }).click();
  const link = await page.getByRole('textbox', { name: 'Seu link' }).inputValue();
  expect(link).toContain('#/editor?times=P1.');

  // Outro aparelho: um contexto novo, sem as edições.
  const outro = await browser.newContext();
  const pagina = await outro.newPage();
  await pagina.goto(link);
  await expect(pagina.getByText('Você recebeu 1 time editado')).toBeVisible();
  await pagina.getByRole('button', { name: 'Usar estes times' }).click();
  await expect(pagina.getByText('Pacote importado.')).toBeVisible();
  await expect(pagina.getByRole('button', { name: /Time do Link/ })).toBeVisible();
  await outro.close();
});

test('opções: tema escuro e velocidade padrão ficam gravados', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Opções' }).click();
  await page.getByRole('button', { name: 'Escuro' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await page.getByRole('button', { name: '2×' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await expect(page.getByRole('button', { name: '2×' })).toHaveAttribute('aria-pressed', 'true');
});
