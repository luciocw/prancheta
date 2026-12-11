import type { Page } from '@playwright/test';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import type { SaveGridiron } from '../../src/engine/gridiron/jogo/tipos';

/** Grava um save no espaço automático do aparelho, como o jogo faz. */
export const gravarSave = async (page: Page, save: SaveFutebol): Promise<void> => {
  await page.goto('./');
  await page.evaluate(async (dados: SaveFutebol) => {
    await new Promise<void>((ok, erro) => {
      // Mesma estrutura do jogo (versão 3 do banco: saves, edições de times e gridiron).
      const pedido = indexedDB.open('prancheta', 3);
      pedido.onupgradeneeded = () => {
        const db = pedido.result;
        if (!db.objectStoreNames.contains('saves'))
          db.createObjectStore('saves', { keyPath: 'espaco' });
        if (!db.objectStoreNames.contains('edicoes'))
          db.createObjectStore('edicoes', { keyPath: 'esporte' });
        if (!db.objectStoreNames.contains('gridiron'))
          db.createObjectStore('gridiron', { keyPath: 'espaco' });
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

/** Grava uma carreira do gridiron no espaço automático, como o jogo faz. */
export const gravarSaveGridiron = async (page: Page, save: SaveGridiron): Promise<void> => {
  await page.goto('./');
  await page.evaluate(async (dados: SaveGridiron) => {
    await new Promise<void>((ok, erro) => {
      const pedido = indexedDB.open('prancheta', 3);
      pedido.onupgradeneeded = () => {
        const db = pedido.result;
        if (!db.objectStoreNames.contains('saves'))
          db.createObjectStore('saves', { keyPath: 'espaco' });
        if (!db.objectStoreNames.contains('edicoes'))
          db.createObjectStore('edicoes', { keyPath: 'esporte' });
        if (!db.objectStoreNames.contains('gridiron'))
          db.createObjectStore('gridiron', { keyPath: 'espaco' });
      };
      pedido.onerror = () => {
        erro(new Error('sem banco'));
      };
      pedido.onsuccess = () => {
        const tx = pedido.result.transaction('gridiron', 'readwrite');
        tx.objectStore('gridiron').put({ espaco: 'auto', salvoEm: Date.now(), dados });
        tx.oncomplete = () => {
          ok();
        };
      };
    });
  }, save);
};

/** O Clube não é mais aba: abre pelo cartão Situação, no Início. */
export const abrirClube = async (page: Page): Promise<void> => {
  await page
    .getByRole('navigation', { name: 'Seções do jogo' })
    .getByRole('link', { name: 'Início' })
    .click();
  await page.getByRole('link', { name: /Clube ›/ }).click();
};

/** O Início está na tela (o cartão do próximo jogo é o primeiro). */
export const noInicio = (page: Page) => page.getByRole('heading', { name: 'Próximo jogo' });
