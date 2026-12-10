import { expect, test, type Page } from '@playwright/test';

const comecarJogo = async (page: Page): Promise<void> => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Novo jogo' }).click();
  await page.getByRole('textbox', { name: 'Seu nome de técnico' }).fill('Lucio');
  await page.getByRole('button', { name: 'Curta' }).click();
  await page.getByRole('button', { name: 'Começar' }).click();
  await page.getByRole('button', { name: 'Assumir o cargo' }).click({ timeout: 10_000 });
  await expect(page.getByText('Manchete')).toBeVisible();
};

const jogarRodada = async (page: Page, mexerNoIntervalo = false): Promise<void> => {
  await page.getByRole('link', { name: 'JOGAR', exact: true }).click();
  await page.getByRole('button', { name: 'Pular' }).click();
  const painel = page.getByRole('dialog');
  await expect(painel).toBeVisible();
  if (mexerNoIntervalo) {
    await painel.getByRole('button', { name: 'Ofensiva' }).click();
    await painel.getByRole('list', { name: 'Em campo' }).getByRole('button').nth(10).click();
    await painel.getByRole('list', { name: 'Reservas' }).getByRole('button').first().click();
    await expect(painel.getByText('restam 4 de 5')).toBeVisible();
  }
  await painel.getByRole('button', { name: 'Segundo tempo' }).click();
  await page.getByRole('button', { name: 'Pular' }).click();
  await page.getByRole('button', { name: 'Concluir rodada' }).click();
};

test('joga uma temporada curta da Série D do sorteio ao fim, salva e continua', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await comecarJogo(page);
  await expect(page.getByText('Série D').first()).toBeVisible();

  await page.getByRole('link', { name: 'Elenco', exact: true }).click();
  await page.getByRole('button', { name: 'Melhor escalação' }).click();
  await page.getByRole('button', { name: 'Retranca' }).click();
  await expect(page.getByRole('button', { name: 'Retranca' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await jogarRodada(page, true);
  await expect(page.getByText('Sem 3')).toBeVisible();

  // Recarregar a página e continuar do salvamento automático.
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('Sem 3')).toBeVisible();

  for (let r = 1; r < 15; r++) {
    await expect(page.getByText(`Sem ${String(r + 2)}`, { exact: true })).toBeVisible();
    // Jogador lesionado ou suspenso bloqueia o JOGAR: o técnico acerta o time.
    if (await page.getByRole('button', { name: 'JOGAR' }).isVisible()) {
      await page.getByRole('link', { name: 'Elenco', exact: true }).click();
      await page.getByRole('button', { name: 'Melhor escalação' }).click();
    }
    await jogarRodada(page);
  }
  await page.getByRole('link', { name: 'Fim de temporada' }).click();
  await expect(page.getByText('Fim da temporada 1')).toBeVisible();
  await page.getByRole('button', { name: 'Virar a página' }).click();
  await expect(page.getByText(/^Reputação \d+ → \d+/)).toBeVisible();
  await page.getByRole('button', { name: 'Virar a página' }).click();
  await expect(page.getByText('Como ficou o país')).toBeVisible();
  await page.getByRole('button', { name: 'Começar a próxima temporada' }).click();
  await expect(page.getByText('Temporada 2')).toBeVisible();
  await page.getByRole('link', { name: 'Clube', exact: true }).click();
  await expect(page.getByText(/Temporada 1: .+º na Série/)).toBeVisible();
});
