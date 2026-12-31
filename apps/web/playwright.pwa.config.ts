import { defineConfig, devices } from '@playwright/test';

// Testes do aplicativo instalável. Rodam contra a versão de produção (build + preview), porque é só nela que existem
// o manifesto e o service worker. Ficam fora da configuração principal para a fumaça não esperar um build a cada rodada.
const PORTA = 5274;
// Com PWA_URL, os mesmos testes rodam contra um endereço que já está no ar, como a imagem de produção.
const ALVO = process.env.PWA_URL;

export default defineConfig({
  testDir: './tela',
  testMatch: /pwa\.spec\.ts/,
  outputDir: './test-results/pwa',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: ALVO ?? `http://localhost:${PORTA}`,
    channel: 'chrome',
    locale: 'pt-BR',
    reducedMotion: 'reduce',
    serviceWorkers: 'allow',
    trace: 'retain-on-failure'
  },
  projects: [{ name: 'pwa', use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1280, height: 800 } } }],
  webServer: ALVO
    ? undefined
    : {
        command: `npm run build && npx vite preview --port ${PORTA} --strictPort`,
        url: `http://localhost:${PORTA}/manifest.webmanifest`,
        reuseExistingServer: false,
        timeout: 240_000
      }
});
