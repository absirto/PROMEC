import { describe, expect, it } from 'vitest';
import { barra, dominio, escala, faixasMargem, marcas, tetoBonito, zonaDe } from './escala';

describe('escalas do BI', () => {
  it('teto bonito', () => {
    expect(tetoBonito(0.183)).toBe(0.2);
    expect(tetoBonito(37)).toBe(50);
    expect(tetoBonito(0)).toBe(1);
  });
  it('domínio inclui o zero e aceita negativos', () => {
    expect(dominio([0.12, 0.2])).toEqual([0, 0.2]);
    expect(dominio([-0.04, 0.18])).toEqual([-0.05, 0.2]);
    expect(dominio([-300, -120])).toEqual([-500, 0]);
    expect(dominio([0, 0])).toEqual([0, 1]);
  });
  it('barra negativa desce a partir do zero', () => {
    const y = escala([-0.05, 0.2], [100, 0]);
    expect(y.zero).toBeCloseTo(80);
    const p = barra(0.1, y);
    expect(p.negativa).toBe(false);
    expect(p.y).toBeCloseTo(40);
    expect(p.altura).toBeCloseTo(40);
    const n = barra(-0.05, y);
    expect(n.negativa).toBe(true);
    expect(n.y).toBeCloseTo(80);
    expect(n.altura).toBeCloseTo(20);
  });
  it('marcas incluem zero e o lado negativo', () => {
    expect(marcas([-0.05, 0.2])).toEqual([-0.05, -0.025, 0, 0.1, 0.2]);
  });
  it('faixas de margem recortadas ao domínio', () => {
    expect(faixasMargem(0.15, 0.2, [0, 0.3])).toEqual([
      { zona: 'abaixo', de: 0, ate: 0.15 },
      { zona: 'atencao', de: 0.15, ate: 0.2 },
      { zona: 'ok', de: 0.2, ate: 0.3 }
    ]);
    expect(faixasMargem(0.15, 0.2, [-0.1, 0.18])).toEqual([
      { zona: 'abaixo', de: -0.1, ate: 0.15 },
      { zona: 'atencao', de: 0.15, ate: 0.18 }
    ]);
    expect(zonaDe(0.17, 0.15, 0.2)).toBe('atencao');
  });
});
