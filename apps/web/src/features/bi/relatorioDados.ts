import type { Tom } from '../../components/Pill';
import { brl, horas, num, pct } from '../../lib/format';
import { numOuNull } from './gestaoDados';
import type { IndicadorRelatorio, RecalibracaoBI, RelatorioMensalBI } from './tipos';

export type Formato = 'brl' | 'pct' | 'horas' | 'dias' | 'num';

/** Formato do indicador: o que a API disser, senão pela unidade, senão pelo nome. */
export function formatoDe(i: IndicadorRelatorio): Formato {
  const f = String(i.formato ?? i.unidade ?? '').toLowerCase();
  if (f === 'brl' || f === 'r$' || f === 'moeda') return 'brl';
  if (f === 'pct' || f === '%' || f === 'percentual') return 'pct';
  if (f === 'horas' || f === 'h') return 'horas';
  if (f === 'dias' || f === 'd') return 'dias';
  if (f === 'num' || f === 'numero') return 'num';
  const nome = `${i.chave ?? ''} ${i.codigo ?? ''} ${nomeIndicador(i)}`.toLowerCase();
  if (/margem|pontualidade|ocupa|convers|inadimpl|desvio|taxa|percent/.test(nome)) return 'pct';
  if (/hora/.test(nome)) return 'horas';
  if (/dia/.test(nome)) return 'dias';
  if (/receita|custo|caixa|equil|faturamento|valor|resultado|saldo/.test(nome)) return 'brl';
  return 'num';
}

export const nomeIndicador = (i: IndicadorRelatorio): string => i.nome ?? i.rotulo ?? i.indicador ?? i.chave ?? i.codigo ?? 'Indicador';

/** Valor no formato do indicador; texto que não é número passa como veio. */
export function valorIndicador(i: IndicadorRelatorio): string {
  if (i.valor === null || i.valor === undefined || i.valor === '') return '—';
  const n = numOuNull(i.valor);
  if (n === null) return String(i.valor);
  switch (formatoDe(i)) {
    case 'brl': return brl(n);
    case 'pct': return pct(n);
    case 'horas': return horas(n, 1);
    case 'dias': return `${num(n, 0)} ${Math.round(n) === 1 ? 'dia' : 'dias'}`;
    default: return num(n, Number.isInteger(n) ? 0 : 2);
  }
}

export type Direcao = 'sobe' | 'desce' | 'estavel';
export const direcao = (v: unknown): Direcao | null => {
  const n = numOuNull(v);
  if (n === null) return null;
  return Math.abs(n) < 0.0005 ? 'estavel' : n > 0 ? 'sobe' : 'desce';
};

/**
 * Variação contra o mês anterior. É fração: em indicadores percentuais vira pontos percentuais
 * ("+1,2 p.p."), nos demais, variação relativa ("+5,3%").
 */
export function variacaoTexto(i: IndicadorRelatorio): string {
  const n = numOuNull(i.variacao);
  const d = direcao(i.variacao);
  if (n === null || d === null) return 'sem mês anterior';
  if (d === 'estavel') return 'igual ao mês anterior';
  const sinal = n > 0 ? '+' : '−';
  if (formatoDe(i) === 'pct') return `${sinal}${num(Math.abs(n) * 100, 1)} p.p.`;
  return `${sinal}${pct(Math.abs(n))}`;
}

const SITUACOES: [RegExp, Tom, string][] = [
  [/^(ok|bom|boa|verde|no_?alvo|dentro)/i, 'ok', 'Dentro do esperado'],
  [/^(atencao|atenção|alerta|amarelo|warn)/i, 'warn', 'Pede atenção'],
  [/^(perigo|ruim|critico|crítico|vermelho|bad|abaixo|fora)/i, 'bad', 'Fora do esperado']
];

/** Tom e rótulo da situação do indicador. */
export function situacaoIndicador(s: string | null | undefined): { tom: Tom; rotulo: string } {
  if (!s) return { tom: 'neutral', rotulo: 'Sem referência' };
  const achou = SITUACOES.find(([re]) => re.test(s.trim()));
  return achou ? { tom: achou[1], rotulo: achou[2] } : { tom: 'neutral', rotulo: s };
}

/** Parágrafos do texto do relatório (lista pronta, ou texto separado por linhas em branco). */
export function paragrafos(texto: RelatorioMensalBI['texto'] | undefined): string[] {
  if (!texto) return [];
  const lista = Array.isArray(texto) ? texto : String(texto).split(/\n\s*\n|\r?\n/);
  return lista.map((p) => String(p).trim()).filter(Boolean);
}

/** Recalibrações pendentes: a lista (se veio) e a contagem. */
export function recalibracoes(r: RelatorioMensalBI['recalibracoesPendentes'] | undefined): { lista: RecalibracaoBI[]; total: number } {
  if (Array.isArray(r)) return { lista: r, total: r.length };
  const n = numOuNull(r);
  return { lista: [], total: n === null ? 0 : Math.max(0, Math.round(n)) };
}

export const nomeEmpresa = (e: RelatorioMensalBI['empresa'] | undefined): string | undefined => (typeof e === 'string' ? e : e?.nome) || undefined;
