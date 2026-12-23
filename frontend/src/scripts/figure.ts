// Figura do Rian: sequência de quadros (pontos brancos em WebP com transparência) desenhada em <canvas>
// conforme a rolagem. Os pontos são recoloridos com a cor do texto (--fg).
// Dois conjuntos, o mesmo corpo com tom próprio: l/ (tinta escura sobre as partes escuras, para fundo claro)
// e d/ (tinta clara sobre as partes claras, para fundo escuro). Assim rosto e roupa saem "positivos" nos dois temas.
// Só o conjunto em uso é baixado; o outro vem sob demanda quando o tema/fundo troca.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initFigure(fig: HTMLElement, wrap: HTMLElement, reduced: boolean) {
  const d = fig.dataset;
  // data-frames (não data-count: um contador genérico de outra seção sobrescrevia a figura com o número)
  const count = Number(d.frames), W = Number(d.w), H = Number(d.h), base = d.path!;
  // posição dos pés (frações do quadro) para a sombra no chão
  fig.style.setProperty('--ar', `${W} / ${H}`);
  fig.style.setProperty('--fx', `${(((Number(d.feetx0) + Number(d.feetx1)) / 2) * 100).toFixed(2)}%`);
  fig.style.setProperty('--fw', `${((Number(d.feetx1) - Number(d.feetx0)) * 100).toFixed(2)}%`);
  fig.style.setProperty('--fy', `${(Number(d.feety) * 100).toFixed(2)}%`);
  const root = document.documentElement;
  const cv = fig.querySelector<HTMLCanvasElement>('.cv')!;
  const ctx = cv.getContext('2d')!;
  const sets: Record<string, HTMLImageElement[]> = { l: [], d: [] };
  const asked: Record<string, boolean> = { l: false, d: false };
  const conn = (navigator as any).connection;
  const lowEnd = !!conn?.saveData || ((navigator as any).deviceMemory ?? 8) <= 2;
  let frame = 0, started = false, colorUntil = 0, lastFg = '', ink: 'l' | 'd' = 'l';
  const ready = new WeakSet<HTMLImageElement>(); // quadros já decodificados

  // o canvas tem o tamanho real na tela (x densidade), então o redimensionamento é nítido e sem serrilhado
  // DESEMPENHO: tamanho da figura em cache (lido no ResizeObserver, com layout limpo); clientWidth dentro do onUpdate da rolagem forçava layout
  let cw = 0, chh = 0;
  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!cw) { cw = fig.clientWidth; chh = fig.clientHeight; }
    const w = Math.max(1, Math.round(cw * dpr)), h = Math.max(1, Math.round(chh * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; }
    return false;
  }

  const probe = document.createElement('canvas'); probe.width = probe.height = 1;
  const pctx = probe.getContext('2d', { willReadFrequently: true })!;
  function readInk() {
    const fg = getComputedStyle(root).getPropertyValue('--fg').trim() || '#06257f';
    if (fg !== lastFg) {
      lastFg = fg; pctx.clearRect(0, 0, 1, 1); pctx.fillStyle = fg; pctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = pctx.getImageData(0, 0, 1, 1).data;
      ink = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.5 ? 'd' : 'l'; // tinta clara -> fundo escuro
      fig.dataset.ink = ink === 'd' ? 'light' : 'dark';
    }
    return fg;
  }

  function nearest(set: string) {
    for (let i = frame; i >= 0; i--) { const im = sets[set][i]; if (im && ready.has(im)) return im; }
    return null;
  }
  function draw() {
    // --fg só muda com tema/invert/pri (MutationObserver abre a janela colorUntil); fora dela a cor lida por último vale (getComputedStyle forçava estilo)
    const fg = !lastFg || performance.now() < colorUntil ? readInk() : lastFg;
    fit();
    const im = nearest(ink) ?? nearest(ink === 'l' ? 'd' : 'l'); // enquanto o outro conjunto não chega, usa o que já está carregado
    if (!im) return;
    const w = cv.width, h = cv.height;
    ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, 0, 0, w, h);
    ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = fg; ctx.fillRect(0, 0, w, h); // pinta os pontos
    ctx.globalCompositeOperation = 'source-over';
  }
  function load(set: string) {
    if (asked[set]) return; asked[set] = true;
    const total = lowEnd ? 1 : count; // aparelho fraco: só o primeiro quadro
    for (let i = 0; i < total; i++) {
      const im = new Image(); im.decoding = 'async';
      // quadro só entra em uso depois de decodificado fora da thread principal (senão o drawImage decodifica na hora, no meio da rolagem)
      im.onload = () => { const ok = () => { ready.add(im); if (i <= frame) draw(); }; im.decode().then(ok, ok); };
      im.src = `${base}/${set}/f_${String(i).padStart(3, '0')}.webp`;
      sets[set][i] = im;
    }
  }
  function ensure() { readInk(); load(ink); }
  // quando o tema/fundo muda, a cor dos pontos faz a transição (redesenha por ~1 s) e o conjunto certo é carregado.
  // Só reage a invert/pri/tema (o root troca outras classes o tempo todo: fab-on, in-career, tone-lock...) e não desenha
  // com a figura invisível (opacidade 0): no rabo do Sobre o fundo troca de cor e redesenhar o canvas em DPR 2 a cada
  // quadro, à toa, travava a chegada na Carreira. Ao reaparecer, desenha de novo (onUpdate abaixo).
  let visible = true;
  const toneKey = () => `${root.dataset.theme}|${root.classList.contains('invert')}|${root.classList.contains('pri')}`;
  let lastKey = toneKey();
  new MutationObserver(() => { const k = toneKey(); if (k === lastKey) return; lastKey = k; colorUntil = performance.now() + 1100; if (started && visible) ensure(); })
    .observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  gsap.ticker.add(() => { if (visible && performance.now() < colorUntil) draw(); });
  new ResizeObserver(() => { cw = fig.clientWidth; chh = fig.clientHeight; if (started && visible) draw(); }).observe(fig);

  if (reduced) { frame = count - 1; started = true; ensure(); return; }

  // os quadros 0..STAND-1 são ele parado (leve respiração); STAND..count-1 é o braço subindo até o alto, e acaba aí
  const STAND = Math.max(1, Math.round((count - 1) * 0.47)), LAST = count - 1;
  const frameAt = (u: number) => u < 0.25 ? (u / 0.25) * STAND : STAND + ((u - 0.25) / 0.75) * (LAST - STAND);
  ScrollTrigger.create({ trigger: wrap, start: 'top 160%', once: true, onEnter: () => { started = true; ensure(); } });
  gsap.set(fig, { opacity: 0 });
  const stmt = wrap.querySelector<HTMLElement>('.statement');
  let lastFig = '';
  ScrollTrigger.create({
    trigger: wrap, start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      // o braço sobe junto com a rolagem e chega ao alto em ~78%; depois só segura e some (nunca volta a descer)
      const u = Math.min(1, Math.max(0, (p - 0.06) / 0.72));
      const f = Math.min(LAST, Math.round(frameAt(u)));
      if (f !== frame) { frame = f; draw(); }
      const inn = Math.min(1, p / 0.08);                          // surge
      // SAÍDA (~0,8 tela de rolagem, scrub, reversível): o texto sobe, cresce e some; a figura sobe MAIS rápido e some depois, em outra velocidade
      // (parallax de saída). A Carreira entra por camadas logo em seguida (career.ts, 'entrada da Carreira').
      const out = Math.min(1, Math.max(0, (p - 0.55) / 0.43));
      const e = out * out * (3 - 2 * out), H = innerHeight;
      const vis = inn > 0 && out < 1;
      if (vis !== visible) { visible = vis; if (vis && started) { ensure(); draw(); } }
      // só escreve quando muda (no miolo do Sobre os valores ficam parados: antes eram 2 gsap.set por evento de rolagem)
      const fo = inn * (1 - Math.max(0, (out - 0.5) / 0.5)), fk = `${fo}|${e}|${H}`;
      if (fk !== lastFig) { lastFig = fk; gsap.set(fig, { opacity: fo, y: -e * H * 0.75 }); if (stmt) gsap.set(stmt, { opacity: 1 - out * 0.95, y: -e * H * 0.38, scale: 1 + e * 0.12 }); }
    },
  });
}
