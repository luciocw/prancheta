import { expect, test } from '@playwright/test';
import { novoJogoGridiron, timesDaCarreiraClassica } from '../../src/engine/gridiron/jogo/novo';
import { concluirSemana, encerrarTemporada } from '../../src/engine/gridiron/jogo/semana';
import type { SaveGridiron } from '../../src/engine/gridiron/jogo/tipos';
import type { LigaGridiron } from '../../src/data/tipos';
import { gravarSaveGridiron } from './ajuda';

/** Temporada encerrada e sem convites: falta só escolher os calouros. */
const naEscolha = (liga: LigaGridiron): SaveGridiron => {
  const semente = 'calouros';
  const d3 = timesDaCarreiraClassica()[1]?.id ?? '';
  const timeId =
    novoJogoGridiron({ nomeTecnico: 'L', timeId: d3, semente }).times.filter(
      (t) => t.liga === liga,
    )[5]?.id ?? d3;
  let s = novoJogoGridiron({ nomeTecnico: 'L', timeId, semente });
  for (let i = 0; i < 40 && s.fase === 'temporada'; i++) s = concluirSemana(s);
  s = encerrarTemporada(s);
  return { ...s, tecnico: { ...s.tecnico, timeId, convites: [] } };
};

test('draft: escolhe, fecha o jogo no meio, volta na mesma escolha e o auxiliar termina', async ({
  page,
}) => {
  await gravarSaveGridiron(page, naEscolha('US1'));
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar · futebol americano' }).click();
  await page.getByRole('button', { name: 'Escolher os calouros' }).click();
  // Antes de começar, desce no draft e ganha uma escolha a mais.
  await expect(page.getByText('O draft vai começar')).toBeVisible();
  await page.getByRole('button', { name: 'Trocar escolha' }).click();
  await page
    .getByRole('region', { name: 'Descer e ganhar uma escolha' })
    .getByRole('button')
    .first()
    .click();
  await page.getByRole('button', { name: 'Começar o draft' }).click();
  await expect(page.getByText(/^Rodada 1 · escolha/)).toBeVisible();

  const primeiro = page.locator('tbody button').first();
  const nome = (await primeiro.textContent()) ?? '';
  await primeiro.click();
  const escolher = page.getByRole('button', { name: `Escolher ${nome}` });
  await expect(escolher).toBeInViewport({ ratio: 1 });
  await escolher.click();
  await expect(page.getByText(/^Rodada 2 · escolha/)).toBeVisible();

  // Dá tempo de gravar e volta pela abertura.
  await page.waitForTimeout(500);
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar · futebol americano' }).click();
  await expect(page.getByText(/^Rodada 2 · escolha/)).toBeVisible();
  await expect(page.getByText(`Seus: ${nome}`)).toBeVisible();

  await page.getByRole('button', { name: 'Auxiliar termina' }).click();
  await expect(page.getByText('Calouros: 8')).toBeVisible();
  await expect(page.getByRole('cell', { name: nome })).toBeVisible();
  await page.getByRole('button', { name: 'Ir para a nova temporada' }).click();
  await expect(page.getByText(/Temporada 2/)).toBeVisible();
});

test('peneira: marca até cinco e só eles ficam', async ({ page }) => {
  await gravarSaveGridiron(page, naEscolha('BR'));
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar · futebol americano' }).click();
  await page.getByRole('button', { name: 'Escolher os calouros' }).click();
  await expect(page.getByText('0 de 5 marcados')).toBeVisible();
  const linhas = page.locator('tbody button');
  for (let i = 0; i < 6; i++) await linhas.nth(i).click();
  await expect(page.getByText('5 de 5 marcados')).toBeVisible();
  await linhas.nth(0).click();
  await page.getByRole('button', { name: 'Ficar com os 4' }).click();
  await expect(page.getByText('Calouros: 4')).toBeVisible();
});
