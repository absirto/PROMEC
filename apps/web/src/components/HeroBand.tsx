import type { ReactNode } from 'react';
import type { Ilustracao } from './Illustrations';

interface Props {
  titulo: ReactNode;
  sobretitulo?: ReactNode;
  texto?: ReactNode;
  /** Sem efeito: o cabeçalho deixou de ter ilustração. Fica até as telas pararem de passar. */
  ilustracao?: Ilustracao;
  acoes?: ReactNode;
  children?: ReactNode;
  grande?: boolean;
}

/** Cabeçalho de página: data ou caminho, título, frase de resumo e, à direita, as ações. */
export function HeroBand({ titulo, sobretitulo, texto, acoes, children, grande }: Props) {
  return (
    <section className="anim-subir flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex-[1_1_320px] min-w-0 flex flex-col gap-1.5">
          {sobretitulo && <span className="text-[14px] font-medium text-ink-2">{sobretitulo}</span>}
          <h1 className={`m-0 font-display font-bold leading-[1.02] break-words ${grande ? 'text-[clamp(32px,4.2vw,46px)]' : 'text-[clamp(28px,3.4vw,38px)]'}`}>{titulo}</h1>
          {texto && <p className="m-0 max-w-[62ch] text-[16px] text-ink-2">{texto}</p>}
        </div>
        {acoes && <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:[&>*]:flex-1">{acoes}</div>}
      </div>
      {children}
    </section>
  );
}

/** Indicador em cartão. O de destaque é preto com o número em laranja; no celular cada cartão vira uma linha. */
export function HeroKpi({ rotulo, valor, sub, destaque }: { rotulo: string; valor: ReactNode; sub?: ReactNode; destaque?: boolean }) {
  return (
    <div className={`kpi rounded-card border px-5 py-[18px] min-[601px]:flex min-[601px]:flex-col min-[601px]:gap-1 ${destaque ? 'bg-kpi border-kpi text-kpi-text' : 'bg-surface-1 border-border text-ink-1'}`}>
      <span className="text-[14px] font-semibold">{rotulo}</span>
      <span className={`kpi-n font-display tnum font-bold leading-[1.05] whitespace-nowrap text-[clamp(28px,2.6vw,36px)] ${destaque ? 'text-kpi-num' : ''}`}>{valor}</span>
      {sub && <span className={`kpi-s text-[14px] ${destaque ? 'text-kpi-sub' : 'text-ink-2'}`}>{sub}</span>}
    </div>
  );
}
