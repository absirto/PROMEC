import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { abrir, medir } from './apoio';
import { lerDados, SEM_SESSAO, TELAS, type Tela } from './telas';

/**
 * Fumaça: cada tela abre sem erro, tem título, não rola para o lado e não corta texto,
 * nos quatro tamanhos. Deixa uma imagem e as medidas de cada tela em test-results/telas,
 * para a conferência visual e para o relatório de alvos de toque.
 */
const SAIDA = resolve(import.meta.dirname, '..', process.env.TELA_SAIDA ?? 'test-results', 'telas');

function fumaca(tela: Tela) {
  test(`${tela.id} (${tela.pagina})`, async ({ page }, info) => {
    const { erros } = await abrir(page, tela.rota(lerDados()));
    // A imagem vem antes das medidas: medir rola a tela e as áreas com rolagem própria.
    const pasta = resolve(SAIDA, info.project.name);
    mkdirSync(pasta, { recursive: true });
    await page.screenshot({ path: resolve(pasta, `${tela.id}.png`), fullPage: true });
    const m = await medir(page);
    writeFileSync(resolve(pasta, `${tela.id}.json`), JSON.stringify({ titulo: await page.title(), erros, ...m }, null, 2));

    expect(erros, 'erros no console').toEqual([]);
    // No portal do cliente o título leva o nome da oficina; nas demais telas, ProMEC.
    await expect(page, 'o título da aba diz qual é a tela').toHaveTitle(/.+ · .+/);
    expect(m.larguraConteudo, 'rolagem lateral').toBeLessThanOrEqual(m.larguraJanela + 1);
    expect(m.cortes, 'texto cortado').toEqual([]);
  });
}

test.describe('fumaça · telas com login', () => {
  for (const tela of TELAS.filter((t) => !t.publica)) fumaca(tela);
});

test.describe('fumaça · telas públicas', () => {
  test.use({ storageState: SEM_SESSAO });
  for (const tela of TELAS.filter((t) => t.publica)) fumaca(tela);
});
