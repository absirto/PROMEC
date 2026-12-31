import { Link, useLocation } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { atalhosCelular, itemDaRota } from './menu';

const celula = 'flex-1 min-w-0 min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-control text-[12px] max-[340px]:text-[11px] no-underline';

/** Atalhos do celular e do tablet: até quatro telas e "Mais", que abre o menu completo. */
export function BarraInferior({ onMais, menuAberto }: { onMais: () => void; menuAberto: boolean }) {
  const { pode } = useAuth();
  const { pathname } = useLocation();
  const atual = itemDaRota(pathname);
  return (
    <nav aria-label="Atalhos" className="menu-escuro lg:hidden fixed z-20 inset-x-0 bottom-0 flex gap-0.5 px-1 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] bg-menu border-t border-menu-border">
      {atalhosCelular(pode).map((i) => {
        const ativo = atual === i;
        return (
          <Link key={i.to} to={i.to} aria-current={ativo ? 'page' : undefined} className={`${celula} ${ativo ? 'bg-primary text-primary-on font-bold' : 'text-menu-text'}`}>
            <i.icone className="size-[22px]" strokeWidth={1.75} aria-hidden />
            <span className="max-w-full truncate">{i.curto ?? i.rotulo}</span>
          </Link>
        );
      })}
      <button type="button" onClick={onMais} aria-expanded={menuAberto} aria-controls="menu-principal" className={`${celula} text-menu-text`}>
        <MoreHorizontal className="size-[22px]" strokeWidth={1.75} aria-hidden />
        <span>Mais</span>
      </button>
    </nav>
  );
}
