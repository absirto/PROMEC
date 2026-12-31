import { useCallback, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { AvisoRede } from '../pwa/AvisoRede';
import { BarraInferior } from './BarraInferior';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { TituloProvider } from './titulo';

export function AppShell() {
  const { logado, usuario } = useAuth();
  const [menu, setMenu] = useState(false);
  const fechar = useCallback(() => setMenu(false), []);
  const loc = useLocation();
  if (!logado) return <Navigate to="/login" replace state={{ de: loc.pathname }} />;
  if (usuario?.trocarSenha && loc.pathname !== '/trocar-senha') return <Navigate to="/trocar-senha" replace />;
  return (
    <TituloProvider>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:top-2 focus:left-2 focus:bg-surface-1 focus:px-4 focus:py-2 focus:rounded-control">
        Pular para o conteúdo
      </a>
      <Sidebar aberta={menu} onFechar={fechar} />
      <div className="lg:pl-[264px] min-h-screen flex flex-col">
        <AvisoRede />
        <Topbar />
        <main id="conteudo" className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-12 flex flex-col gap-5">
          <Outlet />
        </main>
      </div>
      <BarraInferior onMais={() => setMenu(true)} menuAberto={menu} />
    </TituloProvider>
  );
}
