// Revelação de texto "por blocos" (referência do Rian: vídeo da Nubank) e sublinhado desenhado. Leve: só transform/opacity/clip-path, sem letras, sem blur.
//  • [data-reveal="blocks"]: cada LINHA nasce coberta por uma barra (--rb). A linha é destapada da esquerda p/ a direita; na borda de avanço vai
//    um bloco sólido do verde oficial (#93e522, --c-destaque). A linha i+1 começa quando a i passa de ~70%. Cascata reversível (ao subir, as barras voltam).
//    Com data-scrub (Sobre) o avanço é amarrado à rolagem; sem ele, dispara ao entrar (toggle play/reverse, ~1 s).
//  • Palavra-chave: `.wavy` (token {{w:palavra}}, ver i18n/rich.ts) é escrito à caneta quando a linha dele termina de aparecer; `.hlb` (marca-texto do Sobre) pinta no fim.
//  • reduced-motion: nada é criado (texto visível, sem barras, traço já desenhado pelo CSS).
// Acessibilidade: o bloco ganha aria-label com o texto; palavras e barras são aria-hidden. Linhas medidas por script e refeitas no resize / fontes.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

// Medidas por offset* (relativas ao bloco, IGNORAM transform): o Contato recua com scale e o Hero entra sob o zoom do splash; getBoundingClientRect mediria isso.
function box(n: HTMLElement, el: HTMLElement) {
  let x = 0, y = 0, c: HTMLElement | null = n;
  while (c && c !== el) { x += c.offsetLeft; y += c.offsetTop; c = c.offsetParent as HTMLElement | null; }
  return { left: x, top: y, right: x + n.offsetWidth, bottom: y + n.offsetHeight, width: n.offsetWidth };
}

// Revelação CONTROLADA por script (linha do tempo da Carreira, CareerT): data-reveal="blocks-manual" fica fora do seletor automático.
// Mesmas barras e mesma cascata; timeline pausada e sem ScrollTrigger. Quem usa chama revealBlocks(el).play() / .reverse().
// O estado pedido (data-reveal-on="1") sobrevive aos rebuilds (resize/fontes). reduced-motion: no-op (texto já visível).
const manual = new WeakMap<HTMLElement, () => gsap.core.Timeline | null>();
export function revealBlocks(el: HTMLElement) {
  if (!manual.has(el) && !document.documentElement.classList.contains('reduced')) { manual.set(el, () => null); if (setupBlocks) setupBlocks(el, true); else pending.push(el); }
  const go = (on: boolean) => { el.dataset.revealOn = on ? '1' : '0'; const tl = manual.get(el)?.(); if (tl) { if (on) tl.play(); else tl.reverse(); } };
  return { play: () => go(true), reverse: () => go(false) };
}
let setupBlocks: ((el: HTMLElement, isManual?: boolean) => void) | null = null; // atribuído por initRevealText (sections.ts); antes disso, fila
const pending: HTMLElement[] = [];

// ATENÇÃO: o recuo direito precisa da MESMA unidade (%) nos dois estados; misturar % e px fazia o GSAP animar só os últimos 100px.
// Sublinhado "escrito à caneta": tempo próprio (não é espremido pela duração da revelação); as folgas negativas não cortam o traço.
const PEN_S = 1.25, PEN_OFF = 'inset(-50% 100% -50% -3px)', PEN_ON = 'inset(-50% -3% -50% -3px)';

export function initRevealText() {
  const root = document.documentElement;
  if (root.classList.contains('reduced')) return;
  const all = <T extends Element>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];

  let rt = 0; const refreshSoon = () => { clearTimeout(rt); rt = window.setTimeout(() => ScrollTrigger.refresh(), 120); }; // um único refresh, não um por bloco
  const reconcile: (() => void)[] = [];
  ScrollTrigger.addEventListener('refresh', () => reconcile.forEach((f) => f()));
  // Alvos automáticos (por seletor, para não editar cada componente). Linha do tempo (revealBlocks) e Dev × Professor ficam de fora.
  // [seletor, atraso em s]. O Hero só começa depois do splash (evento 'splash:done'); com ?splash=0 roda direto (com um respiro p/ a intro do hero).
  const AUTO: [string, number][] = [['.hero .title', 0.3], ['.hero .text', 0.7], ['.hero .a-title', 0.9], ['.hero .a-text', 1.0], ['#work-title', 0],
    ['.mq-label', 0], ['.foot .headline, footer .headline', 0]];
  AUTO.forEach(([sel, d]) => all<HTMLElement>(sel).forEach((e) => { if (!e.hasAttribute('data-reveal')) { e.setAttribute('data-reveal', 'blocks'); if (d) e.dataset.delay = String(d); if (e.closest('.hero')) e.dataset.start = 'hero'; } }));
  all<HTMLElement>('[data-reveal="blocks"]').forEach((e) => setup(e)); // (não passar setup direto ao forEach: o índice viraria isManual)


  // traços soltos (fora de um bloco, ex.: texto do Hero): desenham ao entrar na tela, reversível
  all<SVGElement>('.wavy > svg').filter((s) => !s.closest('[data-reveal]')).forEach((s) => {
    gsap.fromTo(s, { clipPath: PEN_OFF }, { clipPath: PEN_ON, duration: PEN_S, ease: 'none', delay: 0.3,
      scrollTrigger: { trigger: s.parentElement, start: 'top 88%', toggleActions: 'play reverse play reverse' } });
  });

  setupBlocks = setup; pending.splice(0).forEach((e) => setup(e, true)); // revelações manuais (revealBlocks) pedidas antes daqui

  function setup(el: HTMLElement, isManual = false) {
    const scrub = !isManual && el.hasAttribute('data-scrub'), delay = Number(el.dataset.delay || 0);
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.textContent!.trim().replace(/\s+/g, ' '));
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    // palavras: spans aria-hidden (o Sobre já vem dividido do main.ts)
    if (!el.querySelector('.rw')) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes: Text[] = [];
      while (walker.nextNode()) { const n = walker.currentNode as Text; if (n.nodeValue!.trim() && !n.parentElement!.closest('.wavy')) nodes.push(n); }
      nodes.forEach((n) => {
        const frag = document.createDocumentFragment();
        n.nodeValue!.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span'); w.className = 'rw'; w.setAttribute('aria-hidden', 'true'); w.textContent = part; frag.append(w);
        });
        n.replaceWith(frag);
      });
    }
    // Hero: a revelação só começa quando a intro do hero começa (evento 'hero:intro', disparado por heroIntro() em main.ts; vale p/ splash, ?splash=0, Pular, troca de idioma).
    const hero = el.dataset.start === 'hero';
    // uma "caneta" por sublinhado do bloco (sobrevive aos rebuilds); build() só diz em que instante da timeline cada uma começa
    const pens = all<SVGElement>('.wavy > svg', el).map((s) => ({ at: 0, on: false,
      tw: gsap.fromTo(s, { clipPath: PEN_OFF }, { clipPath: PEN_ON, duration: PEN_S, ease: 'none', paused: true }) }));
    const write = (t: number) => pens.forEach((p) => {
      const on = t >= p.at - 0.02; if (on === p.on) return; p.on = on;
      if (on) p.tw.timeScale(1).play(); else p.tw.timeScale(3).reverse(); // apaga mais rápido: o texto já está sendo coberto
    });
    let tl: gsap.core.Timeline | null = null, st: ScrollTrigger | null = null, lastW = -1, started = false;
    const start = () => { if (started) return; started = true; tl?.delay(delay).play(); };
    if (hero) addEventListener('hero:intro', start, { once: true });
    // depois de TODO refresh (scroll já restaurado) o estado é reconciliado com a posição: nunca fica barra presa nem texto coberto
    reconcile.push(() => { if (!scrub && !hero && tl && st && !tl.isActive()) tl.progress(st.progress > 0 || st.isActive ? 1 : 0); });
    if (isManual) manual.set(el, () => tl);

    // Sobre aberto por link (rodapé/menu): a animação recomeça do zero e toca sozinha; volta a seguir a rolagem quando a pessoa sobe acima da seção
    let replay: gsap.core.Tween | null = null, release: (() => void) | null = null;
    const stopReplay = () => { replay?.kill(); replay = null; if (release) { removeEventListener('scroll', release); release = null; } };
    if (scrub) addEventListener('reveal:replay', (e) => {
      const { section, delay: wait } = (e as CustomEvent<{ section: HTMLElement; delay: number }>).detail;
      if (section !== el.closest('section') || !tl?.scrollTrigger) return;
      stopReplay();
      const own = tl, trig = own.scrollTrigger!;
      trig.disable(false); trig.getTween()?.kill(); own.progress(0); write(0);
      replay = gsap.to(own, { progress: 1, duration: 2.8, delay: wait, ease: 'none', onComplete: () => {
        release = () => { if (section.getBoundingClientRect().top > innerHeight * 0.55) { stopReplay(); trig.enable(); } };
        addEventListener('scroll', release, { passive: true });
      } });
    });

    function build() {
      stopReplay();
      const keep = tl ? tl.progress() : 0;
      tl?.kill(); st?.kill(); all('.rl', el).forEach((n) => n.remove());
      tl = null; st = null;
      // linhas: agrupa as palavras pela posição vertical (medidas, não supostas)
      const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize) || 16, href = parseFloat(cs.lineHeight) || fs * 1.2; // altura da linha = line-height computado
      const items = all<HTMLElement>('.rw, .wavy', el).filter((n) => !n.parentElement!.closest('.wavy'))
        .map((n) => { const r = box(n, el), cy = (r.top + r.bottom) / 2; return { left: r.left, right: r.right, width: r.width, top: cy - href / 2, bottom: cy + href / 2 }; })
        .filter((r) => r.width > 0);
      const lines: { t: number; b: number; l: number; r: number }[] = [];
      items.forEach((r) => {
        const L = lines[lines.length - 1], cy = (r.top + r.bottom) / 2;
        if (L && Math.abs(cy - (L.t + L.b) / 2) < (r.bottom - r.top) * 0.45) { L.l = Math.min(L.l, r.left); L.r = Math.max(L.r, r.right); }
        else lines.push({ t: r.top, b: r.bottom, l: r.left, r: r.right });
      });
      if (!lines.length) return;
      const wMax = Math.max(...lines.map((l) => l.r - l.l));
      const own = gsap.timeline({ defaults: { ease: 'none' },
        ...(scrub ? { scrollTrigger: { trigger: el.closest('section') || el, start: 'top 55%', end: () => { const s = el.closest('section') as HTMLElement | null; return s ? `top+=${Math.max(1, (s.offsetHeight - innerHeight) * 0.42)} top` : '+=400'; }, scrub: 0.6, invalidateOnRefresh: true } } : { paused: true }) });
      let at = 0; const ends: number[] = []; // instante em que o texto de cada linha termina de aparecer
      own.eventCallback('onUpdate', () => write(own.time()));
      lines.forEach((L, i) => {
        const W = L.r - L.l, H = L.b - L.t, b = Math.max(6, H * 0.42);
        const rl = document.createElement('i'); rl.className = 'rl'; rl.setAttribute('aria-hidden', 'true');
        rl.style.cssText = `left:${L.l}px;top:${L.t}px;width:${W}px;height:${H}px`;
        const bar = document.createElement('b'); bar.className = 'rb'; bar.style.cssText = `left:${b}px;width:${Math.max(0, W - b)}px`;
        const blk = document.createElement('b'); blk.className = 'rf'; blk.style.cssText = `width:${b}px`;
        rl.append(bar, blk); el.append(rl);
        const d = 0.25 + 0.75 * (W / wMax), dBar = d * Math.max(0, (W - b) / W);
        gsap.set(bar, { scaleX: 1, transformOrigin: '100% 50%' });
        own.fromTo(bar, { scaleX: 1 }, { scaleX: 0, duration: dBar }, at);
        own.fromTo(blk, { x: 0, opacity: 1 }, { x: W, duration: d }, at);
        own.to(blk, { opacity: 0, duration: d * 0.12 }, at + d * 0.88);
        ends.push(at + d);
        at += d * 0.7;                         // a próxima linha começa quando esta passa de ~70%
        if (i === lines.length - 1) at = at - d * 0.7 + d;
      });
      // palavra-chave: traço desenhado e marca-texto pintam depois da última linha
      all<HTMLElement>('.wavy', el).forEach((w, k) => {
        if (!pens[k]) return;
        const r = box(w, el), cy = (r.top + r.bottom) / 2, i = lines.findIndex((L) => cy >= L.t && cy <= L.b);
        pens[k].at = ends[i < 0 ? ends.length - 1 : i];
      });
      const hlb = all<HTMLElement>('.hlb', el), hlw = all<HTMLElement>('.hlw', el);
      if (hlb.length) {
        own.fromTo(hlb, { scaleX: 0 }, { scaleX: 1, duration: 0.3, stagger: 0.12 }, at);
        own.fromTo(hlw, { '--p': 0 }, { '--p': 1, duration: 0.3, stagger: 0.12 }, at);
        at += 0.3 + 0.12 * hlb.length;
      }
      tl = own;
      if (isManual) { // CareerT: curta (0,5–0,8 s); quem manda é revealBlocks(); mantém o estado pedido entre rebuilds
        tl.duration(Math.min(0.8, 0.45 + 0.12 * lines.length)); tl.progress(el.dataset.revealOn === '1' ? 1 : 0); return;
      }
      if (!scrub) {
        tl.duration(Math.min(1.1, 0.35 + 0.2 * lines.length));
        if (hero) { if (started) tl.progress(keep); else if ((window as any).__heroIntroed) start(); }
        else {
          // sem estado preso: entrar/voltar tocam, subir acima do início reverte; depois de um refresh o estado é reconciliado com a posição
          st = ScrollTrigger.create({ trigger: el, start: 'top 88%', end: 'bottom top',
            onEnter: () => tl!.delay(delay).play(), onEnterBack: () => tl!.delay(0).play(), onLeaveBack: () => tl!.delay(0).reverse() });
          tl.progress(st.progress > 0 || st.isActive ? (keep || 1) : 0);
        }
      } else if (keep) tl.progress(keep);
      refreshSoon();
    }
    build();
    document.fonts?.ready.then(() => build());
    new ResizeObserver(() => { const w = Math.round(el.getBoundingClientRect().width); if (lastW >= 0 && w !== lastW) build(); lastW = w; }).observe(el);
  }
}
