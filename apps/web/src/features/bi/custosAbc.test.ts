import { describe, expect, it } from 'vitest';
import { classeDe, estaParado, infoClasse, ordenarGiro, pctSinal, resumoABC, rotuloItem, situacaoGiro, textoGiro, textoParado } from './custosAbc';

describe('ABC e giro do estoque', () => {
  it('nome do item em texto ou objeto', () => {
    expect(rotuloItem('Barra de latão C360')).toBe('Barra de latão C360');
    expect(rotuloItem({ id: 'x', nome: 'Pastilha CNMG', codigo: 'PST-01' })).toBe('PST-01 · Pastilha CNMG');
    expect(rotuloItem({ id: 'x', descricao: 'Óleo solúvel' })).toBe('Óleo solúvel');
    expect(rotuloItem({ id: 'x' })).toBe('x');
    expect(rotuloItem(null, 'reserva')).toBe('reserva');
    expect(rotuloItem(undefined)).toBe('Item sem nome');
  });
  it('classe com rótulo e tom', () => {
    expect(classeDe('a')).toBe('A');
    expect(classeDe('?')).toBe('C');
    expect(infoClasse('A')).toMatchObject({ classe: 'A', rotulo: 'Classe A', tom: 'primary' });
    expect(infoClasse('B').tom).toBe('neutral');
    expect(infoClasse('C').tom).toBe('neutral');
  });
  it('resumo por classe soma itens e participação', () => {
    const r = resumoABC([
      { id: '1', valor: '800', participacao: '0.8', classe: 'A' },
      { id: '2', valor: 150, participacao: '0.15', classe: 'B' },
      { id: '3', valor: '30', participacao: '0.03', classe: 'C' },
      { id: '4', valor: '20', participacao: '0.02', classe: 'C' }
    ]);
    expect(r.map((c) => c.classe)).toEqual(['A', 'B', 'C']);
    expect(r[0]).toMatchObject({ itens: 1, valor: 800 });
    expect(r[0].participacao).toBeCloseTo(0.8);
    expect(r[2].itens).toBe(2);
    expect(r[2].participacao).toBeCloseTo(0.05);
    expect(resumoABC(undefined).every((c) => c.itens === 0 && c.participacao === 0)).toBe(true);
  });
  it('parado: giro zero ou 90 dias ou mais', () => {
    expect(estaParado({ giro: '0', diasParado: 10 })).toBe(true);
    expect(estaParado({ giro: '1.2', diasParado: 90 })).toBe(true);
    expect(estaParado({ giro: '1.2', diasParado: '89' })).toBe(false);
    expect(estaParado({ giro: null, diasParado: null })).toBe(false);
  });
  it('textos de parado e giro', () => {
    expect(textoParado(120)).toBe('parado há 120 dias');
    expect(textoParado('1')).toBe('parado há 1 dia');
    expect(textoParado(0)).toBe('movimentado hoje');
    expect(textoParado(null)).toBe('sem movimento registrado');
    expect(textoGiro('2.45')).toBe('girou 2,5× no período');
    expect(textoGiro(0)).toBe('não girou no período');
    expect(textoGiro(null)).toBe('sem estoque médio para medir');
  });
  it('situação do giro', () => {
    expect(situacaoGiro({ giro: 0, diasParado: 5 })).toEqual({ rotulo: 'Parado', tom: 'warn' });
    expect(situacaoGiro({ giro: '0.5', diasParado: 5 }).rotulo).toBe('Giro baixo');
    expect(situacaoGiro({ giro: '3', diasParado: 2 }).tom).toBe('ok');
  });
  it('ordena parados primeiro, mais antigos no topo, depois menor giro', () => {
    const l = ordenarGiro([
      { k: 'a', giro: '3', diasParado: 1 },
      { k: 'b', giro: '0', diasParado: 30 },
      { k: 'c', giro: '0.8', diasParado: 200 },
      { k: 'd', giro: '1.5', diasParado: 3 }
    ]);
    expect(l.map((x) => x.k)).toEqual(['c', 'b', 'd', 'a']);
    expect(ordenarGiro(null)).toEqual([]);
  });
  it('variação com sinal', () => {
    expect(pctSinal('0.125')).toBe('+12,5%');
    expect(pctSinal(-0.03)).toBe('−3,0%');
    expect(pctSinal(0)).toBe('0,0%');
    expect(pctSinal(null)).toBe('—');
  });
});
