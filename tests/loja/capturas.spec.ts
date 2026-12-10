import { readFileSync, writeFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { clubesDoModo, ID_HUMANO, novoJogo } from '../../src/engine/futebol/jogo/novo';
import { simularDataInteira } from '../../src/engine/futebol/jogo/rodada';
import { iniciarNovaTemporada } from '../../src/engine/futebol/jogo/temporada';
import type { SaveFutebol } from '../../src/engine/futebol/jogo/tipos';
import { gravarSave } from '../e2e/ajuda';

/**
 * Capturas reais para a loja (doc 05, seção 11): cinco telas do jogo de verdade, em 1080×2000,
 * na moldura das maquetes (fundo Gramado, manchete de duas linhas, celular e símbolo).
 * Rodar com `npm run capturas`; o resultado vai para `brand/loja/`.
 */

const SAIDA = 'brand/loja';
const TELAS = [
  { nome: 'rodada', l1: 'A RODADA INTEIRA,', l2: 'AO MESMO TEMPO' },
  { nome: 'escalacao', l1: 'ESCALE EM', l2: 'UM TOQUE' },
  { nome: 'tabela', l1: 'DA SÉRIE D', l2: 'AO TOPO' },
  { nome: 'mercado', l1: 'COMPRE, VENDA,', l2: 'FECHE O CAIXA' },
  { nome: 'trofeus', l1: 'UMA CARREIRA', l2: 'PARA CONTAR' },
] as const;

/** Uma carreira de duas temporadas no clube mais forte da Série D, e a terceira em andamento. */
const carreira = (): SaveFutebol => {
  const forte = clubesDoModo({ tipo: 'mundo', pais: 'BR' }).find(
    (c) => c.dados.pais === 'BR' && c.divisao === 4 && c.ordem === 1,
  );
  let s = novoJogo({
    semente: 1998,
    tecnicos: [{ nome: 'Lucio', inicio: { tipo: 'livre', clubeId: forte?.dados.id ?? '' } }],
    modo: { tipo: 'mundo', pais: 'BR' },
    duracao: 'completa',
  });
  for (let t = 0; t < 2; t++) {
    while (s.situacao === 'emAndamento') s = simularDataInteira(s);
    s = iniciarNovaTemporada(s);
    // Fica com os convites recusados: a carreira segue no mesmo clube.
    s = { ...s, convites: s.convites.filter((c) => c.tecnicoId !== ID_HUMANO) };
  }
  for (let k = 0; k < 9; k++) s = simularDataInteira(s);
  return s;
};

const foto = async (page: Page): Promise<string> =>
  (await page.screenshot({ type: 'png' })).toString('base64');

const moldura = (l1: string, l2: string, tela: string, simbolo: string): string => `
<div style="width:1290px;height:2796px;background:#1F6B3A;position:relative;overflow:hidden;
  font-family:'Barlow Condensed',sans-serif;font-weight:800;">
  <div style="position:absolute;inset:0;opacity:.07;
    background:
      radial-gradient(circle at 50% 1398px, transparent 238px, #FBF6E6 240px, #FBF6E6 244px, transparent 246px),
      linear-gradient(#FBF6E6,#FBF6E6) 0 1396px/100% 4px no-repeat;"></div>
  <div style="position:absolute;top:120px;width:100%;text-align:center;font-size:150px;line-height:150px;
    letter-spacing:-0.01em;color:#F2EAD3;">${l1}</div>
  <div style="position:absolute;top:270px;width:100%;text-align:center;font-size:150px;line-height:150px;
    letter-spacing:-0.01em;color:#F2C230;">${l2}</div>
  <div style="position:absolute;left:145px;top:520px;width:1000px;height:1908px;border-radius:66px;
    background:#1B1B1F;padding:28px;box-sizing:border-box;">
    <img src="data:image/png;base64,${tela}" style="width:944px;height:1852px;border-radius:40px;
      display:block;object-fit:cover;object-position:top;" />
  </div>
  <img src="data:image/svg+xml;base64,${simbolo}" style="position:absolute;right:40px;bottom:60px;width:150px;" />
</div>`;

test('capturas reais para a loja', async ({ page }) => {
  test.setTimeout(240_000);
  await gravarSave(page, carreira());
  await page.goto('./');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByText('Manchete').waitFor();

  const telas: Record<string, string> = {};
  await page.getByRole('link', { name: 'Elenco', exact: true }).click();
  await page.getByRole('button', { name: 'Melhor escalação' }).click();
  await page.waitForTimeout(400);
  telas.escalacao = await foto(page);

  await page.getByRole('link', { name: 'Tabela', exact: true }).click();
  await page.waitForTimeout(400);
  telas.tabela = await foto(page);

  await page.getByRole('link', { name: 'Mercado', exact: true }).click();
  await page.waitForTimeout(400);
  telas.mercado = await foto(page);

  await page.getByRole('link', { name: 'Clube', exact: true }).click();
  await page.getByText('Sala de troféus').scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    window.scrollBy(0, -120);
  });
  await page.waitForTimeout(400);
  telas.trofeus = await foto(page);

  await page.getByRole('link', { name: 'JOGAR', exact: true }).click();
  await page.getByRole('button', { name: 'Pular' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Segundo tempo' }).click();
  await page.getByRole('button', { name: '4×' }).click();
  await page.waitForTimeout(6000);
  telas.rodada = await foto(page);

  const simbolo = readFileSync('brand/simbolo.svg').toString('base64');
  await page.setViewportSize({ width: 1290, height: 2796 });
  for (const [i, t] of TELAS.entries()) {
    const tela = telas[t.nome] ?? '';
    writeFileSync(`${SAIDA}/tela-${t.nome}.png`, Buffer.from(tela, 'base64'));
    await page.evaluate(
      (html) => {
        document.body.innerHTML = html;
        document.body.style.margin = '0';
      },
      moldura(t.l1, t.l2, tela, simbolo),
    );
    await page.waitForTimeout(300);
    const png = await page.screenshot({ clip: { x: 0, y: 0, width: 1290, height: 2796 } });
    writeFileSync(`${SAIDA}/loja-captura-${String(i + 1)}-${t.nome}.png`, png);
  }
});
