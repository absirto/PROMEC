import { describe, expect, it } from 'vitest';
import { CORTE, PASSE, RECUO, VOLTA, X0, X1, estadoTorno } from './ciclo';

describe('ciclo do torno', () => {
  it('começa cortando na ponta da peça, no primeiro passe', () => {
    expect(estadoTorno(0)).toEqual({ x: X0, xc: X0, fora: 0, nova: 0, corta: true, passe: 1 });
  });

  it('na metade do corte o carro está no meio do caminho', () => {
    const e = estadoTorno(CORTE / 2);
    expect(e.x).toBeCloseTo((X0 + X1) / 2);
    expect(e.xc).toBe(e.x);
    expect(e.corta).toBe(true);
  });

  it('depois do corte a ferramenta recua sem cortar', () => {
    const e = estadoTorno(CORTE + RECUO / 2);
    expect(e.corta).toBe(false);
    expect(e.x).toBe(X1);
    expect(e.fora).toBeCloseTo(0.5);
  });

  it('faz dois passes por peça', () => {
    expect(estadoTorno(1).passe).toBe(1);
    expect(estadoTorno(PASSE + 1).passe).toBe(2);
    expect(estadoTorno(2 * PASSE + 1).passe).toBe(1);
  });

  it('só troca a peça na volta do segundo passe', () => {
    const volta = CORTE + RECUO + VOLTA / 2;
    expect(estadoTorno(volta).nova).toBe(0);
    expect(estadoTorno(PASSE + volta).nova).toBeCloseTo(0.5);
  });

  it('repete a cada dois passes', () => {
    const a = estadoTorno(3.3), b = estadoTorno(3.3 + 2 * PASSE);
    expect(b.x).toBeCloseTo(a.x);
    expect(b.passe).toBe(a.passe);
    expect(b.corta).toBe(a.corta);
  });

  it('mantém o carro e as frações dentro dos limites', () => {
    for (let t = 0; t < 40; t += 0.05) {
      const e = estadoTorno(t);
      expect(e.x).toBeGreaterThanOrEqual(X1);
      expect(e.x).toBeLessThanOrEqual(X0);
      expect(e.fora).toBeGreaterThanOrEqual(0);
      expect(e.fora).toBeLessThanOrEqual(1);
      expect(e.nova).toBeGreaterThanOrEqual(0);
      expect(e.nova).toBeLessThanOrEqual(1);
    }
  });
});
