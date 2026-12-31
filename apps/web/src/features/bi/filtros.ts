import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { competenciaAtual, somarMes } from '../../lib/format';

export type Base = 'original' | 'vigente';
export interface FiltrosBI { de: string; ate: string; base: Base; segmento: string }

const COMP = /^\d{4}-\d{2}$/;

/** Lê os filtros do BI da URL (base, de, ate, segmento), com o padrão do contrato: últimos 6 meses, versão da época. */
export function lerFiltros(sp: URLSearchParams, hoje = competenciaAtual()): FiltrosBI {
  const ate = COMP.test(sp.get('ate') ?? '') ? sp.get('ate')! : hoje;
  const de = COMP.test(sp.get('de') ?? '') ? sp.get('de')! : somarMes(ate, -5);
  return { de: de <= ate ? de : ate, ate, base: sp.get('base') === 'vigente' ? 'vigente' : 'original', segmento: sp.get('segmento') ?? '' };
}

/** Grava um filtro na URL; o padrão some da URL para o link ficar limpo. */
export function comFiltro(sp: URLSearchParams, chave: keyof FiltrosBI, valor: string): URLSearchParams {
  const n = new URLSearchParams(sp);
  const padrao = chave === 'base' ? 'original' : '';
  if (!valor || valor === padrao) n.delete(chave);
  else n.set(chave, valor);
  return n;
}

/** Parâmetros da API: só o que difere de vazio. */
export const queryDe = (f: FiltrosBI) => ({ de: f.de, ate: f.ate, base: f.base, ...(f.segmento ? { segmento: f.segmento } : {}) });

export function useFiltrosBI() {
  const [sp, setSp] = useSearchParams();
  const filtros = lerFiltros(sp);
  const set = (chave: keyof FiltrosBI, valor: string) => setSp(comFiltro(sp, chave, valor), { replace: true });
  return { filtros, set };
}

/** Consulta de uma rota do BI com os filtros da URL. */
export function useBI<T>(rota: string, extra?: Record<string, string | undefined>, enabled = true) {
  const { filtros } = useFiltrosBI();
  const query = { ...queryDe(filtros), ...(extra ?? {}) };
  return useQuery({ queryKey: ['bi', rota, query], queryFn: () => api<T>(rota, { query }), enabled, placeholderData: (p) => p });
}
