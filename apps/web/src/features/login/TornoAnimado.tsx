import { useEffect, useRef, type RefObject } from 'react';
import { ligarTorno } from './desenho';

/**
 * O torno funcionando no fundo do login. Ocupa a tela inteira, mas desenha a máquina
 * encaixada na área do `palco`, para o resto do leiaute decidir onde ela fica.
 * Carregado à parte (React.lazy), para não pesar nas outras telas.
 */
export default function TornoAnimado({ palco }: { palco: RefObject<HTMLElement> }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!tela.current || !palco.current) return;
    return ligarTorno(tela.current, palco.current);
  }, [palco]);
  return <canvas ref={tela} aria-hidden className="lg-tela lg-in-luz" />;
}
