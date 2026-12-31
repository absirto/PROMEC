import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/** Faixa de aviso enquanto o aparelho está sem rede. `fixo` prende no alto das telas sem moldura. */
export function AvisoRede({ fixo }: { fixo?: boolean }) {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const mudar = () => setOnline(navigator.onLine);
    window.addEventListener('online', mudar);
    window.addEventListener('offline', mudar);
    return () => {
      window.removeEventListener('online', mudar);
      window.removeEventListener('offline', mudar);
    };
  }, []);
  if (online) return null;
  return (
    <div role="status" className={`flex items-center justify-center gap-2 px-4 py-2 bg-warn-soft text-warn text-[14px] font-semibold ${fixo ? 'fixed z-[60] top-0 inset-x-0' : ''}`}>
      <WifiOff className="size-[18px] flex-none" aria-hidden />
      <span>Sem conexão. O ProMEC continua aberto, mas os dados só atualizam e salvam quando a rede voltar.</span>
    </div>
  );
}
