// Tinta da assinatura do splash em CANVAS 2D (substitui a máscara SVG animada).
// Antes: 6 <path> com stroke-dashoffset dentro de uma <mask> sobre a <image> 1299x517 + a caneta (cx/cy) no MESMO <svg>:
// cada quadro invalidava e re-rasterizava a assinatura inteira (máscara de luminância + máscara de alfa).
// Agora: a tinta (PNG já decodificado, tingida uma vez com a cor do tema) só é composta DENTRO do retângulo do traço atual;
// traços prontos ficam numa máscara acumulada. A caneta é um elemento HTML à parte que anda só por transform.
// Mesmo desenho do SVG: traço Catmull-Rom -> Bézier, largura 46, ponta reta (butt) e junção redonda.

export type Pt = [number, number];
const W0 = 1299, H0 = 517, SW = 46, PAD = SW;

// Catmull-Rom -> Bézier (idêntico ao smooth() que gerava o 'd' dos traços no Splash.astro), amostrado em ~2 px
function sample(pts: Pt[]) {
  const out: Pt[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    const n = Math.max(4, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2));
    for (let k = 1; k <= n; k++) {
      const t = k / n, u = 1 - t;
      out.push([u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0],
                u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1]]);
    }
  }
  return out;
}

export async function createInk(canvas: HTMLCanvasElement, raw: Pt[][], src: string, color: string) {
  const img = new Image();
  img.src = src;
  await img.decode(); // decodificado ANTES da escrita: sem decodificação no meio da animação

  const strokes = raw.map((s) => {
    const pts = sample(s);
    const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const box = [Math.min(...xs) - PAD, Math.min(...ys) - PAD, Math.max(...xs) + PAD, Math.max(...ys) + PAD].map((v, i) => Math.max(0, Math.min(i % 2 ? H0 : W0, v)));
    return { pts, acc, len: acc[acc.length - 1], box };
  });

  // resolução = largura CSS × DPR (teto: a do PNG). Medido uma vez; o CSS escala se a janela mudar.
  const cssW = canvas.getBoundingClientRect().width || 620;
  const k = Math.min(1, (cssW * Math.min(devicePixelRatio || 1, 3)) / W0);
  const W = Math.round(W0 * k), H = Math.round(H0 * k);
  canvas.width = W; canvas.height = H;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };

  // tinta tingida uma vez (alfa do PNG × cor do tema)
  const ink = mk(), ic = ink.getContext('2d')!;
  ic.imageSmoothingQuality = 'high';
  ic.drawImage(img, 0, 0, W, H);
  ic.globalCompositeOperation = 'source-in'; ic.fillStyle = color; ic.fillRect(0, 0, W, H);
  // máscara acumulada dos traços já concluídos
  const done = mk(), dc = done.getContext('2d')!;
  const ctx = canvas.getContext('2d')!;
  for (const c of [dc, ctx]) { c.lineWidth = SW; c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = '#fff'; }

  const pathTo = (c: CanvasRenderingContext2D, s: typeof strokes[number], L: number) => {
    c.beginPath(); c.moveTo(s.pts[0][0], s.pts[0][1]);
    let i = 1;
    for (; i < s.pts.length && s.acc[i] <= L; i++) c.lineTo(s.pts[i][0], s.pts[i][1]);
    if (i < s.pts.length && L > s.acc[i - 1]) { // ponto exato no meio do segmento
      const f = (L - s.acc[i - 1]) / (s.acc[i] - s.acc[i - 1]);
      c.lineTo(s.pts[i - 1][0] + (s.pts[i][0] - s.pts[i - 1][0]) * f, s.pts[i - 1][1] + (s.pts[i][1] - s.pts[i - 1][1]) * f);
    }
    c.stroke();
  };
  const committed = strokes.map(() => false);

  /** traço i com progresso v (0..1): recompõe só o retângulo desse traço */
  const draw = (i: number, v: number) => {
    const s = strokes[i], L = Math.max(0, Math.min(1, v)) * s.len;
    if (v >= 1 && !committed[i]) { committed[i] = true; dc.setTransform(k, 0, 0, k, 0, 0); pathTo(dc, s, s.len); }
    const [x0, y0, x1, y1] = s.box, bx = Math.floor(x0 * k), by = Math.floor(y0 * k), bw = Math.ceil((x1 - x0) * k) + 2, bh = Math.ceil((y1 - y0) * k) + 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(bx, by, bw, bh);
    ctx.drawImage(done, bx, by, bw, bh, bx, by, bw, bh);
    if (!committed[i] && L > 0) { ctx.setTransform(k, 0, 0, k, 0, 0); pathTo(ctx, s, L); ctx.setTransform(1, 0, 0, 1, 0, 0); }
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(ink, bx, by, bw, bh, bx, by, bw, bh);
    ctx.restore();
  };
  /** posição da caneta (coordenadas da imagem 1299x517) */
  const point = (i: number, v: number): Pt => {
    const s = strokes[i], L = Math.max(0, Math.min(1, v)) * s.len;
    let j = 1; while (j < s.pts.length - 1 && s.acc[j] < L) j++;
    const f = s.acc[j] > s.acc[j - 1] ? Math.min(1, (L - s.acc[j - 1]) / (s.acc[j] - s.acc[j - 1])) : 1;
    return [s.pts[j - 1][0] + (s.pts[j][0] - s.pts[j - 1][0]) * f, s.pts[j - 1][1] + (s.pts[j][1] - s.pts[j - 1][1]) * f];
  };
  return { lens: strokes.map((s) => s.len), draw, point };
}
