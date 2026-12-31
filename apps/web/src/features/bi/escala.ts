/** Escalas e faixas dos gráficos do BI: puras, para testar sem DOM. */

/** Teto "bonito" (1, 2, 2,5, 5 × 10^n) acima de v. */
export function tetoBonito(v: number): number {
  if (!Number.isFinite(v) || v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return m * p;
}

/**
 * Domínio que sempre inclui o zero e aceita negativos (margem negativa, variação para baixo).
 * Arredonda cada lado para um teto bonito; com tudo zero devolve [0, 1].
 */
export function dominio(valores: number[], extras: number[] = []): [number, number] {
  const vs = [...valores, ...extras].filter((v) => Number.isFinite(v));
  const max = Math.max(0, ...vs);
  const min = Math.min(0, ...vs);
  if (max === 0 && min === 0) return [0, 1];
  return [min < 0 ? -tetoBonito(-min) : 0, max > 0 ? tetoBonito(max) : 0];
}

/** Escala linear do domínio para a faixa de pixels (faixa[0] é o pixel do valor mínimo). */
export function escala([d0, d1]: [number, number], [r0, r1]: [number, number]) {
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  const f = (v: number) => r0 + (Math.min(d1, Math.max(d0, v)) - d0) * k;
  return Object.assign(f, { zero: r0 + (0 - d0) * k });
}

/** Marcas do eixo: 0 sempre presente, mais os extremos e metades. */
export function marcas([d0, d1]: [number, number]): number[] {
  const m = new Set<number>([0, d1, d1 / 2]);
  if (d0 < 0) { m.add(d0); m.add(d0 / 2); }
  return [...m].filter((v) => v >= d0 && v <= d1).sort((a, b) => a - b);
}

/** Retângulo de uma barra com sinal: cresce para cima a partir do zero, ou para baixo se negativa. */
export function barra(v: number, y: ReturnType<typeof escala>) {
  const topo = Math.min(y(v), y.zero);
  return { y: topo, altura: Math.abs(y(v) - y.zero), negativa: v < 0 };
}

export type Zona = 'abaixo' | 'atencao' | 'ok';
/**
 * Faixas de margem para o fundo do gráfico: abaixo da mínima (vermelho), entre mínima e alvo (âmbar)
 * e a partir do alvo (verde). Recortadas ao domínio visível.
 */
export function faixasMargem(minima: number, alvo: number, [d0, d1]: [number, number]): { zona: Zona; de: number; ate: number }[] {
  const lo = Math.min(minima, alvo), hi = Math.max(minima, alvo);
  const cortes: { zona: Zona; de: number; ate: number }[] = [
    { zona: 'abaixo', de: d0, ate: lo },
    { zona: 'atencao', de: lo, ate: hi },
    { zona: 'ok', de: hi, ate: d1 }
  ];
  return cortes.map((c) => ({ ...c, de: Math.max(d0, c.de), ate: Math.min(d1, c.ate) })).filter((c) => c.ate > c.de);
}

export const zonaDe = (v: number, minima: number, alvo: number): Zona => (v < minima ? 'abaixo' : v < alvo ? 'atencao' : 'ok');
