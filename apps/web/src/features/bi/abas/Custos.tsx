import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, PackageX, TrendingDown, TrendingUp } from 'lucide-react';
import { brl, mesNome, num, pct } from '../../../lib/format';
import { Card, CardHeader } from '../../../components/Card';
import { Pill, type Tom } from '../../../components/Pill';
import { Aviso, Carregando, EmptyState, ErroEstado } from '../../../components/EmptyState';
import { Mascara, useVerCusto } from '../../../components/Mascara';
import { COR_CENTRO } from '../../../components/CompositionBar';
import { useBI } from '../filtros';
import { COR, Empilhadas, GraficoSeries } from '../Graficos';
import { chaveCentro, numOuNull, rotuloCentro } from '../gestaoDados';
import { estaParado, infoClasse, nomeLinha, ordenarGiro, pctSinal, resumoABC, situacaoGiro, textoGiro, textoParado } from '../custosAbc';
import type { CentroCustosBI, Custos } from '../tipos';

const ORDEM = ['maoDeObra', 'manutencao', 'insumos', 'depreciacao', 'energia', 'outros', 'rateio'] as const;
const brlHora = (v: number) => `${brl(v)}/h`;
const eixoHora = (v: number) => `R$ ${num(v, Number.isInteger(v) || Math.abs(v) >= 10 ? 0 : 2)}`;

/** Composição em R$/h, ou null quando veio mascarada (nula ou sem nenhum número). */
function composicaoDe(c: CentroCustosBI) {
  const comp = c.composicaoHora;
  if (!comp || typeof comp !== 'object') return null;
  const partes = ORDEM.map((k) => ({ chave: k, rotulo: COR_CENTRO[k][0], cor: COR_CENTRO[k][1], valor: numOuNull(comp[k]) }));
  if (partes.every((p) => p.valor === null)) return null;
  return partes.map((p) => ({ ...p, valor: p.valor ?? 0 }));
}

const serieMascarada = (c: CentroCustosBI) =>
  !Array.isArray(c.serie) || c.serie.length === 0 || c.serie.every((s) => numOuNull(s.custoHoraEfetivo) === null && numOuNull(s.custoHoraTabelado) === null);

function tomDesvio(v: number | null): Tom {
  if (v === null) return 'neutral';
  return v > 0.1 ? 'bad' : v > 0.0005 ? 'warn' : 'ok';
}

function PillVariacao({ v }: { v: number | null }) {
  if (v === null) return <span className="text-ink-2">—</span>;
  const est = Math.abs(v) < 0.0005;
  return (
    <Pill tom={est ? 'neutral' : v > 0 ? 'warn' : 'ok'} icone={est ? Minus : v > 0 ? TrendingUp : TrendingDown}
      titulo={est ? 'Igual à versão anterior' : v > 0 ? 'Ficou mais cara que a versão anterior' : 'Ficou mais barata que a versão anterior'}>
      <span className="tnum">{pctSinal(v)}</span>
    </Pill>
  );
}

export default function AbaCustos() {
  const q = useBI<Custos>('/bi/custos');
  const ver = useVerCusto();
  const [todosGiro, setTodosGiro] = useState(false);
  const d = q.data;

  if (q.isLoading) return <Card><Carregando rotulo="Carregando o painel de custos" /></Card>;
  if (q.isError) return <Card><ErroEstado erro={q.error} tentar={() => q.refetch()} /></Card>;
  if (!d) return null;

  const mascaradoGeral = !!d.mascarado || !ver;
  const centros = Array.isArray(d.centros) ? d.centros : [];
  const versoes = Array.isArray(d.variacaoVersoes) ? d.variacaoVersoes : [];
  const abc = Array.isArray(d.abc) ? d.abc : [];
  const giro = ordenarGiro(d.giro);
  const parados = giro.filter(estaParado).length;
  const comComposicao = mascaradoGeral ? [] : centros.map((c, i) => ({ c, i, partes: composicaoDe(c) }));
  const abertos = comComposicao.filter((x) => x.partes !== null);
  const fechados = mascaradoGeral ? centros : centros.filter((c) => composicaoDe(c) === null);
  const resumo = resumoABC(abc);
  const giroVisivel = todosGiro ? giro : giro.slice(0, 12);

  if (centros.length === 0 && versoes.length === 0 && abc.length === 0 && giro.length === 0) {
    return (
      <Card>
        <EmptyState ilustracao="prancheta" titulo="Ainda não há custos para mostrar"
          texto={<>Publique uma Tabela de Custos e registre consumos de estoque para ver a composição do custo-hora, o ABC e o giro. <Link to="/tabelas-custos">Ir para Tabelas de Custos</Link></>} />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-[18px]">
      {mascaradoGeral && (
        <Aviso tom="info" titulo="Custo-hora escondido para o seu perfil">
          A composição e as séries de custo-hora aparecem como <Mascara />. ABC e giro do estoque continuam abertos.
        </Aviso>
      )}

      {centros.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-[18px]">
          <Card className="p-5 flex flex-col gap-3 min-w-0" aria-labelledby="c-comp">
            <CardHeader id="c-comp" titulo="Do que é feita a hora de cada centro" sub="Composição do custo-hora cheio na Tabela vigente, em R$/h"
              acao={<Link to="/tabelas-custos" className="inline-flex items-center min-h-11 -my-[11px] text-[14px] font-semibold">Tabelas de Custos</Link>} />
            {abertos.length > 0 && (
              <Empilhadas titulo="Composição do custo-hora por centro, em reais por hora" formatar={brlHora}
                linhas={abertos.map(({ c, i, partes }) => ({ chave: chaveCentro(c.centro, i), rotulo: rotuloCentro(c.centro), partes: partes! }))} />
            )}
            {fechados.length > 0 && (
              <ul className="m-0 p-0 list-none flex flex-col gap-2">
                {fechados.map((c, i) => (
                  <li key={chaveCentro(c.centro, i)} className="flex justify-between gap-3 text-[14px]">
                    <span className="min-w-0 break-words">{rotuloCentro(c.centro)}</span><Mascara />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5 flex flex-col gap-4 min-w-0" aria-labelledby="c-efetivo">
            <CardHeader id="c-efetivo" titulo="Custo-hora efetivo × tabelado" sub="Efetivo: custo do mês do centro ÷ horas apontadas. Acima de 10% do tabelado vira alerta." />
            {centros.map((c, i) => {
              const nome = rotuloCentro(c.centro);
              const masc = mascaradoGeral || serieMascarada(c);
              const desv = masc ? null : numOuNull(c.desvioCustoHora);
              const serie = Array.isArray(c.serie) ? c.serie : [];
              return (
                <section key={chaveCentro(c.centro, i)} className="flex flex-col gap-2 min-w-0" aria-label={nome}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="m-0 text-[15px] font-semibold min-w-0 break-words">{nome}</h3>
                    {masc ? <Mascara /> : (
                      <Pill tom={tomDesvio(desv)} titulo="Desvio do custo-hora efetivo sobre o tabelado no último mês">
                        <span className="tnum">{desv === null ? 'sem desvio' : `${pctSinal(desv)} do tabelado`}</span>
                      </Pill>
                    )}
                  </div>
                  {!masc && (
                    <GraficoSeries titulo={`Custo-hora efetivo e tabelado de ${nome}`} altura={180}
                      categorias={serie.map((s) => mesNome(s.competencia).slice(0, 3))}
                      series={[
                        { nome: 'Tabelado', valores: serie.map((s) => numOuNull(s.custoHoraTabelado)), cor: COR.orcado, tipo: 'linha', tracejado: true },
                        { nome: 'Efetivo', valores: serie.map((s) => numOuNull(s.custoHoraEfetivo)), cor: COR.real, tipo: 'linha' }
                      ]}
                      formatar={brlHora} formatarEixo={eixoHora} />
                  )}
                </section>
              );
            })}
          </Card>
        </div>
      )}

      {versoes.length > 0 && (
        <Card className="p-5 flex flex-col gap-3 min-w-0" aria-labelledby="c-versoes">
          <CardHeader id="c-versoes" titulo="Variação entre versões da Tabela" sub="Custo-hora cheio de cada centro a cada versão publicada" />
          <div className="relative overflow-x-auto -mx-1" tabIndex={0} role="region" aria-label="Variação entre versões da Tabela">
            <table className="w-full min-w-[520px] text-[14px] border-collapse">
              <thead>
                <tr className="text-left text-[13px] text-ink-2">
                  <th scope="col" className="font-medium py-2 px-1">Competência</th>
                  <th scope="col" className="font-medium py-2 px-1">Versão</th>
                  <th scope="col" className="font-medium py-2 px-1">Centro</th>
                  <th scope="col" className="font-medium py-2 px-1 text-right">Custo-hora cheio</th>
                  <th scope="col" className="font-medium py-2 px-1 text-right">Variação</th>
                </tr>
              </thead>
              <tbody>
                {versoes.map((v, i) => {
                  const cheio = numOuNull(v.cheioHora);
                  return (
                    <tr key={`${v.competencia}-${v.versao}-${chaveCentro(v.centro, i)}`} className="border-t border-border">
                      <td className="py-2 px-1 tnum whitespace-nowrap">{v.competencia}</td>
                      <td className="py-2 px-1 tnum">v{v.versao}</td>
                      <td className="py-2 px-1">{rotuloCentro(v.centro)}</td>
                      <td className="py-2 px-1 text-right tnum whitespace-nowrap">{mascaradoGeral || cheio === null ? <Mascara /> : brlHora(cheio)}</td>
                      <td className="py-2 px-1 text-right">{mascaradoGeral && cheio === null ? <Mascara /> : <PillVariacao v={numOuNull(v.variacao)} />}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-[18px]">
        <Card className="p-5 flex flex-col gap-3 min-w-0" aria-labelledby="c-abc">
          <CardHeader id="c-abc" titulo="Curva ABC do estoque" sub="Itens pelo valor consumido no período" />
          {abc.length > 0 ? (
            <>
              <div className="grid grid-cols-3 gap-2">
                {resumo.map((r) => (
                  <div key={r.classe} className="rounded-button p-3 bg-surface-2 flex flex-col gap-1 min-w-0">
                    <Pill tom={r.tom} className="self-start">{r.rotulo}</Pill>
                    <span className="tnum text-[20px] font-bold leading-tight">{pct(r.participacao, 0)}</span>
                    <span className="text-caption text-ink-2">{r.itens} {r.itens === 1 ? 'item' : 'itens'}</span>
                  </div>
                ))}
              </div>
              <div className="flex h-3 rounded-full overflow-hidden gap-px bg-surface-3" role="img"
                aria-label={`Participação no valor consumido: ${resumo.map((r) => `${r.rotulo} ${pct(r.participacao, 0)}`).join(', ')}`}>
                {resumo.filter((r) => r.participacao > 0).map((r) => (
                  <span key={r.classe} className="h-full" style={{ width: `${r.participacao * 100}%`, background: r.classe === 'A' ? COR.real : r.classe === 'B' ? 'var(--pm-chart-4)' : COR.orcado }} />
                ))}
              </div>
              {resumo.filter((r) => r.itens > 0).map((r) => (
                <details key={r.classe} open={r.classe === 'A'} className="group">
                  <summary className="cursor-pointer text-[14px] font-semibold min-h-11 py-2.5">{r.rotulo} <span className="font-normal text-ink-2">· {r.descricao}</span></summary>
                  <ul className="m-0 p-0 list-none flex flex-col">
                    {abc.filter((i) => infoClasse(i.classe).classe === r.classe).map((i, k) => (
                      <li key={`${i.id ?? k}`} className="grid grid-cols-[minmax(0,1fr)_auto_52px] gap-2.5 items-baseline py-1.5 border-t border-border text-[13.5px]">
                        <span className="min-w-0 break-words">{nomeLinha(i)}</span>
                        <span className="tnum">{brl(i.valor)}</span>
                        <span className="tnum text-right text-ink-2 text-[13px]">{pct(i.participacao)}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </>
          ) : <p className="m-0 text-ink-2 text-[14px]">Sem consumo de estoque no período.</p>}
        </Card>

        <Card className="p-5 flex flex-col gap-3 min-w-0" aria-labelledby="c-giro">
          <CardHeader id="c-giro" titulo="Giro do estoque" sub={parados ? `${parados} ${parados === 1 ? 'item parado' : 'itens parados'}: sem giro ou há 90 dias ou mais sem movimento` : 'Consumo do período ÷ estoque médio'}
            acao={<Link to="/estoque" className="inline-flex items-center min-h-11 -my-[11px] text-[14px] font-semibold">Estoque</Link>} />
          {giro.length > 0 ? (
            <>
              <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
                {giroVisivel.map((g, k) => {
                  const s = situacaoGiro(g);
                  const parado = estaParado(g);
                  return (
                    <li key={k} className={`grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 items-center rounded-button px-3 py-2 ${parado ? 'bg-warn-soft' : 'bg-surface-2'}`}>
                      <span className="min-w-0 break-words text-[14px] font-medium inline-flex items-center gap-1.5">
                        {parado && <PackageX className="size-4 flex-none text-warn" aria-hidden />}<span className="min-w-0 break-words">{nomeLinha(g)}</span>
                      </span>
                      <Pill tom={s.tom}>{s.rotulo}</Pill>
                      <span className="col-span-2 text-caption text-ink-2"><span className="tnum">{textoGiro(g.giro)}</span> · {textoParado(g.diasParado)}</span>
                    </li>
                  );
                })}
              </ul>
              {giro.length > 12 && (
                <button type="button" className="self-start min-h-11 text-[14px] font-semibold text-primary-text hover:underline" onClick={() => setTodosGiro((v) => !v)}>
                  {todosGiro ? 'Mostrar menos' : `Mostrar todos os ${giro.length} itens`}
                </button>
              )}
            </>
          ) : <p className="m-0 text-ink-2 text-[14px]">Sem itens com estoque para medir o giro.</p>}
        </Card>
      </div>
    </div>
  );
}
