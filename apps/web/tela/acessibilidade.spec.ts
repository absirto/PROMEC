import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { abrir } from './apoio';
import { lerDados, SEM_SESSAO, TELAS, type Tela } from './telas';

/**
 * Verificação automática de acessibilidade (axe, WCAG 2.2 A e AA) em todas as telas,
 * nos três temas, no celular e no computador. Falha com qualquer problema grave ou crítico.
 */
const TEMAS = ['claro', 'escuro', 'alto-contraste'] as const;

function acessivel(tela: Tela) {
  for (const tema of TEMAS) {
    test(`${tela.id} · ${tema}`, async ({ page }, info) => {
      test.skip(!['celular', 'desktop'].includes(info.project.name), 'a verificação roda em 375 e em 1440 px');
      await page.addInitScript((t) => window.localStorage.setItem('promec.tema', t), tema);
      await abrir(page, tela.rota(lerDados()));
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      const graves = r.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id} (${v.nodes.length}): ${v.help}\n${v.nodes.slice(0, 4).map((n) => `    ${n.target.join(' ')}${n.any[0]?.message ? ` · ${n.any[0].message}` : ''}`).join('\n')}`);
      expect(graves, 'problemas graves ou críticos de acessibilidade').toEqual([]);
    });
  }
}

test.describe('acessibilidade · telas com login', () => {
  for (const tela of TELAS.filter((t) => !t.publica)) acessivel(tela);
});

test.describe('acessibilidade · telas públicas', () => {
  test.use({ storageState: SEM_SESSAO });
  for (const tela of TELAS.filter((t) => t.publica)) acessivel(tela);
});
