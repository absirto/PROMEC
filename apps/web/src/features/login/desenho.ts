import { AY, AZ, CA, CB, LH, LW, LX, LY, P, R, SA, SB, TS, X1, estadoTorno, type EstadoTorno, type P2, type P3 } from './ciclo';

/**
 * O torno da tela de login, desenhado num canvas: máquina em 3D simples vista em 3/4,
 * peça sendo desbastada, luz laranja no ponto de corte e fagulhas.
 * É o único lugar da interface, com as ilustrações, que escreve cor direto no código:
 * a cena é sempre escura e não muda com o tema.
 */

type Tinta = string | CanvasGradient;
type Quadro = [P3, P3, P3, P3];
interface Material { c: P3; a: string }
interface Lugar { s: number; x: number; y: number }
interface Fagulha { x: number; y: number; vx: number; vy: number; t: number; fim: number; g: number; clara: boolean }

export interface OpcoesTorno {
  /** Cor da luz do corte e dos detalhes, em hexadecimal de seis dígitos. */
  cor?: string;
  fagulhas?: boolean;
}

const VOLTA_INTEIRA = Math.PI * 2;

/** Liga o desenho no canvas, encaixado na área do `palco`. Devolve a função que desliga tudo. */
export function ligarTorno(c: HTMLCanvasElement, palco: HTMLElement, { cor: corHex = '#FF6A00', fagulhas = true }: OpcoesTorno = {}): () => void {
  const g = c.getContext('2d');
  if (!g) return () => {};
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const raiz = c.parentElement;
  const m6 = /^#?([0-9a-f]{6})$/i.exec(corHex);
  const n6 = parseInt(m6 ? m6[1]! : 'FF6A00', 16);
  const cor = [(n6 >> 16) & 255, (n6 >> 8) & 255, n6 & 255].join(',');
  const t0 = performance.now();
  let ps: Fagulha[] = [];
  let w = 1, h = 1, dpr = 1, quadro = 0, antes = 0, calor = 0, resto = 0;

  const medir = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, c.clientWidth);
    h = Math.max(1, c.clientHeight);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  };
  /** Onde a máquina cabe: a escala e a origem que centralizam a caixa do desenho dentro do palco. */
  const lugar = (): Lugar | null => {
    if (!palco.offsetWidth || !palco.offsetHeight) return null;
    let x = 0, y = 0, n: HTMLElement | null = palco;
    while (n && n !== raiz) {
      x += n.offsetLeft;
      y += n.offsetTop;
      n = n.offsetParent as HTMLElement | null;
    }
    const s = Math.min(palco.offsetWidth / LW, palco.offsetHeight / LH);
    return { s, x: x + (palco.offsetWidth - LW * s) / 2 - LX * s, y: y + (palco.offsetHeight - LH * s) / 2 - LY * s };
  };
  const ponta = (e: EstadoTorno, o: Lugar): P2 => {
    const p = P(e.x, AY + 2, AZ + R[e.passe] + 14 * e.fora);
    return [o.x + p[0] * o.s, o.y + p[1] * o.s];
  };

  const torno = (t: number, e: EstadoTorno, o: Lugar, brasa: number) => {
    const s = o.s, lw = Math.max(1, 0.9 / s), th = t * 7;
    const acento = `rgb(${cor})`;
    // A luz do corte: um ponto laranja na ponta da ferramenta, que banha as faces viradas para ele.
    const L: P3 = [e.x, AY + 2, AZ + R[e.passe] + 14 * e.fora];
    // Materiais: pintura cinza-clara, base grafite, ferro usinado dos carros e aço oxidado do castelo.
    const CLARO: Material = { c: [160, 164, 170], a: 'rgba(0,0,0,.34)' }, GRAFITE: Material = { c: [70, 74, 79], a: 'rgba(0,0,0,.42)' };
    const MEDIO: Material = { c: [112, 116, 122], a: 'rgba(0,0,0,.38)' }, USINADO: Material = { c: [184, 189, 195], a: 'rgba(0,0,0,.36)' };
    const OXIDADO: Material = { c: [40, 42, 45], a: 'rgba(255,255,255,.14)' };
    const FERRO = ['#484c50', '#9aa0a6', '#585c61', '#1a1c1e'], ACO = ['#5a5e63', '#eef0f2', '#90959b', '#2a2c2f'];
    const USINADA = ['#6a6e73', '#ffffff', '#c4c8cc', '#5a5e63', '#1e2022'], BRUTA = ['#3c3f43', '#9a9fa5', '#62666b', '#17181a'];
    const CROMO = '#d4d8dc', SOMBRA = 'rgba(0,0,0,.45)';
    g.save();
    g.translate(o.x, o.y);
    g.scale(s, s);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.lineWidth = lw;

    const caminho = (pts: P3[], fechar: boolean) => {
      g.beginPath();
      pts.forEach((q, i) => {
        const p = P(q[0], q[1], q[2]);
        if (i) g.lineTo(p[0], p[1]);
        else g.moveTo(p[0], p[1]);
      });
      if (fechar) g.closePath();
    };
    const face = (pts: P3[], fundo: Tinta | null, traco: Tinta | null) => {
      caminho(pts, true);
      if (fundo) {
        g.fillStyle = fundo;
        g.fill();
      }
      if (traco) {
        g.strokeStyle = traco;
        g.stroke();
      }
    };
    const risco = (pts: P3[], traco: Tinta) => {
      caminho(pts, false);
      g.strokeStyle = traco;
      g.stroke();
    };
    const tom = (c3: P3, k: number) => `rgb(${Math.round(c3[0] * k)},${Math.round(c3[1] * k)},${Math.round(c3[2] * k)})`;
    const degrade = (a: P3, b: P3, c0: string, c1: string) => {
      const p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]), gr = g.createLinearGradient(p[0], p[1], q[0], q[1]);
      gr.addColorStop(0, c0);
      gr.addColorStop(1, c1);
      return gr;
    };
    // Luz do corte sobre uma face: mais forte no pé da perpendicular e mais fraca quanto mais longe o plano.
    const banho = (pts: P3[], eixo: 0 | 1 | 2, plano: number) => {
      const alt = L[eixo] - plano;
      if (alt <= 2 || brasa < 0.03) return;
      const pe: P3 = [L[0], L[1], L[2]];
      pe[eixo] = plano;
      const c0 = P(pe[0], pe[1], pe[2]), raio = 2.1 * alt + 40, f = Math.min(1, 5200 / (alt * alt + 900)) * brasa;
      const gr = g.createRadialGradient(c0[0], c0[1], 0, c0[0], c0[1], raio);
      gr.addColorStop(0, `rgba(${cor},${0.62 * f})`);
      gr.addColorStop(0.5, `rgba(${cor},${0.22 * f})`);
      gr.addColorStop(1, `rgba(${cor},0)`);
      caminho(pts, true);
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = gr;
      g.fill();
      g.globalCompositeOperation = 'source-over';
    };
    // De onde a câmera olha só aparecem o topo, a frente e o lado direito de cada bloco.
    const bloco = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: Material) => {
      let pts: Quadro = [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      face(pts, degrade(pts[0], pts[2], tom(m.c, 1), tom(m.c, 0.84)), m.a);
      banho(pts, 1, y1);
      pts = [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
      face(pts, degrade(pts[3], pts[0], tom(m.c, 0.66), tom(m.c, 0.42)), m.a);
      banho(pts, 2, z1);
      pts = [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]];
      face(pts, degrade(pts[3], pts[0], tom(m.c, 0.42), tom(m.c, 0.26)), m.a);
      banho(pts, 0, x1);
      risco([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], 'rgba(255,255,255,.3)');
    };
    const retZ = (x0: number, x1: number, y0: number, y1: number, z: number): Quadro => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
    const arcoX = (X: number, yc: number, zc: number, r: number, a0: number, a1: number) => {
      const pts: P3[] = [];
      for (let i = 0; i <= 28; i++) {
        const a = a0 + ((a1 - a0) * i) / 28;
        pts.push([X, yc + r * Math.cos(a), zc + r * Math.sin(a)]);
      }
      return pts;
    };
    const arcoZ = (xc: number, yc: number, Z: number, r: number) => {
      const pts: P3[] = [];
      for (let i = 0; i < 24; i++) {
        const a = (VOLTA_INTEIRA * i) / 24;
        pts.push([xc + r * Math.cos(a), yc + r * Math.sin(a), Z]);
      }
      return pts;
    };
    // Cilindro deitado ao longo de X: lateral com brilho de metal e a tampa do lado da câmera.
    const cilindro = (xa: number, xb: number, yc: number, zc: number, r: number, tons: string[], tampa: string) => {
      const m = P((xa + xb) / 2, yc, zc), b = P(0, r * Math.cos(TS), r * Math.sin(TS));
      const dn = Math.hypot(CA, SA * SB), nx = (-SA * SB) / dn, ny = CA / dn, hh = b[0] * nx + b[1] * ny;
      const gr = g.createLinearGradient(m[0] + nx * hh, m[1] + ny * hh, m[0] - nx * hh, m[1] - ny * hh);
      tons.forEach((cc, i) => gr.addColorStop(i / (tons.length - 1), cc));
      caminho([...arcoX(xa, yc, zc, r, TS, TS + Math.PI), ...arcoX(xb, yc, zc, r, TS + Math.PI, TS + VOLTA_INTEIRA)], true);
      g.fillStyle = gr;
      g.fill();
      g.strokeStyle = SOMBRA;
      g.stroke();
      face(arcoX(xb, yc, zc, r, 0, VOLTA_INTEIRA), tampa, SOMBRA);
    };
    const geratriz = (xa: number, xb: number, r: number, a: number): P3[] => [[xa, AY + r * Math.cos(a), AZ + r * Math.sin(a)], [xb, AY + r * Math.cos(a), AZ + r * Math.sin(a)]];
    const aVista = (a: number) => Math.cos(a) * SB + Math.sin(a) * CA * CB;
    const botao = (x: number, y: number, z: number, r: number) => face(arcoZ(x, y, z, r), acento, SOMBRA);

    // sombra da máquina no piso
    g.save();
    g.shadowColor = 'rgba(0,0,0,.95)';
    g.shadowBlur = 34 * s * dpr;
    face([[6, 0, -4], [926, 0, -4], [926, 0, 214], [6, 0, 214]], 'rgba(0,0,0,.8)', null);
    g.restore();

    // pés, base e cabeçote fixo
    bloco(20, 230, 0, 92, 10, 190, GRAFITE);
    face(retZ(38, 212, 14, 78, 190), tom(GRAFITE.c, 0.34), 'rgba(255,255,255,.1)');
    face(retZ(194, 202, 36, 58, 190), CROMO, null);
    bloco(230, 730, 0, 92, 44, 156, GRAFITE);
    bloco(730, 900, 0, 92, 10, 190, GRAFITE);
    face(retZ(746, 884, 14, 78, 190), tom(GRAFITE.c, 0.34), 'rgba(255,255,255,.1)');
    face(retZ(754, 762, 36, 58, 190), CROMO, null);
    bloco(20, 230, 92, 330, 12, 188, CLARO);
    const ZF = 188;
    face(retZ(40, 124, 286, 314, ZF), '#0f1011', 'rgba(255,255,255,.3)');
    face(retZ(40, 124, 286, 291, ZF), acento, null);
    risco([[50, 305, ZF], [110, 305, ZF]], 'rgba(255,255,255,.85)');
    risco([[50, 298, ZF], [90, 298, ZF]], 'rgba(255,255,255,.5)');
    face(arcoZ(150, 300, ZF, 8), '#141516', 'rgba(255,255,255,.4)');
    face(arcoZ(174, 300, ZF, 8), '#e9ecef', SOMBRA);
    face(arcoZ(202, 300, ZF, 12), '#141516', null);
    botao(202, 300, ZF, 9);
    for (const [x, y, a] of [[78, 236, 0.75], [150, 236, 2.25]] as P3[]) {
      const x2 = x + Math.cos(a) * 32, y2 = y + Math.sin(a) * 32;
      face(arcoZ(x, y, ZF, 15), '#17181a', 'rgba(255,255,255,.3)');
      g.lineWidth = 6;
      risco([[x, y, ZF], [x2, y2, ZF]], CROMO);
      g.lineWidth = lw;
      botao(x2, y2, ZF, 7);
    }
    face(retZ(38, 212, 110, 182, ZF), tom(CLARO.c, 0.4), SOMBRA);
    for (const [x, a] of [[72, 0.6], [125, 2.3], [178, 4]] as P2[]) {
      face(arcoZ(x, 146, ZF, 17), '#131415', 'rgba(255,255,255,.45)');
      g.lineWidth = 2.5;
      risco([[x, 146, ZF], [x + Math.cos(a) * 12, 146 + Math.sin(a) * 12, ZF]], '#f2f4f6');
      g.lineWidth = lw;
    }

    // barramento com as guias retificadas, fuso e vara
    bloco(230, 905, 92, 150, 30, 170, MEDIO);
    for (const [za, zb] of [[36, 58], [142, 164]] as P2[]) {
      const guia: Quadro = [[232, 150, za], [903, 150, za], [903, 150, zb], [232, 150, zb]];
      face(guia, degrade(guia[0], guia[3], '#c2c7cc', '#878c92'), SOMBRA);
      banho(guia, 1, 150);
    }
    face(retZ(232, 903, 112, 126, 170), 'rgba(0,0,0,.32)', null);
    cilindro(230, 870, 136, 177, 4.5, ACO, '#8d9298');
    g.beginPath();
    for (let x = 232 + ((t * 34) % 8); x < 866; x += 8) {
      const p1 = P(x, 140.5, 177), p2 = P(x + 3, 131.5, 177);
      g.moveTo(p1[0], p1[1]);
      g.lineTo(p2[0], p2[1]);
    }
    g.strokeStyle = SOMBRA;
    g.stroke();
    cilindro(230, 870, 108, 177, 3, ACO, '#8d9298');
    bloco(868, 890, 98, 146, 168, 186, CLARO);

    // carro: avental com volante, sela e carro transversal
    const cx = e.x, dz = 14 * e.fora, rc = R[e.passe], giro = cx / 24, vx = cx - 52, vy = 112, vz = 197;
    bloco(cx - 100, cx + 40, 78, 150, 178, 196, CLARO);
    g.lineWidth = 6;
    face(arcoZ(vx, vy, vz, 24), null, CROMO);
    g.lineWidth = 1;
    face(arcoZ(vx, vy, vz, 27.5), null, SOMBRA);
    g.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      const a = giro + k * 2.0944;
      risco([[vx, vy, vz], [vx + Math.cos(a) * 21, vy + Math.sin(a) * 21, vz]], '#aab0b6');
    }
    g.lineWidth = lw;
    face(arcoZ(vx, vy, vz, 6), '#2a2c2f', 'rgba(255,255,255,.4)');
    botao(vx + Math.cos(giro) * 24, vy + Math.sin(giro) * 24, vz, 6);
    face(arcoZ(cx + 14, 128, 197, 9), '#17181a', 'rgba(255,255,255,.3)');
    g.lineWidth = 5;
    risco([[cx + 14, 128, 197], [cx + 26, 96, 197]], CROMO);
    g.lineWidth = lw;
    botao(cx + 26, 96, 197, 6);
    bloco(cx - 110, cx + 50, 150, 170, 22, 178, CLARO);
    bloco(cx - 34, cx + 34, 170, 186, 18 + dz, 196 + dz, USINADO);
    face(arcoZ(cx, 178, 197 + dz, 7), '#17181a', CROMO);
    face(arcoZ(cx + 4, 181, 197 + dz, 2.6), acento, null);

    // árvore e placa girando
    cilindro(230, 244, AY, AZ, 30, FERRO, '#2a2c2f');
    cilindro(244, 300, AY, AZ, 58, FERRO, '#7f858b');
    for (let k = 0; k < 6; k++) {
      const a = th + k * 1.0472, v = aVista(a);
      if (v > 0) risco(geratriz(247, 297, 58, a), `rgba(255,255,255,${0.08 + 0.34 * v})`);
    }
    banho(arcoX(300, AY, AZ, 58, 0, VOLTA_INTEIRA), 0, 300);
    face(arcoX(300, AY, AZ, 47, 0, VOLTA_INTEIRA), null, 'rgba(0,0,0,.4)');
    face(arcoX(300, AY, AZ, 26, 0, VOLTA_INTEIRA), '#3a3d41', 'rgba(0,0,0,.4)');
    for (let k = 0; k < 3; k++) {
      const a = th + k * 2.0944, cy = Math.cos(a), cz = Math.sin(a);
      const pt = (r: number, l: number): P3 => [300, AY + r * cy - l * cz, AZ + r * cz + l * cy];
      face([pt(20, -9), pt(54, -9), pt(54, 9), pt(20, 9)], '#c0c5ca', 'rgba(0,0,0,.55)');
      risco([pt(37, -9), pt(37, 9)], 'rgba(0,0,0,.4)');
    }

    // carro superior, por baixo da peça
    bloco(cx - 24, cx + 36, 186, 202, 128 + dz, 186 + dz, USINADO);

    // peça girando: bruta à esquerda da ferramenta, usinada à direita
    const barra = (xa: number, xb: number, r: number, usinada: boolean) => {
      if (xb - xa < 0.5) return;
      cilindro(xa, xb, AY, AZ, r, usinada ? USINADA : BRUTA, usinada ? '#a8adb3' : '#5c6065');
      g.lineWidth = 1.4;
      for (let k = 0; k < 4; k++) {
        const a = th + k * 1.5708 + (usinada ? 0.5 : 0), v = aVista(a);
        if (v > 0) risco(geratriz(xa, xb, r, a), `${usinada ? 'rgba(255,255,255,' : 'rgba(0,0,0,'}${0.5 * v})`);
      }
      if (usinada) {
        g.lineWidth = 1;
        for (let x = Math.ceil(xa / 12) * 12; x < xb; x += 12) risco(arcoX(x, AY, AZ, r, TS, TS + Math.PI), 'rgba(0,0,0,.1)');
      }
      g.lineWidth = lw;
    };
    if (e.passe === 1) {
      barra(300, e.xc, R[0], false);
      barra(e.xc, 700, R[1], true);
    } else {
      barra(300, X1, R[0], false);
      barra(X1, e.xc, R[1], true);
      barra(e.xc, 700, R[2], true);
    }
    if (e.nova > 0) {
      g.globalAlpha = e.nova;
      barra(300, 700, R[0], false);
      g.globalAlpha = 1;
    }

    // contraponto: ponta, mangote, base, corpo e volante
    caminho([[700, AY, AZ], ...arcoX(724, AY, AZ, 11, TS, TS + Math.PI)], true);
    g.fillStyle = '#9aa0a6';
    g.fill();
    g.strokeStyle = SOMBRA;
    g.stroke();
    cilindro(724, 764, AY, AZ, 13, ACO, '#55595e');
    bloco(742, 880, 150, 164, 36, 164, GRAFITE);
    bloco(760, 862, 164, 292, 58, 142, CLARO);
    g.lineWidth = 5;
    risco([[800, 292, 100], [818, 318, 100]], CROMO);
    g.lineWidth = lw;
    botao(818, 318, 100, 7);
    cilindro(862, 880, AY, AZ, 6, ACO, '#55595e');
    cilindro(880, 890, AY, AZ, 38, FERRO, '#8d9298');
    face(arcoX(890, AY, AZ, 30, 0, VOLTA_INTEIRA), '#1b1c1e', null);
    g.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      const a = 0.9 + k * 2.0944;
      risco([[890, AY, AZ], [890, AY + 30 * Math.cos(a), AZ + 30 * Math.sin(a)]], '#8d9298');
    }
    g.lineWidth = lw;
    face(arcoX(890, AY, AZ, 9, 0, VOLTA_INTEIRA), CROMO, SOMBRA);
    cilindro(890, 908, AY + 30 * Math.cos(0.9), AZ + 30 * Math.sin(0.9), 4.5, [acento, acento], acento);

    // castelo, ferramenta e pastilha
    const zp = AZ + rc + dz;
    bloco(cx - 2, cx + 30, 202, 240, 140 + dz, 176 + dz, OXIDADO);
    bloco(cx, cx + 12, 240, 252, zp + 4, 180 + dz, { c: [128, 132, 138], a: SOMBRA });
    g.lineWidth = Math.max(1.2, 0.8 / s);
    face([[cx, 252.5, zp], [cx + 12, 252.5, zp + 5], [cx + 12, 252.5, zp + 16], [cx, 252.5, zp + 13]], acento, 'rgba(255,255,255,.9)');
    g.restore();
  };

  /** Avança as fagulhas um passo: nascem na ponta da ferramenta enquanto ela corta e caem até o piso. */
  const passo = (e: EstadoTorno, o: Lugar, k: number) => {
    const f = 0.3 + 0.86 * o.s, piso = o.y + (LY + LH) * o.s;
    if (e.corta && fagulhas) {
      const de = ponta(e, o);
      resto += 3 * k;
      while (resto >= 1 && ps.length < 160) {
        resto -= 1;
        const a = Math.random() < 0.78 ? -(0.06 + Math.random() * 0.36) * Math.PI : (0.02 + Math.random() * 0.16) * Math.PI;
        const v = (5 + Math.random() * 9) * f;
        ps.push({ x: de[0], y: de[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, fim: 40 + Math.random() * 70, g: 0.17 * f, clara: Math.random() > 0.7 });
      }
      if (resto > 4) resto = 0;
    }
    ps = ps.filter((p) => p.t < p.fim && p.y < piso);
    for (const p of ps) {
      p.x += p.vx * k;
      p.y += p.vy * k;
      p.vy += p.g * k;
      p.vx *= 0.992;
      p.t += k;
    }
  };

  const pintar = (t: number, e: EstadoTorno, o: Lugar | null) => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, w, h);
    if (!o) return;
    const de = ponta(e, o), px = de[0], py = de[1], raio = 560 * o.s;
    const brasa = calor * (0.88 + 0.12 * Math.sin(t * 37) * Math.sin(t * 13.7));
    const cl = g.createRadialGradient(px, py, 0, px, py, raio);
    cl.addColorStop(0, `rgba(${cor},${0.2 + 0.4 * brasa})`);
    cl.addColorStop(0.45, `rgba(${cor},${0.07 + 0.11 * brasa})`);
    cl.addColorStop(1, `rgba(${cor},0)`);
    g.fillStyle = cl;
    g.fillRect(px - raio, py - raio, raio * 2, raio * 2);
    // poça de luz no piso, embaixo do corte
    const ch = P(e.x, 0, 150), poca = 380 * o.s;
    g.save();
    g.translate(o.x + ch[0] * o.s, o.y + ch[1] * o.s);
    g.scale(1, SB);
    const pl = g.createRadialGradient(0, 0, 0, 0, 0, poca);
    pl.addColorStop(0, `rgba(${cor},${0.14 + 0.3 * brasa})`);
    pl.addColorStop(1, `rgba(${cor},0)`);
    g.fillStyle = pl;
    g.fillRect(-poca, -poca, poca * 2, poca * 2);
    g.restore();
    torno(t, e, o, brasa);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalCompositeOperation = 'lighter';
    if (brasa > 0.02) {
      const r2 = 46 * o.s + 6, q = g.createRadialGradient(px, py, 0, px, py, r2);
      q.addColorStop(0, `rgba(255,244,224,${0.95 * brasa})`);
      q.addColorStop(0.3, `rgba(255,150,50,${0.55 * brasa})`);
      q.addColorStop(1, 'rgba(255,106,0,0)');
      g.fillStyle = q;
      g.fillRect(px - r2, py - r2, r2 * 2, r2 * 2);
    }
    const fino = Math.min(1, 0.5 + 0.62 * o.s);
    g.lineCap = 'round';
    for (const p of ps) {
      const k = Math.max(0, 1 - p.t / p.fim);
      g.strokeStyle = p.clara ? `rgba(255,238,214,${k})` : `rgba(255,${Math.round(84 + 80 * k)},0,${k})`;
      g.lineWidth = (1 + 1.8 * k) * fino;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4);
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  };

  const rodar = (agora: number) => {
    const o = lugar(), t = (agora - t0) / 1000, k = Math.min(Math.max((agora - antes) / 16.67, 0.2), 3);
    antes = agora;
    const e = estadoTorno(Math.max(0, t));
    calor += ((e.corta ? 1 : 0) - calor) * Math.min(1, 0.14 * k);
    if (o) passo(e, o, k);
    else ps = [];
    pintar(t, e, o);
    quadro = requestAnimationFrame(rodar);
  };
  /** Quadro parado, no meio de um corte, para quem pede menos movimento. */
  const parado = () => {
    const o = lugar(), e = estadoTorno(3.2);
    calor = 1;
    ps = [];
    if (o) for (let i = 0; i < 70; i++) passo(e, o, 1);
    pintar(3.2, e, o);
  };
  const ligar = () => {
    cancelAnimationFrame(quadro);
    medir();
    if (calmo.matches) {
      parado();
      return;
    }
    if (document.hidden) return;
    antes = performance.now();
    quadro = requestAnimationFrame(rodar);
  };
  // Com a aba oculta o desenho para; ao voltar, retoma do ponto em que o relógio está.
  const aoMudarAba = () => {
    if (document.hidden) cancelAnimationFrame(quadro);
    else ligar();
  };
  const obs = new ResizeObserver(ligar);
  obs.observe(c);
  obs.observe(palco);
  calmo.addEventListener('change', ligar);
  document.addEventListener('visibilitychange', aoMudarAba);
  ligar();
  return () => {
    cancelAnimationFrame(quadro);
    obs.disconnect();
    calmo.removeEventListener('change', ligar);
    document.removeEventListener('visibilitychange', aoMudarAba);
  };
}
