import { defineConfig } from '@playwright/test';
import { ARQ_SESSAO, ARQ_SESSAO_VAZIA, SEM_SESSAO } from './tela/telas';

/**
 * Testes de tela. Usam o Chrome já instalado na máquina (não baixam navegador), a API e o front
 * do próprio projeto, e uma empresa de teste refeita a cada execução (apps/api/prisma/seed-tela.ts).
 * As telas de uma empresa recém-cadastrada e vazia têm projetos próprios (vazia-*): a empresa nasce no preparo,
 * que faz o primeiro acesso, e é apagada no fim. Por isso esses projetos não rodam com `--no-deps`.
 * Antes de rodar: `npm run db:up` e `npm run prisma:deploy -w @promec/api`.
 */
const TAMANHOS = {
  celular: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true },
  tablet: { viewport: { width: 768, height: 1024 }, hasTouch: true },
  notebook: { viewport: { width: 1024, height: 768 } },
  desktop: { viewport: { width: 1440, height: 900 } }
};

export default defineConfig({
  testDir: './tela',
  // TELA_SAIDA separa a saída de rodadas simultâneas (cada uma apaga a própria pasta ao começar).
  outputDir: process.env.TELA_SAIDA ?? './test-results',
  fullyParallel: true,
  workers: 6,
  timeout: 45_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: 'http://localhost:5273',
    channel: 'chrome',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    // Com menos movimento as entradas não atrasam as medidas e o torno do login fica num quadro parado.
    reducedMotion: 'reduce',
    trace: 'retain-on-failure'
  },
  projects: [
    { name: 'preparar', testMatch: /preparar\.setup\.ts/ },
    ...Object.entries(TAMANHOS).map(([name, use]) => ({ name, dependencies: ['preparar'], testIgnore: /(preparar\.setup|pwa\.spec|vazia\.spec)\.ts/, use: { ...use, storageState: ARQ_SESSAO } })),
    { name: 'preparar-vazia', testMatch: /vazia\.setup\.ts/, teardown: 'apagar-vazia', use: { ...TAMANHOS.desktop, storageState: SEM_SESSAO } },
    { name: 'apagar-vazia', testMatch: /vazia\.teardown\.ts/ },
    ...(['celular', 'desktop'] as const).map((t) => ({ name: `vazia-${t}`, dependencies: ['preparar-vazia'], testMatch: /vazia\.spec\.ts/, use: { ...TAMANHOS[t], storageState: ARQ_SESSAO_VAZIA } }))
  ],
  webServer: [
    {
      command: 'npm run api',
      cwd: '../..',
      url: 'http://localhost:3333/api/v1/auth/me',
      reuseExistingServer: true,
      timeout: 240_000,
      // O portal do cliente limita acessos por minuto; a fumaça abre as telas dele várias vezes.
      env: { PORTAL_LIMITE_MINUTO: '1000' }
    },
    { command: 'npm run dev:web', cwd: '../..', url: 'http://localhost:5273', reuseExistingServer: true, timeout: 60_000 }
  ]
});
