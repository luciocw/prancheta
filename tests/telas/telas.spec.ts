import { expect, test, type Page } from '@playwright/test';
import { novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import { novoJogoGridiron, timesDaCarreiraClassica } from '../../src/engine/gridiron/jogo/novo';
import { concluirSemana, pularSemanasSemJogo } from '../../src/engine/gridiron/jogo/semana';
import type { SaveGridiron } from '../../src/engine/gridiron/jogo/tipos';
import { gravarSave, gravarSaveGridiron } from '../e2e/ajuda';

const CELULAR = { width: 390, height: 780 };
const MESA = { width: 1280, height: 800 };

/** Mesma semente, mesmas telas: a carreira de referência no meio da primeira temporada. */
const futebol = (): SaveFutebol => {
  let s = novoJogo({
    semente: 1998,
    tecnicos: [{ nome: 'Lucio', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'mundo', pais: 'BR' },
    duracao: 'curta',
  });
  for (let i = 0; i < 6; i++) s = simularDataInteira(s);
  return s;
};

const gridiron = (): SaveGridiron => {
  let s = novoJogoGridiron({
    nomeTecnico: 'Lucio',
    timeId: timesDaCarreiraClassica()[0]?.id ?? '',
    semente: '1998',
  });
  for (let i = 0; i < 4; i++) s = pularSemanasSemJogo(concluirSemana(s));
  return s;
};

const conferir = async (page: Page, nome: string): Promise<void> => {
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(`${nome}.png`);
};

test.beforeEach(async ({ page }) => {
  await page.setViewportSize(CELULAR);
  // O desafio e a data dos saves dependem do dia: o relógio fica parado.
  await page.clock.setFixedTime(new Date('2026-12-26T12:00:00Z'));
});

test('abertura e opções', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('link', { name: 'Novo jogo' })).toBeVisible();
  await conferir(page, 'abertura');
  await page.goto('./#/opcoes');
  await expect(page.getByText('Velocidade padrão da rodada')).toBeVisible();
  await conferir(page, 'opcoes');
  await page.setViewportSize({ width: 1280, height: 1200 });
  await conferir(page, 'opcoes-atalhos');
});

test('futebol', async ({ page }) => {
  await gravarSave(page, futebol());
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Próximo jogo' })).toBeVisible();
  await conferir(page, 'futebol-mesa');
  for (const aba of ['Tabela', 'Mercado', 'Clube']) {
    await page.getByRole('link', { name: aba, exact: true }).click();
    await expect(page.getByRole('heading', { name: aba, exact: true })).toBeVisible();
    await conferir(page, `futebol-${aba.toLowerCase()}`);
  }
  await page.goto('./#/jogo');
  await page.setViewportSize(MESA);
  await conferir(page, 'futebol-mesa-desktop');
  await page.setViewportSize(CELULAR);
  await page.goto('./#/rodada');
  await page.getByRole('button', { name: 'Pular' }).click();
  await expect(page.getByRole('button', { name: 'Segundo tempo' })).toBeVisible();
  await conferir(page, 'futebol-intervalo');
});

test('futebol americano', async ({ page }) => {
  await gravarSaveGridiron(page, gridiron());
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar · futebol americano' }).click();
  await expect(page.getByRole('link', { name: 'Início' })).toBeVisible();
  await conferir(page, 'gridiron-inicio');
  for (const aba of ['Elenco', 'Plano', 'Mercado', 'Tabela', 'Clube']) {
    await page.getByRole('link', { name: aba, exact: true }).click();
    await expect(page.getByRole('link', { name: aba, exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await conferir(page, `gridiron-${aba.toLowerCase()}`);
  }
});
