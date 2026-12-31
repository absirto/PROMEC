import type { Tom } from '../../components/Pill';
import type { CentroRef, DREBI, Num } from './tipos';

/** Número da API (texto decimal ou número) ou null quando não veio. */
export const numOuNull = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Nome do centro, venha ele como texto ou como objeto. */
export function rotuloCentro(c: CentroRef): string {
  if (!c) return 'Centro sem nome';
  if (typeof c === 'string') return c;
  return c.nome || c.codigo || c.id || 'Centro sem nome';
}

export const chaveCentro = (c: CentroRef, i = 0): string => (c && typeof c === 'object' ? c.id ?? c.nome ?? String(i) : c ?? String(i));

/** Margem alvo e mínima: da resposta, senão dos parâmetros, senão o padrão do produto (20% e 15%). */
export function margensReferencia(resp?: { margemAlvo?: Num | null; margemMinima?: Num | null } | null, params?: { margemAlvo?: Num; margemMinima?: Num } | null) {
  const alvo = numOuNull(resp?.margemAlvo) ?? numOuNull(params?.margemAlvo) ?? 0.2;
  const minima = numOuNull(resp?.margemMinima) ?? numOuNull(params?.margemMinima) ?? 0.15;
  return { alvo, minima };
}

export interface PassoDRE { rotulo: string; valor: number; total?: boolean }

const linhaDRE = (dre: DREBI, chave: string) => numOuNull(dre.linhas?.find((l) => l.chave === chave)?.valor);

/**
 * Passos da cascata do DRE do mês: receita bruta → deduções → receita líquida → custos diretos →
 * margem de contribuição → custos fixos → resultado. Aceita o ResultadoDRE do motor (impostos
 * dentro dos custos variáveis) ou os nomes alternativos. Sem receita, devolve vazio.
 */
export function passosDRE(dre: DREBI | null | undefined): PassoDRE[] {
  if (!dre || typeof dre !== 'object') return [];
  const bruta = numOuNull(dre.receitaBruta) ?? linhaDRE(dre, 'receita');
  if (bruta === null) {
    // Só linhas prontas (rotulo/valor/total): usa como vieram.
    return (dre.linhas ?? []).filter((l) => numOuNull(l.valor) !== null && l.chave === undefined).map((l) => ({ rotulo: l.rotulo, valor: numOuNull(l.valor)!, total: !!l.total }));
  }
  const deducoes = numOuNull(dre.deducoes) ?? linhaDRE(dre, 'impostos') ?? 0;
  const liquida = numOuNull(dre.receitaLiquida) ?? bruta - deducoes;
  const variaveis = numOuNull(dre.custosVariaveis);
  const mc = numOuNull(dre.margemContribuicao);
  const diretos = numOuNull(dre.custosDiretos) ?? (variaveis !== null ? variaveis - deducoes : mc !== null ? liquida - mc : 0);
  const margem = mc ?? liquida - diretos;
  const fixos = numOuNull(dre.custosFixos) ?? numOuNull(dre.custoFixo) ?? 0;
  const resultado = numOuNull(dre.resultado) ?? margem - fixos;
  const passos: PassoDRE[] = [{ rotulo: 'Receita bruta', valor: bruta, total: true }];
  if (deducoes) passos.push({ rotulo: 'Impostos e deduções', valor: -deducoes }, { rotulo: 'Receita líquida', valor: liquida, total: true });
  passos.push(
    { rotulo: 'Custos diretos', valor: -diretos },
    { rotulo: 'Margem de contribuição', valor: margem, total: true },
    { rotulo: 'Custos fixos', valor: -fixos },
    { rotulo: 'Resultado', valor: resultado, total: true }
  );
  return passos;
}

/** Tom e rótulo curto de um alerta de gestão. */
export function tomAlerta(codigo: string): { tom: Tom; rotulo: string } {
  if (codigo === 'MARGEM_SEGUIDA') return { tom: 'bad', rotulo: 'Margem' };
  if (codigo === 'OCIOSIDADE') return { tom: 'warn', rotulo: 'Ociosidade' };
  if (codigo === 'CUSTO_HORA_EFETIVO') return { tom: 'neutral', rotulo: 'Custo-hora' };
  return { tom: 'neutral', rotulo: 'Aviso' };
}

export const LIMITE_OCUPACAO = 0.6;
/** Abaixo de 60% de ocupação o centro está ocioso. */
export const tomOcupacao = (v: number | null): 'atencao' | undefined => (v !== null && v < LIMITE_OCUPACAO ? 'atencao' : undefined);

/** Frase curta sobre a margem do mês frente às faixas. */
export function fraseMargem(margem: number | null, minima: number, alvo: number, mes: string): string {
  if (margem === null) return `Ainda não há OS concluídas em ${mes} para medir a margem real.`;
  if (margem >= alvo) return `Em ${mes} a margem real bateu o alvo. Bom sinal.`;
  if (margem >= minima) return `Em ${mes} a margem real ficou entre a mínima e o alvo. Dá para melhorar.`;
  return `Em ${mes} a margem real ficou abaixo da mínima. Vale olhar as OS do mês.`;
}
