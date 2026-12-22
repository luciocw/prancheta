import { expect, test } from '@playwright/test';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { gravarSave } from './ajuda';

const depoisDaPrimeiraRodada = simularDataInteira(
  novoJogo({
    semente: 7,
    tecnicos: [{ nome: 'Lucio', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'mundo', pais: 'BR' },
    duracao: 'curta',
  }),
);

test('leilão: abre pelo aviso da mesa, disputa e volta', async ({ page }) => {
  expect(depoisDaPrimeiraRodada.vez).toBe(ID_HUMANO);
  await gravarSave(page, depoisDaPrimeiraRodada);
  await page.goto('./');
  await page.reload();
  await page.getByRole('button', { name: 'Continuar' }).click();

  // O leilão não abre sozinho, e o JOGAR continua à mão.
  const janela = page.getByRole('dialog', { name: /Leilão/ });
  await expect(page.getByRole('link', { name: 'JOGAR', exact: true })).toBeVisible();
  await expect(janela).toBeHidden();
  await page.getByRole('link', { name: 'Leilão: 2 jogadores' }).click();
  await expect(janela).toBeVisible();

  // Os atalhos do jogo não valem com a janela aberta.
  await page.keyboard.press('t');
  await expect(janela).toBeVisible();

  await page.getByRole('button', { name: 'Abrir os lances' }).click();
  await page.getByRole('button', { name: /^Oferecer/ }).click();
  await expect(page.getByRole('button', { name: 'O lance é seu' })).toBeVisible();
  // Cobre os rivais até o martelo bater.
  const proximo = page.getByRole('button', { name: 'Próximo jogador' });
  while (!(await proximo.isVisible())) {
    const cobrir = page.getByRole('button', { name: /^Oferecer/ });
    if (await cobrir.isVisible()) await cobrir.click({ timeout: 1000 }).catch(() => undefined);
    await page.waitForTimeout(200);
  }
  await expect(janela.getByText('Vendido! O jogador é seu.')).toBeVisible();
  const nome = (await janela.getByRole('heading', { level: 3 }).textContent()) ?? '';
  await proximo.click();
  await expect(janela.getByRole('heading', { level: 3 })).not.toHaveText(nome);
  await page.getByRole('button', { name: 'Sair do leilão' }).click();

  await expect(janela).toBeHidden();
  await expect(page.getByRole('link', { name: /^Leilão/ })).toBeHidden();
  await page.getByRole('link', { name: `Ficha de ${nome}` }).click();
  await expect(page.getByText(/Veio de leilão: não pode ser vendido/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Vender para fora/ })).toBeHidden();
});
