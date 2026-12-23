// Régua de rolagem estilo "ampulheta": marcas na borda, partículas caem quando se rola
// e se acumulam embaixo (a pilha cresce com o progresso da página).
import gsap from 'gsap';

type P = { x: number; y: number; vy: number }; // partícula: posição e velocidade vertical

export function initHourglass(canvas: HTMLCanvasElement, getVelocity: () => number, getProgress: () => number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = 24;
  const TOP = 0.06;
  let H = 0, dpr = 1, pile = 0, dirty = true, frame = 0, dir = 1, g = 1;
  let fg = '#06257f', accent = '#93e522';
  const parts: P[] = [];
  if (import.meta.env.DEV) (window as any).__hg = { parts, get g() { return g; }, get fg() { return fg; } }; // só no dev: QA lê o sentido do fluxo
  const root = document.documentElement;

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    dirty = true;
  }
  resize();
  addEventListener('resize', resize);

  // a coluna vai de TOP (perto do topo) até o pé: 100% da página = coluna cheia (antes parava em 42% da tela)
  const pileMax = () => H - 8 - H * TOP;
  const ROW = 5;
  // easeOut suave sobre o progresso: enche mais rápido no início, sem saltos, e chega exatamente a 1 no fim
  const curve = (p: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 1.8);


  // ---- tom automático (contraste >= 3:1 com o fundo sob a coluna) ----
  // O fundo vem de: --tone-bg (a seção declara a cor-base quando o fundo é gradiente, ex.: rodapé), data-tone, ou o 1º background-color opaco
  // subindo pelos ancestrais; no fim, o --bg do html. Amostra 3 alturas da coluna e usa o tom (claro/escuro) com o maior pior caso.
  const LIGHT: [number, number, number] = [255, 255, 255], DARK: [number, number, number] = [6,  37, 127];
  let cur: number[] = [6,  37, 127], tgt: number[] = [6,  37, 127];
  const parse = (c: string): [number, number, number, number] | null => {
    c = c.trim(); let m: RegExpMatchArray | null;
    if ((m = c.match(/^#([0-9a-f]{3,8})$/i))) { let h = m[1]; if (h.length < 6) h = h.split('').map((x) => x + x).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1]; }
    if ((m = c.match(/color\(srgb ([^)]+)\)/))) { const v = m[1].split(/[ /]+/).filter(Boolean).map(parseFloat); return [v[0] * 255, v[1] * 255, v[2] * 255, v[3] ?? 1]; }
    if ((m = c.match(/rgba?\(([^)]+)\)/))) { const v = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat); return [v[0], v[1], v[2], v[3] ?? 1]; }
    return null;
  };
  const lum = (c: number[]) => { const f = (x: number) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const SKIP = '.dock, #cursor, .hourglass, #menu, .toast, .glass';
  function bgAt(y: number, cs: CSSStyleDeclaration): number[] {
    const els = document.elementsFromPoint(innerWidth - 14, y);
    for (const el0 of els) {
      if ((el0 as Element).closest(SKIP)) continue;
      for (let n: Element | null = el0; n; n = n.parentElement) {
        const ncs = getComputedStyle(n);
        const tb = parse(ncs.getPropertyValue('--tone-bg')); if (tb) return tb;
        const dt = (n as HTMLElement).dataset?.tone; if (dt) return dt === 'dark' ? DARK : [245, 248, 255];
        const bg = parse(ncs.backgroundColor); if (bg && bg[3] > 0.5) return bg;
      }
    }
    return parse(cs.getPropertyValue('--bg')) ?? [245, 248, 255, 1];
  }
  function pickTone(cs: CSSStyleDeclaration): number[] {
    const bgs = [0.3, 0.6, 0.95].map((f) => bgAt(Math.round(H * f), cs));
    const worst = (fgc: number[]) => Math.min(...bgs.map((b) => ratio(fgc, b)));
    return worst(LIGHT) > worst(DARK) ? LIGHT : DARK;
  }

  // DESEMPENHO: marcas + pilha (~280 arcos) só mudam com o nº de linhas, a cor ou o tamanho: ficam pré-desenhadas num canvas fora da tela
  // (mesmo tamanho em px, copiado 1:1 sem transform: pixels idênticos). Por quadro: copia + partículas.
  const off = document.createElement('canvas'), octx = off.getContext('2d')!;
  let offKey = '';
  function draw() {
    const c = ctx!, rows = Math.round(pile / ROW);
    const key = `${rows}|${fg}|${accent}|${canvas.width}x${canvas.height}`;
    if (key !== offKey) {
      offKey = key;
      if (off.width !== canvas.width || off.height !== canvas.height) { off.width = canvas.width; off.height = canvas.height; }
      octx.setTransform(dpr, 0, 0, dpr, 0, 0); octx.clearRect(0, 0, W, H);
      drawStatic(octx, rows);
    }
    c.clearRect(0, 0, W, H);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(off, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // partículas caindo
    c.fillStyle = fg;
    if (parts.length) { c.globalAlpha = 0.9; c.beginPath(); for (const p of parts) { c.moveTo(p.x + 1.4, p.y); c.arc(p.x, p.y, 1.4, 0, 7); } c.fill(); } // todas com a mesma opacidade: um fill só
    c.globalAlpha = 1;
  }
  let samplePending = false, sampleKey = '', sampleAt = -1e9;
  function sampleTone() {
    samplePending = false;
    const cs = getComputedStyle(root);
    const na = cs.getPropertyValue('--accent').trim();
    if (na && na !== accent) { accent = na; dirty = true; }
    tgt = pickTone(cs);
  }
  function drawStatic(c: CanvasRenderingContext2D, rows: number) {
    // pilha (gradiente de opacidade: forte embaixo, some em cima)
    // a coluna agora chega a ~140 linhas: em vez de um fill por linha, agrupa em faixas de opacidade (8 fills por quadro)
    const BANDS = 8;
    for (let band = 0; band < BANDS; band++) {
      c.beginPath(); let any = false;
      for (let i = 0; i < rows - 1; i++) {
        if (Math.min(BANDS - 1, Math.floor((i / Math.max(rows, 1)) * BANDS)) !== band) continue;
        const y = H - 8 - i * ROW;
        c.moveTo(10.5, y); c.arc(9, y, 1.5, 0, 7); c.moveTo(17.5, y); c.arc(16, y, 1.5, 0, 7); any = true;
      }
      if (any) { c.globalAlpha = 0.95 - ((band + 0.5) / BANDS) * 0.75; c.fillStyle = fg; c.fill(); }
    }
    if (rows > 0) { // última linha (topo da pilha) no destaque
      const y = H - 8 - (rows - 1) * ROW;
      c.globalAlpha = 0.2; c.fillStyle = accent; c.beginPath(); c.moveTo(10.5, y); c.arc(9, y, 1.5, 0, 7); c.moveTo(17.5, y); c.arc(16, y, 1.5, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }

  gsap.ticker.add(() => {
    frame++;
    if (frame % 6 === 0 && !samplePending) { // lê o accent e escolhe o tom da coluna pelo fundo que está sob ela (3 amostras)
      // DESEMPENHO: getComputedStyle + elementsFromPoint aqui (depois das escritas do quadro) forçavam estilo+layout. A leitura vai para
      // logo DEPOIS do quadro (setTimeout 0 disparado no rAF: estilo/layout já limpos, só o hit test) e o tom chega no quadro seguinte.
      // Parado (mesma rolagem, classes e tema por 1,5 s, tempo para os scrubs assentarem) não amostra.
      const k = `${Math.round(getProgress() * 1e5)}|${root.className}|${root.dataset.theme}`, now = performance.now();
      if (k !== sampleKey) { sampleKey = k; sampleAt = now; }
      if (now - sampleAt < 1500) { samplePending = true; setTimeout(sampleTone, 0); }
    }
    // transição suave (~200 ms) entre os dois tons
    { const k = 1 - Math.exp(-gsap.ticker.deltaRatio(60) * 1000 / 60 / 70);
      let ch = false; for (let i = 0; i < 3; i++) { const d = tgt[i] - cur[i]; if (Math.abs(d) > 0.4) { cur[i] += d * k; ch = true; } else if (d) { cur[i] = tgt[i]; ch = true; } }
      if (ch) { fg = `rgb(${cur[0] | 0},${cur[1] | 0},${cur[2] | 0})`; dirty = true; } }
    // sentido do fluxo = sentido real da rolagem (descendo: caem; subindo: sobem a partir da pilha).
    // Histerese: só troca com |v| > 1,2; a gravidade (g) migra suave entre +1 e -1, então as partículas no ar desaceleram e viram.
    const sv = getVelocity(), v = Math.abs(sv);
    if (sv > 1.2) dir = 1; else if (sv < -1.2) dir = -1;
    g += (dir - g) * 0.12;
    const top = H * TOP;
    const floorY = H - 8 - pile;
    if (v > 0.6 && Math.random() < 0.7) {
      const n = Math.min(4, 1 + Math.floor(v / 10));
      const room = Math.max(0, floorY - top - 12); // só no trecho vazio acima da pilha
      if (room > 4) for (let i = 0; i < n; i++) parts.push(dir > 0
        ? { x: 3 + Math.random() * 16, y: top + Math.random() * room * 0.7, vy: 0 }
        : { x: 3 + Math.random() * 16, y: floorY - 6 - Math.random() * room * 0.7, vy: 0 });
    }
    const target = curve(getProgress()) * pileMax();
    if (Math.abs(target - pile) > 0.3) { pile += (target - pile) * 0.16; dirty = true; }
    else if (pile !== target) { pile = target; dirty = true; } // assenta exato (100% no fim, 0 no topo)
    const floor = H - 8 - pile;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy = Math.max(-10, Math.min(p.vy + 0.35 * g, 10)); p.y += p.vy;
      if (p.y >= floor || p.y <= top - 4) parts.splice(i, 1); // descendo: pousa na pilha; subindo: sai pelo topo da coluna
    }
    if (parts.length || dirty) { draw(); dirty = false; }
  });
}
