import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, ChevronRight } from 'lucide-react';
import { api } from '../../lib/api';
import { pct, toNum } from '../../lib/format';
import { Card, CardHeader } from '../../components/Card';
import type { Gestao } from './tipos';

/** Chamada pequena para o BI no Painel: margem real do mês e quantos alertas de gestão há. */
export function TeaserBI() {
  const q = useQuery({ queryKey: ['bi', '/bi/gestao', 'teaser'], queryFn: () => api<Gestao>('/bi/gestao'), retry: false, staleTime: 5 * 60_000 });
  if (q.isError) return null;
  const g = q.data;
  const alertas = g?.alertas?.length ?? 0;
  return (
    <Card className="p-5 flex flex-col gap-3 anim-subir" aria-labelledby="h-bi">
      <CardHeader id="h-bi" titulo="Indicadores" acao={<Link to="/bi" className="inline-flex items-center gap-1 min-h-11 text-[14px] font-semibold no-underline hover:underline">Painéis <ChevronRight className="size-4" aria-hidden /></Link>} />
      <Link to="/bi" className="no-underline flex items-center gap-3 p-3 rounded-button bg-surface-3 hover:translate-x-[3px] transition-transform duration-micro">
        <span className="chip-ico bg-surface-1 text-ink-1"><BarChart3 className="size-[18px]" aria-hidden /></span>
        <span className="flex-1 flex flex-col text-ink-1">
          <span className="text-[14px] text-ink-2">Margem real do mês</span>
          <span className="font-display tnum text-[24px] font-bold leading-tight">{!g ? '…' : g.margemRealMes === null || g.margemRealMes === undefined ? '—' : pct(toNum(g.margemRealMes))}</span>
          {g && <span className="text-[14px] text-ink-2">{alertas ? `${alertas} ${alertas === 1 ? 'alerta de gestão' : 'alertas de gestão'}` : 'Nenhum alerta de gestão'}</span>}
        </span>
        <ChevronRight className="size-[18px] text-ink-2" aria-hidden />
      </Link>
    </Card>
  );
}
