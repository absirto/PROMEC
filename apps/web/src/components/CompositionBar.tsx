import { brl, pct, toNum } from '../lib/format';

export interface Fatia { chave: string; rotulo: string; valor: string | number; cor: string }

// Custos vão do preto ao cinza claro, o que sai para fora (impostos, comissão) em laranja escurecido e a margem em laranja.
const serie = (n: number) => `var(--pm-chart-${n})`;

export const COR_ORCAMENTO: Record<string, [string, string]> = {
  material: ['Material', serie(1)],
  ferramental: ['Ferramental', serie(2)],
  horaMaquina: ['Hora-máquina (ciclo)', serie(3)],
  setup: ['Setup', serie(4)],
  maoDeObra: ['Mão de obra', serie(5)],
  rateio: ['Rateio do custo fixo', serie(6)],
  terceiros: ['Terceiros', serie(7)],
  frete: ['Frete', serie(8)],
  impostos: ['Impostos', serie(9)],
  comissao: ['Comissão', serie(10)],
  margem: ['Margem', 'var(--pm-chart-margem)']
};

export const COR_CENTRO: Record<string, [string, string]> = {
  maoDeObra: ['Mão de obra', serie(1)],
  manutencao: ['Manutenção', serie(3)],
  insumos: ['Insumos', serie(4)],
  depreciacao: ['Depreciação', serie(5)],
  energia: ['Energia', serie(6)],
  outros: ['Outros', serie(8)],
  rateio: ['Rateio do custo fixo', 'var(--pm-chart-margem)']
};

export const fatias = (valores: Record<string, string | number> | { categoria: string; valor: string }[], mapa: Record<string, [string, string]>): Fatia[] => {
  const pares = Array.isArray(valores) ? valores.map((v) => [v.categoria, v.valor] as const) : Object.keys(mapa).map((k) => [k, valores[k] ?? 0] as const);
  return pares
    .filter(([, v]) => toNum(v) > 0)
    .map(([k, v]) => ({ chave: k, rotulo: mapa[k]?.[0] ?? k, cor: mapa[k]?.[1] ?? 'var(--pm-neutral)', valor: v }));
};

export function CompositionBar({ itens, legenda = true, altura = 16, unidade = 'R$', rotulo = 'Composição' }: { itens: Fatia[]; legenda?: boolean; altura?: number; unidade?: 'R$' | 'R$/h'; rotulo?: string }) {
  const total = itens.reduce((a, i) => a + toNum(i.valor), 0) || 1;
  const aria = `${rotulo}: ${itens.map((i) => `${i.rotulo} ${pct(toNum(i.valor) / total)}`).join(', ')}`;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex overflow-hidden gap-0.5" style={{ height: altura, borderRadius: altura / 2 }} role="img" aria-label={aria}>
        {itens.map((i) => (
          <span key={i.chave} className="anim-crescer block h-full shadow-[inset_0_0_0_1px_var(--pm-border-strong)]" style={{ width: `${(toNum(i.valor) / total) * 100}%`, background: i.cor }} title={`${i.rotulo}: ${brl(i.valor)}`} />
        ))}
      </div>
      {legenda && (
        <ul className="m-0 p-0 list-none flex flex-col">
          {itens.map((i) => (
            <li key={i.chave} className="grid grid-cols-[12px_minmax(0,1fr)_auto_52px] gap-2.5 items-center py-1 text-[13.5px]">
              <span className="size-3 rounded shadow-[inset_0_0_0_1px_var(--pm-border-strong)]" style={{ background: i.cor }} aria-hidden />
              <span className="text-ink-2 truncate">{i.rotulo}</span>
              <span className="tnum font-medium">
                {brl(i.valor)}
                {unidade === 'R$/h' && <span className="text-ink-2 text-[13px]">/h</span>}
              </span>
              <span className="tnum text-right text-ink-2 text-[13px]">{pct(toNum(i.valor) / total)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
