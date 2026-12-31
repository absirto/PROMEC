import { useSyncExternalStore } from 'react';

/** Evento que o navegador dispara quando o aplicativo pode ser instalado (Chromium). */
interface EventoInstalar extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// O evento chega uma vez, logo depois de a página abrir. Fica guardado aqui até a pessoa pedir para instalar.
let evento: EventoInstalar | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    evento = e as EventoInstalar;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    evento = null;
    avisar();
  });
}

const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
};

/** Diz se dá para instalar o ProMEC neste navegador e abre a pergunta de instalação. */
export function useInstalar() {
  const disponivel = useSyncExternalStore(assinar, () => evento !== null, () => false);
  const instalar = async () => {
    const e = evento;
    if (!e) return;
    await e.prompt();
    await e.userChoice;
    evento = null;
    avisar();
  };
  return { disponivel, instalar };
}
