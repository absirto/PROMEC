/** Gráficos extras do BI: curva de aprendizado (dispersão + tendência), funil e barra de margem em linha. */
import { useId, type ReactNode } from 'react';
import { data as fmtData } from '../../lib/format';
import { COR, Legenda, TabelaSR, useLargura, useNaTela } from './Graficos';
import { prepararCurva, textoCurva } from './orcamentosBi';
import type { CurvaAprendizado } from './tiposAbas';

const vezes = (v: number) => `${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)}×`;
const dataCurta = (iso: string) => fmtData(iso).slice(0, 5);

/**
 * Curva de aprendizado: cada ponto é uma execução (real ÷ orçado), em ordem cronológica,
 * com a reta de tendência e a linha de referência em 1,00× (tempo padrão).
 */
export function GraficoCurva({ titulo, curva }: { titulo: string; curva: CurvaAprendizado | null | undefined }) {
  const id = useId();
  const [ref, visto] = useNaTela<HTMLDivElement>();
  const c = prepararCurva(curva);
  const W = Math.max(useLargura(ref), 260), H = 230, L = 54, R = 18, T = 18, B = 30;
  const ys = [1, ...c.pontos.map((p) => p.razao), ...(c.tendencia ? [c.tendencia.y1, c.tendencia.y2] : [])];
  const y0 = Math.max(0, Math.floor((Math.min(...ys) - 0.1) * 10) / 10);
  const y1 = Math.ceil((Math.max(...ys) + 0.1) * 10) / 10;
  const n = Math.max(1, c.n - 1);
  const x = (i: number) => L + (c.n <= 1 ? (W - L - R) / 2 : (i / n) * (W - L - R));
  const y = (v: number) => T + (1 - (v - y0) / (y1 - y0 || 1)) * (H - T - B);
  const passo = (y1 - y0) / 4;
  const marcas = Array.from({ length: 5 }, (_, i) => y0 + passo * i);
  const resumo = textoCurva(c);
  const rotX = c.pontos.length ? [c.pontos[0], ...(c.pontos.length > 2 ? [c.pontos[Math.floor((c.pontos.length - 1) / 2)]] : []), ...(c.pontos.length > 1 ? [c.pontos[c.pontos.length - 1]] : [])] : [];
  const comp = c.tendencia ? Math.hypot(x(c.tendencia.x2) - x(c.tendencia.x1), y(c.tendencia.y2) - y(c.tendencia.y1)) : 0;
  return (
    <figure className="m-0 flex flex-col gap-2 min-w-0">
      <div ref={ref} className="relative overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-labelledby={`${id}-t`}>
          <title id={`${id}-t`}>{`${titulo}. ${resumo}`}</title>
          {marcas.map((m) => (
            <g key={m}>
              <line x1={L} x2={W - R} y1={y(m)} y2={y(m)} stroke={COR.grade} strokeWidth="1" />
              <text x={L - 6} y={y(m) + 4} textAnchor="end" fontSize="13" fill={COR.texto} className="tnum">{vezes(m)}</text>
            </g>
          ))}
          <line x1={L} x2={W - R} y1={y(1)} y2={y(1)} stroke={COR.orcado} strokeWidth="2" strokeDasharray="5 4" />
          <text x={W - R} y={y(1) - 5} textAnchor="end" fontSize="13" fill="var(--pm-text-2)">tempo padrão (1,00×)</text>
          {rotX.map((p) => (
            <text key={p.x} x={x(p.x)} y={H - 9} textAnchor="middle" fontSize="13" fill={COR.texto} className="tnum">{dataCurta(p.data)}</text>
          ))}
          {c.tendencia && (
            <line x1={x(c.tendencia.x1)} y1={y(c.tendencia.y1)} x2={x(c.tendencia.x2)} y2={y(c.tendencia.y2)} stroke={COR.real} strokeWidth="2.5" strokeLinecap="round"
              strokeDasharray={comp} style={{ strokeDashoffset: visto ? 0 : comp, transition: 'stroke-dashoffset 1s var(--pm-ease) .3s' }} />
          )}
          {c.pontos.map((p, i) => (
            <circle key={p.x} cx={x(p.x)} cy={y(p.razao)} r="5" fill={COR.real} fillOpacity="0.28" stroke={COR.real} strokeWidth="2"
              style={{ opacity: visto ? 1 : 0, transition: `opacity .4s var(--pm-ease) ${Math.min(i * 60, 600)}ms` }}>
              <title>{`Execução ${i + 1} (${fmtData(p.data)}): ${vezes(p.razao)} o tempo padrão`}</title>
            </circle>
          ))}
        </svg>
      </div>
      <Legenda itens={[{ rotulo: 'execução (real ÷ orçado)', cor: COR.real }, { rotulo: 'tendência', cor: COR.real, tipo: 'linha' }, { rotulo: 'tempo padrão', cor: COR.orcado, tipo: 'tracejado' }]} />
      <figcaption className="text-[14px] text-ink-2">{resumo}</figcaption>
      <TabelaSR titulo={titulo} colunas={['Execução', 'Data', 'Real ÷ orçado']} linhas={c.pontos.map((p, i) => [`${i + 1}`, fmtData(p.data), vezes(p.razao)])} />
    </figure>
  );
}

/** Funil horizontal: cada etapa proporcional à primeira, com a passagem (%) da etapa anterior. */
export function Funil({ titulo, etapas, formatarValor }: { titulo: string; etapas: { chave: string; rotulo: string; quantidade: number; valor?: number | null; perda?: boolean }[]; formatarValor?: (v: number) => string }) {
  const [ref, visto] = useNaTela<HTMLOListElement>();
  const max = Math.max(1, ...etapas.map((e) => e.quantidade));
  const avancos = etapas.filter((e) => !e.perda);
  return (
    <figure className="m-0 flex flex-col gap-2 min-w-0">
      <ol ref={ref} className="m-0 p-0 list-none flex flex-col gap-2.5" aria-label={titulo}>
        {etapas.map((e) => {
          const k = avancos.indexOf(e);
          const ant = k > 0 ? avancos[k - 1] : null;
          const passagem = ant && ant.quantidade ? e.quantidade / ant.quantidade : null;
          return (
            <li key={e.chave} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 items-baseline">
              <span className="min-w-0 break-words text-[14px]">
                {e.rotulo}
                {passagem !== null && <span className="text-caption text-ink-2"> · <span className="tnum">{Math.round(passagem * 100)}%</span> da etapa anterior</span>}
              </span>
              <span className="tnum text-[13.5px] font-semibold text-right whitespace-nowrap">
                {e.quantidade}
                {e.valor !== null && e.valor !== undefined && formatarValor && <span className="font-normal text-ink-2"> · {formatarValor(e.valor)}</span>}
              </span>
              <span className="col-span-2 h-3 rounded-full bg-surface-3 overflow-hidden" aria-hidden>
                <span className="block h-full rounded-full" style={{ width: visto ? `${(e.quantidade / max) * 100}%` : 0, background: e.perda ? COR.ruim : COR.real, opacity: e.perda ? 0.75 : 1, transition: 'width .8s var(--pm-ease)' }} />
              </span>
            </li>
          );
        })}
      </ol>
      <TabelaSR titulo={titulo} colunas={['Etapa', 'Quantidade', ...(formatarValor ? ['Valor'] : [])]} linhas={etapas.map((e) => [e.rotulo, e.quantidade, ...(formatarValor ? [e.valor === null || e.valor === undefined ? '—' : formatarValor(e.valor)] : [])])} />
    </figure>
  );
}

/**
 * Margem em linha para tabelas: valor em mono e barra a partir do zero (vermelha abaixo de zero).
 * `escala` é o maior valor absoluto da coluna, para as barras serem comparáveis.
 */
export function MargemInline({ valor, escala, formatar, minima }: { valor: number | null; escala: number; formatar: (v: number) => string; minima?: number | null }) {
  if (valor === null) return <span className="tnum text-ink-2">—</span>;
  const e = escala || 1;
  const larg = Math.min(50, (Math.abs(valor) / e) * 50);
  const cor = valor < 0 ? COR.ruim : minima !== null && minima !== undefined && valor < minima ? COR.atencao : COR.real;
  return (
    <span className="inline-flex items-center gap-2 justify-end w-full">
      <span className={`tnum ${valor < 0 ? 'text-bad font-semibold' : ''}`}>{formatar(valor)}</span>
      <span className="relative w-16 h-2 rounded-full bg-surface-3 flex-none" aria-hidden>
        <span className="absolute inset-y-0 w-px bg-ink-3 left-1/2" />
        <span className="absolute inset-y-0 rounded-full" style={{ background: cor, width: `${larg}%`, left: valor < 0 ? `${50 - larg}%` : '50%' }} />
      </span>
    </span>
  );
}

/** Três valores lado a lado (orçado cinza claro, real preto, vigente cinza escuro), com barras proporcionais. */
export function TrioValores({ titulo, itens, formatar }: { titulo: ReactNode; itens: { chave: 'orcado' | 'real' | 'vigente'; rotulo: string; valor: number | null }[]; formatar: (v: number) => string }) {
  const [ref, visto] = useNaTela<HTMLDivElement>();
  const max = Math.max(0.0001, ...itens.map((i) => Math.abs(i.valor ?? 0)));
  const cor = { orcado: COR.orcado, real: COR.real, vigente: COR.vigente };
  return (
    <div ref={ref} className="flex flex-col gap-1.5">
      <span className="text-[14px] font-semibold">{titulo}</span>
      {itens.map((i) => (
        <div key={i.chave} className="grid grid-cols-[64px_minmax(0,1fr)_auto] gap-2 items-center text-[13.5px]">
          <span className="text-ink-2">{i.rotulo}</span>
          <span className="h-2 rounded-full bg-surface-3 overflow-hidden" aria-hidden>
            <span className="block h-full rounded-full" style={{ width: visto && i.valor !== null ? `${(Math.abs(i.valor) / max) * 100}%` : 0, background: i.valor !== null && i.valor < 0 ? COR.ruim : cor[i.chave], transition: 'width .8s var(--pm-ease)' }} />
          </span>
          <span className={`tnum text-right ${i.chave === 'real' ? 'font-semibold' : ''} ${i.valor !== null && i.valor < 0 ? 'text-bad' : ''}`}>{i.valor === null ? '—' : formatar(i.valor)}</span>
        </div>
      ))}
    </div>
  );
}
