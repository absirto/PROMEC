import type { Tom } from '../../components/Pill';
import { num, pct } from '../../lib/format';
import { numOuNull } from './gestaoDados';
import type { GiroBI, ItemABCBI, ItemRef, Num } from './tipos';

/** A partir de quantos dias sem movimento o item conta como parado. */
export const DIAS_PARADO = 90;

/** Nome do item, venha ele como texto ou como objeto. */
export function rotuloItem(i: ItemRef, reserva?: string): string {
  if (i && typeof i === 'object') {
    const nome = i.nome || i.descricao;
    if (nome && i.codigo) return `${i.codigo} · ${nome}`;
    return nome || i.codigo || i.id || reserva || 'Item sem nome';
  }
  return i || reserva || 'Item sem nome';
}

export type Classe = 'A' | 'B' | 'C';
const CLASSES: Record<Classe, { rotulo: string; descricao: string; tom: Tom }> = {
  A: { rotulo: 'Classe A', descricao: 'os poucos itens que somam até 80% do valor consumido', tom: 'primary' },
  B: { rotulo: 'Classe B', descricao: 'os próximos 15% do valor', tom: 'neutral' },
  C: { rotulo: 'Classe C', descricao: 'a maioria dos itens, com os últimos 5% do valor', tom: 'neutral' }
};

export const classeDe = (c: unknown): Classe => {
  const s = String(c ?? '').trim().toUpperCase();
  return s === 'A' || s === 'B' ? s : 'C';
};

export const infoClasse = (c: unknown) => ({ classe: classeDe(c), ...CLASSES[classeDe(c)] });

export interface ResumoClasse { classe: Classe; rotulo: string; descricao: string; tom: Tom; itens: number; valor: number; participacao: number }

/** Quantos itens e quanto do valor cada classe concentra (sempre A, B e C, nessa ordem). */
export function resumoABC(abc: ItemABCBI[] | null | undefined): ResumoClasse[] {
  const lista = Array.isArray(abc) ? abc : [];
  const total = lista.reduce((a, i) => a + (numOuNull(i.valor) ?? 0), 0);
  return (['A', 'B', 'C'] as Classe[]).map((k) => {
    const doGrupo = lista.filter((i) => classeDe(i.classe) === k);
    const valor = doGrupo.reduce((a, i) => a + (numOuNull(i.valor) ?? 0), 0);
    const part = total > 0 ? valor / total : doGrupo.reduce((a, i) => a + (numOuNull(i.participacao) ?? 0), 0);
    return { classe: k, ...CLASSES[k], itens: doGrupo.length, valor, participacao: part };
  });
}

/** O item está parado: sem giro no período ou sem movimento há 90 dias ou mais. */
export function estaParado(g: { giro: Num | null; diasParado: Num | null }): boolean {
  const giro = numOuNull(g.giro);
  const dias = numOuNull(g.diasParado);
  return giro === 0 || (dias !== null && dias >= DIAS_PARADO);
}

/** "parado há 120 dias", "movimentado hoje", "sem movimento registrado". */
export function textoParado(dias: Num | null | undefined): string {
  const d = numOuNull(dias);
  if (d === null) return 'sem movimento registrado';
  const n = Math.max(0, Math.floor(d));
  if (n === 0) return 'movimentado hoje';
  if (n === 1) return 'parado há 1 dia';
  return `parado há ${n} dias`;
}

/** "girou 2,4× no período", "não girou no período", "sem estoque médio para medir". */
export function textoGiro(giro: Num | null | undefined): string {
  const g = numOuNull(giro);
  if (g === null) return 'sem estoque médio para medir';
  if (g === 0) return 'não girou no período';
  return `girou ${num(g, 1)}× no período`;
}

/** Situação do giro para a pílula. */
export function situacaoGiro(g: { giro: Num | null; diasParado: Num | null }): { rotulo: string; tom: Tom } {
  if (estaParado(g)) return { rotulo: 'Parado', tom: 'warn' };
  const giro = numOuNull(g.giro);
  if (giro !== null && giro < 1) return { rotulo: 'Giro baixo', tom: 'neutral' };
  return { rotulo: 'Girando', tom: 'ok' };
}

/** Parados primeiro (mais tempo parado no topo), depois do menor giro para o maior. */
export function ordenarGiro<T extends { giro: Num | null; diasParado: Num | null }>(lista: T[] | null | undefined): T[] {
  return [...(Array.isArray(lista) ? lista : [])].sort((a, b) => {
    const pa = estaParado(a), pb = estaParado(b);
    if (pa !== pb) return pa ? -1 : 1;
    if (pa) return (numOuNull(b.diasParado) ?? 0) - (numOuNull(a.diasParado) ?? 0);
    return (numOuNull(a.giro) ?? Infinity) - (numOuNull(b.giro) ?? Infinity);
  });
}

/** Rótulo do item de giro/ABC para a lista. */
export const nomeLinha = (i: Pick<GiroBI, 'item'> | ItemABCBI): string => rotuloItem(i.item ?? null, 'nome' in i ? i.nome ?? ('id' in i ? i.id : undefined) : undefined);

/** "+12,5%" / "−3,0%" para variações (fração). */
export function pctSinal(v: Num | null | undefined, casas = 1): string {
  const n = numOuNull(v);
  if (n === null) return '—';
  if (Math.abs(n) < 0.5 * 10 ** -(casas + 2)) return pct(0, casas);
  return `${n > 0 ? '+' : '−'}${pct(Math.abs(n), casas)}`;
}
