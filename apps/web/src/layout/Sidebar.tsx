import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, X } from 'lucide-react';
import { LogoProMEC } from '../components/Illustrations';
import { useAuth } from '../lib/auth';
import { alternar, gravarAbertos, grupoDaRota, gruposVisiveis, itemDaRota, lerAbertos, type ItemMenu } from './menu';

const linha = 'flex items-center gap-3 min-h-11 px-3 rounded-control text-[15px] no-underline transition-colors duration-micro';
const rotuloGrupo = 'm-0 px-3 pt-3 pb-1 font-sans text-[13px] font-semibold text-menu-label';

function Item({ i, ativo, onNavegar }: { i: ItemMenu; ativo: boolean; onNavegar: () => void }) {
  return (
    <li>
      <Link to={i.to} onClick={onNavegar} aria-current={ativo ? 'page' : undefined} className={`${linha} ${ativo ? 'bg-primary text-primary-on font-semibold' : 'text-menu-text hover:bg-white/10'}`}>
        <i.icone className="size-5 flex-none" strokeWidth={1.75} aria-hidden />
        <span className="flex-1 min-w-0 truncate">{i.rotulo}</span>
      </Link>
    </li>
  );
}

/** Menu preto: fixo a partir de 1024 px e gaveta abaixo disso (quem abre é o "Mais" da barra inferior). */
export function Sidebar({ aberta, onFechar }: { aberta: boolean; onFechar: () => void }) {
  const { pode } = useAuth();
  const { pathname } = useLocation();
  const grupos = useMemo(() => gruposVisiveis(pode), [pode]);
  const atual = itemDaRota(pathname);
  const grupoAtual = grupoDaRota(pathname);
  const [abertos, setAbertos] = useState(lerAbertos);

  // O grupo da tela aberta abre sozinho. Só o que a pessoa abre ou fecha fica guardado.
  useEffect(() => {
    if (grupoAtual) setAbertos((a) => (a.includes(grupoAtual) ? a : [...a, grupoAtual]));
  }, [grupoAtual]);

  useEffect(() => {
    if (!aberta) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onFechar();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [aberta, onFechar]);

  const trocar = (id: string) => {
    const novo = alternar(abertos, id);
    setAbertos(novo);
    gravarAbertos(novo);
  };
  const fixos = grupos.filter((g) => g.fixo);
  const mais = grupos.filter((g) => !g.fixo);

  return (
    <>
      {aberta && <div className="lg:hidden fixed inset-0 z-30 bg-black/60" onClick={onFechar} aria-hidden />}
      <nav
        id="menu-principal"
        aria-label="Navegação principal"
        className={`menu-escuro fixed z-40 inset-y-0 left-0 w-[264px] max-w-[86vw] flex flex-col bg-menu text-menu-text border-r border-menu-border transition-transform duration-panel ease-promec ${aberta ? 'translate-x-0' : '-translate-x-full invisible'} lg:translate-x-0 lg:visible`}
      >
        <div className="flex items-center gap-3 px-5 pt-5 pb-3">
          <LogoProMEC />
          <span className="font-display text-[26px] font-bold text-white">ProMEC</span>
          <button type="button" onClick={onFechar} aria-label="Fechar menu" className="lg:hidden ml-auto size-11 grid place-items-center rounded-control hover:bg-white/10">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-5 flex flex-col gap-0.5 [scrollbar-width:thin]">
          {fixos.map((g) => (
            <section key={g.id} aria-labelledby={`menu-t-${g.id}`} className="flex flex-col gap-0.5">
              <h2 id={`menu-t-${g.id}`} className={rotuloGrupo}>{g.titulo}</h2>
              <ul className="list-none m-0 p-0 flex flex-col gap-0.5">
                {g.itens.map((i) => <Item key={i.to} i={i} ativo={atual === i} onNavegar={onFechar} />)}
              </ul>
            </section>
          ))}
          {mais.length > 0 && <h2 className={rotuloGrupo}>Mais áreas</h2>}
          {mais.map((g) => {
            const aberto = abertos.includes(g.id);
            return (
              <section key={g.id} className="flex flex-col gap-0.5">
                <h3 className="m-0 font-sans font-normal">
                  <button type="button" onClick={() => trocar(g.id)} aria-expanded={aberto} aria-controls={`menu-g-${g.id}`} className={`${linha} w-full text-left text-menu-text hover:bg-white/10`}>
                    <g.icone className="size-5 flex-none" strokeWidth={1.75} aria-hidden />
                    <span className="flex-1 min-w-0 truncate">{g.titulo}</span>
                    <ChevronDown className={`size-4 flex-none text-menu-label transition-transform duration-micro ${aberto ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                </h3>
                {aberto && (
                  <ul id={`menu-g-${g.id}`} className="list-none m-0 p-0 pl-4 flex flex-col gap-0.5">
                    {g.itens.map((i) => <Item key={i.to} i={i} ativo={atual === i} onNavegar={onFechar} />)}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </nav>
    </>
  );
}
