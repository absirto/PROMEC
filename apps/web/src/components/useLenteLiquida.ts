import { useEffect, type RefObject } from 'react';

/** Mapa de refração: neutro no meio e, perto da borda, cada ponto puxa a imagem de dentro, como a curva de uma lente. */
export function mapaDeRefracao(w: number, h: number, raio: number): string | null {
  const tela = document.createElement('canvas');
  tela.width = w;
  tela.height = h;
  const ctx = tela.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(w, h), r = Math.min(raio, w / 2, h / 2), BORDA = 20;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
      const cx = Math.max(qx, 0), cy = Math.max(qy, 0), len = Math.hypot(cx, cy);
      const fundo = r - len - Math.min(Math.max(qx, qy), 0);
      const puxa = Math.min(Math.max(1 - fundo / BORDA, 0), 1) ** 2;
      const nx = len ? cx / len : qx > qy ? 1 : 0, ny = len ? cy / len : qx > qy ? 0 : 1;
      const i = (y * w + x) * 4;
      img.data[i] = 128 - Math.sign(px) * nx * puxa * 127;
      img.data[i + 1] = 128 - Math.sign(py) * ny * puxa * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return tela.toDataURL();
}

/**
 * Vidro líquido de verdade: o que passa por trás do elemento entorta na borda.
 * Só o Chromium refrata com filtro SVG no fundo; nos outros navegadores, nas telas estreitas
 * e para quem pede menos transparência, fica o desfoque que o CSS do elemento já define.
 */
export function useLenteLiquida(ref: RefObject<HTMLElement>, ativo = true) {
  useEffect(() => {
    const el = ref.current;
    if (!ativo || !el || !('userAgentData' in navigator) || typeof ResizeObserver === 'undefined') return;
    if (matchMedia('(prefers-reduced-transparency: reduce)').matches) return;
    const id = `lente-${Math.random().toString(36).slice(2, 9)}`;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML =
      `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" color-interpolation-filters="sRGB">` +
      '<feImage x="0" y="0" preserveAspectRatio="none" result="map"/>' +
      '<feGaussianBlur in="SourceGraphic" stdDeviation="6" result="soft"/>' +
      '<feDisplacementMap in="soft" in2="map" scale="56" xChannelSelector="R" yChannelSelector="G"/></filter>';
    document.body.appendChild(svg);
    const filtro = svg.firstElementChild!, imagem = filtro.firstElementChild!;
    const largo = matchMedia('(min-width: 961px)');
    let quadro = 0;
    const refazer = () => {
      const w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h || !largo.matches) {
        el.style.backdropFilter = '';
        return;
      }
      const canto = getComputedStyle(el).borderTopLeftRadius;
      const url = mapaDeRefracao(w, h, (canto.endsWith('%') ? (parseFloat(canto) / 100) * Math.min(w, h) : parseFloat(canto)) || 0);
      if (!url) return;
      for (const n of [filtro, imagem]) {
        n.setAttribute('width', String(w));
        n.setAttribute('height', String(h));
      }
      imagem.setAttribute('href', url);
      el.style.backdropFilter = `url(#${id}) saturate(1.8)`;
    };
    const agendar = () => {
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(refazer);
    };
    const obs = new ResizeObserver(agendar);
    obs.observe(el);
    largo.addEventListener('change', agendar);
    return () => {
      cancelAnimationFrame(quadro);
      obs.disconnect();
      largo.removeEventListener('change', agendar);
      svg.remove();
      el.style.backdropFilter = '';
    };
  }, [ref, ativo]);
}
