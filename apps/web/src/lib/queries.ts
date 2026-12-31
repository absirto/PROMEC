import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { api, msgErro } from './api';
import { useToast } from '../components/Toast';
import { useAuth } from './auth';
import type { Centro, Cliente, Colaborador, Lista, Parametros, TabelaDetalhe, TabelaResumo } from './types';

export const useParametros = () => useQuery({ queryKey: ['parametros'], queryFn: () => api<Parametros>('/parametros'), staleTime: 5 * 60_000 });
export const useClientes = (q = '') => useQuery({ queryKey: ['clientes', q], queryFn: () => api<Lista<Cliente>>('/clientes', { query: { q } }) });
export const useCentros = () => useQuery({ queryKey: ['centros-trabalho'], queryFn: () => api<Lista<Centro>>('/centros-trabalho') });
export const useColaboradores = () => useQuery({ queryKey: ['colaboradores'], queryFn: () => api<Lista<Colaborador>>('/colaboradores') });
/**
 * Resumo da tabela vigente, ou `null` enquanto a empresa não publicou nenhuma. Pergunta pela lista filtrada, que vem
 * vazia nesse caso: `/tabelas-custos/vigente` responderia 404 e o navegador registraria um erro em toda tela.
 * Sem custos.visualizar a API responde 403: nem pergunta.
 */
export const useVigenteResumo = (enabled = true) => {
  const pode = useAuth().pode('custos.visualizar');
  return useQuery({
    queryKey: ['tabelas-custos', 'vigente'],
    queryFn: async () => (await api<TabelaResumo[]>('/tabelas-custos', { query: { status: 'VIGENTE' } })).find((t) => t.status === 'VIGENTE') ?? null,
    staleTime: 60_000,
    enabled: enabled && pode
  });
};
export const useTabela = (id?: string) => {
  const pode = useAuth().pode('custos.visualizar');
  return useQuery({ queryKey: ['tabelas-custos', id], queryFn: () => api<TabelaDetalhe>(`/tabelas-custos/${id}`), enabled: pode && !!id && id !== 'vigente' });
};
/** Tabela vigente completa. `falta` avisa que não há tabela para usar: a empresa ainda não publicou, ou não deu para carregar. */
export const useTabelaVigente = (enabled = true) => {
  const resumo = useVigenteResumo(enabled);
  const detalhe = useTabela(enabled ? resumo.data?.id : undefined);
  return { data: resumo.data ? detalhe.data : undefined, falta: enabled && (resumo.data === null || resumo.isError || detalhe.isError) };
};

/** Mutação com toast de sucesso na voz do produto e invalidação das listas tocadas. */
export function useAcao<V, R = unknown>(
  fn: (v: V) => Promise<R>,
  { invalida = [], sucesso, onSuccess }: { invalida?: QueryKey[]; sucesso?: ReactNode | ((r: R, v: V) => ReactNode); onSuccess?: (r: R, v: V) => void } = {}
) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, v) => {
      invalida.forEach((k) => qc.invalidateQueries({ queryKey: k }));
      const s = typeof sucesso === 'function' ? (sucesso as (r: R, v: V) => ReactNode)(r, v) : sucesso;
      if (s) toast(s, 'ok');
      onSuccess?.(r, v);
    },
    onError: (e) => toast(msgErro(e), 'bad')
  });
}

/** Usuários ativos para selects (vendedor, responsável). */
export function useUsuariosOpcoes() {
  type Op = { id: string; nome: string; perfil?: string | null };
  return useQuery({
    queryKey: ['usuarios', 'opcoes', 'lista'],
    queryFn: async () => { const d = await api<Op[] | { itens: Op[] }>('/usuarios/opcoes'); return Array.isArray(d) ? d : d.itens ?? []; },
    staleTime: 300_000
  });
}
