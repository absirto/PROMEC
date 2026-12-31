import { describe, expect, it } from 'vitest';
import { fraseMargem, margensReferencia, passosDRE, rotuloCentro, tomAlerta, tomOcupacao } from './gestaoDados';

describe('dados da aba Gestão', () => {
  it('nome do centro em texto ou objeto', () => {
    expect(rotuloCentro('Torno CNC')).toBe('Torno CNC');
    expect(rotuloCentro({ id: '1', nome: 'Centro de usinagem 02' })).toBe('Centro de usinagem 02');
    expect(rotuloCentro(null)).toBe('Centro sem nome');
  });
  it('margens: resposta, parâmetros ou padrão', () => {
    expect(margensReferencia({ margemAlvo: '0.25', margemMinima: '0.1' }, { margemAlvo: '0.2', margemMinima: '0.15' })).toEqual({ alvo: 0.25, minima: 0.1 });
    expect(margensReferencia({}, { margemAlvo: '0.22', margemMinima: '0.12' })).toEqual({ alvo: 0.22, minima: 0.12 });
    expect(margensReferencia(null, null)).toEqual({ alvo: 0.2, minima: 0.15 });
  });
  it('cascata a partir do ResultadoDRE do motor', () => {
    const p = passosDRE({
      receitaBruta: '100000.00', custosVariaveis: '60000.00', margemContribuicao: '40000.00', custoFixo: '30000.00', resultado: '10000.00',
      linhas: [{ chave: 'receita', rotulo: 'Receita bruta', valor: '100000.00' }, { chave: 'impostos', rotulo: 'Impostos', valor: '14000.00' }]
    });
    expect(p.map((x) => [x.rotulo, x.valor, !!x.total])).toEqual([
      ['Receita bruta', 100000, true],
      ['Impostos e deduções', -14000, false],
      ['Receita líquida', 86000, true],
      ['Custos diretos', -46000, false],
      ['Margem de contribuição', 40000, true],
      ['Custos fixos', -30000, false],
      ['Resultado', 10000, true]
    ]);
  });
  it('cascata com nomes alternativos e sem deduções', () => {
    const p = passosDRE({ receitaBruta: 1000, custosDiretos: 600, custosFixos: 500 });
    expect(p.map((x) => x.valor)).toEqual([1000, -600, 400, -500, -100]);
  });
  it('cascata vazia sem receita nem linhas', () => {
    expect(passosDRE(null)).toEqual([]);
    expect(passosDRE({})).toEqual([]);
  });
  it('alertas e ocupação', () => {
    expect(tomAlerta('MARGEM_SEGUIDA').tom).toBe('bad');
    expect(tomAlerta('OCIOSIDADE').tom).toBe('warn');
    expect(tomAlerta('CUSTO_HORA_EFETIVO').tom).toBe('neutral');
    expect(tomAlerta('OUTRO').tom).toBe('neutral');
    expect(tomOcupacao(0.55)).toBe('atencao');
    expect(tomOcupacao(0.6)).toBeUndefined();
    expect(tomOcupacao(null)).toBeUndefined();
  });
  it('frase da margem', () => {
    expect(fraseMargem(0.21, 0.15, 0.2, 'outubro')).toContain('bateu o alvo');
    expect(fraseMargem(0.16, 0.15, 0.2, 'outubro')).toContain('entre a mínima e o alvo');
    expect(fraseMargem(0.1, 0.15, 0.2, 'outubro')).toContain('abaixo da mínima');
    expect(fraseMargem(null, 0.15, 0.2, 'outubro')).toContain('Ainda não há');
  });
});
