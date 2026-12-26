import { expect, test, type Locator, type Page } from '@playwright/test';
import { novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import { novoJogoGridiron, timesDaCarreiraClassica } from '../../src/engine/gridiron/jogo/novo';
import { concluirSemana, pularSemanasSemJogo } from '../../src/engine/gridiron/jogo/semana';
import type { SaveGridiron } from '../../src/engine/gridiron/jogo/tipos';
import { gravarSave, gravarSaveGridiron } from './ajuda';

/**
 * No celular (Pixel 7), todo botão de avançar está na tela sem rolar. Joga a última rodada da
 * temporada e a virada nos dois esportes, conferindo cada botão no caminho.
 */

/** O botão está à vista e é tocado sem a página rolar. */
const tocarSemRolar = async (page: Page, botao: Locator): Promise<void> => {
  await expect(botao).toBeInViewport({ ratio: 1 });
  const antes = await page.evaluate(() => window.scrollY);
  await botao.click();
  expect(await page.evaluate(() => window.scrollY)).toBe(antes);
};

/** Futebol na véspera da última data da temporada (a simulação faz o resto). */
const futebolNaUltimaRodada = (): SaveFutebol => {
  let s = novoJogo({
    semente: 11,
    tecnicos: [{ nome: 'Lucio', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'mundo', pais: 'BR' },
    duracao: 'curta',
  });
  for (let i = 0; i < 200; i++) {
    const depois = simularDataInteira(s);
    if (depois.situacao === 'fimDeTemporada') return s;
    s = depois;
  }
  throw new Error('a temporada não acabou');
};

/** Gridiron na última semana antes do fim da temporada. */
const gridironNaUltimaSemana = (): SaveGridiron => {
  const primeiro = timesDaCarreiraClassica()[0];
  if (primeiro === undefined) throw new Error('sem D3');
  let s = novoJogoGridiron({ nomeTecnico: 'Lucio', timeId: primeiro.id, semente: 'sem-rolar' });
  for (let i = 0; i < 40; i++) {
    const depois = pularSemanasSemJogo(concluirSemana(s));
    if (depois.fase === 'fim') return s;
    s = depois;
  }
  throw new Error('a temporada não acabou');
};

test('futebol: rodada, intervalo e fim de temporada sem rolar', async ({ page }) => {
  test.setTimeout(120_000);
  await gravarSave(page, futebolNaUltimaRodada());
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar' }).click();

  await expect(page.getByRole('region', { name: 'Próximo jogo' })).toBeVisible();
  // Com desfalque, o técnico acerta o time antes de jogar.
  if (await page.getByRole('button', { name: 'JOGAR' }).isVisible())
    await page.getByRole('button', { name: 'Melhor escalação' }).click();
  await tocarSemRolar(page, page.getByRole('link', { name: 'JOGAR', exact: true }));

  await tocarSemRolar(page, page.getByRole('button', { name: 'Pular' }));
  const intervalo = page.getByRole('dialog', { name: 'Intervalo' });
  await expect(intervalo).toBeVisible();
  await tocarSemRolar(page, intervalo.getByRole('button', { name: 'Segundo tempo' }));
  await tocarSemRolar(page, page.getByRole('button', { name: 'Pular' }));
  await tocarSemRolar(page, page.getByRole('button', { name: 'Concluir rodada' }));

  await tocarSemRolar(page, page.getByRole('link', { name: 'Fim de temporada' }));
  await expect(page.getByText('Fim da temporada 1')).toBeVisible();
  await tocarSemRolar(page, page.getByRole('button', { name: 'Próximo' }));
  await expect(page.getByText('Como ficou o país')).toBeVisible();
  await tocarSemRolar(page, page.getByRole('button', { name: 'Próximo' }));
  await expect(page.getByText(/^Reputação \d+ → \d+/)).toBeVisible();
  await tocarSemRolar(page, page.getByRole('button', { name: 'Começar a próxima temporada' }));
  await expect(page.getByRole('region', { name: 'Meu clube' })).toContainText(/Temporada\s*2/);
  await expect(page.getByRole('link', { name: 'JOGAR', exact: true })).toBeInViewport();
});

test('gridiron: rodada, intervalo e fim de temporada sem rolar', async ({ page }) => {
  test.setTimeout(120_000);
  await gravarSaveGridiron(page, gridironNaUltimaSemana());
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar · futebol americano' }).click();

  const jogar = page.getByRole('link', { name: 'JOGAR', exact: true });
  await expect(page.getByRole('region', { name: 'Próximo jogo' })).toBeVisible();
  if (await jogar.isVisible()) {
    await tocarSemRolar(page, jogar);
    await tocarSemRolar(page, page.getByRole('button', { name: 'Pular' }));
    const intervalo = page.getByRole('dialog', { name: 'Intervalo' });
    await expect(intervalo).toBeVisible();
    await intervalo.getByRole('button', { name: 'Aéreo' }).click();
    await tocarSemRolar(page, intervalo.getByRole('button', { name: 'Segundo tempo' }));
    await tocarSemRolar(page, page.getByRole('button', { name: 'Pular' }));
    await tocarSemRolar(page, page.getByRole('button', { name: 'Concluir semana' }));
  } else {
    await tocarSemRolar(page, page.getByRole('button', { name: 'Avançar semana' }));
  }

  await expect(page.getByText('Fim da temporada 1')).toBeVisible();
  await tocarSemRolar(page, page.getByRole('button', { name: 'Próximo' }));
  await expect(page.getByText('Prêmios da temporada')).toBeVisible();
  await tocarSemRolar(page, page.getByRole('button', { name: 'Próximo' }));
  await expect(page.getByText('Campeões')).toBeVisible();
  await tocarSemRolar(page, page.getByRole('button', { name: 'Começar a próxima temporada' }));
  await expect(page.getByText('Entressafra')).toBeVisible();
  await tocarSemRolar(page, page.getByRole('button', { name: 'Próximo' }));
  // Com convites, fica onde está; demitido, aceita o primeiro convite.
  const pergunta = page.getByText('Quem escolhe os calouros?');
  const convites = page.getByRole('heading', { name: 'Convites' });
  await expect(pergunta.or(convites)).toBeVisible();
  if (await convites.isVisible()) {
    const ficar = page.getByRole('button', { name: 'Ficar onde estou' });
    await tocarSemRolar(
      page,
      (await ficar.isVisible()) ? ficar : page.getByRole('button', { name: 'Aceitar' }).first(),
    );
  }
  await expect(pergunta).toBeVisible();
  await tocarSemRolar(page, page.getByRole('button', { name: 'Deixar com o auxiliar' }));
  await expect(page.getByText('Quem chegou')).toBeVisible();
  await tocarSemRolar(page, page.getByRole('button', { name: 'Ir para a nova temporada' }));
  await expect(page.getByText(/Temporada 2/)).toBeVisible();
});
