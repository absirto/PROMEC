import { describe, expect, it } from 'vitest';
import {
  agruparOS,
  alertasGestao,
  arredondar,
  conversaoPorFaixa,
  curvaAprendizado,
  desvio,
  horasParaEquilibrio,
  indicadoresCentro,
  margemReal,
  type FatoOS
} from '../src/index.js';

const fato = (over: Partial<FatoOS>): FatoOS => ({
  id: 'x', preco: 1000, custoOrcado: 600, custoReal: 600, horasOrcadas: 4, horasReais: 4, materialOrcado: 100, materialReal: 100,
  margemOrcada: 0.26, margemReal: 0.26, noPrazo: true, ...over
});

describe('BI', () => {
  it('margem real da OS-41 no critério do orçamento', () => {
    expect(arredondar(margemReal({ preco: '793.2659932660', custoReal: '592.3333333', impostos: 0.14 })!, 3)).toBe('0.113');
    expect(arredondar(desvio('4.35', 4)!, 4)).toBe('0.0875');
  });

  it('agrupa por orçamentista com margem ponderada, desvios e precisão', () => {
    const g = agruparOS(
      [
        fato({ id: 'a', orcamentista: 'Paulo', preco: 1000, margemReal: 0.2, margemOrcada: 0.25, horasReais: 5, materialReal: 120 }),
        fato({ id: 'b', orcamentista: 'Paulo', preco: 3000, margemReal: 0.1, margemOrcada: 0.2, horasReais: 4, noPrazo: false })
      ],
      (f) => String(f.orcamentista)
    );
    expect(g[0]).toMatchObject({ chave: 'Paulo', quantidade: 2, receita: '4000.00' });
    expect(arredondar(g[0].margemReal!, 4)).toBe('0.1250'); // (200 + 300) ÷ 4000
    expect(arredondar(g[0].desvioMargem!, 4)).toBe('-0.0875');
    expect(arredondar(g[0].desvioHoras!, 4)).toBe('0.1250'); // 9 ÷ 8 − 1
    expect(arredondar(g[0].erroMedioMargem!, 4)).toBe('0.0750');
    expect(g[0].pontualidade).toBe('0.5');
  });

  it('centro: ocupação, custo-hora efetivo e manutenção por hora', () => {
    const c = indicadoresCentro({ centroId: 't', competencia: '2026-10', horasDisponiveis: 165, horasApontadas: 132, custoMes: 19433.33, custoHoraTabelado: '117.7777777778', custoManutencao: 700 });
    expect(c.ocupacao).toBe('0.8');
    expect(arredondar(c.custoHoraEfetivo!)).toBe('147.22');
    expect(arredondar(c.desvioCustoHora!, 2)).toBe('0.25');
    expect(arredondar(c.manutencaoPorHora!)).toBe('5.30');
  });

  it('horas para o equilíbrio e conversão por faixa', () => {
    expect(arredondar(horasParaEquilibrio({ custoFixo: 22000, precoMedioHora: '178.45', custoMarginalMedio: '73.33' })!)).toBe('209.28');
    const f = conversaoPorFaixa([
      { valor: 793.27, decidido: true, aprovado: true },
      { valor: 4100, decidido: true, aprovado: false },
      { valor: 4800, decidido: true, aprovado: true },
      { valor: 30000, decidido: false, aprovado: false }
    ]);
    expect(f.map((x) => [x.faixa, x.enviados, x.conversao])).toEqual([
      ['até 1000', 1, '1'],
      ['1000 a 5000', 2, '0.5'],
      ['5000 a 20000', 0, null],
      ['acima de 20000', 0, null]
    ]);
  });

  it('curva de aprendizado: tempos caindo dão tendência negativa', () => {
    const c = curvaAprendizado([
      { data: '2026-07-01', horasReais: 4.8, horasOrcadas: 4 },
      { data: '2026-08-01', horasReais: 4.4, horasOrcadas: 4 },
      { data: '2026-09-01', horasReais: 4.2, horasOrcadas: 4 },
      { data: '2026-10-01', horasReais: 4.0, horasOrcadas: 4 }
    ]);
    expect(Number(c.tendencia)).toBeLessThan(0);
    expect(arredondar(c.mediaRecente!, 3)).toBe('1.050');
  });

  it('alertas de gestão', () => {
    const a = alertasGestao({
      osRecentes: [{ numero: 'OS-1', margemReal: 0.1 }, { numero: 'OS-2', margemReal: 0.12 }, { numero: 'OS-3', margemReal: 0.05 }],
      margemMinima: 0.15,
      centros: [{ centroId: 'cu', nome: 'Centro de usinagem 02', meses: [{ ocupacao: 0.5, desvioCustoHora: 0.05 }, { ocupacao: 0.55, desvioCustoHora: 0.3 }] }]
    });
    expect(a.map((x) => x.codigo)).toEqual(['MARGEM_SEGUIDA', 'OCIOSIDADE', 'CUSTO_HORA_EFETIVO']);
  });
});
