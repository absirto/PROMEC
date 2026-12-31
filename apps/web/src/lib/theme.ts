import { useEffect, useState } from 'react';
import { gravar, ler } from './storage';

export type Tema = 'claro' | 'escuro' | 'alto-contraste';
const CHAVE = 'promec.tema';

const inicial = (): Tema => {
  const t = ler(CHAVE);
  return t === 'escuro' || t === 'alto-contraste' ? t : 'claro';
};

/** Pinta a barra do navegador e do aplicativo instalado com a cor de um token (por padrão, a da barra de cima). */
export function pintarBarraDoNavegador(token = '--pm-surface-1') {
  const cor = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  if (cor) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', cor);
}

export function aplicarTemaInicial() {
  document.documentElement.dataset.theme = inicial();
}

export function useTema() {
  const [tema, setTema] = useState<Tema>(inicial);
  useEffect(() => {
    document.documentElement.dataset.theme = tema;
    gravar(CHAVE, tema);
    pintarBarraDoNavegador();
  }, [tema]);
  return [tema, setTema] as const;
}
