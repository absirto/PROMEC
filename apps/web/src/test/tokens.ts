export const TEMAS = ['claro', 'escuro', 'alto-contraste'] as const;
export type Tema = (typeof TEMAS)[number];

const SELETOR: Record<Tema, RegExp> = {
  claro: /:root|\[data-theme="claro"\]/,
  escuro: /\[data-theme="escuro"\]/,
  'alto-contraste': /\[data-theme="alto-contraste"\]/
};

/** Devolve, por tema, uma função que dá o valor final de um token (`text-1` → o hexadecimal dele), já seguindo os `var()`. */
export function lerTemas(css: string): Record<Tema, (nome: string) => string> {
  const limpo = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const bloco = (seletor: RegExp) => {
    const vars: Record<string, string> = {};
    for (const m of limpo.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!seletor.test(m[1]!)) continue;
      for (const d of m[2]!.matchAll(/(--pm-[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]!] = d[2]!.trim();
    }
    return vars;
  };
  const claro = bloco(SELETOR.claro);
  const tema = (t: Tema) => {
    const vars = t === 'claro' ? claro : { ...claro, ...bloco(SELETOR[t]) };
    const valor = (nome: string, fundo = 0): string => {
      const v = vars[nome];
      if (v === undefined) throw new Error(`o token ${nome} não existe no tema ${t}`);
      const ref = /^var\((--pm-[\w-]+)\)$/.exec(v);
      return ref && fundo < 8 ? valor(ref[1]!, fundo + 1) : v;
    };
    return (nome: string) => valor(`--pm-${nome}`);
  };
  return { claro: tema('claro'), escuro: tema('escuro'), 'alto-contraste': tema('alto-contraste') };
}

const canal = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

export function luminancia(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`cor fora do formato #RRGGBB: ${hex}`);
  const n = parseInt(m[1]!, 16);
  return 0.2126 * canal(n >> 16) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
}

/** Razão de contraste da WCAG entre duas cores, de 1 a 21. */
export function contraste(a: string, b: string): number {
  const la = luminancia(a), lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
