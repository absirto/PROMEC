import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { toNum } from '../../lib/format';
import { barra, dominio, escala, faixasMargem, marcas } from './escala';

/** Cores de dados: orçado cinza, real preto, margem laranja. */
export const COR = {
  orcado: 'var(--pm-chart-orcado)',
  real: 'var(--pm-chart-real)',
  vigente: 'var(--pm-chart-hora)',
  margem: 'var(--pm-chart-margem)',
  ok: 'var(--pm-ok)',
  atencao: 'var(--pm-warn)',
  ruim: 'var(--pm-bad)',
  grade: 'var(--pm-border)',
  texto: 'var(--pm-text-2)'
} as const;
const FUNDO_ZONA = { abaixo: 'var(--pm-bad-soft)', atencao: 'var(--pm-warn-soft)', ok: 'var(--pm-ok-soft)' } as const;

type Fmt = (v: number) => string;

const reduzMovimento = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Vira true quando o elemento entra na tela (uma vez). Sem IntersectionObserver ou com movimento reduzido, já começa true. */
export function useNaTela<T extends Element>() {
  const ref = useRef<T>(null);
  const [visto, setVisto] = useState(() => typeof IntersectionObserver === 'undefined' || reduzMovimento());
  useEffect(() => {
    if (visto || !ref.current) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setVisto(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [visto]);
  return [ref, visto] as const;
}

/** Número de KPI que conta até o valor ao aparecer na tela (respeita movimento reduzido). */
export function Contador({ valor, formatar, duracao = 900 }: { valor: number | null | undefined; formatar: Fmt; duracao?: number }) {
  const [ref, visto] = useNaTela<HTMLSpanElement>();
  const alvo = valor ?? 0;
  const [atual, setAtual] = useState(() => (reduzMovimento() ? alvo : 0));
  useEffect(() => {
    if (!visto) return;
    if (reduzMovimento()) { setAtual(alvo); return; }
    let raf = 0;
    const t0 = performance.now();
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / duracao);
      setAtual(alvo * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [visto, alvo, duracao]);
  if (valor === null || valor === undefined) return <span ref={ref}>—</span>;
  // Leitor de tela recebe o valor final; a contagem é só visual.
  return <span ref={ref} className="tnum"><span aria-hidden>{formatar(atual)}</span><span className="sr-only">{formatar(alvo)}</span></span>;
}

/** Tabela só para leitores de tela, com os mesmos números do gráfico. */
export function TabelaSR({ titulo, colunas, linhas }: { titulo: string; colunas: string[]; linhas: (string | number)[][] }) {
  return (
    // A tabela não aceita largura de 1 px; quem se esconde é a caixa em volta, senão a tela rola para o lado.
    <div className="sr-only">
      <table>
        <caption>{titulo}</caption>
        <thead><tr>{colunas.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{linhas.map((l, i) => <tr key={i}>{l.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Legenda({ itens }: { itens: { rotulo: ReactNode; cor: string; tipo?: 'barra' | 'linha' | 'tracejado' | 'faixa' }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-2">
      {itens.map((i, k) => (
        <span key={k} className="inline-flex items-center gap-1.5">
          {i.tipo === 'linha' || i.tipo === 'tracejado' ? (
            <svg width="18" height="6" aria-hidden><line x1="0" x2="18" y1="3" y2="3" stroke={i.cor} strokeWidth="2.5" strokeDasharray={i.tipo === 'tracejado' ? '5 3' : undefined} /></svg>
          ) : (
            <span className={`${i.tipo === 'faixa' ? 'w-4 h-3' : 'size-3'} rounded-sm`} style={{ background: i.cor }} aria-hidden />
          )}
          {i.rotulo}
        </span>
      ))}
    </div>
  );
}

/** Largura real da caixa do gráfico: o desenho usa 1 unidade = 1 px e a letra não encolhe no celular. */
export function useLargura(ref: RefObject<Element>, padrao = 560) {
  const [largura, setLargura] = useState(padrao);
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !ref.current) return;
    const ro = new ResizeObserver(([e]) => { if (e && e.contentRect.width > 0) setLargura(Math.round(e.contentRect.width)); });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return largura;
}

export interface Serie { nome: string; valores: (number | null)[]; cor: string; tipo?: 'barra' | 'linha'; tracejado?: boolean }

/**
 * Gráfico de séries por categoria (meses): barras e/ou linhas, com valores negativos,
 * faixas de margem (mínima/alvo) no fundo e linhas de referência. Rolagem interna em telas estreitas.
 */
export function GraficoSeries({
  titulo, categorias, series, formatar, formatarEixo, faixas, referencias = [], altura = 220, larguraMin = 0, rotuloDireto = true
}: {
  titulo: string; categorias: string[]; series: Serie[]; formatar: Fmt;
  /** Formato curto só para as marcas do eixo (ex.: "R$ 120" em vez de "R$ 120,00"); padrão: formatar. */
  formatarEixo?: Fmt;
  faixas?: { minima: number; alvo: number }; referencias?: { valor: number; rotulo: string; cor?: string }[];
  altura?: number; larguraMin?: number; rotuloDireto?: boolean;
}) {
  const id = useId();
  const [ref, visto] = useNaTela<HTMLDivElement>();
  const W = Math.max(useLargura(ref), larguraMin, 260), H = altura, L = 60, R = 12, T = 18, B = 26;
  const valores = series.flatMap((s) => s.valores.filter((v): v is number => v !== null));
  const dom = dominio(valores, [...referencias.map((r) => r.valor), ...(faixas ? [faixas.alvo] : [])]);
  const y = escala(dom, [T + (H - T - B), T]);
  const n = Math.max(1, categorias.length);
  const sw = (W - L - R) / n;
  const barras = series.filter((s) => (s.tipo ?? 'barra') === 'barra');
  const linhas = series.filter((s) => s.tipo === 'linha');
  const bw = Math.min(34, (sw * 0.7) / Math.max(1, barras.length));
  const xc = (i: number) => L + sw * i + sw / 2;
  const resumo = `${titulo}. ${categorias.map((c, i) => `${c}: ${series.map((s) => `${s.nome} ${s.valores[i] === null || s.valores[i] === undefined ? 'sem dado' : formatar(s.valores[i]!)}`).join(', ')}`).join('; ')}.`;
  return (
    <figure className="m-0 flex flex-col gap-2 min-w-0">
      <div ref={ref} className="relative overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" style={{ minWidth: larguraMin || undefined }} role="img" aria-labelledby={`${id}-t`}>
          <title id={`${id}-t`}>{resumo}</title>
          {faixas && faixasMargem(faixas.minima, faixas.alvo, dom).map((f) => (
            <rect key={f.zona} x={L} width={W - L - R} y={y(f.ate)} height={Math.max(0, y(f.de) - y(f.ate))} fill={FUNDO_ZONA[f.zona]} opacity="0.7" />
          ))}
          {marcas(dom).map((m) => (
            <g key={m}>
              <line x1={L} x2={W - R} y1={y(m)} y2={y(m)} stroke={COR.grade} strokeWidth={m === 0 ? 1.5 : 1} />
              <text x={L - 6} y={y(m) + 4} textAnchor="end" fontSize="13" fill={COR.texto} className="tnum">{(formatarEixo ?? formatar)(m)}</text>
            </g>
          ))}
          {categorias.map((c, i) => (
            <text key={c} x={xc(i)} y={H - 8} textAnchor="middle" fontSize="13" fill={COR.texto}>{c}</text>
          ))}
          {barras.map((s, si) =>
            s.valores.map((v, i) => {
              if (v === null || v === undefined) return null;
              const b = barra(v, y);
              const x = xc(i) - (bw * barras.length) / 2 + si * bw;
              return (
                <g key={`${s.nome}-${i}`}>
                  <rect x={x + 1} y={b.y} width={Math.max(2, bw - 2)} height={b.altura} rx="4" fill={s.cor}
                    style={{ transformOrigin: `0 ${y.zero}px`, transform: visto ? 'scaleY(1)' : 'scaleY(0)', transition: 'transform .8s var(--pm-ease)' }}>
                    <title>{`${c(categorias[i])}: ${s.nome} ${formatar(v)}`}</title>
                  </rect>
                  {rotuloDireto && barras.length === 1 && (
                    <text x={x + bw / 2} y={b.negativa ? b.y + b.altura + 12 : b.y - 4} textAnchor="middle" fontSize="13" fill="var(--pm-text-2)" className="tnum">{formatar(v)}</text>
                  )}
                </g>
              );
            })
          )}
          {linhas.map((s) => {
            const pts = s.valores.map((v, i) => (v === null || v === undefined ? null : `${xc(i)},${y(v)}`)).filter(Boolean).join(' ');
            return (
              <g key={s.nome}>
                <polyline points={pts} fill="none" stroke={s.cor} strokeWidth="2.5" strokeDasharray={s.tracejado ? '6 4' : undefined} strokeLinejoin="round"
                  style={{ strokeDashoffset: 0, opacity: visto ? 1 : 0, transition: 'opacity .8s var(--pm-ease)' }} />
                {s.valores.map((v, i) => (v === null || v === undefined ? null : (
                  <circle key={i} cx={xc(i)} cy={y(v)} r="3.5" fill="var(--pm-surface-1)" stroke={s.cor} strokeWidth="2"><title>{`${c(categorias[i])}: ${s.nome} ${formatar(v)}`}</title></circle>
                )))}
              </g>
            );
          })}
          {referencias.map((r) => (
            <g key={r.rotulo}>
              <line x1={L} x2={W - R} y1={y(r.valor)} y2={y(r.valor)} stroke={r.cor ?? 'var(--pm-text-2)'} strokeWidth="1.5" strokeDasharray="4 3" />
              <text x={W - R} y={y(r.valor) - 4} textAnchor="end" fontSize="13" fill={r.cor ?? 'var(--pm-text-2)'}>{r.rotulo}</text>
            </g>
          ))}
        </svg>
      </div>
      <Legenda itens={[
        ...series.map((s) => ({ rotulo: s.nome, cor: s.cor, tipo: (s.tipo === 'linha' ? (s.tracejado ? 'tracejado' : 'linha') : 'barra') as 'linha' | 'tracejado' | 'barra' })),
        ...(faixas ? [{ rotulo: 'abaixo da mínima', cor: FUNDO_ZONA.abaixo, tipo: 'faixa' as const }, { rotulo: 'entre mínima e alvo', cor: FUNDO_ZONA.atencao, tipo: 'faixa' as const }, { rotulo: 'no alvo', cor: FUNDO_ZONA.ok, tipo: 'faixa' as const }] : [])
      ]} />
      <TabelaSR titulo={titulo} colunas={['', ...series.map((s) => s.nome)]} linhas={categorias.map((c, i) => [c, ...series.map((s) => (s.valores[i] === null || s.valores[i] === undefined ? '—' : formatar(s.valores[i]!)))])} />
    </figure>
  );
}
const c = (s: string | undefined) => s ?? '';

/**
 * Barras horizontais em HTML (boas a 390 px): rótulo, barra e valor direto; aceita negativos
 * (cresce para a esquerda a partir do zero) e uma linha de referência (ex.: 60% de ocupação).
 */
export function BarrasH({
  titulo, itens, formatar, referencia, max
}: {
  titulo: string; itens: { rotulo: ReactNode; chave: string; valor: number | null; sub?: ReactNode; cor?: string; to?: string; tom?: 'ok' | 'atencao' | 'ruim' }[];
  formatar: Fmt; referencia?: { valor: number; rotulo: string }; max?: number;
}) {
  const [ref, visto] = useNaTela<HTMLUListElement>();
  const vals = itens.map((i) => i.valor ?? 0);
  const dom = max !== undefined ? ([Math.min(0, ...vals), max] as [number, number]) : dominio(vals, referencia ? [referencia.valor] : []);
  const pos = (v: number) => ((Math.min(dom[1], Math.max(dom[0], v)) - dom[0]) / (dom[1] - dom[0] || 1)) * 100;
  const zero = pos(0);
  return (
    <figure className="m-0 flex flex-col gap-1.5 min-w-0">
      <ul ref={ref} className="m-0 p-0 list-none flex flex-col gap-2.5" aria-label={titulo}>
        {itens.map((i) => {
          const v = i.valor;
          const a = v === null ? zero : pos(v);
          const esquerda = Math.min(a, zero), largura = Math.abs(a - zero);
          const cor = i.cor ?? (i.tom === 'ruim' ? COR.ruim : i.tom === 'atencao' ? COR.atencao : i.tom === 'ok' ? COR.ok : COR.real);
          const rotulo = i.to ? <Link to={i.to} className="inline-flex items-center min-h-11 text-ink-1 hover:underline">{i.rotulo}</Link> : i.rotulo;
          return (
            <li key={i.chave} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 items-baseline">
              <span className="min-w-0 break-words text-[14px]">{rotulo}{i.sub && <span className="block text-caption text-ink-2">{i.sub}</span>}</span>
              <span className="tnum text-[13.5px] font-semibold text-right">{v === null ? '—' : formatar(v)}</span>
              <span className="col-span-2 relative h-2.5 rounded-full bg-surface-3 overflow-hidden" aria-hidden>
                <span className="absolute inset-y-0 rounded-full" style={{ left: `${esquerda}%`, width: visto ? `${largura}%` : 0, background: cor, transition: 'width .8s var(--pm-ease)' }} />
                {referencia && <span className="absolute inset-y-[-2px] w-0.5 bg-ink-1/70" style={{ left: `${pos(referencia.valor)}%` }} />}
              </span>
            </li>
          );
        })}
      </ul>
      {referencia && <span className="text-caption text-ink-2 inline-flex items-center gap-1.5"><span className="w-0.5 h-3 bg-ink-1/70" aria-hidden />{referencia.rotulo}</span>}
      <TabelaSR titulo={titulo} colunas={['', 'Valor']} linhas={itens.map((i) => [String(typeof i.rotulo === 'string' ? i.rotulo : i.chave), i.valor === null ? '—' : formatar(i.valor)])} />
    </figure>
  );
}

/** Cascata (waterfall) horizontal, ex.: DRE do mês. Totais em preto; entradas verdes, saídas vermelhas. */
export function Cascata({ titulo, passos, formatar }: { titulo: string; passos: { rotulo: string; valor: number; total?: boolean }[]; formatar: Fmt }) {
  const [ref, visto] = useNaTela<HTMLUListElement>();
  let acc = 0;
  const barras = passos.map((p) => {
    const ini = p.total ? 0 : acc;
    const fim = p.total ? p.valor : acc + p.valor;
    acc = p.total ? p.valor : fim;
    return { ...p, ini, fim };
  });
  const lo = Math.min(0, ...barras.flatMap((b) => [b.ini, b.fim]));
  const hi = Math.max(0, ...barras.flatMap((b) => [b.ini, b.fim]));
  const pos = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;
  return (
    <figure className="m-0 flex flex-col gap-1 min-w-0">
      <ul ref={ref} className="m-0 p-0 list-none flex flex-col gap-1.5" aria-label={titulo}>
        {barras.map((b) => {
          const esq = pos(Math.min(b.ini, b.fim)), larg = Math.abs(pos(b.fim) - pos(b.ini));
          const cor = b.total ? COR.real : b.valor >= 0 ? COR.ok : COR.ruim;
          return (
            <li key={b.rotulo} className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(84px,38%)_minmax(0,1fr)_auto] gap-x-2 gap-y-1 items-center text-[13.5px]">
              <span className={`min-w-0 break-words ${b.total ? 'font-semibold' : 'text-ink-2'}`}>{b.rotulo}</span>
              <span className="relative h-4 rounded bg-surface-2 col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto" aria-hidden>
                <span className="absolute inset-y-0 rounded" style={{ left: `${esq}%`, width: visto ? `${Math.max(larg, 0.6)}%` : 0, background: cor, transition: 'width .8s var(--pm-ease)' }} />
                {lo < 0 && <span className="absolute inset-y-[-2px] w-px bg-ink-3" style={{ left: `${pos(0)}%` }} />}
              </span>
              <span className={`tnum text-right ${b.total ? 'font-semibold' : ''} ${!b.total && b.valor < 0 ? 'text-bad' : ''}`}>{formatar(b.valor)}</span>
            </li>
          );
        })}
      </ul>
      <TabelaSR titulo={titulo} colunas={['Linha', 'Valor']} linhas={passos.map((p) => [p.rotulo, formatar(p.valor)])} />
    </figure>
  );
}

/** Barras empilhadas horizontais na ordem e cor fixas (ex.: composição do custo-hora por centro). */
export function Empilhadas({ titulo, linhas, formatar }: { titulo: string; linhas: { chave: string; rotulo: ReactNode; partes: { chave: string; rotulo: string; valor: number; cor: string }[]; total?: ReactNode }[]; formatar: Fmt }) {
  const [ref, visto] = useNaTela<HTMLUListElement>();
  const max = Math.max(1, ...linhas.map((l) => l.partes.reduce((a, p) => a + Math.max(0, p.valor), 0)));
  const legenda = [...new Map(linhas.flatMap((l) => l.partes).map((p) => [p.chave, p])).values()];
  return (
    <figure className="m-0 flex flex-col gap-2 min-w-0">
      <ul ref={ref} className="m-0 p-0 list-none flex flex-col gap-3" aria-label={titulo}>
        {linhas.map((l) => {
          const tot = l.partes.reduce((a, p) => a + Math.max(0, p.valor), 0);
          return (
            <li key={l.chave} className="flex flex-col gap-1">
              <span className="flex justify-between gap-3 text-[14px]"><span className="min-w-0 break-words">{l.rotulo}</span><span className="tnum font-semibold">{l.total ?? formatar(tot)}</span></span>
              <span className="flex h-3.5 rounded-full overflow-hidden bg-surface-3 gap-px" style={{ width: visto ? `${(tot / max) * 100}%` : 0, transition: 'width .8s var(--pm-ease)' }}>
                {l.partes.filter((p) => p.valor > 0).map((p) => (
                  <span key={p.chave} className="h-full" style={{ width: `${(p.valor / (tot || 1)) * 100}%`, background: p.cor }} title={`${p.rotulo}: ${formatar(p.valor)}`} />
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      <Legenda itens={legenda.map((p) => ({ rotulo: p.rotulo, cor: p.cor }))} />
      <TabelaSR titulo={titulo} colunas={['', ...legenda.map((p) => p.rotulo)]} linhas={linhas.map((l) => [l.chave, ...legenda.map((g) => formatar(l.partes.find((p) => p.chave === g.chave)?.valor ?? 0))])} />
    </figure>
  );
}

/** Barra de progresso com meta (ponto de equilíbrio). */
export function Progresso({ rotulo, atual, meta, formatar }: { rotulo: string; atual: number | null; meta: number | null; formatar: Fmt }) {
  const [ref, visto] = useNaTela<HTMLDivElement>();
  const f = meta && meta > 0 && atual !== null ? atual / meta : 0;
  const tom = f >= 1 ? COR.ok : f >= 0.75 ? COR.atencao : COR.ruim;
  return (
    <div ref={ref} className="flex flex-col gap-1.5">
      <span className="flex justify-between gap-3 text-[14px]"><span>{rotulo}</span><span className="tnum"><strong>{atual === null ? '—' : formatar(atual)}</strong> <span className="text-ink-2">de {meta === null ? '—' : formatar(meta)}</span></span></span>
      <span className="relative h-3 rounded-full bg-surface-3 overflow-hidden" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, f) * 100)} aria-valuetext={`${atual === null ? 'sem dado' : formatar(atual)} de ${meta === null ? 'sem meta' : formatar(meta)}`}>
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: visto ? `${Math.min(1, f) * 100}%` : 0, background: tom, transition: 'width .9s var(--pm-ease)' }} />
      </span>
    </div>
  );
}

/** Converte texto da API em número ou null (para séries com buracos). */
export const n = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : toNum(v as string));
