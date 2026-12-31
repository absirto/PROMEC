import { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, BadgePercent, HandCoins, Smile, Target } from 'lucide-react';
import { brl, num, pct } from '../../../lib/format';
import { Card, CardHeader, Kpi } from '../../../components/Card';
import { Carregando, EmptyState, ErroEstado } from '../../../components/EmptyState';
import { Segmented } from '../../../components/Field';
import { useBI } from '../filtros';
import { BarrasH, Contador } from '../Graficos';
import { Funil, MargemInline } from '../graficosExtra';
import { nn, pp, rotuloGrupo } from '../comumBi';
import { conversaoDe, etapasFunil, inadimplenciaFracao, nomeVendedor, npsDe, ordenarRentabilidade, rotuloFaixa, rotuloMotivoPerda, rotuloSegmento, tomNps, type OrdemRent } from '../comercialBi';
import type { Comercial } from '../tiposAbas';

const GRADE = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] gap-[18px]';
const brlCurto = (v: number) => (Math.abs(v) >= 1000 ? `R$ ${num(v / 1000, 1)} mil` : brl(v));
const ROTULO_ORDEM: Record<OrdemRent, string> = { receita: 'Receita', margemReal: 'Margem real', desvioMargem: 'Desvio' };

export default function AbaComercial() {
  const q = useBI<Comercial>('/bi/comercial');
  const d = q.data;
  const [motivoPor, setMotivoPor] = useState<'quantidade' | 'valor'>('quantidade');
  const [ordem, setOrdem] = useState<{ por: OrdemRent; inv: boolean }>({ por: 'receita', inv: false });

  if (q.isLoading) return <Card><Carregando /></Card>;
  if (q.isError && !d) return <Card><ErroEstado erro={q.error} tentar={() => q.refetch()} /></Card>;
  if (!d) return null;

  const etapas = etapasFunil(d.funil);
  const enviados = etapas.find((e) => e.chave === 'enviados')?.quantidade ?? null;
  const aprovados = etapas.find((e) => e.chave === 'aprovados')?.quantidade ?? null;
  const conversao = enviados ? (aprovados ?? 0) / enviados : null;
  const faixas = d.conversaoPorFaixa ?? [];
  const vendedores = d.conversaoPorVendedor ?? [];
  const motivos = d.motivosPerda ?? [];
  const valorPerdido = motivos.reduce((a, m) => a + (nn(m.valor) ?? 0), 0);
  const clientes = ordenarRentabilidade(d.rentabilidadeClientes ?? [], ordem.por, ordem.inv);
  const segmentos = d.rentabilidadeSegmento ?? [];
  const inad = inadimplenciaFracao(d.inadimplencia);
  const nps = npsDe(d.nps);
  const escalaMargem = Math.max(0.01, ...clientes.map((c) => Math.abs(nn(c.margemReal) ?? 0)));

  if (!etapas.length && !faixas.length && !vendedores.length && !motivos.length && !clientes.length && !segmentos.length && inad.fracao === null && nps.nps === null) {
    return <Card><EmptyState titulo="Sem números comerciais ainda" texto="Quando houver orçamentos enviados e OS concluídas no período, o painel comercial aparece aqui." /></Card>;
  }

  const ordenar = (por: OrdemRent) => setOrdem((o) => ({ por, inv: o.por === por ? !o.inv : false }));
  const ariaSort = (por: OrdemRent): 'ascending' | 'descending' | 'none' => {
    if (ordem.por !== por) return 'none';
    const desc = por !== 'desvioMargem';
    return desc !== ordem.inv ? 'descending' : 'ascending';
  };
  const cab = (por: OrdemRent) => {
    const s = ariaSort(por);
    const Icone = s === 'none' ? ArrowUpDown : s === 'descending' ? ArrowDown : ArrowUp;
    return (
      <th key={por} scope="col" aria-sort={s} style={{ textAlign: 'right' }}>
        <button type="button" onClick={() => ordenar(por)} className="inline-flex items-center gap-1 min-h-11 -my-3 font-semibold hover:text-ink-1">
          {ROTULO_ORDEM[por]}<Icone className="size-3.5" aria-hidden />
        </button>
      </th>
    );
  };

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        <Kpi rotulo="Taxa de conversão" icone={<Target className="size-5" aria-hidden />}
          valor={<Contador valor={conversao === null ? null : conversao * 100} formatar={(v) => pct(v / 100, 0)} />}
          sub={enviados !== null ? `${aprovados ?? 0} aprovados de ${enviados} enviados` : 'sem orçamentos enviados'} />
        <Kpi rotulo="Perdido em orçamentos" tom={valorPerdido > 0 ? 'warn' : 'ok'} icone={<HandCoins className="size-5" aria-hidden />}
          valor={<Contador valor={motivos.length ? valorPerdido : null} formatar={brlCurto} />} sub={`${motivos.reduce((a, m) => a + (nn(m.quantidade) ?? 0), 0)} recusados no período`} />
        <Kpi rotulo="Inadimplência" tom={inad.fracao === null ? undefined : inad.fracao > 0.1 ? 'bad' : inad.fracao > 0.05 ? 'warn' : 'ok'} icone={<BadgePercent className="size-5" aria-hidden />}
          valor={<Contador valor={inad.fracao === null ? null : inad.fracao * 100} formatar={(v) => pct(v / 100)} />}
          sub={inad.vencido !== null && inad.aReceber !== null ? `${brl(inad.vencido)} vencidos de ${brl(inad.aReceber)}` : 'do que há a receber está vencido'} />
        <Kpi rotulo="NPS" tom={tomNps(nps.nps)} icone={<Smile className="size-5" aria-hidden />}
          valor={<Contador valor={nps.nps} formatar={inteiro} />}
          sub={nps.respostas !== null ? `${nps.respostas} ${nps.respostas === 1 ? 'resposta' : 'respostas'}${nps.promotores !== null ? ` · ${nps.promotores} promotores, ${nps.detratores ?? 0} detratores` : ''}` : 'de −100 a 100'} />
      </div>

      <div className={GRADE}>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-funil">
          <CardHeader id="h-funil" titulo="Do envio até virar OS" sub="Orçamentos decididos no período, etapa por etapa." />
          {etapas.length === 0 ? <p className="m-0 text-ink-2">Nenhum orçamento enviado no período.</p> : <Funil titulo="Funil de orçamentos" etapas={etapas} formatarValor={brlCurto} />}
        </Card>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-perda">
          <CardHeader id="h-perda" titulo="Por que perdemos" sub="Motivo informado na recusa."
            acao={<Segmented<'quantidade' | 'valor'> label="Medir por" ocultarRotulo tamanho="sm" value={motivoPor} onChange={setMotivoPor} opcoes={[{ valor: 'quantidade', rotulo: 'Quantidade' }, { valor: 'valor', rotulo: 'Valor' }]} />} />
          {motivos.length === 0 ? <p className="m-0 text-ink-2">Nenhum orçamento recusado no período.</p> : (
            <BarrasH titulo={`Motivos de perda por ${motivoPor}`} formatar={motivoPor === 'valor' ? brlCurto : inteiro}
              itens={[...motivos].sort((a, b) => (nn(b[motivoPor]) ?? 0) - (nn(a[motivoPor]) ?? 0)).map((m, i) => {
                const qt = nn(m.quantidade), vl = nn(m.valor);
                return { chave: `${m.motivo ?? 'sem'}-${i}`, rotulo: rotuloMotivoPerda(m.motivo), valor: nn(m[motivoPor]), tom: m.motivo === 'PRECO' ? 'ruim' as const : 'atencao' as const,
                  sub: motivoPor === 'valor' ? (qt !== null ? `${qt} ${qt === 1 ? 'orçamento' : 'orçamentos'}` : undefined) : (vl !== null ? brl(vl) : undefined) };
              })} />
          )}
        </Card>
      </div>

      <div className={GRADE}>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-faixa">
          <CardHeader id="h-faixa" titulo="Conversão por faixa de valor" sub="Quanto dos orçamentos decididos foi aprovado." />
          {faixas.length === 0 ? <p className="m-0 text-ink-2">Sem orçamentos decididos no período.</p> : (
            <BarrasH titulo="Conversão por faixa de valor" formatar={(v) => pct(v, 0)} max={1}
              itens={faixas.map((f, i) => ({ chave: `${f.faixa ?? 'faixa'}-${i}`, rotulo: rotuloFaixa(f.faixa), valor: conversaoDe(f), sub: subConversao(f.aprovados, f.enviados) }))} />
          )}
        </Card>
        <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-vend">
          <CardHeader id="h-vend" titulo="Conversão por vendedor" sub="Aprovados sobre decididos, de quem orçou." />
          {vendedores.length === 0 ? <p className="m-0 text-ink-2">Sem orçamentos decididos no período.</p> : (
            <BarrasH titulo="Conversão por vendedor" formatar={(v) => pct(v, 0)} max={1}
              itens={[...vendedores].sort((a, b) => (conversaoDe(b) ?? -1) - (conversaoDe(a) ?? -1)).map((v, i) => ({ chave: `${nomeVendedor(v)}-${i}`, rotulo: nomeVendedor(v), valor: conversaoDe(v), sub: subConversao(v.aprovados, v.enviados) }))} />
          )}
        </Card>
      </div>

      <Card className="p-0 flex flex-col overflow-hidden" aria-labelledby="h-rent">
        <div className="p-5 pb-3 flex flex-col gap-3">
          <CardHeader id="h-rent" titulo="Rentabilidade por cliente" sub="Os 20 que mais compraram no período. Margem real ponderada pela receita." />
          <div className="sm:hidden">
            <Segmented<OrdemRent> label="Ordenar por" tamanho="sm" value={ordem.por} onChange={(por) => setOrdem({ por, inv: false })}
              opcoes={(Object.keys(ROTULO_ORDEM) as OrdemRent[]).map((k) => ({ valor: k, rotulo: ROTULO_ORDEM[k] }))} />
          </div>
        </div>
        {clientes.length === 0 ? <p className="m-0 px-5 pb-5 text-ink-2">Nenhuma OS concluída no período.</p> : (
          <div className="relative overflow-x-auto">
            <table className="rt" aria-label="Rentabilidade por cliente">
              <thead>
                <tr>
                  <th scope="col">Cliente</th>
                  <th scope="col" style={{ textAlign: 'right' }}>OS</th>
                  {cab('receita')}
                  {cab('margemReal')}
                  <th scope="col" style={{ textAlign: 'right' }}>Margem orçada</th>
                  {cab('desvioMargem')}
                </tr>
              </thead>
              <tbody>
                {clientes.map((c) => {
                  const mr = nn(c.margemReal), mo = nn(c.margemOrcada), dv = nn(c.desvioMargem);
                  return (
                    <tr key={c.chave}>
                      <td data-principal className="font-medium">{rotuloGrupo(c)}</td>
                      <td data-l="OS" className="tnum" style={{ textAlign: 'right' }}>{c.quantidade}</td>
                      <td data-l="Receita" className="tnum" style={{ textAlign: 'right' }}>{brl(c.receita)}</td>
                      <td data-l="Margem real" style={{ textAlign: 'right' }}><MargemInline valor={mr} escala={escalaMargem} formatar={(v) => pct(v)} /></td>
                      <td data-l="Margem orçada" className="tnum" style={{ textAlign: 'right' }}>{mo === null ? '—' : pct(mo)}</td>
                      <td data-l="Desvio" className={`tnum ${dv !== null && dv < 0 ? 'text-bad' : ''}`} style={{ textAlign: 'right' }}>{dv === null ? '—' : pp(dv)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-5 flex flex-col gap-4" aria-labelledby="h-seg">
        <CardHeader id="h-seg" titulo="Rentabilidade por segmento" sub="Margem real de cada segmento no período." />
        {segmentos.length === 0 ? <p className="m-0 text-ink-2">Nenhuma OS concluída no período.</p> : (
          <BarrasH titulo="Margem real por segmento" formatar={(v) => pct(v)}
            itens={[...segmentos].sort((a, b) => (nn(b.margemReal) ?? 0) - (nn(a.margemReal) ?? 0)).map((g) => {
              const mr = nn(g.margemReal), mo = nn(g.margemOrcada);
              return { chave: g.chave, rotulo: rotuloSegmento(g), valor: mr, sub: `${brl(g.receita)} em ${g.quantidade} OS${mo !== null ? ` · orçada ${pct(mo)}` : ''}`, tom: mr !== null && mr < 0 ? 'ruim' as const : mr !== null && mo !== null && mr < mo ? 'atencao' as const : 'ok' as const };
            })} />
        )}
      </Card>
    </div>
  );
}

function inteiro(v: number) {
  return String(Math.round(v));
}

function subConversao(aprovados: unknown, enviados: unknown) {
  const a = nn(aprovados), e = nn(enviados);
  return e === null ? undefined : `${a ?? 0} de ${e} ${e === 1 ? 'decidido' : 'decididos'}`;
}
