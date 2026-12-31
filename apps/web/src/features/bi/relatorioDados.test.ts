import { describe, expect, it } from 'vitest';
import { direcao, formatoDe, nomeEmpresa, paragrafos, recalibracoes, situacaoIndicador, valorIndicador, variacaoTexto } from './relatorioDados';

describe('dados do relatório mensal', () => {
  it('formato pelo campo, pela unidade ou pelo nome', () => {
    expect(formatoDe({ valor: 1, formato: 'brl' })).toBe('brl');
    expect(formatoDe({ valor: 1, unidade: '%' })).toBe('pct');
    expect(formatoDe({ valor: 1, nome: 'Margem real' })).toBe('pct');
    expect(formatoDe({ valor: 1, nome: 'Receita do mês' })).toBe('brl');
    expect(formatoDe({ valor: 1, nome: 'Horas vendidas' })).toBe('horas');
    expect(formatoDe({ valor: 1, nome: 'OS entregues' })).toBe('num');
  });
  it('valor formatado; texto passa como veio', () => {
    expect(valorIndicador({ valor: '0.183', nome: 'Margem real' })).toBe('18,3%');
    expect(valorIndicador({ valor: '1234.5', formato: 'brl' })).toMatch(/R\$\s?1\.234,50/);
    expect(valorIndicador({ valor: 12, nome: 'OS entregues' })).toBe('12');
    expect(valorIndicador({ valor: 'n/d', nome: 'X' })).toBe('n/d');
    expect(valorIndicador({ valor: null, nome: 'X' })).toBe('—');
  });
  it('variação: p.p. em percentuais, relativa nos demais', () => {
    expect(variacaoTexto({ valor: 0.2, nome: 'Margem real', variacao: '0.012' })).toBe('+1,2 p.p.');
    expect(variacaoTexto({ valor: 100, formato: 'brl', variacao: '-0.053' })).toBe('−5,3%');
    expect(variacaoTexto({ valor: 100, formato: 'brl', variacao: 0 })).toBe('igual ao mês anterior');
    expect(variacaoTexto({ valor: 100, formato: 'brl' })).toBe('sem mês anterior');
    expect(direcao('0.1')).toBe('sobe');
    expect(direcao(-0.1)).toBe('desce');
    expect(direcao(null)).toBeNull();
  });
  it('situação', () => {
    expect(situacaoIndicador('ok').tom).toBe('ok');
    expect(situacaoIndicador('atencao').tom).toBe('warn');
    expect(situacaoIndicador('perigo').tom).toBe('bad');
    expect(situacaoIndicador(null).tom).toBe('neutral');
    expect(situacaoIndicador('estranho')).toEqual({ tom: 'neutral', rotulo: 'estranho' });
  });
  it('parágrafos, recalibrações e empresa', () => {
    expect(paragrafos('Um.\n\nDois.\nTrês.')).toEqual(['Um.', 'Dois.', 'Três.']);
    expect(paragrafos(['A', ' ', 'B'])).toEqual(['A', 'B']);
    expect(paragrafos(null)).toEqual([]);
    expect(recalibracoes(3)).toEqual({ lista: [], total: 3 });
    expect(recalibracoes([{ operacao: 'Furação Ø20', tempoPadrao: '0.5', mediaReal: '0.4', sugestao: '0.4' }]).total).toBe(1);
    expect(recalibracoes(null).total).toBe(0);
    expect(nomeEmpresa({ nome: 'Promec' })).toBe('Promec');
    expect(nomeEmpresa('X')).toBe('X');
  });
});
