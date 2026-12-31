import { describe, expect, it } from 'vitest';

const fontes = import.meta.glob('../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const HEX = /(?<![&\w])#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/;

/** Desenhos, que são cor por natureza. Ficam para sempre. */
const PERMITIDOS = ['components/Illustrations.tsx', 'features/login/desenho.ts'];

const comCor = Object.entries(fontes)
  .filter(([caminho, texto]) => !caminho.includes('.test.') && HEX.test(texto))
  .map(([caminho]) => caminho.replace(/^\.\.\//, ''))
  .sort();

describe('cor escrita no código', () => {
  it('só existe nos desenhos: toda tela e todo componente usa os tokens', () => {
    expect(comCor).toEqual([...PERMITIDOS].sort());
  });
});
