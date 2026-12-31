import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gauge, ListChecks, Timer } from 'lucide-react';
import { horas, pct } from '../../../lib/format';
import { Card, CardHeader, Kpi } from '../../../components/Card';
import { Carregando, EmptyState, ErroEstado } from '../../../components/EmptyState';
import { DataTable } from '../../../components/DataTable';
import { Select } from '../../../components/Field';
import { useBI } from '../filtros';
import { BarrasH, Contador } from '../Graficos';
import { GraficoCurva } from '../graficosExtra';
import { chaveRef, nn, nomeRef, pctSinal, pp, rotuloGrupo, tomDesvioHoras } from '../comumBi';
import { normalizarPiores, variacaoRecalibracao, type PiorLinha } from '../orcamentosBi';
import type { Orcamentos } from '../tiposAbas';

const GRADE = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] gap-[18px]';
const ppAbs = (v: number) => pp(Math.abs(v)).replace(/^\+/, '');

export default function AbaOrcamentos() {
  const q = useBI<Orcamentos>('/bi/orcamentos');
  const d = q.data;

  const operacoes = useMemo(
    () => (d?.porOperacao ?? []).map((o, i) => ({ ...o, id: o.chave ?? `${o.operacao}-${i}`, centroTxt: nomeRef(o.centro ?? null, o.centroNome, '') })),
    [d]
  );
  const comCurva = useMemo(
    () => operacoes.filter((o) => (o.curva?.pontos?.length ?? 0) > 0).sort((a, b) => (b.curva?.pontos?.length ?? 0) - (a.curva?.pontos?.length ?? 0)),
    [operacoes]
  );
  const [opSel, setOpSel] = useState('');
  const atual = comCurva.find((o) => o.id === opSel) ?? comCurva[0];

  if (q.isLoading) return <Card><Carregando /></Card>;
  if (q.isError && !d) return <Card><ErroEstado erro={q.error} tentar={() => q.refetch()} /></Card>;
  if (!d) return null;

  const orcamentistas = d.porOrcamentista ?? [];
  const centros = d.porCentro ?? [];
  const piores = normalizarPiores(d.piores);
  const recal = d.recalibracoes ?? [];
  const vazio = !orcamentistas.length && !centros.length && !operacoes.length && !piores.length && !recal.length;
  if (vazio) {
    return (
      <Card>
        <EmptyState titulo="Nada para comparar ainda" texto="Os indicadores de orçamento aparecem quando houver OS concluídas no período. Tente ampliar o período ou atualizar os indicadores." ilustracao="prancheta" />
      </Card>
    );
  }

  const piorCentro = [...centros].sort((a, b) => (nn(b.desvioHoras) ?? -Infinity) - (nn(a.desvioHoras) ?? -Infinity))[0];
  const erroGeral = (() => {
    const vs = orcamentistas.filter((g) => nn(g.erroMedioMargem) !== null);
    const tot = vs.reduce((a, g) => a + g.quantidade, 0);
    return tot ? vs.reduce((a, g) => a + (nn(g.erroMedioMargem) ?? 0) * g.quantidade, 0) / tot : null;
  })();

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        <Kpi rotulo="Erro médio de margem" icone={<Gauge className="size-5" aria-hidden />}
          valor={<Contador valor={erroGeral === null ? null : erroGeral * 100} formatar={(v) => `${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} p.p.`} />}
          sub="distância média entre margem orçada e real" />
        <Kpi rotulo="Centro que mais estoura" tom={piorCentro && (nn(piorCentro.desvioHoras) ?? 0) > 0.05 ? 'warn' : 'ok'} icone={<Timer className="size-5" aria-hidden />}
          valor={piorCentro && nn(piorCentro.desvioHoras) !== null ? <Contador valor={nn(piorCentro.desvioHoras)! * 100} formatar={(v) => pctSinal(v / 100)} /> : '—'}
          sub={piorCentro ? nomeRef(piorCentro.centro, piorCentro.centroNome) : 'sem dados'} />
        <Kpi rotulo="Recalibrações sugeridas" tom={recal.length ? 'warn' : 'ok'} icone={<ListChecks className="size-5" aria-hidden />}
          valor={<Contador valor={recal.length} formatar={(v) => String(Math.round(v))} />}
          sub={recal.length ? 'tempos padrão fora da realidade' : 'tempos padrão em dia'} />
      </div>

      <div className={GRADE}>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-precisao">
          <CardHeader id="h-precisao" titulo="Precisão por orçamentista" sub="Quanto a margem real ficou longe da orçada, em média. Menor é melhor." />
          {orcamentistas.length === 0 ? <p className="m-0 text-ink-2">Sem OS concluídas com orçamentista no período.</p> : (
            <BarrasH titulo="Erro médio de margem por orçamentista" formatar={ppAbs}
              itens={[...orcamentistas].sort((a, b) => (nn(b.erroMedioMargem) ?? 0) - (nn(a.erroMedioMargem) ?? 0)).map((g) => {
                const e = nn(g.erroMedioMargem);
                return { chave: g.chave, rotulo: rotuloGrupo(g), valor: e, sub: `${g.quantidade} OS · margem real ${g.margemReal === null ? '—' : pct(g.margemReal)}`, tom: e !== null && e > 0.05 ? 'ruim' as const : e !== null && e > 0.02 ? 'atencao' as const : 'ok' as const };
              })} />
          )}
        </Card>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-desvio-margem">
          <CardHeader id="h-desvio-margem" titulo="Margem real × orçada" sub="Diferença em pontos percentuais. Negativo: a OS rendeu menos do que o orçamento prometia." />
          {orcamentistas.length === 0 ? <p className="m-0 text-ink-2">Sem dados no período.</p> : (
            <BarrasH titulo="Desvio de margem por orçamentista" formatar={(v) => pp(v)}
              itens={[...orcamentistas].sort((a, b) => (nn(a.desvioMargem) ?? 0) - (nn(b.desvioMargem) ?? 0)).map((g) => {
                const v = nn(g.desvioMargem);
                return { chave: g.chave, rotulo: rotuloGrupo(g), valor: v, sub: `orçada ${g.margemOrcada === null ? '—' : pct(g.margemOrcada)} · real ${g.margemReal === null ? '—' : pct(g.margemReal)}`, tom: v !== null && v < -0.02 ? 'ruim' as const : v !== null && v < 0 ? 'atencao' as const : 'ok' as const };
              })} />
          )}
        </Card>
      </div>

      <div className={GRADE}>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-desvio-centro">
          <CardHeader id="h-desvio-centro" titulo="Desvio de horas por centro" sub="Positivo: levou mais tempo que o orçado." />
          {centros.length === 0 ? <p className="m-0 text-ink-2">Sem operações concluídas no período.</p> : (
            <BarrasH titulo="Desvio de horas por centro" formatar={(v) => pctSinal(v)}
              itens={[...centros].sort((a, b) => (nn(b.desvioHoras) ?? 0) - (nn(a.desvioHoras) ?? 0)).map((c, i) => {
                const v = nn(c.desvioHoras), ops = nn(c.operacoes);
                return { chave: chaveRef(c.centro, i), rotulo: nomeRef(c.centro, c.centroNome), valor: v, sub: ops !== null ? `${ops} ${ops === 1 ? 'operação' : 'operações'}` : undefined, tom: tomDesvioHoras(v) };
              })} />
          )}
        </Card>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-desvio-op">
          <CardHeader id="h-desvio-op" titulo="Onde o real mais foge do orçado" sub="Desvio de horas por operação, as 10 maiores." />
          {operacoes.length === 0 ? <p className="m-0 text-ink-2">Sem operações concluídas no período.</p> : (
            <BarrasH titulo="Desvio de horas por operação" formatar={(v) => pctSinal(v)}
              itens={[...operacoes].sort((a, b) => Math.abs(nn(b.desvioHoras) ?? 0) - Math.abs(nn(a.desvioHoras) ?? 0)).slice(0, 10).map((o) => {
                const v = nn(o.desvioHoras), ex = nn(o.execucoes);
                return { chave: o.id, rotulo: o.operacao, valor: v, sub: [o.centroTxt, ex !== null ? `${ex} ${ex === 1 ? 'execução' : 'execuções'}` : ''].filter(Boolean).join(' · ') || undefined, tom: tomDesvioHoras(v) };
              })} />
          )}
        </Card>
      </div>

      <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-curva">
        <CardHeader id="h-curva" titulo="Curva de aprendizado" sub="Cada ponto é uma execução: tempo real dividido pelo orçado. Abaixo de 1,00× foi mais rápido que o padrão."
          acao={comCurva.length > 1 ? (
            <div className="flex flex-col gap-1.5 w-full sm:w-auto sm:min-w-[260px]">
              <span className="text-[13.5px] font-medium text-ink-2" id="bi-curva-op">Operação</span>
              <Select aria-labelledby="bi-curva-op" value={atual?.id ?? ''} onChange={setOpSel}
                opcoes={comCurva.map((o) => ({ valor: o.id, rotulo: `${o.operacao}${o.centroTxt ? ` · ${o.centroTxt}` : ''}` }))} />
            </div>
          ) : undefined} />
        {atual ? (
          <GraficoCurva key={atual.id} titulo={`Curva de aprendizado: ${atual.operacao}`} curva={atual.curva} />
        ) : (
          <p className="m-0 text-ink-2">Nenhuma operação com execuções concluídas no período.</p>
        )}
      </Card>

      <Card className="p-0 flex flex-col overflow-hidden" aria-labelledby="h-piores">
        <div className="p-5 pb-3"><CardHeader id="h-piores" titulo="OS que mais fugiram da margem" sub="As que ficaram mais longe do orçado. Abra para ver o que aconteceu." /></div>
        {piores.length === 0 ? <p className="m-0 px-5 pb-5 text-ink-2">Nenhuma OS concluída no período.</p> : (
          <DataTable<PiorLinha> rotulo="OS com maior desvio de margem" linhas={piores} chave={(l) => l.id ?? l.numero}
            colunas={[
              { chave: 'os', titulo: 'OS', principal: true, render: (l) => (l.id ? <Link to={`/ordens-servico/${l.id}`} className="inline-flex items-center min-h-11 tnum font-semibold">{l.numero}</Link> : <span className="tnum font-semibold">{l.numero}</span>) },
              { chave: 'cli', titulo: 'Cliente', render: (l) => l.cliente },
              { chave: 'mo', titulo: 'Margem orçada', alinhar: 'right', className: 'tnum', render: (l) => (l.margemOrcada === null ? '—' : pct(l.margemOrcada)) },
              { chave: 'mr', titulo: 'Margem real', alinhar: 'right', className: 'tnum', render: (l) => (l.margemReal === null ? '—' : <span className={l.margemReal < 0 ? 'text-bad font-semibold' : ''}>{pct(l.margemReal)}</span>) },
              { chave: 'dv', titulo: 'Desvio', alinhar: 'right', className: 'tnum', render: (l) => (l.desvio === null ? '—' : <span className={l.desvio < 0 ? 'text-bad' : 'text-ok'}>{pp(l.desvio)}</span>) },
              { chave: 'lucro', titulo: 'Deu lucro?', alinhar: 'right', render: (l) => (l.id ? <Link to={`/ordens-servico/${l.id}#lucro`} className="inline-flex items-center min-h-11 text-[14px] font-semibold whitespace-nowrap">Ver a conta</Link> : '—') }
            ]} />
        )}
      </Card>

      <Card className="p-0 flex flex-col overflow-hidden" aria-labelledby="h-recal">
        <div className="p-5 pb-3"><CardHeader id="h-recal" titulo="Recalibrações sugeridas" sub="Quando a média das últimas 5 execuções foge mais de 15% do tempo padrão. Ajuste o tempo nos próximos orçamentos." /></div>
        {recal.length === 0 ? <p className="m-0 px-5 pb-5 text-ink-2">Nenhuma por enquanto: os tempos padrão estão batendo com o chão de fábrica.</p> : (
          <DataTable rotulo="Recalibrações sugeridas" linhas={recal.map((r, i) => ({ ...r, k: `${r.operacao}-${i}` }))} chave={(r) => r.k}
            colunas={[
              { chave: 'op', titulo: 'Operação', principal: true, render: (r) => <span className="font-medium">{r.operacao}{(r.centro || r.centroNome) && <span className="block text-caption text-ink-2 font-normal">{nomeRef(r.centro ?? null, r.centroNome)}</span>}</span> },
              { chave: 'tp', titulo: 'Tempo padrão', alinhar: 'right', className: 'tnum', render: (r) => (nn(r.tempoPadrao) === null ? '—' : horas(nn(r.tempoPadrao)!)) },
              { chave: 'mr', titulo: 'Média real', alinhar: 'right', className: 'tnum', render: (r) => {
                const v = variacaoRecalibracao(r.tempoPadrao, r.mediaReal);
                return <>{nn(r.mediaReal) === null ? '—' : horas(nn(r.mediaReal)!)}{v !== null && <span className={`ml-1.5 text-caption ${v > 0 ? 'text-bad' : 'text-ok'}`}>{pctSinal(v, 0)}</span>}</>;
              } },
              { chave: 'sg', titulo: 'Sugestão', alinhar: 'right', className: 'tnum', render: (r) => <strong>{nn(r.sugestao) === null ? '—' : horas(nn(r.sugestao)!)}</strong> }
            ]} />
        )}
      </Card>
    </div>
  );
}
