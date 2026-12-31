import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from '@playwright/test';
import { abrir } from './apoio';
import { lerDados, SEM_SESSAO, TELAS, type Tela } from './telas';

/**
 * Tira as imagens dos manuais (docs/manual/img) com os mesmos dados dos testes de tela.
 * Só roda por `npm run manual:telas`: no computador grava `<id>.png` e, no celular, `<id>-celular.png`.
 */
const MANUAIS = resolve(import.meta.dirname, '../../../docs/manual');
const SAIDA = resolve(MANUAIS, 'img');

/** Só as imagens que algum manual cita: o que ninguém mostra não vai para o repositório. */
const CITADAS = new Set(
  readdirSync(MANUAIS)
    .filter((a) => a.endsWith('.md'))
    .flatMap((a) => [...readFileSync(resolve(MANUAIS, a), 'utf8').matchAll(/\]\(img\/([\w-]+\.png)\)/g)].map((m) => m[1]!))
);

function imagem(tela: Tela) {
  test(`imagem do manual · ${tela.id}`, async ({ page }, info) => {
    test.skip(!process.env.MANUAL, 'rode com npm run manual:telas');
    const arquivo = `${tela.id}${info.project.name === 'celular' ? '-celular' : ''}.png`;
    test.skip(!CITADAS.has(arquivo), 'nenhum manual cita esta imagem');
    await abrir(page, tela.rota(lerDados()));
    mkdirSync(SAIDA, { recursive: true });
    await page.screenshot({ path: resolve(SAIDA, arquivo) });
  });
}

test.describe('manual · telas com login', () => {
  for (const tela of TELAS.filter((t) => !t.publica)) imagem(tela);
});

test.describe('manual · telas públicas', () => {
  test.use({ storageState: SEM_SESSAO });
  for (const tela of TELAS.filter((t) => t.publica)) imagem(tela);
});
