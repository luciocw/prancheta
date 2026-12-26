import { expect, test } from '@playwright/test';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import { gravarSave } from './ajuda';

const segundaTemporada = ((): SaveFutebol => {
  let s = novoJogo({
    semente: 21,
    tecnicos: [{ nome: 'Lucio', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'classico', divisoes: 4, continental: false },
    duracao: 'curta',
  });
  while (s.situacao === 'emAndamento') s = simularDataInteira(s);
  s = iniciarNovaTemporada(s);
  const clube = s.clubes[s.tecnicos[ID_HUMANO]?.clubeId ?? ''];
  return clube === undefined
    ? s
    : {
        ...s,
        clubes: {
          ...s.clubes,
          [clube.id]: { ...clube, financas: { ...clube.financas, saldo: 5_000_000 } },
        },
      };
})();

test('peneira da base pelo aviso da mesa e um empréstimo no mercado', async ({ page }) => {
  await gravarSave(page, segundaTemporada);
  await page.goto('./');
  await page.reload();
  await page.getByRole('button', { name: 'Continuar' }).click();

  const aviso = page.getByRole('link', { name: /A base tem garotos/ });
  await aviso.click();
  const janela = page.getByRole('region', { name: 'Peneira da base' });
  const garotos = janela.getByRole('table').getByRole('button');
  await expect(garotos).toHaveCount(6);
  await garotos.nth(0).click();
  await garotos.nth(3).click();
  await expect(garotos.nth(1)).toBeDisabled();
  await janela.getByRole('button', { name: 'Subir os escolhidos (2 de 2)' }).click();
  await expect(aviso).toBeHidden();

  await page.getByRole('link', { name: 'Mercado', exact: true }).click();
  await page.getByRole('tab', { name: 'Empréstimos' }).click();
  await page
    .getByRole('button', { name: /^Trazer .* emprestado$/ })
    .last()
    .click();
  await expect(page.getByRole('status')).toContainText('chegou emprestado');
  await expect(page.getByText('Você tem 1 de 3')).toBeVisible();
});
