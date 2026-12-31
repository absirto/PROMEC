import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contraste, lerTemas, TEMAS } from './tokens';

// Lido do disco: o Vitest entrega vazio qualquer `.css` importado, mesmo com `?raw`.
const css = readFileSync(resolve(__dirname, '../../../../docs/design/promec-tokens.css'), 'utf8');

/** Texto sobre fundo: mínimo de 4,5:1. */
const TEXTO: [string, string][] = [
  ['text-1', 'canvas'], ['text-1', 'surface-1'], ['text-1', 'surface-2'], ['text-1', 'surface-3'],
  ['text-2', 'canvas'], ['text-2', 'surface-1'], ['text-2', 'surface-2'], ['text-2', 'surface-3'],
  ['text-3', 'canvas'], ['text-3', 'surface-1'], ['text-3', 'surface-2'], ['text-3', 'surface-3'],
  ['primary-on', 'primary'], ['primary-on', 'primary-fill'],
  ['primary-text', 'canvas'], ['primary-text', 'surface-1'], ['primary-text', 'surface-2'], ['primary-text', 'surface-3'], ['primary-text', 'primary-soft'],
  ['ok', 'ok-soft'], ['ok', 'surface-1'], ['ok', 'surface-2'],
  ['warn', 'warn-soft'], ['warn', 'surface-1'],
  ['bad', 'bad-soft'], ['bad', 'surface-1'], ['bad', 'surface-2'],
  ['neutral', 'neutral-soft'], ['neutral', 'surface-1'],
  ['info', 'info-soft'], ['run', 'run-soft'], ['steel', 'steel-soft'], ['steel', 'surface-1'],
  ['surface-1', 'text-1'], ['surface-1', 'ok'],
  ['menu-text', 'menu'], ['menu-label', 'menu'],
  ['kpi-text', 'kpi-bg'], ['kpi-num', 'kpi-bg'], ['kpi-sub', 'kpi-bg']
];

/** Contornos de campo, foco e barras: mínimo de 3:1. */
const CONTORNO: [string, string][] = [
  ['border-strong', 'canvas'], ['border-strong', 'surface-1'], ['border-strong', 'surface-2'],
  ['focus', 'canvas'], ['focus', 'surface-1'],
  ['bad', 'surface-3'], ['ok', 'surface-3']
];

const temas = lerTemas(css);

describe('tokens de cor', () => {
  it('a marca é laranja, preto e branco', () => {
    expect(temas.claro('primary')).toBe('#FF6A00');
    expect(temas.claro('text-1')).toBe('#0A0A0A');
    expect(temas.claro('surface-1')).toBe('#FFFFFF');
  });

  for (const tema of TEMAS) {
    describe(`tema ${tema}`, () => {
      it.each(TEXTO)('texto %s sobre %s chega a 4,5:1', (frente, fundo) => {
        expect(contraste(temas[tema](frente), temas[tema](fundo))).toBeGreaterThanOrEqual(4.5);
      });
      it.each(CONTORNO)('contorno %s sobre %s chega a 3:1', (frente, fundo) => {
        expect(contraste(temas[tema](frente), temas[tema](fundo))).toBeGreaterThanOrEqual(3);
      });
    });
  }
});
