/** Utilidades puras das abas do BI: números tolerantes, nomes de referência e formatos com sinal. */
import { num, pct } from '../../lib/format';
import type { GrupoBI } from './tipos';
import type { Ref } from './tiposAbas';

/** Texto ou número da API → número, ou null quando vazio ou inválido. */
export const nn = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const x = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(x) ? x : null;
};

/** Nome de uma referência (texto ou { id, nome }), com alternativas. */
export function nomeRef(ref: Ref, ...alternativas: (string | null | undefined)[]): string {
  if (typeof ref === 'string' && ref.trim()) return ref;
  if (ref && typeof ref === 'object') {
    const v = ref.nome ?? ref.numero ?? ref.id;
    if (v) return v;
  }
  return alternativas.find((a) => a && a.trim()) ?? 'Sem nome';
}

/** Chave estável de uma referência para usar em listas. */
export const chaveRef = (ref: Ref, i: number) => (typeof ref === 'string' ? ref : ref?.id ?? ref?.nome ?? '') || `item-${i}`;

/** Rótulo de um GrupoBI: nome, rótulo ou a própria chave. */
export const rotuloGrupo = (g: Pick<GrupoBI, 'chave' | 'nome' | 'rotulo'>) => g.nome || g.rotulo || g.chave || 'Sem nome';

const MENOS = '−';
/** Fração com sinal: +13,0% / −4,2%. */
export const pctSinal = (v: number, casas = 1) => (v > 0 ? `+${pct(v, casas)}` : v < 0 ? `${MENOS}${pct(-v, casas)}` : pct(0, casas));
/** Diferença de margens em pontos percentuais: +1,5 p.p. / −5,2 p.p. */
export const pp = (v: number, casas = 1) => {
  const t = num(Math.abs(v) * 100, casas);
  return `${v > 0 ? '+' : v < 0 ? MENOS : ''}${t} p.p.`;
};

/** Tom de um desvio de horas: positivo é demorou mais (ruim); acima de 5% conta. */
export const tomDesvioHoras = (v: number | null): 'ok' | 'atencao' | 'ruim' | undefined =>
  v === null ? undefined : v > 0.1 ? 'ruim' : v > 0.05 ? 'atencao' : v < -0.05 ? 'ok' : undefined;
