import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, type LucideIcon } from 'lucide-react';

export type Variante = 'primario' | 'secundario' | 'terciario' | 'perigo' | 'vidro';
type Tamanho = 'sm' | 'md' | 'lg';

const base =
  'relative inline-flex items-center justify-center gap-2 rounded-button font-bold whitespace-nowrap select-none transition duration-micro ease-promec active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none no-underline';
const contorno = 'bg-surface-1 text-ink-1 border border-ink-1 hover:bg-surface-3';
const variantes: Record<Variante, string> = {
  // Uma ação laranja por tela, sempre com texto preto.
  primario: 'bg-primary-fill text-primary-on hover:brightness-105',
  secundario: contorno,
  terciario: 'bg-transparent text-ink-1 hover:bg-surface-3',
  perigo: 'bg-surface-1 text-bad border border-bad hover:bg-bad-soft',
  // Era o botão de vidro da faixa azul. Fica igual ao secundário até as telas deixarem de usá-lo.
  vidro: contorno
};
const tamanhos: Record<Tamanho, string> = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-12 px-5 text-[15px]',
  lg: 'h-14 px-6 text-[16px]'
};

export const classeBotao = (v: Variante = 'secundario', t: Tamanho = 'md', extra = '') => `${base} ${variantes[v]} ${tamanhos[t]} ${extra}`;

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanho?: Tamanho;
  icone?: LucideIcon;
  carregando?: boolean;
  to?: string;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variante = 'secundario', tamanho = 'md', icone: Icone, carregando, to, className = '', children, type = 'button', disabled, ...rest },
  ref
) {
  const conteudo = (
    <>
      {carregando ? <Loader2 className="size-[18px] animate-spin" aria-hidden /> : Icone && <Icone className="size-[18px]" strokeWidth={1.75} aria-hidden />}
      {children}
    </>
  );
  const cls = classeBotao(variante, tamanho, className);
  if (to) return <Link to={to} className={cls}>{conteudo}</Link>;
  return (
    <button ref={ref} type={type} className={cls} disabled={disabled || carregando} aria-busy={carregando || undefined} {...rest}>
      {conteudo}
    </button>
  );
});

export function IconButton({ icone: Icone, rotulo, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icone: LucideIcon; rotulo: string }) {
  return (
    <button type="button" aria-label={rotulo} title={rotulo} className={`inline-grid place-items-center size-11 rounded-control text-ink-2 hover:bg-surface-3 transition ${className}`} {...rest}>
      <Icone className="size-[18px]" strokeWidth={1.75} aria-hidden />
    </button>
  );
}
