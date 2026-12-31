/** Normalizações puras da aba Comercial: funil, faixas, rentabilidade ordenável, inadimplência e NPS. */
import { num } from '../../lib/format';
import { SEGMENTO } from '../../lib/rotulos';
import { MOTIVOS_PERDA, type MotivoPerda } from '../../components/PerderDialog';
import type { Segmento } from '../../lib/types';
import type { GrupoBI } from './tipos';
import { nn, nomeRef, rotuloGrupo } from './comumBi';
import type { Comercial, ConversaoLinha, Funil } from './tiposAbas';

const ETAPAS: Record<string, string> = {
  enviados: 'Enviados', emNegociacao: 'Em negociação', negociacao: 'Em negociação', aprovados: 'Aprovados',
  convertidos: 'Viraram OS', viraramOS: 'Viraram OS', recusados: 'Recusados', expirados: 'Expirados'
};
const ORDEM_FUNIL = ['enviados', 'emNegociacao', 'negociacao', 'aprovados', 'convertidos', 'viraramOS'];
const FORA = ['recusados', 'expirados'];

export interface Etapa { chave: string; rotulo: string; quantidade: number; valor: number | null; perda: boolean }

/** Funil em etapas: as que avançam primeiro, recusados e expirados no fim. Aceita objeto plano ou lista. */
export function etapasFunil(f: Funil | null | undefined): Etapa[] {
  if (!f) return [];
  if (Array.isArray(f)) {
    return f.map((e, i) => {
      const chave = e.chave ?? e.etapa ?? `etapa-${i}`;
      return { chave, rotulo: e.rotulo ?? ETAPAS[chave] ?? e.etapa ?? chave, quantidade: nn(e.quantidade) ?? 0, valor: nn(e.valor), perda: FORA.includes(chave) };
    });
  }
  const valores = f as Record<string, unknown>;
  const chaves = Object.keys(valores).filter((k) => ETAPAS[k] && typeof valores[k] !== 'object');
  const pos = (k: string) => (ORDEM_FUNIL.includes(k) ? ORDEM_FUNIL.indexOf(k) : 50 + FORA.indexOf(k));
  return chaves
    .sort((a, b) => pos(a) - pos(b))
    .map((k) => {
      const valor = valores[`valor${k[0].toUpperCase()}${k.slice(1)}`];
      return { chave: k, rotulo: ETAPAS[k], quantidade: nn(valores[k]) ?? 0, valor: nn(valor), perda: FORA.includes(k) };
    });
}

/** "até 1000" → "até R$ 1.000"; "1000 a 5000" → "R$ 1.000 a 5.000". */
export function rotuloFaixa(f: string | null | undefined): string {
  if (!f) return 'Sem faixa';
  const m = (s: string) => num(Number(s), 0);
  let r = f.replace(/^até (\d+(?:\.\d+)?)$/, (_, a) => `até R$ ${m(a)}`);
  r = r.replace(/^acima de (\d+(?:\.\d+)?)$/, (_, a) => `acima de R$ ${m(a)}`);
  r = r.replace(/^(\d+(?:\.\d+)?) a (\d+(?:\.\d+)?)$/, (_, a, b) => `R$ ${m(a)} a ${m(b)}`);
  return r;
}

/** Conversão de uma linha (usa a fração pronta ou aprovados ÷ enviados). */
export const conversaoDe = (l: ConversaoLinha): number | null => {
  const c = nn(l.conversao);
  if (c !== null) return c;
  const e = nn(l.enviados), a = nn(l.aprovados);
  return e ? (a ?? 0) / e : null;
};

export const nomeVendedor = (l: ConversaoLinha) => nomeRef(l.vendedor ?? null, l.vendedorNome, 'Sem vendedor');
export const rotuloMotivoPerda = (m: string | null | undefined) => (m ? MOTIVOS_PERDA[m as MotivoPerda] ?? m : 'Sem motivo informado');
export const rotuloSegmento = (g: GrupoBI) => g.nome || g.rotulo || SEGMENTO[g.chave as Segmento] || g.chave;

export type OrdemRent = 'receita' | 'margemReal' | 'desvioMargem';
/**
 * Ordena a rentabilidade por cliente. Receita e margem: maior primeiro; desvio: o pior (mais negativo) primeiro.
 * Sem valor vai para o fim. `inverter` troca o sentido. Empate decide pelo nome.
 */
export function ordenarRentabilidade(lista: GrupoBI[], por: OrdemRent, inverter = false): GrupoBI[] {
  const desc = por !== 'desvioMargem';
  const sentido = (desc ? -1 : 1) * (inverter ? -1 : 1);
  return [...lista].sort((a, b) => {
    const va = nn(a[por]), vb = nn(b[por]);
    if (va === null && vb === null) return rotuloGrupo(a).localeCompare(rotuloGrupo(b), 'pt-BR');
    if (va === null) return 1;
    if (vb === null) return -1;
    return (va - vb) * sentido || rotuloGrupo(a).localeCompare(rotuloGrupo(b), 'pt-BR');
  });
}

/** Inadimplência como fração (aceita número, ou objeto com percentual/taxa ou vencido ÷ a receber). */
export function inadimplenciaFracao(v: Comercial['inadimplencia']): { fracao: number | null; vencido: number | null; aReceber: number | null } {
  if (v === null || v === undefined || typeof v !== 'object') return { fracao: nn(v), vencido: null, aReceber: null };
  const vencido = nn(v.vencido), aReceber = nn(v.aReceber);
  const fracao = nn(v.percentual ?? v.taxa ?? v.indice) ?? (vencido !== null && aReceber ? vencido / aReceber : null);
  return { fracao, vencido, aReceber };
}

/** NPS (−100 a 100): pronto ou de promotores − detratores sobre respostas. */
export function npsDe(v: Comercial['nps']): { nps: number | null; respostas: number | null; promotores: number | null; detratores: number | null } {
  if (v === null || v === undefined || typeof v !== 'object') return { nps: nn(v), respostas: null, promotores: null, detratores: null };
  const respostas = nn(v.respostas), promotores = nn(v.promotores), detratores = nn(v.detratores);
  const pronto = nn(v.nps ?? v.valor ?? v.indice);
  const calc = respostas ? (((promotores ?? 0) - (detratores ?? 0)) / respostas) * 100 : null;
  return { nps: pronto ?? (calc === null ? null : Math.round(calc)), respostas, promotores, detratores };
}

export const tomNps = (v: number | null): 'ok' | 'warn' | 'bad' | undefined => (v === null ? undefined : v >= 50 ? 'ok' : v >= 0 ? 'warn' : 'bad');
