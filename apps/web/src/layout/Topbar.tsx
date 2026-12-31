import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Contrast, Download, KeyRound, Layers, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useTema, type Tema } from '../lib/theme';
import { useInstalar } from '../pwa/instalar';
import { api } from '../lib/api';
import type { TabelaResumo } from '../lib/types';
import { iniciais } from '../lib/format';
import { LogoProMEC } from '../components/Illustrations';
import { useTituloAtual } from './titulo';
import { Notificacoes } from './Notificacoes';

const PAPEIS: Record<string, string> = { ADMIN: 'Administração', GESTOR: 'Gestão', ORCAMENTISTA: 'Orçamentos', OPERADOR: 'Operação' };

const TEMAS: { v: Tema; l: string; I: typeof Sun }[] = [
  { v: 'claro', l: 'Tema claro', I: Sun },
  { v: 'escuro', l: 'Tema escuro', I: Moon },
  { v: 'alto-contraste', l: 'Alto contraste', I: Contrast }
];

interface PropsTema { tema: Tema; setTema: (t: Tema) => void }

function SeletorTema({ tema, setTema, className = '' }: PropsTema & { className?: string }) {
  return (
    <div role="radiogroup" aria-label="Tema" className={`p-1 rounded-control bg-surface-3 gap-0.5 ${className}`}>
      {TEMAS.map(({ v, l, I }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={tema === v}
          aria-label={l}
          title={l}
          onClick={() => setTema(v)}
          className={`size-11 grid place-items-center rounded-[9px] transition-colors duration-micro ${tema === v ? 'bg-ink-1 text-surface-1' : 'text-ink-2 hover:text-ink-1'}`}
        >
          <I className="size-[18px]" aria-hidden />
        </button>
      ))}
    </div>
  );
}

function MenuUsuario({ tema, setTema }: PropsTema) {
  const { usuario, sair } = useAuth();
  const { disponivel, instalar } = useInstalar();
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false);
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberto]);
  const item = 'w-full flex items-center gap-2 min-h-11 px-3 rounded-control hover:bg-surface-3 text-[15px] text-ink-1 no-underline';
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setAberto(!aberto)}
        aria-expanded={aberto}
        aria-controls="menu-usuario"
        className="size-11 rounded-full grid place-items-center text-[14px] font-bold bg-ink-1 text-surface-1"
      >
        <span aria-hidden>{iniciais(usuario?.nome)}</span>
        <span className="sr-only">Menu de {usuario?.nome ?? 'usuário'}</span>
      </button>
      {aberto && (
        <div id="menu-usuario" className="glass absolute right-0 top-[52px] w-72 max-w-[calc(100vw-24px)] rounded-card p-2 anim-subir z-50">
          <div className="px-3 py-2 flex flex-col">
            <span className="font-semibold">{usuario?.nome}</span>
            <span className="text-caption text-ink-2 truncate">{usuario?.email}</span>
            <span className="text-caption text-ink-2 mt-1">
              {usuario?.empresa?.nome ? `${usuario.empresa.nome} · ` : ''}
              {usuario?.perfil?.nome ?? PAPEIS[usuario?.papel ?? ''] ?? usuario?.papel}
            </span>
          </div>
          <div className="md:hidden px-3 pb-2 flex items-center justify-between gap-3">
            <span className="text-[14px] text-ink-2">Tema</span>
            <SeletorTema tema={tema} setTema={setTema} className="flex" />
          </div>
          <Link to="/trocar-senha" onClick={() => setAberto(false)} className={item}>
            <KeyRound className="size-[18px]" aria-hidden /> Trocar senha
          </Link>
          {disponivel && (
            <button type="button" onClick={() => { setAberto(false); void instalar(); }} className={item}>
              <Download className="size-[18px]" aria-hidden /> Instalar aplicativo
            </button>
          )}
          <button type="button" onClick={() => sair()} className={item}>
            <LogOut className="size-[18px]" aria-hidden /> Sair
          </button>
        </div>
      )}
    </div>
  );
}

export function Topbar() {
  const titulo = useTituloAtual();
  const [tema, setTema] = useTema();
  const verTabela = useAuth().pode('custos.visualizar');
  const vigente = useQuery({ queryKey: ['tabelas-custos', 'vigente'], queryFn: () => api<TabelaResumo>('/tabelas-custos/vigente'), retry: false, staleTime: 60_000, enabled: verTabela });
  return (
    <header className="sticky top-0 z-20 min-h-[68px] px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 sm:gap-3 bg-surface-1 border-b border-border">
      <Link to="/" aria-label="ProMEC: ir para o painel" className="lg:hidden flex-none size-11 grid place-items-center">
        <LogoProMEC className="size-9" />
      </Link>
      <span className="flex-1 min-w-0 truncate font-display text-[22px] sm:text-[24px] font-bold">{titulo}</span>
      {vigente.data && (
        <Link to={`/tabelas-custos/${vigente.data.id}`} className="hidden sm:inline-flex items-center gap-1.5 min-h-11 px-3 rounded-control bg-ok-soft text-ok text-[14px] font-semibold no-underline whitespace-nowrap">
          <Layers className="size-4" aria-hidden />
          Custos {vigente.data.competencia} · v{vigente.data.versao}
          {vigente.data.desatualizada && (
            <>
              <span className="size-2 rounded-full bg-signal" aria-hidden />
              <span className="sr-only">, desatualizada</span>
            </>
          )}
        </Link>
      )}
      <SeletorTema tema={tema} setTema={setTema} className="hidden md:flex" />
      <Notificacoes />
      <MenuUsuario tema={tema} setTema={setTema} />
    </header>
  );
}
