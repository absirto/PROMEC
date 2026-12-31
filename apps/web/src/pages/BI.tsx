import { lazy, Suspense } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { FileText, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useAcao } from '../lib/queries';
import { competenciaLonga, somarMes } from '../lib/format';
import { HeroBand } from '../components/HeroBand';
import { Abas, useAba } from '../components/Abas';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Carregando } from '../components/EmptyState';
import { CompetenciaPicker } from '../components/CompetenciaPicker';
import { Segmented, Select } from '../components/Field';
import { useTitulo } from '../layout/titulo';
import { useBI, useFiltrosBI, type Base } from '../features/bi/filtros';
import type { RespostaBI } from '../features/bi/tipos';

const ABAS = ['gestao', 'orcamentos', 'producao', 'comercial', 'custos'] as const;
type Aba = (typeof ABAS)[number];
const ROTULO: Record<Aba, string> = { gestao: 'Gestão', orcamentos: 'Orçamentos', producao: 'Produção', comercial: 'Comercial', custos: 'Custos' };
const ROTA: Record<Aba, string> = { gestao: '/bi/gestao', orcamentos: '/bi/orcamentos', producao: '/bi/producao', comercial: '/bi/comercial', custos: '/bi/custos' };
const COMPONENTE: Record<Aba, React.LazyExoticComponent<() => JSX.Element | null>> = {
  gestao: lazy(() => import('../features/bi/abas/Gestao')),
  orcamentos: lazy(() => import('../features/bi/abas/Orcamentos')),
  producao: lazy(() => import('../features/bi/abas/Producao')),
  comercial: lazy(() => import('../features/bi/abas/Comercial')),
  custos: lazy(() => import('../features/bi/abas/Custos'))
};

/** Quando os fatos foram refeitos, em texto curto. */
export const textoAtualizado = (iso?: string | null) =>
  iso ? `Atualizado em ${new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : 'Ainda sem atualização dos indicadores';

export default function BI() {
  useTitulo('BI e Indicadores');
  const { pode } = useAuth();
  const [aba, setAba] = useAba<Aba>('gestao', ABAS);
  const { filtros, set } = useFiltrosBI();
  const q = useBI<RespostaBI>(ROTA[aba]);
  const qc = useQueryClient();
  const atualizar = useAcao(() => api<{ atualizadoEm: string }>('/bi/atualizar', { method: 'POST', body: {} }), {
    sucesso: 'Indicadores refeitos com os dados de agora.',
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bi'] })
  });
  const Componente = COMPONENTE[aba];
  const meses = (Number(filtros.ate.slice(0, 4)) - Number(filtros.de.slice(0, 4))) * 12 + Number(filtros.ate.slice(5)) - Number(filtros.de.slice(5)) + 1;

  return (
    <div className="flex flex-col gap-5">
      <HeroBand
        ilustracao="engrenagens"
        sobretitulo="BI e Indicadores"
        titulo="Os números da fábrica, sem planilha"
        texto={<>{competenciaLonga(filtros.de)} a {competenciaLonga(filtros.ate)} · {filtros.base === 'vigente' ? 'reavaliado com a Tabela vigente' : 'custos da versão da época'}. <span className="whitespace-nowrap">{textoAtualizado(q.data?.atualizadoEm)}.</span></>}
        acoes={
          <>
            {pode('bi.gerenciar') && <Button variante="secundario" icone={RefreshCw} carregando={atualizar.isPending} onClick={() => atualizar.mutate(undefined)}>Atualizar agora</Button>}
            <Button variante="secundario" icone={FileText} to={`/bi/relatorio?competencia=${filtros.ate}`}>Relatório do mês</Button>
          </>
        }
      />
      <Card className="p-4 flex flex-wrap items-end gap-3" aria-label="Filtros">
        <div className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-medium text-ink-2">Até</span>
          <CompetenciaPicker valor={filtros.ate} onChange={(c) => { set('ate', c); }} />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-medium text-ink-2" id="bi-periodo">Período</span>
          <Select aria-labelledby="bi-periodo" value={String(meses)} onChange={(v) => set('de', somarMes(filtros.ate, -(Number(v) - 1)))}
            opcoes={[{ valor: '3', rotulo: '3 meses' }, { valor: '6', rotulo: '6 meses' }, { valor: '12', rotulo: '12 meses' }, ...(![3, 6, 12].includes(meses) ? [{ valor: String(meses), rotulo: `${meses} meses` }] : [])]} />
        </div>
        <Segmented<Base> label="Custos pela" tamanho="sm" value={filtros.base} onChange={(v) => set('base', v)}
          opcoes={[{ valor: 'original', rotulo: 'Versão da época' }, { valor: 'vigente', rotulo: 'Tabela vigente' }]} />
        <div className="flex flex-col gap-1.5">
          <span className="text-[13.5px] font-medium text-ink-2" id="bi-seg">Segmento</span>
          <Select aria-labelledby="bi-seg" value={filtros.segmento} onChange={(v) => set('segmento', v)} vazio="Todos"
            opcoes={[{ valor: 'USINAGEM', rotulo: 'Usinagem' }, { valor: 'OFICINA', rotulo: 'Oficina' }, { valor: 'CALDEIRARIA', rotulo: 'Caldeiraria' }]} />
        </div>
      </Card>
      <Abas<Aba> rotulo="Painéis de BI" valor={aba} onChange={setAba} abas={ABAS.map((a) => ({ valor: a, rotulo: ROTULO[a] }))} />
      <div role="tabpanel" aria-label={ROTULO[aba]}>
        <Suspense fallback={<Card><Carregando /></Card>}>
          <Componente />
        </Suspense>
      </div>
    </div>
  );
}
