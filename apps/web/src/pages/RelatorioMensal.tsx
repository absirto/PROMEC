import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Printer } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useParametros } from '../lib/queries';
import { competenciaAtual, competenciaLonga, horas, num, somarMes } from '../lib/format';
import { Card } from '../components/Card';
import { Pill } from '../components/Pill';
import { Button } from '../components/Button';
import { Carregando, EmptyState, ErroEstado } from '../components/EmptyState';
import { CompetenciaPicker } from '../components/CompetenciaPicker';
import { Mascara } from '../components/Mascara';
import { useTitulo } from '../layout/titulo';
import { textoAtualizado } from './BI';
import { rotuloCentro } from '../features/bi/gestaoDados';
import { direcao, nomeEmpresa, nomeIndicador, paragrafos, recalibracoes, situacaoIndicador, valorIndicador, variacaoTexto } from '../features/bi/relatorioDados';
import type { RelatorioMensalBI } from '../features/bi/tipos';

const COMP = /^\d{4}-\d{2}$/;

/** Regras de impressão: some a casca do app (menu, topo, botões) e o relatório ocupa a folha A4. */
const CSS_IMPRESSAO = `
@media print {
  @page { size: A4; margin: 14mm 12mm; }
  html, body { background: var(--pm-surface-1) !important; color: var(--pm-text-1) !important; }
  body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  aside, header, nav, a[href="#conteudo"] { display: none !important; }
  div:has(> #conteudo) { padding-left: 0 !important; min-height: 0 !important; }
  #conteudo { max-width: none !important; padding: 0 !important; margin: 0 !important; }
  .relatorio .card { box-shadow: none !important; border-color: var(--pm-border) !important; }
  .relatorio-bloco { break-inside: avoid; page-break-inside: avoid; }
  .relatorio a { color: inherit !important; text-decoration: none !important; }
}`;

/** Imprime sempre no tema claro (no escuro o texto sairia claro no papel branco). */
function useImpressaoClara() {
  useEffect(() => {
    const raiz = document.documentElement;
    let anterior: string | undefined;
    const antes = () => { anterior = raiz.dataset.theme; if (anterior && anterior !== 'claro') raiz.dataset.theme = 'claro'; };
    const depois = () => { if (anterior && anterior !== 'claro') raiz.dataset.theme = anterior; anterior = undefined; };
    window.addEventListener('beforeprint', antes);
    window.addEventListener('afterprint', depois);
    return () => { window.removeEventListener('beforeprint', antes); window.removeEventListener('afterprint', depois); depois(); };
  }, []);
}

const SETA = { sobe: ArrowUpRight, desce: ArrowDownRight, estavel: ArrowRight } as const;

export default function RelatorioMensal() {
  useTitulo('Relatório mensal');
  useImpressaoClara();
  const [sp, setSp] = useSearchParams();
  const competencia = COMP.test(sp.get('competencia') ?? '') ? sp.get('competencia')! : somarMes(competenciaAtual(), -1);
  const { usuario } = useAuth();
  const params = useParametros();
  const q = useQuery({
    queryKey: ['bi', '/bi/relatorio-mensal', competencia],
    queryFn: () => api<RelatorioMensalBI>('/bi/relatorio-mensal', { query: { competencia } }),
    placeholderData: (p) => p
  });
  const r = q.data;
  const empresa = nomeEmpresa(r?.empresa) ?? usuario?.empresa?.nome ?? params.data?.nomeEmpresa;
  const indicadores = Array.isArray(r?.indicadores) ? r!.indicadores : [];
  const recal = recalibracoes(r?.recalibracoesPendentes);
  const texto = paragrafos(r?.texto);
  const mudar = (c: string) => { const n = new URLSearchParams(sp); n.set('competencia', c); setSp(n, { replace: true }); };

  return (
    <div className="relatorio flex flex-col gap-5">
      <style>{CSS_IMPRESSAO}</style>

      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        <Button variante="terciario" icone={ArrowLeft} to="/bi">Voltar ao BI</Button>
        <div className="flex flex-wrap items-center gap-2">
          <CompetenciaPicker valor={competencia} onChange={mudar} />
          <Button variante="primario" icone={Printer} onClick={() => window.print()} disabled={!r}>Imprimir</Button>
        </div>
      </div>

      <Card as="article" className="p-5 sm:p-8 flex flex-col gap-6 min-w-0" aria-labelledby="rel-titulo">
        <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b-2 border-primary">
          <div className="flex flex-col min-w-0">
            <span className="text-[13.5px] text-ink-2">{empresa ?? 'ProMEC'}</span>
            <h1 id="rel-titulo" className="m-0 text-[28px] sm:text-[34px] font-bold leading-tight">Relatório de {competenciaLonga(r?.competencia ?? competencia)}</h1>
            <span className="text-[13.5px] text-ink-2">Os 10 indicadores principais do mês, comparados com o mês anterior.</span>
          </div>
          <span className="text-caption text-ink-2">{textoAtualizado(r?.atualizadoEm)}</span>
        </div>

        {q.isLoading && <Carregando rotulo="Montando o relatório" />}
        {q.isError && <ErroEstado erro={q.error} tentar={() => q.refetch()} />}

        {r && indicadores.length === 0 && texto.length === 0 && (
          <EmptyState ilustracao="prancheta" titulo="Ainda não há relatório para este mês"
            texto="O relatório sai quando houver OS concluídas na competência. Escolha outro mês ou atualize os indicadores no BI." />
        )}

        {texto.length > 0 && (
          <section className="relatorio-bloco flex flex-col gap-2.5 text-[15px] leading-relaxed" aria-label="Resumo do mês">
            {texto.map((p, i) => <p key={i} className="m-0">{p}</p>)}
          </section>
        )}

        {indicadores.length > 0 && (
          <section className="flex flex-col gap-3" aria-labelledby="rel-ind">
            <h2 id="rel-ind" className="m-0 text-headline">Indicadores</h2>
            <ol className="m-0 p-0 list-none grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-3">
              {indicadores.map((ind, i) => {
                const s = situacaoIndicador(ind.situacao);
                const d = direcao(ind.variacao);
                const Seta = d ? SETA[d] : null;
                return (
                  <li key={ind.chave ?? ind.codigo ?? i} className="relatorio-bloco rounded-button border border-border p-3.5 flex flex-col gap-1.5 min-w-0">
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-[14px] text-ink-2 min-w-0">{nomeIndicador(ind)}</span>
                      <Pill tom={s.tom}>{s.rotulo}</Pill>
                    </span>
                    <span className="tnum text-[24px] font-bold leading-tight">{ind.mascarado ? <Mascara /> : valorIndicador(ind)}</span>
                    <span className="text-caption text-ink-2 inline-flex items-center gap-1">
                      {Seta && !ind.mascarado && <Seta className="size-3.5" aria-hidden />}
                      <span className="tnum">{ind.mascarado ? '—' : variacaoTexto(ind)}</span>
                      {d && d !== 'estavel' && !ind.mascarado && <span>vs. mês anterior</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {r && (
          <section className="relatorio-bloco flex flex-col gap-3" aria-labelledby="rel-recal">
            <h2 id="rel-recal" className="m-0 text-headline">Recalibrações pendentes</h2>
            {recal.total === 0 ? (
              <p className="m-0 text-[14px] text-ink-2">Nenhuma. Os tempos padrão estão batendo com o real.</p>
            ) : recal.lista.length === 0 ? (
              <p className="m-0 text-[14px] text-ink-2"><strong className="tnum">{recal.total}</strong> {recal.total === 1 ? 'operação tem' : 'operações têm'} tempo real mais de 15% longe do padrão. Veja na aba Orçamentos do BI.</p>
            ) : (
              <>
                <p className="m-0 text-[14px] text-ink-2">Operações em que a média das últimas 5 execuções ficou mais de 15% longe do tempo padrão.</p>
                <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Tabela de recalibrações pendentes">
                  <table className="w-full min-w-[480px] text-[14px] border-collapse">
                    <thead>
                      <tr className="text-left text-[13px] text-ink-2">
                        <th scope="col" className="font-medium py-2 px-1">Operação</th>
                        <th scope="col" className="font-medium py-2 px-1 text-right">Padrão</th>
                        <th scope="col" className="font-medium py-2 px-1 text-right">Média real</th>
                        <th scope="col" className="font-medium py-2 px-1 text-right">Sugestão</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recal.lista.map((x, i) => (
                        <tr key={`${x.operacao}-${i}`} className="border-t border-border">
                          <td className="py-2 px-1">{x.operacao}{x.centro ? <span className="block text-caption text-ink-2">{rotuloCentro(x.centro)}</span> : null}</td>
                          <td className="py-2 px-1 text-right tnum whitespace-nowrap">{horas(x.tempoPadrao)}</td>
                          <td className="py-2 px-1 text-right tnum whitespace-nowrap">{horas(x.mediaReal)}</td>
                          <td className="py-2 px-1 text-right tnum whitespace-nowrap font-semibold">{horas(x.sugestao)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        <footer className="hidden print:block text-caption text-ink-2 pt-3 border-t border-border">
          Gerado pelo ProMEC em {new Date().toLocaleDateString('pt-BR')} · {num(indicadores.length, 0)} indicadores
        </footer>
      </Card>
    </div>
  );
}
