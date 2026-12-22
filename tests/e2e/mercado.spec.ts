import { expect, test } from '@playwright/test';

test('compra no mercado, põe um jogador à venda e vê o caixa do clube', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('./');
  await page.getByRole('link', { name: 'Novo jogo' }).click();
  await page.getByRole('textbox', { name: 'Seu nome de técnico' }).fill('Lucio');
  await page.getByRole('button', { name: 'Começar' }).click();
  await page.getByRole('button', { name: 'Assumir o cargo' }).click({ timeout: 10_000 });

  // Série D começa com pouco caixa: um empréstimo paga o reforço.
  await page.getByRole('link', { name: 'Clube', exact: true }).click();
  await page.getByRole('textbox', { name: 'Quanto ($)' }).first().fill('300000');
  await page.getByRole('button', { name: 'Pegar' }).click();
  await expect(page.getByText(/^Dívida \$ 300k/)).toBeVisible();

  await page.getByRole('link', { name: 'Mercado', exact: true }).click();
  await page.getByRole('combobox', { name: 'Ordenar' }).selectOption('porPreco');
  await page
    .getByRole('region', { name: 'Mercado' })
    .getByRole('list')
    .getByRole('button')
    .first()
    .click();
  await page.getByRole('button', { name: 'Enviar proposta' }).click();
  await expect(page.getByText(/Negócio fechado/)).toBeVisible();
  await page.getByRole('button', { name: 'Fechar', exact: true }).click();

  await page.getByRole('link', { name: 'Mesa', exact: true }).click();
  await page
    .getByRole('link', { name: /^Ficha de / })
    .first()
    .click();
  await page.getByRole('button', { name: 'Pôr à venda' }).click();
  await expect(page.getByText(/À venda por/)).toBeVisible();

  await page.getByRole('link', { name: 'Mercado', exact: true }).click();
  await page.getByRole('tab', { name: 'Meus à venda' }).click();
  await expect(
    page.getByRole('region', { name: 'Mercado' }).getByRole('list').getByRole('link'),
  ).toHaveCount(1);

  await page.getByRole('link', { name: 'Clube', exact: true }).click();
  await expect(page.getByText(/^Saldo \$/)).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: 'Clube', exact: true })
      .getByText(/lugares$/)
      .first(),
  ).toBeVisible();
});
