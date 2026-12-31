import { forwardRef, type ButtonHTMLAttributes, type PointerEvent } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Vidro tingido de laranja, com texto preto: a ação principal. */
  cor?: boolean;
}

/** Botão de vidro líquido do login: transparente no meio, luz na borda e um brilho que segue o ponteiro. */
export const BotaoLiquido = forwardRef<HTMLButtonElement, Props>(function BotaoLiquido({ cor, className = '', onPointerMove, type = 'button', ...rest }, ref) {
  const mover = (e: PointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget, b = el.getBoundingClientRect(), k = el.offsetWidth ? b.width / el.offsetWidth : 1;
    el.style.setProperty('--x', `${(e.clientX - b.left) / k}px`);
    el.style.setProperty('--y', `${(e.clientY - b.top) / k}px`);
    onPointerMove?.(e);
  };
  return <button ref={ref} type={type} className={`liq ${cor ? 'liq-cor' : ''} ${className}`} onPointerMove={mover} {...rest} />;
});
