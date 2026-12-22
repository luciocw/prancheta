import { expect, test, type Page } from '@playwright/test';

const comecarCarreira = async (page: Page): Promise<void> => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Novo jogo' }).click();
  await page.getByRole('button', { name: 'Futebol americano' }).click();
  await page.getByRole('textbox', { name: 'Seu nome de técnico' }).fill('Lucio');
  await page.getByRole('button', { name: 'Começar' }).click();
  await expect(page.getByText('Grande Liga Brasileira D3').first()).toBeVisible();
};

/** Joga a semana: rodada ao vivo (com o intervalo) ou, sem jogo, avança. */
const jogarSemana = async (page: Page): Promise<void> => {
  const jogar = page.getByRole('link', { name: 'JOGAR', exact: true });
  if (await jogar.isVisible()) {
    await jogar.click();
    await page.getByRole('button', { name: 'Pular' }).click();
    await page.getByRole('button', { name: 'Segundo tempo' }).click();
    await page.getByRole('button', { name: 'Pular' }).click();
    await page.getByRole('button', { name: 'Concluir semana' }).click();
    return;
  }
  await page.getByRole('button', { name: 'Avançar semana' }).click();
};

test('carreira no gridiron: começa na D3, joga uma semana ao vivo e muda o plano', async ({
  page,
}) => {
  await comecarCarreira(page);
  await page.getByRole('link', { name: 'Plano', exact: true }).click();
  await page.getByRole('button', { name: 'Aéreo' }).click();
  await expect(page.getByText('Você vai passar mais')).toBeVisible();
  await page.getByRole('link', { name: 'Tabela', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Grande Liga Brasileira D3' })).toBeVisible();
  await page.getByRole('link', { name: 'Clube', exact: true }).click();
  await expect(page.getByText('você está aqui')).toBeVisible();
  await page.getByRole('link', { name: 'Escritório', exact: true }).click();
  await jogarSemana(page);
  await expect(page.getByText('Sem 2')).toBeVisible();
});

test('joga a temporada inteira do gridiron e vira para a seguinte', async ({ page }) => {
  test.setTimeout(240_000);
  await comecarCarreira(page);
  const fim = page.getByText('Fim da temporada 1');
  for (let i = 0; i < 30 && !(await fim.isVisible()); i++) await jogarSemana(page);
  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(page.getByText('Campeões')).toBeVisible();
  await page.getByRole('button', { name: 'Começar a próxima temporada' }).click();
  await expect(page.getByText('Entressafra')).toBeVisible();
  const ir = page.getByRole('button', { name: 'Ir para a nova temporada' });
  if (await ir.isVisible()) await ir.click();
  else {
    await page.getByRole('button', { name: 'Próximo' }).click();
    const ficar = page.getByRole('button', { name: 'Ficar onde estou' });
    if (await ficar.isVisible()) await ficar.click();
    else await page.getByRole('button', { name: 'Aceitar' }).first().click();
  }
  await expect(page.getByText('Temporada 2')).toBeVisible();
  // A carreira fica salva no aparelho e volta pela Abertura.
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar · futebol americano' }).click();
  await expect(page.getByText('Temporada 2')).toBeVisible();
});

test('editor do gridiron: edita um time da D3, compartilha o link e o time aparece no novo jogo', async ({
  page,
  browser,
}) => {
  await page.goto('./#/editor');
  await page.getByRole('button', { name: 'Futebol americano' }).click();
  await page.getByRole('button', { name: /Caxias do Sul Vinhateiros/ }).click();
  await page.getByRole('textbox', { name: 'Nome' }).fill('Capivaras do Norte');
  await expect(page.getByRole('button', { name: 'Losango' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Edição salva.')).toBeVisible();
  await page.getByRole('button', { name: 'Gerar link' }).click();
  const link = await page.getByRole('textbox', { name: 'Seu link' }).inputValue();
  expect(link).toContain('#/editor?times=G1.');

  const outro = await browser.newContext();
  const pagina = await outro.newPage();
  await pagina.goto(link);
  await expect(pagina.getByText('Você recebeu 1 time editado')).toBeVisible();
  await pagina.getByRole('button', { name: 'Usar estes times' }).click();
  await expect(pagina.getByText('Pacote importado.')).toBeVisible();
  await pagina.goto(link.replace(/#.*$/u, '#/novo'));
  await pagina.getByRole('button', { name: 'Futebol americano' }).click();
  await pagina.getByRole('button', { name: 'Escolha livre' }).click();
  await expect(pagina.getByRole('button', { name: /Capivaras do Norte/ })).toBeVisible();
  await outro.close();
});
