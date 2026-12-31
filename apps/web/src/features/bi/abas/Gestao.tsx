import { Link } from 'react-router-dom';
import { ArrowRight, Bell, CalendarClock, CircleDollarSign, FileText, Landmark, Percent, Scale, TriangleAlert } from 'lucide-react';
import { brl, competenciaLonga, horas, mesNome, num, pct } from '../../../lib/format';
import { useParametros } from '../../../lib/queries';
import { Card, CardHeader, Kpi } from '../../../components/Card';
import { Pill } from '../../../components/Pill';
import { Carregando, EmptyState, ErroEstado } from '../../../components/EmptyState';
import { Button } from '../../../components/Button';
import { useBI, useFiltrosBI } from '../filtros';
import { BarrasH, Cascata, COR, Contador, GraficoSeries, Progresso } from '../Graficos';
import { zonaDe } from '../escala';
import { chaveCentro, fraseMargem, LIMITE_OCUPACAO, margensReferencia, numOuNull, passosDRE, rotuloCentro, tomAlerta, tomOcupacao } from '../gestaoDados';
import type { DREBI, Gestao } from '../tipos';

const TOM_ZONA = { ok: 'ok', atencao: 'warn', abaixo: 'bad' } as const;
const COR_ZONA = { ok: 'text-ok', atencao: 'text-warn', abaixo: 'text-bad' } as const;
const brlCurto = (v: number) => `${v < 0 ? '−' : ''}R$ ${Math.abs(v) >= 1000 ? `${num(Math.abs(v) / 1000, 0)} mil` : num(Math.abs(v), 0)}`;

export default function AbaGestao() {
  const { filtros } = useFiltrosBI();
  const q = useBI<Gestao>('/bi/gestao');
  const params = useParametros();
  const g = q.data;

  if (q.isLoading) return <Card><Carregando rotulo="Carregando o painel de gestão" /></Card>;
  if (q.isError) return <Card><ErroEstado erro={q.error} tentar={() => q.refetch()} /></Card>;
  if (!g) return null;

  const { alvo, minima } = margensReferencia(g, params.data);
  const serie = Array.isArray(g.margemRealSerie) ? g.margemRealSerie : [];
  const dre = passosDRE(g.dre as DREBI);
  const ocupacao = Array.isArray(g.ocupacao) ? g.ocupacao : [];
  const alertas = Array.isArray(g.alertas) ? g.alertas : [];
  const margemMes = numOuNull(g.margemRealMes);
  const zona = margemMes === null ? null : zonaDe(margemMes, minima, alvo);
  const receitaMes = numOuNull(g.receitaMes) ?? numOuNull(serie[serie.length - 1]?.receita) ?? numOuNull((g.dre as DREBI | undefined)?.receitaBruta);
  const pe = numOuNull(g.pontoEquilibrio);
  const hEq = numOuNull(g.horasParaEquilibrio);
  const hVend = numOuNull(g.horasVendidas);
  const saldo = numOuNull(g.caixa?.saldo);
  const mes = mesNome(filtros.ate);
  const vazio = serie.length === 0 && dre.length === 0 && ocupacao.length === 0 && margemMes === null;

  if (vazio) {
    return (
      <Card>
        <EmptyState ilustracao="prancheta" titulo="Ainda não há números para este período"
          texto="Os indicadores aparecem quando houver OS concluídas ou entregues. Se acabou de fechar uma OS, use Atualizar agora no topo." />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        <Kpi rotulo={`Margem real de ${mes}`} tom={zona ? TOM_ZONA[zona] : undefined} icone={<Percent className="size-5" aria-hidden />}
          valor={<span className={zona ? COR_ZONA[zona] : ''}><Contador valor={margemMes} formatar={(v) => pct(v)} /></span>}
          sub={`mínima ${pct(minima, 0)} · alvo ${pct(alvo, 0)}`} />
        <Kpi rotulo={`Receita de ${mes}`} icone={<CircleDollarSign className="size-5" aria-hidden />}
          valor={<Contador valor={receitaMes} formatar={brl} />} />
        <Kpi rotulo="Ponto de equilíbrio" tom={pe === null || receitaMes === null ? undefined : receitaMes >= pe ? 'ok' : 'warn'} icone={<Scale className="size-5" aria-hidden />}
          valor={<Contador valor={pe} formatar={brl} />} sub="quanto faturar para não ter prejuízo" />
        <Kpi rotulo="Saldo nas contas" tom={saldo !== null && saldo < 0 ? 'bad' : undefined} icone={<Landmark className="size-5" aria-hidden />}
          valor={<span className={saldo !== null && saldo < 0 ? 'text-bad' : ''}><Contador valor={saldo} formatar={brl} /></span>} />
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-[18px]">
        <Card className="p-5 flex flex-col gap-3 min-w-0" aria-labelledby="g-margem">
          <CardHeader id="g-margem" titulo="Margem real mês a mês" sub={fraseMargem(margemMes, minima, alvo, mes)} />
          {serie.length > 0 ? (
            <GraficoSeries titulo="Margem real por mês, com as faixas de margem mínima e alvo"
              categorias={serie.map((s) => mesNome(s.competencia).slice(0, 3))}
              series={[{ nome: 'Margem real', valores: serie.map((s) => numOuNull(s.margem)), cor: COR.margem }]}
              faixas={{ minima, alvo }} formatar={(v) => pct(v)} formatarEixo={(v) => pct(v, 0)} />
          ) : <p className="m-0 text-ink-2 text-[14px]">Sem OS concluídas no período.</p>}
        </Card>

        <Card className="p-5 flex flex-col gap-3 min-w-0" aria-labelledby="g-dre">
          <CardHeader id="g-dre" titulo={`Resultado de ${mes}`} sub="Da receita ao resultado, pelo DRE gerencial"
            acao={<Link to="/financeiro/dre" className="inline-flex items-center min-h-11 -my-[11px] text-[14px] font-semibold">DRE completo</Link>} />
          {dre.length > 0
            ? <Cascata titulo={`DRE de ${competenciaLonga(filtros.ate)}`} passos={dre} formatar={brl} />
            : <p className="m-0 text-ink-2 text-[14px]">O DRE do mês ainda não tem lançamentos.</p>}
        </Card>

        <Card className="p-5 flex flex-col gap-4 min-w-0" aria-labelledby="g-pe">
          <CardHeader id="g-pe" titulo="Ponto de equilíbrio" sub="O que já entrou no mês contra o que paga a fábrica" />
          <Progresso rotulo="Receita do mês" atual={receitaMes} meta={pe} formatar={brl} />
          <Progresso rotulo="Horas vendidas" atual={hVend} meta={hEq} formatar={(v) => horas(v, 0)} />
          <p className="m-0 text-[13.5px] text-ink-2">
            {pe === null || receitaMes === null
              ? 'Sem margem de contribuição positiva no mês, não dá para calcular o equilíbrio.'
              : receitaMes >= pe
                ? <>O mês já passou do equilíbrio: <strong className="tnum">{brl(receitaMes - pe)}</strong> acima.</>
                : <>Faltam <strong className="tnum">{brl(pe - receitaMes)}</strong>{hEq !== null && hVend !== null && hEq > hVend ? <> ou cerca de <strong className="tnum">{horas(hEq - hVend, 0)}</strong> vendidas</> : null} para empatar.</>}
          </p>
        </Card>

        <Card className="p-5 flex flex-col gap-3 min-w-0" aria-labelledby="g-ocup">
          <CardHeader id="g-ocup" titulo="Ocupação por centro" sub={`Horas apontadas sobre as disponíveis em ${mes}`}
            acao={<Link to="/planejamento" className="inline-flex items-center min-h-11 -my-[11px] text-[14px] font-semibold">Planejamento</Link>} />
          {ocupacao.length > 0 ? (
            <BarrasH titulo="Ocupação por centro de trabalho" formatar={(v) => pct(v, 0)}
              max={Math.max(1, ...ocupacao.map((o) => numOuNull(o.ocupacao) ?? 0))}
              referencia={{ valor: LIMITE_OCUPACAO, rotulo: `${pct(LIMITE_OCUPACAO, 0)}: abaixo disso o centro está ocioso` }}
              itens={ocupacao.map((o, i) => {
                const v = numOuNull(o.ocupacao);
                return { chave: chaveCentro(o.centro, i), rotulo: rotuloCentro(o.centro), valor: v, tom: tomOcupacao(v) };
              })} />
          ) : <p className="m-0 text-ink-2 text-[14px]">Nenhum centro com horas disponíveis no mês.</p>}
        </Card>

        <Card className="p-5 flex flex-col gap-3 min-w-0" aria-labelledby="g-caixa">
          <CardHeader id="g-caixa" titulo="Caixa previsto" sub="Saldo de hoje mais o que entra e sai nos próximos dias"
            acao={<Link to="/financeiro/fluxo" className="inline-flex items-center min-h-11 -my-[11px] text-[14px] font-semibold">Fluxo de caixa</Link>} />
          <dl className="m-0 grid grid-cols-2 gap-2">
            {([['Hoje', g.caixa?.saldo], ['Em 30 dias', g.caixa?.caixa30], ['Em 60 dias', g.caixa?.caixa60], ['Em 90 dias', g.caixa?.caixa90]] as const).map(([l, v]) => {
              const n = numOuNull(v);
              const neg = n !== null && n < 0;
              return (
                <div key={l} className={`rounded-button p-3 flex flex-col ${neg ? 'bg-bad-soft' : 'bg-surface-2'}`}>
                  <dt className="text-[13px] text-ink-2 inline-flex items-center gap-1.5"><CalendarClock className="size-3.5" aria-hidden />{l}</dt>
                  <dd className={`m-0 tnum text-[18px] font-bold leading-tight ${neg ? 'text-bad' : ''}`} title={n === null ? undefined : brl(n)}>{n === null ? '—' : brlCurto(n)}</dd>
                </div>
              );
            })}
          </dl>
          {[g.caixa?.caixa30, g.caixa?.caixa60, g.caixa?.caixa90].some((v) => (numOuNull(v) ?? 0) < 0) && (
            <p className="m-0 text-[13.5px] text-bad font-semibold inline-flex items-center gap-1.5"><TriangleAlert className="size-4" aria-hidden />O caixa fica negativo no horizonte. Vale antecipar recebimentos ou segurar compras.</p>
          )}
        </Card>

        <Card className="p-5 flex flex-col gap-3 min-w-0" aria-labelledby="g-alertas">
          <CardHeader id="g-alertas" titulo="Alertas de gestão" sub={alertas.length ? `${alertas.length} ${alertas.length === 1 ? 'ponto pede' : 'pontos pedem'} atenção` : 'Nada fora do combinado'} />
          {alertas.length > 0 ? (
            <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
              {alertas.map((a, i) => {
                const t = tomAlerta(a.codigo);
                return (
                  <li key={`${a.codigo}-${a.chave ?? i}`} className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3 p-3 rounded-button bg-surface-2">
                    <Pill tom={t.tom} icone={Bell} className="self-start">{t.rotulo}</Pill>
                    <span className="text-[14px] min-w-0 flex-1">{a.mensagem}{a.link && <> <Link to={a.link} className="inline-flex items-center min-h-11 -my-[11px] font-semibold whitespace-nowrap">ver</Link></>}</span>
                  </li>
                );
              })}
            </ul>
          ) : <p className="m-0 text-[14px] text-ink-2">Margens, ocupação e custo-hora dentro do esperado. Bom trabalho.</p>}
        </Card>
      </div>

      <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
        <span className="flex flex-col min-w-0">
          <strong className="text-[15px]">Relatório de {competenciaLonga(filtros.ate)}</strong>
          <span className="text-[13.5px] text-ink-2">Os 10 indicadores principais e as recalibrações pendentes, prontos para imprimir.</span>
        </span>
        <Button icone={FileText} to={`/bi/relatorio?competencia=${filtros.ate}`}>Abrir relatório <ArrowRight className="size-4" aria-hidden /></Button>
      </Card>
    </div>
  );
}
