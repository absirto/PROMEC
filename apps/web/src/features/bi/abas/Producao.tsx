import { AlarmClock, CalendarCheck, Cog, PauseCircle } from 'lucide-react';
import { brl, horas, mesNome, num, pct } from '../../../lib/format';
import { Card, CardHeader, Kpi } from '../../../components/Card';
import { Carregando, EmptyState, ErroEstado } from '../../../components/EmptyState';
import { useBI } from '../filtros';
import { BarrasH, COR, Contador, GraficoSeries } from '../Graficos';
import { nn } from '../comumBi';
import { contarAtrasadas, paradasPorMotivo, retrabalho, rotuloMotivoPausa, rotuloStatus, serieNaoQualidade, statusEmLista, type MedidaRetrabalho } from '../producaoBi';
import type { Producao } from '../tiposAbas';

const GRADE = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] gap-[18px]';
const FECHADAS = ['CONCLUIDA', 'ENTREGUE', 'CANCELADA'];
const fmtMedida: Record<MedidaRetrabalho, (v: number) => string> = {
  horas: (v) => horas(v, 1),
  fracao: (v) => pct(v),
  quantidade: (v) => num(v, 0)
};
const subMedida: Record<MedidaRetrabalho, string> = { horas: 'Horas de retrabalho', fracao: 'Parte das horas que foi retrabalho', quantidade: 'Operações de retrabalho' };
const inteiro = (v: number) => String(Math.round(v));

export default function AbaProducao() {
  const q = useBI<Producao>('/bi/producao');
  const d = q.data;
  if (q.isLoading) return <Card><Carregando /></Card>;
  if (q.isError && !d) return <Card><ErroEstado erro={q.error} tentar={() => q.refetch()} /></Card>;
  if (!d) return null;

  const status = statusEmLista(d.osPorStatus);
  const abertas = status.filter((s) => !FECHADAS.includes(s.status)).reduce((a, s) => a + s.quantidade, 0);
  const atrasadas = contarAtrasadas(d.atrasadas);
  const pontualidade = nn(d.pontualidade);
  const paradas = paradasPorMotivo(d.paradasPorMotivo);
  const horasParadas = paradas.reduce((a, p) => a + p.horas, 0);
  const rc = retrabalho(d.retrabalhoPorCentro, 'centro');
  const ro = retrabalho(d.retrabalhoPorOperador, 'operador');
  const nq = serieNaoQualidade(d.naoQualidadeSerie);
  const nqTotal = nq.valores.reduce<number>((a, v) => a + (v ?? 0), 0);

  if (!status.length && atrasadas === null && pontualidade === null && !paradas.length && !rc.itens.length && !ro.itens.length && !nq.competencias.length) {
    return <Card><EmptyState titulo="Sem números de produção ainda" texto="Assim que houver OS apontadas e indicadores atualizados, o painel de produção aparece aqui." /></Card>;
  }

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        <Kpi rotulo="Entregues no prazo" tom={pontualidade === null ? undefined : pontualidade >= 0.9 ? 'ok' : pontualidade >= 0.75 ? 'warn' : 'bad'} icone={<CalendarCheck className="size-5" aria-hidden />}
          valor={<Contador valor={pontualidade === null ? null : pontualidade * 100} formatar={(v) => pct(v / 100)} />} sub="das OS concluídas no período" />
        <Kpi rotulo="Atrasadas agora" tom={atrasadas ? 'bad' : 'ok'} icone={<AlarmClock className="size-5" aria-hidden />}
          valor={<Contador valor={atrasadas} formatar={inteiro} />} sub={atrasadas ? 'passaram do prazo e não foram entregues' : 'nenhuma OS passou do prazo'} />
        <Kpi rotulo="OS em andamento" icone={<Cog className="size-5" aria-hidden />}
          valor={<Contador valor={status.length ? abertas : null} formatar={inteiro} />} sub="abertas, na fila, em execução ou pausadas" />
        <Kpi rotulo="Horas paradas" tom={horasParadas > 0 ? 'warn' : 'ok'} icone={<PauseCircle className="size-5" aria-hidden />}
          valor={<Contador valor={paradas.length ? horasParadas : null} formatar={(v) => horas(v, 1)} />} sub={`${paradas.reduce((a, p) => a + p.ocorrencias, 0)} pausas no período`} />
      </div>

      <div className={GRADE}>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-status">
          <CardHeader id="h-status" titulo="OS por status" sub="Como está a fila agora." />
          {status.length === 0 ? <p className="m-0 text-ink-2">Nenhuma OS cadastrada.</p> : (
            <BarrasH titulo="OS por status" formatar={inteiro}
              itens={status.map((s) => ({ chave: s.status, rotulo: rotuloStatus(s.status), valor: s.quantidade, tom: s.status === 'PAUSADA' ? 'atencao' as const : s.status === 'CANCELADA' ? 'ruim' as const : FECHADAS.includes(s.status) ? 'ok' as const : undefined }))} />
          )}
        </Card>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-paradas">
          <CardHeader id="h-paradas" titulo="Por que a produção parou" sub="Horas de pausa por motivo informado pelo operador." />
          {paradas.length === 0 ? <p className="m-0 text-ink-2">Nenhuma pausa registrada no período.</p> : (
            <BarrasH titulo="Horas paradas por motivo" formatar={(v) => horas(v, 1)}
              itens={paradas.map((p) => ({ chave: p.motivo, rotulo: rotuloMotivoPausa(p.motivo), valor: p.horas, sub: `${p.ocorrencias} ${p.ocorrencias === 1 ? 'ocorrência' : 'ocorrências'}`, tom: p.motivo === 'QUEBRA' ? 'ruim' as const : 'atencao' as const }))} />
          )}
        </Card>
      </div>

      <div className={GRADE}>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-retr-centro">
          <CardHeader id="h-retr-centro" titulo="Retrabalho por centro" sub={subMedida[rc.medida]} />
          {rc.itens.length === 0 ? <p className="m-0 text-ink-2">Nenhum retrabalho no período. Bom sinal.</p> : (
            <BarrasH titulo="Retrabalho por centro" formatar={fmtMedida[rc.medida]}
              itens={rc.itens.map((i) => ({ chave: i.chave, rotulo: i.rotulo, valor: i.valor, tom: 'atencao' as const, sub: rc.medida !== 'quantidade' && i.ocorrencias !== null ? `${i.ocorrencias} ${i.ocorrencias === 1 ? 'ocorrência' : 'ocorrências'}` : undefined }))} />
          )}
        </Card>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-retr-op">
          <CardHeader id="h-retr-op" titulo="Retrabalho por operador" sub={`${subMedida[ro.medida]}. Serve para treinar, não para culpar.`} />
          {ro.itens.length === 0 ? <p className="m-0 text-ink-2">Nenhum retrabalho apontado por operador no período.</p> : (
            <BarrasH titulo="Retrabalho por operador" formatar={fmtMedida[ro.medida]}
              itens={ro.itens.map((i) => ({ chave: i.chave, rotulo: i.rotulo, valor: i.valor, tom: 'atencao' as const, sub: ro.medida !== 'quantidade' && i.ocorrencias !== null ? `${i.ocorrencias} ${i.ocorrencias === 1 ? 'ocorrência' : 'ocorrências'}` : undefined }))} />
          )}
        </Card>
      </div>

      <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-nq">
        <CardHeader id="h-nq" titulo="Custo da não-qualidade" sub={nq.competencias.length ? `Retrabalho e garantia procedente, mês a mês. ${brl(nqTotal)} no período.` : 'Retrabalho e garantia procedente, mês a mês.'} />
        {nq.competencias.length === 0 ? <p className="m-0 text-ink-2">Sem custo de não-qualidade no período.</p> : (
          <>
            <GraficoSeries titulo="Custo da não-qualidade por mês" categorias={nq.competencias.map((c) => mesNome(c).slice(0, 3))}
              series={[{ nome: 'Não-qualidade (R$)', valores: nq.valores, cor: COR.atencao }]}
              formatar={(v) => (Math.abs(v) >= 1000 ? `${num(v / 1000, 1)} mil` : num(v, 0))} />
            {nq.percentuais.some((p) => p !== null) && (
              <p className="m-0 text-[14px] text-ink-2">
                Em relação à receita: {nq.competencias.map((c, i) => (nq.percentuais[i] === null ? null : <span key={c} className="whitespace-nowrap">{mesNome(c).slice(0, 3)} <span className="tnum">{pct(nq.percentuais[i]!)}</span>{i < nq.competencias.length - 1 ? ' · ' : ''}</span>))}
              </p>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
