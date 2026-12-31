/** Normalizações puras da aba Produção. */
import { MOTIVOS_PAUSA, STATUS_OS } from '../os/os';
import type { MotivoPausa, StatusOS } from '../../lib/types';
import { nn, nomeRef } from './comumBi';
import type { ContagemStatus, ItemRetrabalho, Producao } from './tiposAbas';

const ORDEM: string[] = ['ABERTA', 'EM_FILA', 'EM_EXECUCAO', 'PAUSADA', 'CONTROLE_QUALIDADE', 'CONCLUIDA', 'ENTREGUE', 'CANCELADA'];

export const rotuloStatus = (s: string) => STATUS_OS[s as StatusOS]?.rotulo ?? s;
export const rotuloMotivoPausa = (m: string | null | undefined) => (m ? MOTIVOS_PAUSA[m as MotivoPausa] ?? m : 'Sem motivo informado');

/** OS por status em lista, na ordem do fluxo (aceita objeto { STATUS: n } ou lista). */
export function statusEmLista(v: ContagemStatus | null | undefined): { status: string; quantidade: number }[] {
  if (!v) return [];
  const lista = Array.isArray(v)
    ? v.map((x) => ({ status: x.status, quantidade: nn(x.quantidade ?? x.total) ?? 0 }))
    : Object.entries(v).map(([status, q]) => ({ status, quantidade: nn(q) ?? 0 }));
  const pos = (s: string) => (ORDEM.indexOf(s) === -1 ? 99 : ORDEM.indexOf(s));
  return lista.sort((a, b) => pos(a.status) - pos(b.status));
}

export const contarAtrasadas = (v: Producao['atrasadas']): number | null => (Array.isArray(v) ? v.length : nn(v));

export type MedidaRetrabalho = 'horas' | 'fracao' | 'quantidade';
/** Escolhe a medida que veio na lista de retrabalho (horas, taxa ou contagem) e devolve itens com rótulo. */
export function retrabalho(lista: ItemRetrabalho[] | null | undefined, tipo: 'centro' | 'operador') {
  const ls = lista ?? [];
  const tem = (k: keyof ItemRetrabalho) => ls.some((i) => nn(i[k]) !== null);
  const medida: MedidaRetrabalho = tem('horas') || tem('retrabalhoHoras') ? 'horas' : tem('taxa') || tem('percentual') ? 'fracao' : 'quantidade';
  const itens = ls.map((i, k) => {
    const ref = tipo === 'centro' ? i.centro : i.operador;
    const nome = nomeRef(ref ?? null, tipo === 'centro' ? i.centroNome : i.operadorNome, i.nome, i.chave);
    const valor = medida === 'horas' ? nn(i.horas ?? i.retrabalhoHoras) : medida === 'fracao' ? nn(i.taxa ?? i.percentual) : nn(i.quantidade ?? i.ocorrencias ?? i.operacoes);
    return { chave: `${nome}-${k}`, rotulo: nome, valor, ocorrencias: nn(i.ocorrencias ?? i.operacoes ?? i.quantidade) };
  });
  return { medida, itens: itens.sort((a, b) => (b.valor ?? 0) - (a.valor ?? 0)) };
}

/** Série de não-qualidade em R$ (e % da receita quando houver). */
export function serieNaoQualidade(s: Producao['naoQualidadeSerie']) {
  const ls = [...(s ?? [])].sort((a, b) => (a.competencia < b.competencia ? -1 : 1));
  return {
    competencias: ls.map((x) => x.competencia),
    valores: ls.map((x) => nn(x.valor ?? x.custo ?? x.naoQualidade)),
    percentuais: ls.map((x) => {
      const p = nn(x.percentual);
      if (p !== null) return p;
      const v = nn(x.valor ?? x.custo ?? x.naoQualidade), r = nn(x.receita);
      return v !== null && r ? v / r : null;
    })
  };
}

/** Paradas somadas por motivo (a API pode mandar uma linha por competência), da maior para a menor em horas. */
export function paradasPorMotivo(lista: Producao['paradasPorMotivo']) {
  const m = new Map<string, { motivo: string; horas: number; ocorrencias: number }>();
  for (const p of lista ?? []) {
    const k = p.motivo ?? 'OUTRO';
    const a = m.get(k) ?? { motivo: k, horas: 0, ocorrencias: 0 };
    m.set(k, { motivo: k, horas: a.horas + (nn(p.horas) ?? 0), ocorrencias: a.ocorrencias + (nn(p.ocorrencias) ?? 0) });
  }
  return [...m.values()].sort((a, b) => b.horas - a.horas || b.ocorrencias - a.ocorrencias);
}
