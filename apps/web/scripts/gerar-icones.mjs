// Gera os ícones do aplicativo (public/favicon.svg e public/icones/*.png) a partir do mesmo desenho.
// Usa o Chrome da máquina pelo Playwright: `node scripts/gerar-icones.mjs` dentro de apps/web.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const LARANJA = '#FF6A00', PRETO = '#0A0A0A';
const publica = resolve(import.meta.dirname, '../public');

/** Engrenagem do logotipo, numa caixa de 32. `raio` arredonda o fundo e `escala` encolhe o desenho (área segura). */
const svg = (raio, escala, traco = 2.6) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${raio}" fill="${LARANJA}"/>` +
  `<g transform="translate(16 16) scale(${escala}) translate(-16 -16)" fill="none" stroke="${PRETO}" stroke-width="${traco}" stroke-linecap="round">` +
  '<circle cx="16" cy="16" r="8"/><circle cx="16" cy="16" r="3"/>' +
  '<path d="M16 4v4M16 24v4M4 16h4M24 16h4M7.5 7.5l2.8 2.8M21.7 21.7l2.8 2.8M7.5 24.5l2.8-2.8M21.7 10.3l2.8-2.8"/></g></svg>';

const ARQUIVOS = [
  ['icones/icone-192.png', 192, svg(8, 0.82)],
  ['icones/icone-512.png', 512, svg(8, 0.82)],
  // Mascarável: fundo até a borda e desenho dentro da área segura, porque o sistema recorta o ícone.
  ['icones/icone-mascaravel-512.png', 512, svg(0, 0.6)],
  ['icones/apple-touch-icon.png', 180, svg(0, 0.72)]
];

mkdirSync(resolve(publica, 'icones'), { recursive: true });
writeFileSync(resolve(publica, 'favicon.svg'), `${svg(9, 0.82)}\n`);

const navegador = await chromium.launch({ channel: 'chrome' });
for (const [arquivo, lado, desenho] of ARQUIVOS) {
  const pagina = await navegador.newPage({ viewport: { width: lado, height: lado } });
  await pagina.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${lado}px;height:${lado}px}</style>${desenho}`);
  await pagina.screenshot({ path: resolve(publica, arquivo), omitBackground: true });
  await pagina.close();
  console.log(arquivo, lado);
}
await navegador.close();
