/**
 * Geometria e ciclo do torno da tela de login. Fica separado do desenho para ser testado sem canvas:
 * o estado da máquina é função pura do tempo.
 */
const GR = Math.PI / 180;
/** Câmera fixa em 3/4: 40° em torno do eixo vertical e 28° de inclinação. */
export const SA = Math.sin(40 * GR), CA = Math.cos(40 * GR), SB = Math.sin(28 * GR), CB = Math.cos(28 * GR);

export type P2 = [number, number];
export type P3 = [number, number, number];

/** Projeta um ponto da máquina na tela. X corre ao longo do barramento, Z vem do fundo para o operador e Y sobe. */
export const P = (X: number, Y: number, Z: number): P2 => [X * CA - Z * SA, (X * SA + Z * CA) * SB - Y * CB];

/** Ângulo em que a silhueta de um cilindro deitado ao longo de X toca a vista. */
export const TS = Math.atan2(-SB, CA * CB);

/** Caixa que contém o desenho inteiro, na unidade da máquina. */
export const LX = -140, LY = -304, LW = 852, LH = 662;

/** Eixo da árvore (altura e profundidade), início e fim do corte e raio da peça: bruta, após o 1º e após o 2º passe. */
export const AY = 250, AZ = 100, X0 = 690, X1 = 360;
export const R = [34, 27, 20] as const;

/** Tempos de um passe, em segundos: cortar, recuar a ferramenta, voltar o carro e encostar de novo. */
export const CORTE = 7, RECUO = 0.4, VOLTA = 1.4, CHEGA = 0.5, PASSE = CORTE + RECUO + VOLTA + CHEGA;

export interface EstadoTorno {
  /** Posição do carro ao longo do barramento. */
  x: number;
  /** Até onde a peça já foi cortada neste passe. */
  xc: number;
  /** Quanto a ferramenta está recuada, de 0 (encostada) a 1. */
  fora: number;
  /** Quanto a peça nova já apareceu, de 0 a 1. */
  nova: number;
  corta: boolean;
  passe: 1 | 2;
}

/** Dois passes de desbaste por peça; no fim do segundo entra uma peça nova. */
export function estadoTorno(t: number): EstadoTorno {
  const ciclo = t % (PASSE * 2), passe = ciclo < PASSE ? 1 : 2, u = ciclo - (passe - 1) * PASSE;
  let x = X0, xc = X1, fora = 0, nova = 0, corta = false;
  if (u < CORTE) {
    x = xc = X0 + (X1 - X0) * (u / CORTE);
    corta = true;
  } else if (u < CORTE + RECUO) {
    x = X1;
    fora = (u - CORTE) / RECUO;
  } else if (u < CORTE + RECUO + VOLTA) {
    let k = (u - CORTE - RECUO) / VOLTA;
    k = k * k * (3 - 2 * k);
    x = X1 + (X0 - X1) * k;
    fora = 1;
    if (passe === 2) nova = k;
  } else {
    x = X0;
    fora = Math.max(0, 1 - (u - CORTE - RECUO - VOLTA) / CHEGA);
    if (passe === 2) nova = 1;
  }
  return { x, xc, fora, nova, corta, passe };
}
