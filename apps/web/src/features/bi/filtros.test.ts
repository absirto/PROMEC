import { describe, expect, it } from 'vitest';
import { comFiltro, lerFiltros, queryDe } from './filtros';

describe('filtros do BI', () => {
  it('padrão: últimos 6 meses na versão da época', () => {
    expect(lerFiltros(new URLSearchParams(''), '2026-10')).toEqual({ de: '2026-05', ate: '2026-10', base: 'original', segmento: '' });
  });
  it('base vigente vem da URL e volta ao padrão sem sujar o link', () => {
    const sp = comFiltro(new URLSearchParams('aba=custos'), 'base', 'vigente');
    expect(sp.toString()).toBe('aba=custos&base=vigente');
    expect(lerFiltros(sp, '2026-10').base).toBe('vigente');
    expect(comFiltro(sp, 'base', 'original').toString()).toBe('aba=custos');
    expect(lerFiltros(new URLSearchParams('base=qualquer'), '2026-10').base).toBe('original');
  });
  it('de depois de até é corrigido e a query leva a base', () => {
    const f = lerFiltros(new URLSearchParams('de=2026-12&ate=2026-10'), '2026-10');
    expect(f.de).toBe('2026-10');
    expect(queryDe({ ...f, base: 'vigente' })).toEqual({ de: '2026-10', ate: '2026-10', base: 'vigente' });
  });
});
