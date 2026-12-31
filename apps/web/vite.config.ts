import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

const motor = fileURLToPath(new URL('../../packages/motor/src/index.ts', import.meta.url));

const proxy = { '/api': { target: 'http://localhost:3333', changeOrigin: true } };

// Preto da marca: cor da barra do aplicativo instalado e da tela de abertura.
const PRETO = '#0A0A0A';

const pwa = VitePWA({
  // A versão nova só entra quando a pessoa toca em "Atualizar" (src/pwa/Atualizacao.tsx).
  registerType: 'prompt',
  injectRegister: false,
  includeAssets: ['favicon.svg', 'icones/apple-touch-icon.png'],
  manifest: {
    name: 'ProMEC',
    short_name: 'ProMEC',
    description: 'Orçamentos, ordens de serviço, custos e financeiro da oficina.',
    lang: 'pt-BR',
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    theme_color: PRETO,
    background_color: PRETO,
    categories: ['business', 'productivity'],
    icons: [
      { src: '/icones/icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icones/icone-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icones/icone-mascaravel-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ],
    shortcuts: [
      { name: 'Novo orçamento', url: '/orcamentos/novo', icons: [{ src: '/icones/icone-192.png', sizes: '192x192', type: 'image/png' }] },
      { name: 'Ordens de Serviço', url: '/ordens-servico', icons: [{ src: '/icones/icone-192.png', sizes: '192x192', type: 'image/png' }] },
      { name: 'Modo Operador', url: '/operador', icons: [{ src: '/icones/icone-192.png', sizes: '192x192', type: 'image/png' }] }
    ]
  },
  workbox: {
    // Só a casca do aplicativo fica guardada: telas, estilos, fontes e ícones.
    // Nada de /api: preço, custo e saldo vêm sempre do servidor, nunca de uma cópia antiga.
    globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
    navigateFallback: '/index.html',
    navigateFallbackDenylist: [/^\/api\//],
    cleanupOutdatedCaches: true
  }
});

export default defineConfig({
  plugins: [react(), pwa],
  resolve: { alias: { '@promec/motor': motor } },
  server: { port: 5273, strictPort: true, proxy },
  preview: { port: 5273, strictPort: true, proxy },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] }
});
