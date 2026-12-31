import { RotateCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '../components/Button';

/** Registra o service worker e, quando há versão nova do ProMEC, oferece a atualização. */
export function Atualizacao() {
  const {
    needRefresh: [precisa, setPrecisa],
    updateServiceWorker
  } = useRegisterSW();
  if (!precisa) return null;
  return (
    <div role="status" className="glass fixed z-50 left-4 right-4 bottom-[84px] lg:bottom-4 lg:left-auto lg:w-[420px] rounded-card p-4 flex flex-wrap items-center gap-3 anim-subir">
      <span className="flex-1 min-w-[180px] text-[15px]">Há uma versão nova do ProMEC. Atualize para continuar com tudo em dia.</span>
      <Button variante="terciario" onClick={() => setPrecisa(false)}>Depois</Button>
      <Button variante="primario" icone={RotateCw} onClick={() => updateServiceWorker(true)}>Atualizar</Button>
    </div>
  );
}
