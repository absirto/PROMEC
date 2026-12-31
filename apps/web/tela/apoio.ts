import { expect, type Page } from '@playwright/test';

export interface Abertura {
  /** Erros do console e exceções da página. */
  erros: string[];
  /** Respostas de erro da API (4xx e 5xx), como `404 GET /api/v1/tabelas-custos/vigente`. */
  recusas: string[];
}

/** Passa a anotar os erros do console, as exceções da página e as respostas de erro da API. */
export function vigiar(page: Page): Abertura {
  const erros: string[] = [];
  const recusas: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(m.text());
  });
  page.on('pageerror', (e) => erros.push(String(e)));
  page.on('response', (r) => {
    const { pathname } = new URL(r.url());
    if (r.status() >= 400 && pathname.startsWith('/api/')) recusas.push(`${r.status()} ${r.request().method()} ${pathname}`);
  });
  return { erros, recusas };
}

/** Abre a rota e espera a tela assentar: título visível, nada carregando e fontes prontas. */
export async function abrir(page: Page, rota: string): Promise<Abertura> {
  const vigia = vigiar(page);
  await page.goto(rota);
  await expect(page.locator('h1').first(), 'a tela precisa de um título (h1) visível').toBeVisible();
  await expect(page.locator('.skeleton'), 'a tela não saiu do carregando').toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  return vigia;
}

export interface Medidas {
  larguraJanela: number;
  larguraConteudo: number;
  /** Textos cortados por um contêiner ou vazando da própria caixa. */
  cortes: string[];
  /** Controles cuja área de toque tem menos de 44 px em algum lado (56 no Modo Operador e no alto contraste). */
  alvosPequenos: string[];
}

/** Mede a tela aberta: rolagem lateral, texto cortado e alvos de toque pequenos. */
export function medir(page: Page): Promise<Medidas> {
  return page.evaluate(() => {
    const resumo = (el: Element) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? `.${el.className.split(/\s+/).slice(0, 3).join('.')}` : ''} "${(el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 50)}"`;
    const visivel = (el: Element) => {
      const h = el as HTMLElement & { checkVisibility?: (o: object) => boolean };
      return h.checkVisibility ? h.checkVisibility({ opacityProperty: true, visibilityProperty: true, checkOpacity: true, checkVisibilityCSS: true }) : true;
    };
    const escondeX = (v: string) => v === 'hidden' || v === 'clip';
    const rolaX = (v: string) => v === 'auto' || v === 'scroll';

    const cortes: string[] = [];
    for (const el of document.body.querySelectorAll<HTMLElement>('*')) {
      if (el.closest('[aria-hidden="true"], .sr-only, svg, canvas, select, option, script, style')) continue;
      const temTexto = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim().length > 1);
      if (!temTexto || !visivel(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1) continue;
      const cs = getComputedStyle(el);
      const reticencias = cs.textOverflow === 'ellipsis';
      // A própria caixa não comporta o texto (reticências e áreas roláveis são escolha, não defeito).
      // Ligação ou botão estreito: a área de toque ampliada (::after) conta na largura rolável, mas não é texto vazando.
      const folga = el.matches('a, button, summary, [role="button"]') ? Math.max(0, (56 - el.clientWidth) / 2) : 0;
      if (cs.display !== 'inline' && !reticencias && !rolaX(cs.overflowX) && el.scrollWidth > el.clientWidth + 1 + folga) {
        cortes.push(`${escondeX(cs.overflowX) ? 'cortado' : 'vazando'}: ${resumo(el)}`);
        continue;
      }
      // Um contêiner acima esconde parte do texto.
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const ps = getComputedStyle(p);
        if (rolaX(ps.overflowX)) break;
        if (!escondeX(ps.overflowX)) continue;
        const pr = p.getBoundingClientRect();
        // Contêiner de 1 px é o truque de "só para leitor de tela" (cabeçalho de tabela no celular): não é corte.
        if (pr.width <= 1 || pr.height <= 1) break;
        if (r.right > pr.right + 1 || r.left < pr.left - 1) {
          if (ps.textOverflow !== 'ellipsis' && !reticencias) cortes.push(`cortado pelo contêiner: ${resumo(el)}`);
          break;
        }
      }
    }

    // Alvo de toque: vale a área que de fato responde ao dedo. Um controle pequeno no desenho passa se o toque
    // a 21 px do centro ainda cai nele (os estilos ampliam a área de ligações e botões sem mudar o tamanho visível).
    const alvosPequenos: string[] = [];
    const minimo = document.querySelector('[data-density="operador"]') || document.documentElement.dataset.theme === 'alto-contraste' ? 56 : 44;
    const raio = minimo / 2 - 1;
    for (const el of document.body.querySelectorAll<HTMLElement>('a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="radio"], [role="checkbox"], [role="switch"]')) {
      if (!visivel(el) || el.closest('[aria-hidden="true"], .sr-only') || (el as HTMLButtonElement).disabled) continue;
      const cs = getComputedStyle(el);
      // Ligação no meio de uma frase é exceção da norma: o alvo é a linha de texto.
      if (el.tagName === 'A' && cs.display === 'inline' && (el.parentElement?.textContent ?? '').trim().length > (el.textContent ?? '').trim().length + 12) continue;
      // Caixa de marcar e botão de rádio nativos contam com o rótulo que os envolve; campo dentro de `.campo`, com a caixa inteira.
      const rotulo = el.matches('input[type="checkbox"], input[type="radio"]') ? (el.closest('label') ?? el) : el;
      const alvo = (rotulo.closest('.campo') ?? rotulo) as HTMLElement;
      let r = alvo.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const baixo = r.height < minimo - 0.5, estreito = r.width < minimo - 0.5;
      if (!baixo && !estreito) continue;
      alvo.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      r = alvo.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      // Fora da janela mesmo depois de rolar (gaveta fechada, por exemplo): não dá para tocar, não conta.
      if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) continue;
      const pontos: [number, number][] = [];
      if (baixo) pontos.push([cx, cy - raio], [cx, cy + raio]);
      if (estreito) pontos.push([cx - raio, cy], [cx + raio, cy]);
      const responde = pontos.every(([x, y]) => {
        const tocado = document.elementFromPoint(x, y);
        return !!tocado && (alvo.contains(tocado) || tocado.contains(alvo) && tocado.matches('label'));
      });
      if (!responde) alvosPequenos.push(`${Math.round(r.width)}×${Math.round(r.height)} ${resumo(el)}`);
    }
    scrollTo(0, 0);

    return { larguraJanela: document.documentElement.clientWidth, larguraConteudo: document.documentElement.scrollWidth, cortes: [...new Set(cortes)], alvosPequenos: [...new Set(alvosPequenos)] };
  });
}
