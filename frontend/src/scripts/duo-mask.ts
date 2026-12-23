// A pintura vive DENTRO das letras de "Professor" (canvas) e abre ampliando as próprias letras até tomar a tela.
// draw(p): p = 0 palavra preenchida · p = 1 pintura inteira. A posição/opacidade vêm do <span> real (animado pelo GSAP), que fica transparente.
//
// ROBUSTEZ (Safari/iPhone, 2026-12-22): no iPhone a pintura "não aparecia". Defesas, todas valendo em qualquer navegador:
//  1. a imagem é decodificada (img.decode) ANTES do primeiro desenho: um drawImage antes do decode deixava o quadro-base em branco para sempre;
//  2. glifo nunca passa de um teto de tamanho efetivo (fonte x zoom), testado no próprio navegador com um pixel (auto-teste);
//     se o teto chega antes de as letras cobrirem a tela, o degradê da pintura inteira termina nesse mesmo ponto (sem buraco);
//  3. estado final (repouso com a citação) = o <img> real, sem canvas;
//  4. qualquer erro no canvas -> modo "foto": a pintura aparece normal (opacidade pela rolagem) e "Professor" volta a ter cor. Nunca tela vazia.
type Box = { x: number; y: number; w: number; h: number };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const EFF_MAX = 4000; // maior tamanho de fonte efetivo (px CSS) desenhado no canvas

// retângulo "object-fit: cover" da imagem dentro de uma caixa (fx/fy = object-position)
const cover = (img: HTMLImageElement, box: Box, zoom: number, fx = .64, fy = .45): Box => {
  const k = Math.max(box.w / img.naturalWidth, box.h / img.naturalHeight) * zoom;
  const w = img.naturalWidth * k, h = img.naturalHeight * k;
  return { x: box.x + (box.w - w) * fx, y: box.y + (box.h - h) * fy, w, h };
};

// maior "miolo" de letra perto do centro da palavra: é o ponto por onde o zoom atravessa (frações do tamanho da fonte)
function inkCore(text: string, font: (px: number) => string, ls: number) {
  const S = 120, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!;
  const space = (x: CanvasRenderingContext2D) => { if ('letterSpacing' in x) (x as any).letterSpacing = `${ls * S}px`; };
  g.font = font(S); space(g);
  const W = c.width = Math.ceil(g.measureText(text).width) + 4, H = c.height = Math.ceil(S * 1.5);
  g.font = font(S); space(g); g.textBaseline = 'alphabetic'; g.fillText(text, 2, S);
  const a = g.getImageData(0, 0, W, H).data, d = new Float32Array(W * H);
  for (let i = 0; i < d.length; i++) d[i] = a[i * 4 + 3] > 200 ? 1e4 : 0;
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + 1.41, d[i - W + 1] + 1.41); }
  for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + 1.41, d[i + W - 1] + 1.41); }
  let best = 0, at = 0;
  for (let i = 0; i < d.length; i++) { const s = d[i] - Math.abs((i % W) - W / 2) * .12; if (s > best) { best = s; at = i; } }
  if (best <= 0) throw new Error('duo-mask: texto não rasterizou');
  return { x: ((at % W) - 2) / S, y: (Math.floor(at / W) - S) / S, r: Math.max(d[at], 2) / S, width: (W - 4) / S };
}

export function duoMask(stage: HTMLElement, word: HTMLElement, img: HTMLImageElement, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d'), text = word.textContent!.trim();
  let core: ReturnType<typeof inkCore> | null = null, p = 0, last = '', ready = false, broken = false, mode = '';
  // PC modesto: desenha em 1x (metade dos pixels de 1,5x)
  const weak = (navigator.hardwareConcurrency || 8) <= 4;
  const pre = document.createElement('canvas');
  let preKey = '';
  const capCache = new Map<string, number>();

  // quem mostra a pintura: 'canvas' (máscara nas letras) ou 'img' (foto real, sem canvas). Um dono por vez de cada propriedade.
  const show = (m: 'canvas' | 'img', imgOpacity = 1) => {
    if (m === 'img') {
      img.style.opacity = String(imgOpacity);
      if (mode !== 'img') { img.style.transform = 'scale(1.04)'; canvas.style.visibility = 'hidden'; }
    } else if (mode !== 'canvas') {
      img.style.opacity = '0'; img.style.transform = ''; canvas.style.visibility = '';
    }
    mode = m;
  };
  // modo foto: algo falhou no canvas. "Professor" volta a ter cor e a pintura entra por opacidade.
  const fail = (e?: unknown) => {
    if (broken) return;
    broken = true; word.style.color = '';
    if (ctx) { try { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); } catch {} }
    canvas.style.visibility = 'hidden';
    if (e) console.warn('duo-mask: usando a foto sem máscara', e);
    draw(p);
  };

  const prepared = (w: number, h: number, dpr: number) => {
    const key = `${w}x${h}@${dpr}:${img.currentSrc}`;
    if (key !== preKey) {
      pre.width = Math.round(w * dpr * 1.14); pre.height = Math.round(h * dpr * 1.14);
      const g = pre.getContext('2d')!, r = cover(img, { x: 0, y: 0, w: pre.width, h: pre.height }, 1);
      g.imageSmoothingQuality = 'high'; g.drawImage(img, r.x, r.y, r.w, r.h);
      preKey = key; // só depois de desenhar de fato
    }
    return pre;
  };

  // auto-teste: o navegador desenha o glifo a este zoom? (pixel no miolo da letra, num canvas 4x4)
  const glyphOk = (z: number, size: number, sx: number, font: string, ls: string) => {
    const t = document.createElement('canvas'); t.width = t.height = 4;
    const g = t.getContext('2d', { willReadFrequently: true });
    if (!g || !core) return false;
    g.font = font; g.textBaseline = 'alphabetic';
    if ('letterSpacing' in g) (g as any).letterSpacing = ls;
    g.translate(2, 2); g.scale(z, z); g.translate(-core.x * size * sx, -core.y * size); g.scale(sx, 1);
    g.fillStyle = '#000'; g.fillText(text, 0, 0);
    return g.getImageData(2, 2, 1, 1).data[3] > 0;
  };
  const zoomCap = (size: number, sx: number, font: string, ls: string) => {
    const key = `${Math.round(size)}|${sx.toFixed(2)}`;
    let z = capCache.get(key);
    if (z === undefined) {
      z = EFF_MAX / size;
      while (z > 2 && !glyphOk(z, size, sx, font, ls)) z /= 2;
      if (!glyphOk(Math.min(z, 1), size, sx, font, ls)) throw new Error('duo-mask: glifo não desenha');
      capCache.set(key, z);
    }
    return z;
  };

  const render = () => {
    if (!ctx) throw new Error('duo-mask: sem canvas 2d');
    const s = stage.getBoundingClientRect(), b = word.getBoundingClientRect(), cs = getComputedStyle(word);
    // repouso final: a foto real (idêntica ao último quadro do canvas: cover 64% 45%, escala 1,04)
    if (p >= .985 && ready) { show('img'); last = ''; return; }
    show('canvas');
    const dpr = Math.min(devicePixelRatio || 1, weak ? 1 : 1.5), cw = Math.round(s.width * dpr), ch = Math.round(s.height * dpr);
    // nada mudou desde o último quadro: não redesenha
    const key = `${p}|${b.left - s.left}|${b.top - s.top}|${word.style.opacity}|${cw}x${ch}`;
    if (key === last) return;
    last = ready ? key : '';
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, s.width, s.height);
    if (!ready) return;
    const art = prepared(s.width, s.height, dpr);
    // a pintura fica parada no lugar, só recua um pouco a partir do centro (1,14 -> 1,04)
    const k = lerp(1.14, 1.04, p);
    const paint = (kk: number) => ctx.drawImage(art, s.width * (1 - kk) / 2, s.height * (1 - kk) / 2, s.width * kk, s.height * kk);

    const size = parseFloat(cs.fontSize), fontStr = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    const font = (px: number) => `${cs.fontWeight} ${px}px ${cs.fontFamily}`;
    const ls = (parseFloat(cs.letterSpacing) || 0) / size;
    core ??= inkCore(text, font, ls);
    ctx.font = fontStr; ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) (ctx as any).letterSpacing = cs.letterSpacing; // mesmo espaçamento do texto real
    const m = ctx.measureText(text), asc = m.fontBoundingBoxAscent ?? size * .9, desc = m.fontBoundingBoxDescent ?? size * .25;
    if (!m.width) throw new Error('duo-mask: measureText zerado');
    const sx = b.width / m.width; // compensa o letter-spacing do texto real (e navegadores sem ctx.letterSpacing)
    const left = b.left - s.left, base = b.top - s.top + (b.height - asc - desc) / 2 + asc;
    const P = { x: left + core.x * size * sx, y: base + core.y * size };
    // zoom ancorado dentro de uma letra de "Professor", onde ela está (sem translação): nada anda de lado
    const max = Math.max(2, Math.hypot(Math.max(P.x, s.width - P.x), Math.max(P.y, s.height - P.y)) / (core.r * size) * 1.15);
    const cap = Math.min(max, zoomCap(size, sx, fontStr, cs.letterSpacing));
    // p em que o zoom bate no teto: dali em diante a tela já é toda pintura (o degradê termina aí)
    const pEnd = cap >= max ? 1 : Math.log(cap) / Math.log(max);
    if (p >= pEnd) { paint(k); return; } // tudo já é pintura: sem glifo gigante
    const zoom = Math.min(Math.pow(max, p), cap);

    ctx.save();
    ctx.translate(P.x, P.y);
    ctx.scale(zoom, zoom);
    ctx.translate(-P.x, -P.y);
    ctx.translate(left, base); ctx.scale(sx, 1);
    ctx.globalAlpha = Number(word.style.opacity || 1);
    ctx.fillStyle = '#000'; // máscara opaca (o véu de luz abaixo muda o fillStyle)
    ctx.fillText(text, 0, 0);
    ctx.restore();

    ctx.globalCompositeOperation = 'source-in';
    paint(k);
    // um pouco de luz dentro das letras no começo, para a pintura (escura) aparecer também no tema escuro
    ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(255, 232, 196, ${.2 * (1 - Math.min(1, p * 1.6))})`; ctx.fillRect(0, 0, s.width, s.height);
    // o que ainda falta fora das letras entra num degradê de opacidade longo (sem borda dura no final), terminando em pEnd
    const t = clamp01((p - pEnd * .62) / (pEnd * .38));
    if (t > 0) { ctx.globalCompositeOperation = 'destination-over'; ctx.globalAlpha = smooth(t); paint(k); }
  };

  const draw = (next = p) => {
    p = next;
    if (broken) {
      // modo foto: a pintura aparece por opacidade junto com a abertura (0 -> 1 na primeira metade)
      show('img', smooth(clamp01(p / .55)));
      return;
    }
    try { render(); } catch (e) { fail(e); }
  };

  if (!ctx) { broken = true; canvas.style.visibility = 'hidden'; }
  else word.style.color = 'transparent'; // a palavra real só dá posição/opacidade; quem pinta é o canvas
  img.loading = 'eager';
  // decodifica ANTES do primeiro desenho (Safari: drawImage antes do decode sai em branco)
  const decode = () => (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => {
    if (img.naturalWidth) { ready = true; preKey = ''; last = ''; draw(); }
  });
  if (img.complete && img.naturalWidth) decode();
  img.addEventListener('load', decode);
  // sem a pintura (erro de rede): "Professor" volta a ter cor, nada de palavra invisível
  img.addEventListener('error', () => { broken = true; word.style.color = ''; canvas.style.visibility = 'hidden'; });
  document.fonts.load(`800 100px "Bricolage Grotesque Variable"`).then(() => document.fonts.ready).then(() => { core = null; capCache.clear(); last = ''; draw(); });
  addEventListener('resize', () => draw()); // o teto do zoom fica em cache por tamanho de fonte (o iOS dispara resize ao rolar)
  return draw;
}
