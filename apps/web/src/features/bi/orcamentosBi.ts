/** Cálculos puros da aba Orçamentos: curva de aprendizado, piores OS e recalibrações. */
import { horas, pct } from '../../lib/format';

const vezes = (v: number) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(v);
import { nn, nomeRef, pctSinal } from './comumBi';
import type { CurvaAprendizado, PiorOS } from './tiposAbas';

export interface PontoCurva { x: number; data: string; razao: number }
export interface Curva {
  pontos: PontoCurva[];
  /** Reta de tendência (mínimos quadrados) do primeiro ao último ponto válido. */
  tendencia: { x1: number; y1: number; x2: number; y2: number; inclinacao: number } | null;
  mediaRecente: number | null;
  n: number;
}

/**
 * Pontos válidos da curva (x = posição da execução em ordem cronológica, como no motor) e a reta de tendência.
 * Usa a inclinação do motor quando vem; o intercepto sai das médias. Sem inclinação e com 2+ pontos, calcula aqui.
 */
export function prepararCurva(c: CurvaAprendizado | null | undefined): Curva {
  const brutos = [...(c?.pontos ?? [])];
  const pontos = brutos
    .map((p, i) => ({ x: i, data: p.data, razao: nn(p.razao) }))
    .filter((p): p is PontoCurva => p.razao !== null);
  const mediaRecente = nn(c?.mediaRecente) ?? (pontos.length ? pontos.slice(-3).reduce((a, p) => a + p.razao, 0) / Math.min(3, pontos.length) : null);
  if (pontos.length < 2) return { pontos, tendencia: null, mediaRecente, n: brutos.length };
  const k = pontos.length;
  const mx = pontos.reduce((a, p) => a + p.x, 0) / k;
  const my = pontos.reduce((a, p) => a + p.razao, 0) / k;
  let b = nn(c?.tendencia);
  if (b === null) {
    const den = pontos.reduce((a, p) => a + (p.x - mx) ** 2, 0);
    b = den === 0 ? 0 : pontos.reduce((a, p) => a + (p.x - mx) * (p.razao - my), 0) / den;
  }
  const a0 = my - b * mx;
  const x1 = pontos[0].x, x2 = pontos[k - 1].x;
  return { pontos, tendencia: { x1, y1: a0 + b * x1, x2, y2: a0 + b * x2, inclinacao: b }, mediaRecente, n: brutos.length };
}

/** Frase da curva em linguagem de gente. */
export function textoCurva(c: Curva): string {
  if (c.pontos.length === 0) return 'Ainda não há execuções concluídas dessa operação no período.';
  const media = c.mediaRecente !== null ? ` As últimas execuções levaram ${vezes(c.mediaRecente)}× o tempo padrão.` : '';
  if (!c.tendencia) return `Só uma execução no período, ainda não dá para ver tendência.${media}`;
  const b = c.tendencia.inclinacao;
  if (b <= -0.005) return `Ficando mais rápida: cada execução leva uns ${pct(-b)} a menos do tempo padrão que a anterior.${media}`;
  if (b >= 0.005) return `Ficando mais lenta: cada execução leva uns ${pct(b)} a mais do tempo padrão que a anterior.${media}`;
  return `Estável: o tempo real não mudou muito ao longo das execuções.${media}`;
}

export interface PiorLinha { id: string | null; numero: string; cliente: string; margemOrcada: number | null; margemReal: number | null; desvio: number | null }

/** Normaliza a lista de piores OS (desvio = real − orçada quando não vem pronto), do pior para o melhor. */
export function normalizarPiores(lista: PiorOS[] | null | undefined): PiorLinha[] {
  return (lista ?? [])
    .map((p, i) => {
      const mo = nn(p.margemOrcada), mr = nn(p.margemReal);
      const desvio = nn(p.desvioMargem) ?? (mo !== null && mr !== null ? mr - mo : null);
      const id = p.osId ?? p.id ?? null;
      return { id, numero: p.numero ?? (id ? `OS ${id.slice(0, 8)}` : `OS ${i + 1}`), cliente: nomeRef(p.cliente ?? null, p.clienteNome, '—'), margemOrcada: mo, margemReal: mr, desvio };
    })
    .sort((a, b) => (a.desvio ?? 0) - (b.desvio ?? 0));
}

/** Diferença relativa da média real sobre o tempo padrão (+13% = está levando mais). */
export function variacaoRecalibracao(tempoPadrao: unknown, mediaReal: unknown): number | null {
  const t = nn(tempoPadrao), m = nn(mediaReal);
  return t === null || m === null || t === 0 ? null : m / t - 1;
}

export const textoRecalibracao = (op: string, tempoPadrao: unknown, mediaReal: unknown, sugestao: unknown) => {
  const v = variacaoRecalibracao(tempoPadrao, mediaReal);
  const s = nn(sugestao);
  return `${op}: padrão de ${horas(nn(tempoPadrao) ?? 0)}, média real de ${horas(nn(mediaReal) ?? 0)}${v !== null ? ` (${pctSinal(v, 0)})` : ''}${s !== null ? `. Sugestão: ${horas(s)}` : ''}.`;
};
