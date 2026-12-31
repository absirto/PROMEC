import { expect, test } from '@playwright/test';

/** Espera o service worker ficar ativo e devolve o estado dele. */
const esperarSW = (page: import('@playwright/test').Page) =>
  page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    const sw = reg.active!;
    if (sw.state !== 'activated') await new Promise<void>((ok) => sw.addEventListener('statechange', () => sw.state === 'activated' && ok()));
    return sw.state;
  });

test.describe('aplicativo instalável', () => {
  test('o manifesto descreve o ProMEC em português, com ícones e atalhos', async ({ page, request }) => {
    await page.goto('/login');
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(href, 'a página aponta para o manifesto').toBeTruthy();

    const resposta = await request.get(href!);
    expect(resposta.ok()).toBe(true);
    const m = await resposta.json();
    expect(m.name).toBe('ProMEC');
    expect(m.lang).toBe('pt-BR');
    expect(m.display).toBe('standalone');
    expect(m.start_url).toBe('/');
    expect(m.theme_color).toBe(m.background_color);

    const tamanhos = m.icons.map((i: { sizes: string; purpose?: string }) => `${i.sizes}:${i.purpose ?? 'any'}`);
    expect(tamanhos).toEqual(expect.arrayContaining(['192x192:any', '512x512:any', '512x512:maskable']));
    for (const icone of m.icons as { src: string }[]) {
      const r = await request.get(icone.src);
      expect(r.ok(), `ícone ${icone.src}`).toBe(true);
      expect(r.headers()['content-type']).toContain('image/png');
    }

    expect(m.shortcuts.map((s: { name: string }) => s.name)).toEqual(['Novo orçamento', 'Ordens de Serviço', 'Modo Operador']);
    for (const atalho of m.shortcuts as { url: string }[]) expect(atalho.url.startsWith('/')).toBe(true);
  });

  test('o service worker fica ativo e nunca guarda resposta da API', async ({ page }) => {
    await page.goto('/login');
    expect(await esperarSW(page)).toBe('activated');

    const guardados = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const nome of await caches.keys()) for (const req of await (await caches.open(nome)).keys()) urls.push(new URL(req.url).pathname);
      return urls;
    });
    expect(guardados.length, 'a casca do aplicativo foi guardada').toBeGreaterThan(5);
    expect(guardados.some((u) => u.endsWith('index.html'))).toBe(true);
    expect(guardados.filter((u) => u.startsWith('/api'))).toEqual([]);
  });

  test('sem conexão, a tela abre e avisa que está sem rede', async ({ page, context }) => {
    await page.goto('/login');
    await esperarSW(page);

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Sem conexão', { exact: false })).toBeVisible();

    await context.setOffline(false);
    await expect(page.getByText('Sem conexão', { exact: false })).toBeHidden();
  });

  test('as fontes vêm do próprio aplicativo, sem buscar nada fora', async ({ page, baseURL }) => {
    // "Fora" é qualquer endereço que não seja o do próprio aplicativo, aqui ou em produção.
    const proprio = new URL(baseURL!).hostname;
    const externos: string[] = [];
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (u.hostname !== proprio) externos.push(u.hostname);
    });
    await page.goto('/login');
    await page.evaluate(() => document.fonts.ready);
    expect(externos).toEqual([]);
    // Só carrega o peso que a tela usa; basta haver uma face carregada de cada família.
    const carregadas = await page.evaluate(() => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')))]);
    expect(carregadas).toEqual(expect.arrayContaining(['Barlow Semi Condensed', 'IBM Plex Sans']));
  });
});
