import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CircleHelp, TrendingDown, TrendingUp, TriangleAlert, type LucideIcon } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { brl, horas, pct } from '../../lib/format';
import { Card, CardHeader } from '../../components/Card';
import { Carregando, ErroEstado } from '../../components/EmptyState';
import { COR, Legenda } from './Graficos';
import { TrioValores } from './graficosExtra';
import { lerFato, responderLucro, type Resposta } from './lucroBi';
import type { RespostaLucroOS } from './tiposAbas';

const TOM: Record<Resposta['tom'], { classe: string; icone: LucideIcon }> = {
  ok: { classe: 'bg-ok-soft', icone: TrendingUp },
  warn: { classe: 'bg-warn-soft', icone: TriangleAlert },
  bad: { classe: 'bg-bad-soft', icone: TrendingDown },
  neutral: { classe: 'bg-neutral-soft', icone: CircleHelp }
};
const COR_ICONE: Record<Resposta['tom'], string> = { ok: 'text-ok', warn: 'text-warn', bad: 'text-bad', neutral: 'text-neutral' };

/** Card "Essa OS deu lucro?": orçado × real × vigente a partir do fato da OS no BI (GET /bi/os/:id). */
export function LucroOS({ osId }: { osId: string }) {
  const { pode } = useAuth();
  const permitido = pode('bi.visualizar');
  const q = useQuery({
    queryKey: ['bi', 'os', osId],
    queryFn: () => api<RespostaLucroOS>(`/bi/os/${osId}`),
    enabled: permitido && !!osId,
    retry: (n, e) => !(e instanceof ApiError && (e.status === 404 || e.status === 403)) && n < 2
  });
  if (!permitido) return null;

  const cabecalho = (sub?: string) => <CardHeader id="h-lucro" titulo="Essa OS deu lucro?" sub={sub ?? 'Orçado × real, com o fechamento dos indicadores.'} />;
  const casca = (conteudo: React.ReactNode, sub?: string) => (
    <Card id="lucro" className="p-5 flex flex-col gap-4 scroll-mt-24" aria-labelledby="h-lucro">
      {cabecalho(sub)}
      {conteudo}
    </Card>
  );

  if (q.isLoading) return casca(<Carregando linhas={3} rotulo="Buscando a conta da OS" />);
  const naoEntrou = q.error instanceof ApiError && q.error.status === 404;
  if (q.isError && !naoEntrou) {
    if (q.error instanceof ApiError && q.error.status === 403) return null;
    return casca(<ErroEstado erro={q.error} tentar={() => q.refetch()} />);
  }
  const l = lerFato(q.data);
  if (naoEntrou || !l) {
    return casca(
      <p className="m-0 text-ink-2">
        Ainda não dá para responder: a conta fecha quando a OS for concluída ou entregue e os indicadores forem atualizados.
        Enquanto isso, o painel de orçado × real desta página mostra a projeção.
      </p>
    );
  }

  const r = responderLucro(l);
  const Icone = TOM[r.tom].icone;
  const temVigente = l.custo.vigente !== null || l.margem.vigente !== null;
  const linhas: { rotulo: string; orcado: number | null; real: number | null; vigente: number | null; f: (v: number) => string; margem?: boolean }[] = [
    { rotulo: 'Preço', orcado: l.preco, real: l.preco, vigente: l.preco, f: brl },
    { rotulo: 'Custo', orcado: l.custo.orcado, real: l.custo.real, vigente: l.custo.vigente, f: brl },
    { rotulo: 'Margem', orcado: l.margem.orcado, real: l.margem.real, vigente: l.margem.vigente, f: (v) => pct(v), margem: true }
  ];
  const celula = (v: number | null, f: (v: number) => string, margem?: boolean, forte?: boolean) => (
    <td className={`tnum py-2 pl-3 text-right whitespace-nowrap ${forte ? 'font-semibold' : ''} ${margem && v !== null && v < 0 ? 'text-bad' : ''}`}>{v === null ? '—' : f(v)}</td>
  );

  return casca(
    <>
      <div className={`rounded-button p-4 flex gap-3 ${TOM[r.tom].classe}`} role="status">
        <Icone className={`size-6 flex-none mt-0.5 ${COR_ICONE[r.tom]}`} aria-hidden />
        <div className="flex flex-col gap-1 min-w-0">
          <p className="m-0 text-[16px] font-semibold text-ink-1">{r.frase}</p>
          {r.detalhes.length > 0 && (
            <ul className="m-0 pl-4 text-[14px] text-ink-2 flex flex-col gap-0.5">
              {r.detalhes.map((d) => <li key={d}>{d}</li>)}
            </ul>
          )}
        </div>
      </div>

      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Tabela de preço, custo e margem">
        <table className="w-full text-[14px] border-collapse" aria-label="Preço, custo e margem: orçado, real e Tabela vigente">
          <thead>
            <tr className="text-[13px] text-ink-2">
              <th scope="col" className="text-left font-semibold py-2"><span className="sr-only">Linha</span></th>
              <th scope="col" className="text-right font-semibold py-2 pl-3"><span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: COR.orcado }} aria-hidden />Orçado</span></th>
              <th scope="col" className="text-right font-semibold py-2 pl-3"><span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: COR.real }} aria-hidden />Real</span></th>
              {temVigente && <th scope="col" className="text-right font-semibold py-2 pl-3"><span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: COR.vigente }} aria-hidden />Vigente</span></th>}
            </tr>
          </thead>
          <tbody>
            {linhas.map((x) => (
              <tr key={x.rotulo} className="border-t border-border">
                <th scope="row" className="text-left font-medium py-2">{x.rotulo}</th>
                {celula(x.orcado, x.f, x.margem)}
                {celula(x.real, x.f, x.margem, true)}
                {temVigente && celula(x.vigente, x.f, x.margem)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
        <TrioValores titulo="Horas" formatar={(v) => horas(v)} itens={[{ chave: 'orcado', rotulo: 'Orçado', valor: l.horas.orcado }, { chave: 'real', rotulo: 'Real', valor: l.horas.real }]} />
        <TrioValores titulo="Material" formatar={brl} itens={[{ chave: 'orcado', rotulo: 'Orçado', valor: l.material.orcado }, { chave: 'real', rotulo: 'Real', valor: l.material.real }]} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Legenda itens={[{ rotulo: 'orçado', cor: COR.orcado }, { rotulo: 'real', cor: COR.real }, ...(temVigente ? [{ rotulo: 'reavaliado com a Tabela vigente', cor: COR.vigente }] : [])]} />
        <span className="text-caption text-ink-2">
          {l.tabelaVersao ? <>Custos da Tabela <span className="tnum">{l.tabelaVersao}</span> · </> : null}
          <Link to="/bi?aba=orcamentos" className="inline-flex items-center min-h-11 font-semibold">Ver no BI</Link>
        </span>
      </div>
    </>,
    l.numero ? `Orçado × real da ${l.numero}, com o fechamento dos indicadores.` : undefined
  );
}

export default LucroOS;
