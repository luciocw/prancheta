import { expect, test } from '@playwright/test';
import { novoJogoGridiron, timesDaCarreiraClassica } from '../../src/engine/gridiron/jogo/novo';
import { gravarSaveGridiron } from './ajuda';

/**
 * Há versões do Safari que ignoram `position: relative` na linha da tabela. O estilo abaixo imita
 * isso no Chromium: tocar num jogador tem de abrir aquele jogador, e não o último da lista.
 */
test('tocar numa linha abre o jogador dela, também no Safari', async ({ page }) => {
  await gravarSaveGridiron(
    page,
    novoJogoGridiron({
      nomeTecnico: 'Lucio',
      timeId: timesDaCarreiraClassica()[0]?.id ?? '',
      semente: '7',
    }),
  );
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar · futebol americano' }).click();
  await page.addStyleTag({ content: 'tr { position: static !important; }' });
  const ficha = page.getByRole('dialog');
  // O título da última coluna diz que a tela já trocou.
  for (const [aba, coluna] of [
    ['Elenco', 'Contrato'],
    ['Mercado', 'Pede'],
  ] as const) {
    await page.getByRole('link', { name: aba, exact: true }).click();
    await expect(page.getByRole('button', { name: 'Melhor escalação' })).toHaveCount(
      aba === 'Elenco' ? 1 : 0,
    );
    await expect(page.getByRole('columnheader', { name: coluna }).first()).toBeVisible();
    const linhas = page.locator('tbody tr');
    for (const i of [0, 3]) {
      const linha = linhas.nth(i);
      const nome = await linha.getByRole('button').innerText();
      // No nome e na ponta da linha, sem o Playwright desviar do que estiver por cima.
      for (const x of [60, 340]) {
        await linha.scrollIntoViewIfNeeded();
        const caixa = await linha.boundingBox();
        await page.mouse.click(x, (caixa?.y ?? 0) + (caixa?.height ?? 0) / 2);
        await expect(ficha.getByRole('heading').first()).toHaveText(nome);
        await ficha.getByRole('button', { name: 'Fechar' }).click();
      }
    }
  }
});
