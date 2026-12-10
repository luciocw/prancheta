// Gera os ícones PNG do app a partir dos SVG de brand/ (o iPhone e o Android exigem PNG).
// Uso: npm run icones   (precisa do Chromium do Playwright)
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const raiz = join(import.meta.dirname, '..');
const saida = join(raiz, 'public', 'icones');
mkdirSync(saida, { recursive: true });

const alvos = [
  { svg: 'icone.svg', png: 'icone-192.png', lado: 192 },
  { svg: 'icone.svg', png: 'icone-512.png', lado: 512 },
  { svg: 'icone-maskable.svg', png: 'icone-maskable-512.png', lado: 512 },
  { svg: 'icone-maskable.svg', png: 'apple-touch-icon.png', lado: 180 },
];

const navegador = await chromium.launch();
for (const { svg, png, lado } of alvos) {
  const pagina = await navegador.newPage({
    viewport: { width: lado, height: lado },
    deviceScaleFactor: 1,
  });
  const conteudo = readFileSync(join(raiz, 'brand', svg), 'utf8');
  await pagina.setContent(
    `<html><body style="margin:0"><div style="width:${lado}px;height:${lado}px">${conteudo.replace(
      /width="\d+" height="\d+"/,
      `width="${lado}" height="${lado}"`,
    )}</div></body></html>`,
  );
  await pagina.screenshot({ path: join(saida, png), omitBackground: true });
  await pagina.close();
  console.log(`public/icones/${png}`);
}
await navegador.close();
