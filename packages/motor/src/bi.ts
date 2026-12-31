import { dec, soma, txt, ZERO, type Dec, type Num } from './numero.js';

const razao = (a: Dec, b: Dec): Dec | null => (b.isZero() ? null : a.div(b));
const t = (v: Dec | null): string | null => (v === null ? null : txt(v));

/** Margem real da OS, no mesmo critério do orçamento: 1 − impostos − comissão − custo real ÷ preço. */
export function margemReal(p: { preco: Num; custoReal: Num; impostos?: Num; comissao?: Num }): string | null {
  const preco = dec(p.preco);
  if (preco.lte(0)) return null;
  return txt(dec(1).minus(dec(p.impostos)).minus(dec(p.comissao)).minus(dec(p.custoReal).div(preco)));
}

/** Desvio relativo: real ÷ orçado − 1 (null sem orçado). */
export const desvio = (real: Num, orcado: Num): string | null => t(razao(dec(real), dec(orcado))?.minus(1) ?? null);

export interface FatoOS {
  id: string;
  preco: Num;
  custoOrcado: Num;
  custoReal: Num;
  horasOrcadas: Num;
  horasReais: Num;
  materialOrcado: Num;
  materialReal: Num;
  margemOrcada: Num;
  margemReal: Num;
  noPrazo: boolean | null;
  naoQualidade?: Num;
  [chave: string]: unknown;
}

export interface GrupoBI {
  chave: string;
  quantidade: number;
  receita: string;
  custoReal: string;
  margemReal: string | null;
  margemOrcada: string | null;
  desvioMargem: string | null;
  desvioHoras: string | null;
  desvioMaterial: string | null;
  /** Média do desvio absoluto de margem (precisão de quem orçou). */
  erroMedioMargem: string | null;
  pontualidade: string | null;
  naoQualidade: string;
}

/**
 * Agrupa fatos de OS por uma chave (cliente, segmento, orçamentista, centro…).
 * Margens agregadas são ponderadas pela receita; desvios de horas e material pelos totais.
 */
export function agruparOS(fatos: FatoOS[], chave: (f: FatoOS) => string): GrupoBI[] {
  const grupos = new Map<string, FatoOS[]>();
  for (const f of fatos) {
    const k = chave(f);
    grupos.set(k, [...(grupos.get(k) ?? []), f]);
  }
  return [...grupos.entries()]
    .map(([k, fs]) => {
      const receita = soma(fs.map((f) => dec(f.preco)));
      const pond = (campo: 'margemReal' | 'margemOrcada') => razao(soma(fs.map((f) => dec(f[campo]).times(dec(f.preco)))), receita);
      const mr = pond('margemReal');
      const mo = pond('margemOrcada');
      const prazos = fs.filter((f) => f.noPrazo !== null);
      return {
        chave: k,
        quantidade: fs.length,
        receita: receita.toFixed(2),
        custoReal: soma(fs.map((f) => dec(f.custoReal))).toFixed(2),
        margemReal: t(mr),
        margemOrcada: t(mo),
        desvioMargem: mr && mo ? txt(mr.minus(mo)) : null,
        desvioHoras: t(razao(soma(fs.map((f) => dec(f.horasReais))), soma(fs.map((f) => dec(f.horasOrcadas))))?.minus(1) ?? null),
        desvioMaterial: t(razao(soma(fs.map((f) => dec(f.materialReal))), soma(fs.map((f) => dec(f.materialOrcado))))?.minus(1) ?? null),
        erroMedioMargem: fs.length ? txt(soma(fs.map((f) => dec(f.margemReal).minus(dec(f.margemOrcada)).abs())).div(fs.length)) : null,
        pontualidade: prazos.length ? txt(dec(prazos.filter((f) => f.noPrazo).length).div(prazos.length)) : null,
        naoQualidade: soma(fs.map((f) => dec(f.naoQualidade))).toFixed(2)
      };
    })
    .sort((a, b) => dec(b.receita).comparedTo(dec(a.receita)) || (a.chave < b.chave ? -1 : 1));
}

export interface FatoCentroMes {
  centroId: string;
  competencia: string;
  horasDisponiveis: Num;
  horasApontadas: Num;
  /** Custo real do mês do centro (mão de obra, manutenção, insumos, energia, depreciação, rateio). */
  custoMes: Num;
  custoHoraTabelado: Num;
  custoManutencao?: Num;
}

/** Ocupação, custo-hora efetivo × tabelado e custo de manutenção por hora produzida, por centro e mês. */
export function indicadoresCentro(f: FatoCentroMes) {
  const ap = dec(f.horasApontadas);
  const efetivo = razao(dec(f.custoMes), ap);
  return {
    centroId: f.centroId,
    competencia: f.competencia,
    ocupacao: t(razao(ap, dec(f.horasDisponiveis))),
    custoHoraEfetivo: t(efetivo),
    custoHoraTabelado: txt(dec(f.custoHoraTabelado)),
    desvioCustoHora: efetivo ? t(razao(efetivo, dec(f.custoHoraTabelado))?.minus(1) ?? null) : null,
    manutencaoPorHora: t(razao(dec(f.custoManutencao), ap))
  };
}

/** Horas vendidas necessárias para pagar o custo fixo: custo fixo ÷ (preço médio da hora − custo marginal médio). */
export function horasParaEquilibrio(p: { custoFixo: Num; precoMedioHora: Num; custoMarginalMedio: Num }): string | null {
  const contrib = dec(p.precoMedioHora).minus(dec(p.custoMarginalMedio));
  return contrib.lte(0) ? null : txt(dec(p.custoFixo).div(contrib));
}

/** Conversão de orçamentos por faixa de valor (limites superiores em R$). */
export function conversaoPorFaixa(
  orcamentos: { valor: Num; decidido: boolean; aprovado: boolean }[],
  limites: number[] = [1000, 5000, 20000]
): { faixa: string; enviados: number; aprovados: number; conversao: string | null }[] {
  const rot = (i: number) =>
    i === 0 ? `até ${limites[0]}` : i === limites.length ? `acima de ${limites[limites.length - 1]}` : `${limites[i - 1]} a ${limites[i]}`;
  const faixas = Array.from({ length: limites.length + 1 }, (_, i) => ({ faixa: rot(i), enviados: 0, aprovados: 0 }));
  for (const o of orcamentos) {
    if (!o.decidido) continue;
    const v = dec(o.valor);
    let i = limites.findIndex((l) => v.lte(l));
    if (i === -1) i = limites.length;
    faixas[i].enviados++;
    if (o.aprovado) faixas[i].aprovados++;
  }
  return faixas.map((f) => ({ ...f, conversao: f.enviados ? txt(dec(f.aprovados).div(f.enviados)) : null }));
}

/** Giro: consumo do período ÷ estoque médio. */
export const giroEstoque = (consumo: Num, estoqueMedio: Num): string | null => t(razao(dec(consumo), dec(estoqueMedio)));

/** Inadimplência: vencido ÷ total a receber em aberto. */
export const inadimplencia = (vencido: Num, aReceber: Num): string | null => t(razao(dec(vencido), dec(aReceber)));

/**
 * Curva de aprendizado de uma operação: razão real ÷ orçado em ordem cronológica e a tendência
 * (inclinação da reta de mínimos quadrados por execução; negativa = ficando mais rápido).
 */
export function curvaAprendizado(execucoes: { data: string; horasReais: Num; horasOrcadas: Num }[]): {
  pontos: { data: string; razao: string | null }[];
  tendencia: string | null;
  mediaRecente: string | null;
} {
  const ord = [...execucoes].sort((a, b) => (a.data < b.data ? -1 : 1));
  const pontos = ord.map((e) => ({ data: e.data, r: razao(dec(e.horasReais), dec(e.horasOrcadas)) }));
  const validos = pontos.map((p, i) => ({ x: dec(i), y: p.r })).filter((p): p is { x: Dec; y: Dec } => p.y !== null);
  let tendencia: Dec | null = null;
  if (validos.length >= 2) {
    const n = validos.length;
    const mx = soma(validos.map((p) => p.x)).div(n);
    const my = soma(validos.map((p) => p.y)).div(n);
    const num = soma(validos.map((p) => p.x.minus(mx).times(p.y.minus(my))));
    const den = soma(validos.map((p) => p.x.minus(mx).pow(2)));
    tendencia = den.isZero() ? ZERO : num.div(den);
  }
  const ult = validos.slice(-3).map((p) => p.y);
  return {
    pontos: pontos.map((p) => ({ data: p.data, razao: t(p.r) })),
    tendencia: t(tendencia),
    mediaRecente: ult.length ? txt(soma(ult).div(ult.length)) : null
  };
}

export interface AlertaGestao {
  codigo: 'MARGEM_SEGUIDA' | 'OCIOSIDADE' | 'CUSTO_HORA_EFETIVO';
  chave: string;
  mensagem: string;
}

/** Alertas de gestão: N OS seguidas abaixo da margem mínima, ociosidade por 2 meses e custo-hora efetivo acima do tabelado. */
export function alertasGestao(p: {
  osRecentes: { numero: string; margemReal: Num }[];
  margemMinima: Num;
  seguidas?: number;
  centros: { centroId: string; nome: string; meses: { ocupacao: Num | null; desvioCustoHora: Num | null }[] }[];
  limiteOcupacao?: Num;
  limiteCustoHora?: Num;
}): AlertaGestao[] {
  const alertas: AlertaGestao[] = [];
  const n = p.seguidas ?? 3;
  const ult = p.osRecentes.slice(-n);
  if (ult.length === n && ult.every((o) => dec(o.margemReal).lt(dec(p.margemMinima)))) {
    alertas.push({ codigo: 'MARGEM_SEGUIDA', chave: ult.map((o) => o.numero).join(','), mensagem: `As últimas ${n} OS fecharam abaixo da margem mínima (${ult.map((o) => o.numero).join(', ')}).` });
  }
  const lim = dec(p.limiteOcupacao ?? '0.6');
  const limCh = dec(p.limiteCustoHora ?? '0.1');
  for (const c of p.centros) {
    const dois = c.meses.slice(-2);
    if (dois.length === 2 && dois.every((m) => m.ocupacao !== null && dec(m.ocupacao).lt(lim))) {
      alertas.push({ codigo: 'OCIOSIDADE', chave: c.centroId, mensagem: `${c.nome} ficou abaixo de ${lim.times(100).toFixed(0)}% de ocupação por 2 meses.` });
    }
    const ultimo = c.meses[c.meses.length - 1];
    if (ultimo?.desvioCustoHora !== null && ultimo?.desvioCustoHora !== undefined && dec(ultimo.desvioCustoHora).gt(limCh)) {
      alertas.push({ codigo: 'CUSTO_HORA_EFETIVO', chave: c.centroId, mensagem: `O custo-hora efetivo de ${c.nome} ficou ${dec(ultimo.desvioCustoHora).times(100).toFixed(0)}% acima do tabelado.` });
    }
  }
  return alertas;
}
