import { expect, test, type Page } from '@playwright/test';
import { aceitarConvite } from '../../src/engine/futebol/carreira/carreira';
import { clubeDoTecnico } from '../../src/engine/futebol/jogo/consultas';
import { ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';

/** Grava um save no espaço automático do aparelho, como o jogo faz. */
const gravarSave = async (page: Page, save: SaveFutebol): Promise<void> => {
  await page.goto('./');
  await page.evaluate(async (dados: SaveFutebol) => {
    await new Promise<void>((ok, erro) => {
      const pedido = indexedDB.open('prancheta', 1);
      pedido.onupgradeneeded = () => {
        pedido.result.createObjectStore('saves', { keyPath: 'espaco' });
      };
      pedido.onerror = () => {
        erro(new Error('sem banco'));
      };
      pedido.onsuccess = () => {
        const tx = pedido.result.transaction('saves', 'readwrite');
        tx.objectStore('saves').put({
          espaco: 'auto',
          salvoEm: Date.now(),
          resumo: {
            espaco: 'auto',
            salvoEm: Date.now(),
            tecnico: 'Lucio',
            clube: '',
            temporada: 1,
            semana: 12,
          },
          dados,
        });
        tx.oncomplete = () => {
          ok();
        };
      };
    });
  }, save);
};

test('técnico demitido aceita um convite e segue o jogo', async ({ page }) => {
  test.setTimeout(90_000);
  let s = novoJogo({
    semente: 4,
    tecnicos: [{ nome: 'Lucio', inicio: { tipo: 'sorteio' } }],
    modo: { tipo: 'mundo', pais: 'BR' },
    duracao: 'completa',
  });
  for (let k = 0; k < 10; k++) s = simularDataInteira(s);
  const clube = clubeDoTecnico(s, ID_HUMANO);
  if (clube === undefined) throw new Error('sem clube');
  s = simularDataInteira({
    ...s,
    clubes: {
      ...s.clubes,
      [clube.id]: { ...clube, diretoria: { confianca: 0, baixa: 5, jogos: 10 } },
    },
  });
  expect(s.tecnicos[ID_HUMANO]?.clubeId).toBeNull();
  // Confere no motor que aceitar funciona com este save, antes de testar a tela.
  expect(
    aceitarConvite(s, ID_HUMANO, s.convites[0]?.clubeId ?? '').tecnicos[ID_HUMANO]?.clubeId,
  ).not.toBeNull();
  await gravarSave(page, s);

  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('Sem clube', { exact: true })).toBeVisible();
  await expect(page.getByText(/Demitido do .+ pelos resultados/)).toBeVisible();
  await page.getByRole('button', { name: 'Aceitar' }).first().click();
  await expect(page.getByText('Manchete')).toBeVisible();
  await page.getByRole('link', { name: 'Clube', exact: true }).click();
  await expect(page.getByText(/demitido do .+ pelos resultados/)).toBeVisible();
  await expect(page.getByText(/assumiu o /)).toBeVisible();

  await page.getByRole('link', { name: 'JOGAR', exact: true }).click();
  await page.getByRole('button', { name: 'Pular' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Segundo tempo' }).click();
  await page.getByRole('button', { name: 'Pular' }).click();
  await page.getByRole('button', { name: 'Concluir rodada' }).click();
  await expect(page.getByText('Manchete')).toBeVisible();
});

test('dois técnicos jogam uma rodada passando o aparelho', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('./');
  await page.getByRole('link', { name: 'Novo jogo' }).click();
  await page.getByRole('textbox', { name: 'Seu nome de técnico' }).fill('Ana');
  await page.getByRole('button', { name: '+ Outro técnico no mesmo aparelho' }).click();
  await page.getByRole('textbox', { name: 'Nome do técnico 2' }).fill('Bia');
  await page.getByRole('button', { name: 'Começar' }).click();
  await page.getByRole('button', { name: 'Assumir o cargo' }).click({ timeout: 10_000 });
  await expect(page.getByText('Bia', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Assumir o cargo' }).click({ timeout: 10_000 });
  await expect(page.getByText('Técnico: Ana')).toBeVisible();

  await page.getByRole('link', { name: 'JOGAR', exact: true }).click();
  await expect(page.getByText('Passe o aparelho para')).toBeVisible();
  await page.getByRole('button', { name: 'Sou Bia, continuar' }).click();
  await expect(page.getByText('Técnico: Bia')).toBeVisible();
  await page.getByRole('link', { name: 'JOGAR', exact: true }).click();

  await page.getByRole('button', { name: 'Pular' }).click();
  const painel = page.getByRole('dialog');
  await expect(painel.getByText(/vez de Ana/)).toBeVisible();
  await painel.getByRole('button', { name: 'Próximo técnico' }).click();
  await expect(painel.getByText(/vez de Bia/)).toBeVisible();
  await painel.getByRole('button', { name: 'Segundo tempo' }).click();
  await page.getByRole('button', { name: 'Pular' }).click();
  await page.getByRole('button', { name: 'Concluir rodada' }).click();

  // Na rodada seguinte, quem começou passa para o fim da fila.
  await expect(page.getByText('Técnico: Bia')).toBeVisible();
});
