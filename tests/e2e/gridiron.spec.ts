import { expect, test, type Page } from '@playwright/test';

const comecarCarreira = async (page: Page): Promise<void> => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Novo jogo' }).click();
  await page.getByRole('button', { name: 'Futebol americano' }).click();
  await page.getByRole('textbox', { name: 'Seu nome de técnico' }).fill('Lucio');
  await page.getByRole('button', { name: 'Começar' }).click();
  // O nome da liga também está na tela de Novo jogo: o menu é que diz que a carreira abriu.
  await expect(page.getByRole('link', { name: 'Início', exact: true })).toBeVisible();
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
    // A semana é calculada fora da tela, e o endereço muda antes dela: espera a tela seguinte.
    const inicio = page.getByRole('link', { name: 'Início', exact: true });
    await expect(inicio.or(page.getByText('Fim da temporada 1'))).toBeVisible();
    return;
  }
  await page.getByRole('button', { name: 'Avançar semana' }).click();
  await expect(page.getByText('Passando a semana…')).toHaveCount(0);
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
  await page.getByRole('link', { name: 'Início', exact: true }).click();
  await jogarSemana(page);
  await expect(page.getByText('Sem 2')).toBeVisible();
});

test('pedido de tempo: muda o plano no meio do jogo, uma vez por tempo', async ({ page }) => {
  await comecarCarreira(page);
  await page.getByRole('link', { name: 'JOGAR', exact: true }).click();
  const tempo = page.getByRole('button', { name: 'Tempo', exact: true });
  await tempo.click();
  const janela = page.getByRole('dialog', { name: 'Pedir tempo' });
  // Fechar não gasta o pedido.
  await janela.getByRole('button', { name: 'Fechar janela' }).click();
  await tempo.click();
  await janela.getByRole('button', { name: 'Aéreo' }).click();
  await janela.getByRole('button', { name: 'Voltar ao jogo' }).click();
  await expect(tempo).toBeDisabled();
  await page.getByRole('button', { name: 'Pular' }).click();
  await page.getByRole('button', { name: 'Segundo tempo' }).click();
  await expect(tempo).toBeEnabled();
});

test('gestão no gridiron: dispensa, contrata, escala, vê propostas de troca e as regras', async ({
  page,
}) => {
  await comecarCarreira(page);
  await expect(page.getByText('Meta: terminar em 1º da região')).toBeVisible();
  const ficha = page.getByRole('dialog');

  // Abre espaço: dispensar antes da primeira rodada é de graça.
  await page.getByRole('link', { name: 'Elenco', exact: true }).click();
  await expect(page.getByText('40 de 45')).toBeVisible();
  const linhas = page.getByRole('region', { name: 'Ataque' }).getByRole('row');
  await linhas.nth(3).getByRole('button').click();
  await ficha.getByRole('button', { name: 'Dispensar' }).click();
  await expect(ficha.getByText('não custa nada')).toBeVisible();
  await ficha.getByRole('button', { name: 'Dispensar jogador' }).click();
  await expect(page.getByText('39 de 45')).toBeVisible();

  // Um reserva vira titular e a melhor escalação desfaz.
  await page.getByRole('region', { name: 'Defesa' }).getByRole('button').nth(6).click();
  await ficha.getByRole('button', { name: 'Pôr de titular' }).click();
  await expect(page.getByText('(fixo)')).toBeVisible();
  await page.getByRole('button', { name: 'Melhor escalação' }).click();
  await expect(page.getByText('(fixo)')).toHaveCount(0);

  // Contrata um chutador, que é barato.
  await page.getByRole('link', { name: 'Mercado', exact: true }).click();
  await page.getByRole('combobox', { name: 'Posição' }).selectOption('K');
  await page.getByRole('row').nth(1).getByRole('button').click();
  await ficha.getByRole('button', { name: 'Contratar' }).click();
  // Um rival pode disputar o jogador: cobre os lances até ele desistir.
  const contratado = page.getByText('40 de 45');
  const cobrir = ficha.getByRole('button', { name: /^Cobrir/ });
  await expect(async () => {
    if (await cobrir.isVisible()) await cobrir.click({ timeout: 1000 });
    await expect(contratado).toBeVisible({ timeout: 200 });
  }).toPass();

  await page.getByRole('combobox', { name: 'Posição' }).selectOption('');
  await page.getByRole('button', { name: 'Trocas' }).click();
  await page.getByRole('row').nth(4).getByRole('button').click();
  await expect(ficha).toBeVisible();
  await ficha.getByRole('button', { name: 'Fechar' }).click();

  await page.getByRole('link', { name: 'Tabela', exact: true }).click();
  await expect(page.getByText('Os 2 vencedores sobem para a D2')).toBeVisible();
});

test('joga a temporada inteira do gridiron e vira para a seguinte', async ({ page }) => {
  test.setTimeout(240_000);
  await comecarCarreira(page);
  const fim = page.getByText('Fim da temporada 1');
  for (let i = 0; i < 30 && !(await fim.isVisible()); i++) await jogarSemana(page);
  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(page.getByText('Melhor jogador')).toBeVisible();
  await page.getByRole('button', { name: 'Próximo' }).click();
  await expect(page.getByText('Campeões')).toBeVisible();
  await page.getByRole('button', { name: 'Começar a próxima temporada' }).click();
  await expect(page.getByText('Entressafra')).toBeVisible();
  await page.getByRole('button', { name: 'Próximo' }).click();
  // Os convites, quando há, vêm antes dos calouros.
  const pergunta = page.getByText('Quem escolhe os calouros?');
  const convites = page.getByRole('heading', { name: 'Convites' });
  await expect(pergunta.or(convites)).toBeVisible();
  if (await convites.isVisible()) {
    const ficar = page.getByRole('button', { name: 'Ficar onde estou' });
    if (await ficar.isVisible()) await ficar.click();
    else await page.getByRole('button', { name: 'Aceitar' }).first().click();
  }
  await page.getByRole('button', { name: 'Deixar com o auxiliar' }).click();
  await page.getByRole('button', { name: 'Ir para a nova temporada' }).click();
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
