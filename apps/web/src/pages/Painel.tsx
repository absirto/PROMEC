import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowRight, CheckCircle2, ChevronRight, Info, Layers, Plus, XCircle, type LucideIcon } from 'lucide-react';
import { api } from '../lib/api';
import type { Painel as PainelT } from '../lib/types';
import { brl, competenciaLonga, data, num, pct, toNum } from '../lib/format';
import { HeroBand, HeroKpi } from '../components/HeroBand';
import { Card, CardHeader } from '../components/Card';
import { Carregando, EmptyState, ErroEstado } from '../components/EmptyState';
import { Button } from '../components/Button';
import { useTitulo } from '../layout/titulo';
import { useAuth } from '../lib/auth';
import { saudacaoAgora } from '../lib/saudacao';
import { tomOcupacao } from '../features/planejamento/plano';
import { CustoHora } from '../components/Mascara';
import { rotaNotificacao } from '../layout/rotaNotificacao';
import { TeaserBI } from '../features/bi/Teaser';

type Tom = 'vivo' | 'atencao' | 'perigo' | 'neutro' | 'ok';

/** Cor de cada situação. O número e o rótulo dizem o que é; a cor só reforça. */
const TOM: Record<Tom, string> = {
  vivo: 'bg-primary text-primary-on',
  atencao: 'bg-warn-soft text-warn',
  perigo: 'bg-bad-soft text-bad',
  neutro: 'bg-neutral-soft text-neutral',
  ok: 'bg-ok-soft text-ok'
};
const ALERTA: Record<PainelT['alertas'][number]['tipo'], { tom: string; icone: LucideIcon }> = {
  perigo: { tom: TOM.perigo, icone: XCircle },
  atencao: { tom: TOM.atencao, icone: AlertTriangle },
  ok: { tom: TOM.ok, icone: CheckCircle2 },
  info: { tom: 'bg-surface-1 text-neutral', icone: Info }
};
const BARRA = { ok: 'bg-ink-1', warn: 'bg-primary', bad: 'bg-bad' };

const cartao = 'p-5 flex flex-col gap-3.5 anim-subir';
const mexe = 'transition-transform duration-micro hover:translate-x-0.5';
const linha = `flex items-center gap-3 min-h-14 px-3 py-2 rounded-button bg-surface-3 text-ink-1 no-underline ${mexe}`;
const nota = 'm-0 text-[14px] text-ink-2';

const hoje = () => new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
const seHa = (n: number | string, tom: Tom, senao: Tom = 'neutro'): Tom => (toNum(n) > 0 ? tom : senao);

function Ir({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-0.5 min-h-11 -my-[11px] text-[14px] font-semibold whitespace-nowrap">
      {children}
      <ChevronRight className="size-4" aria-hidden />
    </Link>
  );
}

/** Número com rótulo, que leva à tela onde ele se resolve. */
function Bloco({ valor, rotulo, to, tom = 'neutro', grande }: { valor: ReactNode; rotulo: string; to: string; tom?: Tom; grande?: boolean }) {
  return (
    <Link to={to} className={`no-underline rounded-button min-h-11 px-3.5 py-3 flex flex-col gap-0.5 ${mexe} ${TOM[tom]}`}>
      <span className={`font-display tnum font-bold leading-[1.1] whitespace-nowrap ${grande ? 'text-[34px]' : 'text-[clamp(15px,4.9vw,25px)]'}`}>{valor}</span>
      <span className="text-[14px] font-medium">{rotulo}</span>
    </Link>
  );
}

function BarraOcupacao({ v, proxima }: { v: string; proxima?: boolean }) {
  return (
    <span aria-hidden className={`block rounded-full bg-surface-3 overflow-hidden ${proxima ? 'h-1.5' : 'h-2'}`}>
      <span className={`anim-crescer block h-full rounded-full ${BARRA[tomOcupacao(v)]} ${proxima ? 'opacity-45' : ''}`} style={{ width: `${Math.min(100, toNum(v) * 100)}%` }} />
    </span>
  );
}

export default function Painel() {
  useTitulo('Painel');
  const { usuario, pode } = useAuth();
  const q = useQuery({ queryKey: ['painel'], queryFn: () => api<PainelT>('/painel') });
  const p = q.data;
  const nome = p?.usuario ?? usuario?.nome?.split(' ')[0] ?? '';
  const d = hoje();

  const resumo = !p
    ? 'Buscando os números da oficina…'
    : p.orcamentos.abaixoDoMinimo > 0
      ? `${p.orcamentos.abertos} orçamentos em aberto, e ${p.orcamentos.abaixoDoMinimo === 1 ? 'um deles está' : `${p.orcamentos.abaixoDoMinimo} estão`} com margem abaixo do mínimo. Vale olhar antes de enviar.`
      : p.orcamentos.abertos > 0
        ? `${p.orcamentos.abertos} orçamentos em aberto somando ${brl(p.orcamentos.valorAberto)}. As margens estão dentro do combinado.`
        : 'Nenhum orçamento em aberto agora. Que tal montar o próximo?';
  const maiorPreco = p ? Math.max(...p.centros.map((c) => toNum(c.precoHora)), 1) : 1;

  return (
    <>
      <HeroBand
        grande
        sobretitulo={d.charAt(0).toUpperCase() + d.slice(1)}
        titulo={`${p?.saudacao ?? saudacaoAgora()}${nome ? `, ${nome}` : ''}.`}
        texto={resumo}
        acoes={pode('orcamentos.gerenciar') && <Button variante="primario" icone={Plus} to="/orcamentos/novo">Novo orçamento</Button>}
      >
        {p && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
            <HeroKpi destaque rotulo="Em aberto" valor={brl(p.orcamentos.valorAberto)} sub={p.orcamentos.abertos === 1 ? '1 orçamento esperando resposta' : `${p.orcamentos.abertos} orçamentos esperando resposta`} />
            <HeroKpi rotulo="Aprovado no mês" valor={brl(p.orcamentos.valorAprovadoMes)} sub={p.orcamentos.aprovadosMes === 1 ? '1 orçamento aprovado' : `${p.orcamentos.aprovadosMes} orçamentos aprovados`} />
            <HeroKpi rotulo="Taxa de conversão" valor={pct(p.orcamentos.taxaConversao)} sub="aprovados entre os que já tiveram resposta" />
            <HeroKpi
              rotulo="Custo-hora médio"
              valor={p.tabelaVigente ? <CustoHora valor={p.tabelaVigente.cheioMedio} /> : '—'}
              sub={p.tabelaVigente ? `Tabela ${p.tabelaVigente.competencia} · v${p.tabelaVigente.versao}${p.tabelaVigente.desatualizada ? ' · desatualizada' : ''}` : 'sem tabela vigente'}
            />
          </div>
        )}
      </HeroBand>

      {q.isLoading && <Card><Carregando /></Card>}
      {q.isError && <Card><ErroEstado erro={q.error} tentar={() => q.refetch()} /></Card>}

      {p && (
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex-[1_1_400px] min-w-0 flex flex-col gap-5">
            <Card className={cartao} aria-labelledby="h-alertas">
              <CardHeader id="h-alertas" titulo="Precisa de você" sub={p.alertas.length ? `${p.alertas.length} ${p.alertas.length === 1 ? 'item' : 'itens'}` : undefined} />
              {p.alertas.length === 0 ? (
                <div className="flex items-center gap-3 min-h-14 px-3 py-2 rounded-button bg-ok-soft text-ok">
                  <CheckCircle2 className="size-5 flex-none" aria-hidden />
                  <span className="text-[15px] text-ink-1">Tudo em dia por aqui. Nenhuma pendência pedindo a sua atenção.</span>
                </div>
              ) : (
                <ul className="list-none m-0 p-0 flex flex-col gap-2.5">
                  {p.alertas.map((a, i) => {
                    const { tom, icone: Icone } = ALERTA[a.tipo] ?? ALERTA.info;
                    const destino = rotaNotificacao(a.link);
                    const conteudo = (
                      <>
                        <span className={`chip-ico ${tom}`}><Icone className="size-[18px]" aria-hidden /></span>
                        <span className="flex-1 min-w-0 text-[15px]">{a.mensagem}</span>
                        {destino && <ChevronRight className="size-[18px] flex-none text-ink-3" aria-hidden />}
                      </>
                    );
                    return (
                      <li key={i}>
                        {destino ? <Link to={destino.rota} className={linha}>{conteudo}</Link> : <div className={linha.replace(mexe, '')}>{conteudo}</div>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            {p.ocupacao && p.ocupacao.length > 0 && (
              <Card className={cartao} aria-labelledby="h-ocupacao">
                <CardHeader id="h-ocupacao" titulo="Ocupação" sub="Esta semana e a próxima, pela fila de hoje" acao={<Ir to="/planejamento">Planejamento</Ir>} />
                {p.ocupacao.map((c) => (
                  <div key={c.centroId} className="flex flex-col gap-[5px]">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate text-[15px] font-medium">{c.nome}</span>
                      <span className="tnum text-[14px] whitespace-nowrap">
                        <strong>{pct(c.semanaAtual, 0)}</strong>
                        {tomOcupacao(c.semanaAtual) === 'bad' && <span className="font-semibold text-bad"> · sobrecarga</span>}{' '}
                        <span className="text-ink-3">→ {pct(c.proximaSemana, 0)}</span>
                      </span>
                    </div>
                    <BarraOcupacao v={c.semanaAtual} />
                    <BarraOcupacao v={c.proximaSemana} proxima />
                  </div>
                ))}
                <p className={nota}>Barra cheia: esta semana. Barra clara: a próxima. Acima de 90% é sobrecarga.</p>
              </Card>
            )}

            <Card className={cartao} aria-labelledby="h-centros">
              <CardHeader
                id="h-centros"
                titulo="Quanto vale a hora de cada máquina"
                sub={p.tabelaVigente ? `Custo-hora cheio e preço de venda · ${competenciaLonga(p.tabelaVigente.competencia)}` : undefined}
                acao={<Ir to="/tabelas-custos">Tabela de Custos</Ir>}
              />
              {p.centros.length === 0 ? (
                <EmptyState ilustracao="engrenagens" titulo="Nenhuma máquina com custo ainda" texto="Publique a Tabela de Custos para ver aqui o custo e o preço da hora de cada centro." />
              ) : (
                <>
                  {p.centros.map((c) => (
                    <Link key={c.id} to={`/centros-trabalho/${c.id}`} className={`no-underline text-ink-1 flex flex-col gap-1.5 py-1 ${mexe}`}>
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 truncate text-[15px] font-medium">{c.nome}</span>
                        <span className="tnum text-[14px] whitespace-nowrap">
                          <span className="text-ink-3"><CustoHora valor={c.cheioHora} formatar={(v) => num(v)} /></span> → <strong>{brl(c.precoHora)}</strong>
                          <span className="text-ink-3">/h</span>
                        </span>
                      </span>
                      <span aria-hidden className="relative block h-2.5 rounded-full bg-surface-3 overflow-hidden">
                        <span className="anim-crescer absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${(toNum(c.precoHora) / maiorPreco) * 100}%` }} />
                        <span className="anim-crescer absolute inset-y-0 left-0 rounded-full bg-ink-1" style={{ width: `${(toNum(c.cheioHora) / maiorPreco) * 100}%` }} />
                      </span>
                    </Link>
                  ))}
                  <p className={`${nota} flex flex-wrap gap-x-[18px] gap-y-1.5`}>
                    <span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-4 h-1.5 rounded-full bg-ink-1" />custo-hora cheio</span>
                    <span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-4 h-1.5 rounded-full bg-primary" />preço de venda da hora</span>
                  </p>
                </>
              )}
            </Card>
          </div>

          <div className="flex-[1_1_400px] min-w-0 flex flex-col gap-5">
            {p.ordens && (
              <Card className={cartao} aria-labelledby="h-ordens">
                <CardHeader id="h-ordens" titulo="Chão de fábrica agora" acao={<Ir to="/ordens-servico">Ordens de Serviço</Ir>} />
                <div className="grid grid-cols-2 gap-2.5">
                  <Bloco grande valor={p.ordens.emExecucao} rotulo="Em execução" tom="vivo" to="/ordens-servico" />
                  <Bloco grande valor={p.ordens.pausadas} rotulo="Pausadas" tom={seHa(p.ordens.pausadas, 'atencao')} to="/ordens-servico" />
                  <Bloco grande valor={p.ordens.atrasadas} rotulo="Atrasadas" tom={seHa(p.ordens.atrasadas, 'perigo')} to="/ordens-servico" />
                  <Bloco grande valor={p.ordens.emQualidade} rotulo="Na qualidade" to="/ordens-servico" />
                </div>
                {p.ordens.margemProjetadaMedia != null && (
                  <p className={nota}>Margem projetada média das OS abertas: <strong className="tnum text-ink-1">{pct(p.ordens.margemProjetadaMedia)}</strong></p>
                )}
              </Card>
            )}

            {p.financeiro && (
              <Card className={cartao} aria-labelledby="h-fin">
                <CardHeader id="h-fin" titulo="Dinheiro" sub={`Saldo nas contas: ${brl(p.financeiro.saldoContas)}`} acao={<Ir to="/financeiro/fluxo">Fluxo de caixa</Ir>} />
                <div className="grid grid-cols-2 gap-2.5">
                  <Bloco valor={brl(p.financeiro.receberVencido)} rotulo="A receber vencido" tom={seHa(p.financeiro.receberVencido, 'perigo')} to="/financeiro/receber" />
                  <Bloco valor={brl(p.financeiro.receberHoje)} rotulo="A receber hoje" tom="ok" to="/financeiro/receber" />
                  <Bloco valor={brl(p.financeiro.pagar7dias)} rotulo="A pagar em 7 dias" tom={seHa(p.financeiro.pagar7dias, 'atencao')} to="/financeiro/pagar" />
                  <Bloco valor={p.financeiro.clientesBloqueados} rotulo="Clientes bloqueados" tom={seHa(p.financeiro.clientesBloqueados, 'perigo')} to="/clientes" />
                </div>
                <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(128px,1fr))] gap-2.5">
                  {([['30 dias', p.financeiro.caixa30], ['60 dias', p.financeiro.caixa60], ['90 dias', p.financeiro.caixa90]] as const).map(([l, v]) => (
                    <div key={l} className="px-3 py-2.5 rounded-control bg-surface-3">
                      <dt className="text-[13px] text-ink-2">caixa em {l}</dt>
                      <dd className={`m-0 tnum text-[15px] font-semibold whitespace-nowrap ${toNum(v) < 0 ? 'text-bad' : ''}`}>{brl(v)}</dd>
                    </div>
                  ))}
                </dl>
                {p.financeiro.menorSaldo && (
                  <p className={`${nota} ${toNum(p.financeiro.menorSaldo.valor) < 0 ? '!text-bad font-semibold' : ''}`}>
                    Menor saldo previsto: <strong className="tnum whitespace-nowrap text-ink-1">{brl(p.financeiro.menorSaldo.valor)}</strong> na semana de {data(p.financeiro.menorSaldo.inicio)}.
                  </p>
                )}
                {p.financeiro.custoFixoDesvio != null && Math.abs(toNum(p.financeiro.custoFixoDesvio)) > 0.0005 && (
                  <p className={nota}>
                    Custo fixo realizado {toNum(p.financeiro.custoFixoDesvio) > 0 ? 'acima' : 'abaixo'} da tabela:{' '}
                    <strong className="tnum text-ink-1">{toNum(p.financeiro.custoFixoDesvio) > 0 ? '+' : ''}{pct(p.financeiro.custoFixoDesvio)}</strong> · <Link to="/custo-fixo">ver</Link>
                  </p>
                )}
              </Card>
            )}

            {(p.suprimentos || p.qualidade) && (
              <Card className={cartao} aria-labelledby="h-sup">
                <CardHeader id="h-sup" titulo="Estoque, compras e qualidade" />
                <div className="grid grid-cols-2 gap-2.5">
                  {p.suprimentos && (
                    <>
                      <Bloco valor={p.suprimentos.abaixoDoMinimo} rotulo="Abaixo do mínimo" tom={seHa(p.suprimentos.abaixoDoMinimo, 'atencao')} to="/estoque" />
                      <Bloco valor={brl(p.suprimentos.valorEstoque)} rotulo="Valor em estoque" to="/estoque" />
                      <Bloco valor={p.suprimentos.pedidosAguardando} rotulo="Pedidos para aprovar" to="/compras?aba=pedidos" />
                      <Bloco valor={p.suprimentos.recebimentosAtrasados} rotulo="Entregas atrasadas" tom={seHa(p.suprimentos.recebimentosAtrasados, 'perigo')} to="/compras?aba=pedidos" />
                    </>
                  )}
                  {p.qualidade && (
                    <>
                      <Bloco valor={p.qualidade.ncsAbertas} rotulo="NCs abertas" tom={seHa(p.qualidade.ncsAbertas, 'perigo', 'ok')} to="/qualidade?aba=ncs" />
                      <Bloco valor={p.qualidade.garantiasAbertas} rotulo="Garantias em análise" tom={seHa(p.qualidade.garantiasAbertas, 'atencao')} to="/qualidade?aba=garantias" />
                    </>
                  )}
                </div>
                {p.qualidade && (
                  <p className={nota}>Custo da não-qualidade no mês: <strong className={`tnum whitespace-nowrap ${toNum(p.qualidade.custoNaoQualidadeMes) > 0 ? 'text-bad' : 'text-ink-1'}`}>{brl(p.qualidade.custoNaoQualidadeMes)}</strong></p>
                )}
              </Card>
            )}

            {(p.manutencao || p.rh) && (
              <Card className={cartao} aria-labelledby="h-ativos">
                <CardHeader id="h-ativos" titulo="Máquinas e pessoas" sub={p.manutencao?.disponibilidadeMedia != null ? `Disponibilidade média das máquinas: ${pct(p.manutencao.disponibilidadeMedia)}` : undefined} />
                <div className="grid grid-cols-2 gap-2.5">
                  {p.manutencao && (
                    <>
                      <Bloco valor={p.manutencao.centrosParados} rotulo="Centros parados" tom={seHa(p.manutencao.centrosParados, 'perigo', 'ok')} to="/manutencao?aba=ordens&status=EM_EXECUCAO" />
                      <Bloco valor={p.manutencao.preventivasProximas} rotulo="Preventivas a programar" tom={seHa(p.manutencao.preventivasProximas, 'atencao')} to="/manutencao?aba=planos" />
                      <Bloco valor={p.manutencao.ordensAbertas} rotulo="Ordens de manutenção abertas" to="/manutencao?aba=ordens" />
                    </>
                  )}
                  {p.rh && (
                    <>
                      <Bloco valor={p.rh.ausentesHoje} rotulo="Ausentes hoje" to="/rh?aba=ausencias" />
                      <Bloco valor={p.rh.habilitacoesVencendo} rotulo="Habilitações vencendo" tom={seHa(p.rh.habilitacoesVencendo, 'atencao')} to="/rh?aba=habilitacoes" />
                    </>
                  )}
                </div>
              </Card>
            )}

            {pode('bi.visualizar') && <TeaserBI />}

            <Card className={cartao} aria-labelledby="h-atalhos">
              <CardHeader id="h-atalhos" titulo="Para começar o dia" />
              <Link to="/orcamentos" className={linha}>
                <span className="chip-ico bg-surface-1 text-neutral"><ArrowRight className="size-[18px]" aria-hidden /></span>
                <span className="flex-1 min-w-0 text-[15px]">Ver os orçamentos em aberto</span>
              </Link>
              {p.tabelaVigente ? (
                <Link to={`/tabelas-custos/${p.tabelaVigente.id}`} className={linha}>
                  <span className="chip-ico bg-ok-soft text-ok"><Layers className="size-[18px]" aria-hidden /></span>
                  <span className="flex-1 min-w-0 text-[15px]">Abrir a tabela de {competenciaLonga(p.tabelaVigente.competencia)}</span>
                </Link>
              ) : (
                <Link to="/tabelas-custos" className={linha.replace('bg-surface-3', 'bg-warn-soft')}>
                  <span className="chip-ico bg-primary text-primary-on"><Layers className="size-[18px]" aria-hidden /></span>
                  <span className="flex-1 min-w-0 text-[15px]">Ainda não há Tabela de Custos vigente. Monte o rascunho do mês.</span>
                </Link>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
