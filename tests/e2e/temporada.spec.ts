import { expect, test, type Page } from '@playwright/test';

const comecarJogo = async (page: Page): Promise<void> => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Novo jogo' }).click();
  await page.getByRole('textbox', { name: 'Seu nome de técnico' }).fill('Lucio');
  await page.getByRole('button', { name: 'Curta' }).click();
  await page.getByRole('button', { name: 'Começar' }).click();
  await page.getByRole('button', { name: 'Assumir o cargo' }).click({ timeout: 10_000 });
  await expect(page.getByRole('region', { name: 'Manchete' })).toBeVisible();
};

const jogarRodada = async (page: Page, mexerNoIntervalo = false): Promise<void> => {
  await page.getByRole('link', { name: 'JOGAR', exact: true }).click();
  await page.getByRole('button', { name: 'Pular' }).click();
  const painel = page.getByRole('dialog');
  await expect(painel).toBeVisible();
  if (mexerNoIntervalo) {
    await painel.getByRole('button', { name: 'Ofensiva' }).click();
    const restam = painel.getByText(/restam \d de 5/);
    const antes = Number((await restam.textContent())?.match(/restam (\d)/)?.[1]);
    // O último da lista, e não o 11º: pode ter havido expulsão no primeiro tempo.
    await painel.getByRole('list', { name: 'Em campo' }).getByRole('button').last().click();
    await painel.getByRole('list', { name: 'Reservas' }).getByRole('button').first().click();
    await expect(restam).toContainText(`restam ${String(antes - 1)} de 5`);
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

  await page.getByRole('button', { name: 'Melhor escalação' }).click();
  await page.getByRole('button', { name: 'Retranca' }).click();
  await expect(page.getByRole('button', { name: 'Retranca' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  // A semana pode se repetir (jogo de copa no meio da semana): a manchete muda a cada data.
  const manchete = page.getByRole('heading', { level: 2 }).first();
  const antes = await manchete.textContent();
  await jogarRodada(page, true);
  // A rodada de liga termina com a classificação aberta por cima da mesa.
  const classificacao = page.getByRole('region', { name: 'Tabela' });
  await expect(classificacao.getByRole('heading', { name: 'Série D' })).toBeVisible();
  await classificacao.getByRole('button', { name: 'Fechar janela' }).click();
  await expect(classificacao).toBeHidden();
  await expect(manchete).not.toHaveText(antes ?? '');
  const depois = await manchete.textContent();

  // Recarregar a página e continuar do salvamento automático.
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(manchete).toHaveText(depois ?? '');

  // Liga e copa até o fim: a quantidade de datas depende de até onde o time vai na copa.
  const fim = page.getByRole('link', { name: 'Fim de temporada' });
  for (let r = 0; r < 40 && !(await fim.isVisible()); r++) {
    await expect(page.getByRole('region', { name: 'Manchete' })).toBeVisible();
    if (await fim.isVisible()) break;
    // Jogador lesionado ou suspenso bloqueia o JOGAR: o técnico acerta o time.
    if (await page.getByRole('button', { name: 'JOGAR' }).isVisible()) {
      await page.getByRole('link', { name: 'Mesa', exact: true }).click();
      await page.getByRole('button', { name: 'Melhor escalação' }).click();
    }
    await jogarRodada(page);
  }
  await page.getByRole('link', { name: 'Fim de temporada' }).click();
  await expect(page.getByText('Fim da temporada 1')).toBeVisible();
  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(page.getByText('Como ficou o país')).toBeVisible();
  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(page.getByText(/^Reputação \d+ → \d+/)).toBeVisible();
  await page.getByRole('button', { name: 'Começar a próxima temporada' }).click();
  await expect(page.getByRole('region', { name: 'Meu clube' })).toContainText(/Temporada\s*2/);
  await page.getByRole('link', { name: 'Clube', exact: true }).click();
  await expect(page.getByText(/Temporada 1: .+º na Série/)).toBeVisible();
});
