import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initPills } from './pills';
import { initHourglass } from './hourglass';
import { initFigure } from './figure';
import './career';
import { initParallax } from './parallax';
import { initMotionBlur } from './motion-blur';
import { createInk } from './splash-ink';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const reduced = root.classList.contains('reduced');
const q = <T extends Element>(s: string) => document.querySelector<T>(s);
const qa = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const dur = (n: number) => (reduced ? 0 : n);
// Inicialização preguiçosa: o que não aparece durante o splash (figura do Sobre e seus quadros, ampulheta, parallax, motion blur)
// só nasce depois do pullback (evento 'splash:done', disparado pelo splash em idle). Sem splash, roda na hora.
const afterSplash = (fn: () => void) => (root.classList.contains('is-splash') ? addEventListener('splash:done', fn, { once: true }) : fn());

// ---------- Rolagem suave (Lenis) integrada ao ScrollTrigger ----------
let lenis: Lenis | null = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (root.classList.contains('is-splash')) lenis.stop();
}
// fontes e imagens das seções abaixo da Carreira mudam alturas depois do primeiro cálculo: recalcula os gatilhos (pin incluso)
document.fonts?.ready.then(() => ScrollTrigger.refresh());
if (document.readyState !== 'complete') addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
if (import.meta.env.DEV) (window as any).__ST = ScrollTrigger; // só no dev: QA lê ScrollTrigger.getAll()

// ---------- Tema claro/escuro ----------
// A nova cor nasce do botão clicado e se espalha em círculo (View Transitions, ::view-transition-new(root) em global.css).
// Sem a API: troca imediata (o `transition` de cor do html faz o fade). reduced-motion: troca imediata.
const themeMeta = q<HTMLMetaElement>('meta[name="theme-color"]');
const THEME_COLOR = { dark: '#06257f', light: '#f5f8ff' } as const; // barra do navegador = fundo de cada tema (o claro também está em Base.astro)
function applyTheme(next: 'light' | 'dark') {
  root.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch { /* sem storage */ }
  if (themeMeta) themeMeta.content = THEME_COLOR[next];
}
// Mancha de tinta: UM clip-path path() = blob de borda irregular (raio por ângulo = soma de senos, gira devagar) + gotas que voam à frente.
// Ajustes: QUANTIDADE_GOTAS, IRREGULARIDADE (0 = círculo perfeito), DURACAO (ms). Sem custo de DOM: tudo vira uma string de path por frame.
const INK = { QUANTIDADE_GOTAS: 16, IRREGULARIDADE: 0.16, DURACAO: 2000, PONTOS: 72 };
function inkSpread(x: number, y: number, Rc: number) {
  const { QUANTIDADE_GOTAS: NG, IRREGULARIDADE: IR, DURACAO: D, PONTOS: NP } = INK;
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const harm = [2, 3, 5, 7].map((k) => ({ k, a: rnd(.4, 1) / k ** .5, ph: rnd(0, 6.283), sp: rnd(-1, 1) }));
  const norm = harm.reduce((n, h) => n + h.a, 0);
  const Rf = Rc / (1 - IR) * 1.02; // raio final: o ponto mais curto da borda ainda passa do canto mais distante
  const drops = Array.from({ length: NG }, () => ({ ang: rnd(0, 6.283), at: rnd(0, .3), life: rnd(.95, 1.3), lead: rnd(70, 240) * (innerWidth < 600 ? .6 : 1), r: rnd(5, 15) }));
  const t0 = performance.now();
  const f = (now: number) => {
    const u = Math.min(1, ((window as any).__inkAt ?? (now - t0)) / D); // __inkAt: congela o quadro (QA)
    const t = Math.min(1, Math.max(0, (u - .1) / .9));     // as gotas saem primeiro; a mancha só começa a crescer em 10%
    const e = t * t * t * (t * (6 * t - 15) + 10);         // smootherstep: parte suave, acelera no meio, assenta (mancha legível antes de cobrir)
    const Rb = 22 + (Rf - 22) * e;                         // 22 px de mancha já no início

    const amp = IR * (1 - .6 * u);                         // borda mais rasgada no começo, assenta no fim
    let d = '';
    for (let i = 0; i < NP; i++) {
      const th = (i / NP) * 6.283185;
      let n = 0; for (const h of harm) n += h.a * Math.sin(h.k * th + h.ph + h.sp * u * 2.2);
      const rr = Rb * (1 + amp * n / norm);
      d += (i ? 'L' : 'M') + (x + rr * Math.cos(th)).toFixed(1) + ' ' + (y + rr * Math.sin(th)).toFixed(1);
    }
    d += 'Z';
    if (u < 1) for (const g of drops) {
      const lt = (u * D / 1000 - g.at) / g.life; if (lt <= 0 || lt >= 1) continue;
      const out = 1 - (1 - lt) ** 2;                       // desacelera
      const dist = Rb * (1 + IR) * .98 + g.lead * out, rad = g.r * Math.min(1, lt * 5) * (1 - lt * lt);
      const cx = x + dist * Math.cos(g.ang), cy = y + dist * Math.sin(g.ang);
      d += `M${(cx - rad).toFixed(1)} ${cy.toFixed(1)}a${rad.toFixed(1)} ${rad.toFixed(1)} 0 1 0 ${(2 * rad).toFixed(1)} 0a${rad.toFixed(1)} ${rad.toFixed(1)} 0 1 0 ${(-2 * rad).toFixed(1)} 0Z`;
    }
    root.style.setProperty('--ink-clip', u < 1 ? `path('${d}')` : 'none');
    if (u < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}
let themeBusy = false;
qa<HTMLButtonElement>('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
  if (themeBusy) return;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const vt = (document as any).startViewTransition as undefined | ((cb: () => void) => { ready: Promise<void>; finished: Promise<void> });
  // pulse no botão + ícone girando (o ícone novo entra por CSS via data-theme)
  if (!reduced && b.animate) {
    b.animate([{ transform: 'scale(1)' }, { transform: 'scale(.86)', offset: .3 }, { transform: 'scale(1)' }], { duration: 450, easing: 'cubic-bezier(.2,.9,.2,1)' });
    b.querySelectorAll('svg').forEach((s) => s.animate([{ transform: 'rotate(-120deg) scale(.4)', opacity: 0 }, { transform: 'rotate(0) scale(1)', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.2,.9,.2,1)', delay: 120, fill: 'backwards' }));
  }
  if (reduced || !vt) { applyTheme(next); return; }
  const r = b.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  themeBusy = true;
  root.classList.add('theme-vt');
  root.style.setProperty('--ink-clip', `circle(0px at ${x}px ${y}px)`);
  // Barras do navegador (iOS/Android) seguem a cor de fundo do <html> e o theme-color: segura as duas na cor antiga e só troca
  // quando a tinta já cobriu a maior parte da tela. Enquanto isso o fundo novo é pintado por body::before (global.css).
  const oldBg = getComputedStyle(root).backgroundColor;
  let swapped = false, swapT = 0;
  const swapBars = () => { if (swapped) return; swapped = true; clearTimeout(swapT); root.style.removeProperty('background-color'); if (themeMeta) themeMeta.content = THEME_COLOR[next]; };
  const done = () => { swapBars(); root.classList.remove('theme-vt'); root.style.removeProperty('--ink-clip'); themeBusy = false; };
  try {
    const t = vt.call(document, () => {
      applyTheme(next);
      root.style.backgroundColor = oldBg;
      if (themeMeta) themeMeta.content = THEME_COLOR[next === 'dark' ? 'light' : 'dark'];
    });
    t.ready.then(() => {
      // a VT só vive enquanto houver animação no pseudo: esta (opacity 1→1) mantém a transição aberta pela DURACAO
      root.animate({ opacity: [1, 1] }, { duration: INK.DURACAO + 60, pseudoElement: '::view-transition-new(root)' });
      inkSpread(x, y, R);
      swapT = window.setTimeout(swapBars, INK.DURACAO * 0.62);
    }).catch(() => {});
    t.finished.then(done, done);
  } catch { applyTheme(next); done(); }
}));

// ---------- Idioma: trocar de página não repete a splash ----------
qa<HTMLAnchorElement>('[data-lang-link]').forEach((a) =>
  a.addEventListener('click', () => { try { sessionStorage.setItem('skipSplash', '1'); } catch { /* ok */ } }));

// ---------- Menu em tela cheia ----------
const menu = q<HTMLElement>('#menu')!;
const menuBtns = qa<HTMLButtonElement>('[data-menu-toggle]');
let menuOpen = false;
function setMenu(open: boolean) {
  if (open === menuOpen) return;
  menuOpen = open;
  menuBtns.forEach((b) => b.setAttribute('aria-expanded', String(open)));
  root.classList.toggle('menu-open', open);
  // menu modal: o conteúdo atrás não recebe foco nem leitor de tela enquanto o menu está aberto
  q<HTMLElement>('main')?.toggleAttribute('inert', open);
  gsap.killTweensOf([menu, '#menu .inner']);
  if (open) {
    menu.hidden = false;
    lenis?.stop();
    gsap.fromTo(menu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: dur(0.9), ease: 'expo.inOut' });
    gsap.fromTo('#menu .inner', { yPercent: 115 }, { yPercent: 0, duration: dur(1), ease: 'expo.out', stagger: 0.07, delay: dur(0.35) });
    q<HTMLElement>('#menu a')?.focus({ preventScroll: true });
  } else {
    gsap.to(menu, { clipPath: 'inset(100% 0 0 0)', duration: dur(0.75), ease: 'expo.inOut',
      onComplete: () => { menu.hidden = true; if (!root.classList.contains('is-splash')) lenis?.start(); } });
    (root.classList.contains('fab-on') ? q<HTMLElement>('.dock-menu') : q<HTMLElement>('.hb'))?.focus({ preventScroll: true });
  }
}
menuBtns.forEach((b) => b.addEventListener('click', () => setMenu(!menuOpen)));
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (menuOpen) setMenu(false);
  else { const d = q<HTMLElement>('.dock'); if (d?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur(); } // Esc recolhe o dock aberto por foco
});
// ---------- Navegação única (menu, âncoras, rodapé): goTo(target) ----------
// O destino é o ELEMENTO (não pixels): a posição é medida na hora, já com o espaço do pin da Carreira.
// Duração proporcional à distância (1,1 s a 2,2 s) com easeInOutCubic: sai e chega devagar, sem tranco nem parada seca.
// force + start: o menu deixa o Lenis parado (stop) até o fim da animação de fechar; sem isso o scrollTo era ignorado.
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// REGRA DE NAVEGAÇÃO: links do MENU em tela cheia (e qualquer âncora a mais de 2 telas de distância) SALTAM direto, sem rolar o trajeto
// (a rolagem suave atravessava a figura do Sobre e a Carreira pinada e travava). No menu o salto acontece com a tela ainda coberta
// pelo menu que recolhe, então a pessoa "já aparece" na seção. Âncoras curtas (logo, botões do hero) mantêm a rolagem suave.
// posição de FLUXO do destino: o Contato fica sticky enquanto o rodapé o cobre, então mede-se pelo .cover (que não se move)
const flowTop = (t: HTMLElement) => ((t.closest('[data-cover]') as HTMLElement | null) ?? t).getBoundingClientRect().top + scrollY;
function jumpTo(target: HTMLElement, at?: number) {
  const y = at ?? flowTop(target);
  if (lenis) { lenis.start(); lenis.scrollTo(y, { immediate: true, force: true }); } else window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
  // estado final consistente das animações ligadas à rolagem: gatilhos recalculam e os scrubs terminam o alcance (sem esperar o amortecimento)
  ScrollTrigger.update();
  ScrollTrigger.getAll().forEach((st) => {
    if (!st.vars.scrub) return;
    const tw = st.getTween?.() as { progress?: (v: number) => unknown } | undefined;
    if (tw && typeof tw.progress === 'function') tw.progress(1); else if (st.animation) st.animation.progress(st.progress);
  });
  requestAnimationFrame(() => { ScrollTrigger.update(); });
  replayAbout(target, 0.6); // depois de forçar os scrubs: o texto do Sobre recomeça do zero enquanto a seção é revelada
}
function replayAbout(target: HTMLElement, delay: number) {
  if (target.id === 'sobre' && !reduced) dispatchEvent(new CustomEvent('reveal:replay', { detail: { section: target, delay } }));
}
// Âncoras do RODAPÉ (Início, FAQ, voltar ao topo...): efeito inverso do "rodapé cobre o Contato". O rodapé vira position:fixed onde está
// (o layout não muda: a margem negativa dele e a altura dele se anulam), a página salta instantaneamente para o destino POR BAIXO dele e o
// rodapé desce até sair pela base (1,4 s in-out), revelando a seção já no lugar. No fim volta ao estado normal (estilos inline removidos).
let footBusy = false;
function footerDescend(foot: HTMLElement, target: HTMLElement, y: number) {
  footBusy = true;
  const r = foot.getBoundingClientRect();
  Object.assign(foot.style, { position: 'fixed', top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', margin: '0', zIndex: '60', willChange: 'transform' });
  lenis?.stop(); // a roda do mouse não mexe na página durante os ~1,4 s
  jumpTo(target, y);
  focusTarget(target);
  gsap.to(foot, { y: innerHeight - r.top + 8, duration: 1.4, ease: 'power2.inOut', onComplete: () => {
    foot.removeAttribute('style'); gsap.set(foot, { clearProps: 'all' }); footBusy = false;
    if (!root.classList.contains('is-splash') && !menuOpen) lenis?.start();
    ScrollTrigger.update();
  } });
}
function focusTarget(target: HTMLElement) {
  // foco segue para a seção (cabeçalho dela) depois do menu devolver o foco ao botão
  setTimeout(() => { if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }, 60);
}
function goTo(target: HTMLElement, instant = false) {
  const y = flowTop(target);
  if (!lenis || reduced) { jumpTo(target); return; }
  if (instant) { jumpTo(target); return; } // menu: o salto acontece escondido pelo menu que recolhe
  if (footBusy || veilBusy) return;
  // vindo do rodapé (ele ocupa > 40% da tela): o rodapé desce e revela o destino; de outros pontos: rolagem suave
  const foot = q<HTMLElement>('footer.foot'); // páginas sem rodapé (ex.: mockups) seguem para a rolagem suave
  if (foot && foot.getBoundingClientRect().top < innerHeight * 0.6) { footerDescend(foot, target, y); return; }
  const dist = Math.abs(y - scrollY);
  if (!root.classList.contains('is-splash')) lenis.start();
  if (dist > innerHeight * 2) { replayAbout(target, 1.4); approachTo(y); return; }
  const duration = Math.min(2.2, Math.max(1.1, 1.1 + dist / (innerHeight * 12)));
  replayAbout(target, duration * 0.7);
  lenis.scrollTo(y, { duration, easing: easeInOutCubic, force: true });
}
// Âncoras LONGAS fora do menu (botões do Hero, logo, dock...): véu curto na cor do tema (0,18 s), salto até 1,2 tela ANTES do alvo
// (sem atravessar a figura do Sobre nem a Carreira pinada) e rolagem de 1,5 s in-out até o alvo. Reversível: sobe ou desce igual.
let veilBusy = false;
function approachTo(y: number) {
  veilBusy = true;
  const veil = document.createElement('div');
  Object.assign(veil.style, { position: 'fixed', inset: '0', background: 'var(--bg)', zIndex: '70', pointerEvents: 'none', opacity: '0' });
  veil.setAttribute('aria-hidden', 'true');
  document.body.appendChild(veil);
  const from = y + (y > scrollY ? -1 : 1) * innerHeight * 1.2;
  gsap.to(veil, { opacity: 1, duration: 0.18, ease: 'power1.out', onComplete: () => {
    jumpTo(document.documentElement, Math.max(0, from));
    lenis!.scrollTo(y, { duration: 1.5, easing: easeInOutCubic, force: true, onComplete: () => { veilBusy = false; } });
    gsap.to(veil, { opacity: 0, duration: 0.3, ease: 'power1.in', onComplete: () => veil.remove() });
  } });
}
// Botões do HERO (a[data-loader]): a tela "fecha" (véu de baixo para cima, 0,3 s), o anel verde do puxar-para-atualizar (PullRefresh.astro,
// clonado: mesmo visual, sem duplicar CSS) enche no centro e vira ✓; o site salta para a seção POR BAIXO do véu e o véu abre (~1,6 s).
// Anuncia "Carregando…" na região aria-live do PullRefresh; foco vai para a seção. Rolar/teclar/pressionar de novo durante: antes do salto
// cancela (nada muda); depois do salto só abre o véu. reduced-motion: salto direto. Só os 2 botões do Hero usam este caminho.
let loaderCancel: (() => void) | null = null;
function heroLoader(target: HTMLElement, text: string) {
  if (!lenis || reduced) { jumpTo(target); focusTarget(target); return; }
  if (loaderCancel) { loaderCancel(); return; }
  if (footBusy || veilBusy) return;
  veilBusy = true;
  const veil = document.createElement('div');
  veil.setAttribute('aria-hidden', 'true');
  Object.assign(veil.style, { position: 'fixed', inset: '0', background: 'var(--bg)', zIndex: '70', pointerEvents: 'none', clipPath: 'inset(100% 0% 0% 0%)' });
  const ld = document.createElement('span'); ld.className = 'hero-ld'; veil.appendChild(ld);
  const src = q<HTMLElement>('[data-pull-refresh]');
  const pr = src ? (src.cloneNode(true) as HTMLElement) : null;
  const ring = pr?.querySelector<SVGCircleElement>('.pr-ring') ?? null;
  const C = 2 * Math.PI * Number(ring?.getAttribute('r') || 17);
  if (pr) { pr.removeAttribute('data-pull-refresh'); pr.removeAttribute('style'); pr.classList.remove('ok', 'back', 'drag'); pr.classList.add('pr-veil'); ld.appendChild(pr); }
  if (ring) ring.style.strokeDashoffset = String(C);
  document.body.appendChild(veil);
  const status = q<HTMLElement>('[data-pull-status]');
  if (status) { status.textContent = ''; requestAnimationFrame(() => { status.textContent = text; }); }
  let jumped = false;
  const prog = { p: 0 };
  const evs = ['wheel', 'touchmove', 'keydown'] as const;
  const cleanup = () => {
    tl.kill(); veil.remove(); veilBusy = false; loaderCancel = null;
    evs.forEach((ev) => removeEventListener(ev, cancel, true));
    if (status) status.textContent = '';
  };
  const cancel = (e?: Event) => {
    if (e instanceof KeyboardEvent && ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    if (e instanceof KeyboardEvent && (e.key === 'Enter' || e.key === ' ') && (document.activeElement as Element | null)?.matches('[data-loader]')) return; // o click que vem depois cancela
    if (!jumped) cleanup(); else tl.progress(1); // depois do salto: termina de abrir na hora
  };
  const tl = gsap.timeline({ onComplete: cleanup });
  tl.to(veil, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.3, ease: 'power2.inOut' })
    .fromTo(ld, { scale: 0.6, opacity: 0 }, { scale: 1.35, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, 0.12)
    .to(prog, { p: 1, duration: 0.55, ease: 'power1.inOut', onUpdate: () => { if (ring) ring.style.strokeDashoffset = String(C * (1 - prog.p)); } }, 0.3)
    .call(() => pr?.classList.add('ok'), [], 0.86) // ✓ desenhado pelo CSS do PullRefresh (.pr.ok)
    .call(() => { jumped = true; jumpTo(target); focusTarget(target); }, [], 1.22)
    .to(ld, { scale: 1.1, opacity: 0, duration: 0.2, ease: 'power1.in' }, 1.24)
    .to(veil, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.38, ease: 'power2.inOut' }, 1.26);
  loaderCancel = cancel;
  evs.forEach((ev) => addEventListener(ev, cancel, { capture: true, passive: true }));
}
qa<HTMLAnchorElement>('[data-menu-link]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const target = q<HTMLElement>(a.getAttribute('href') || '');
    e.preventDefault();
    setMenu(false);
    if (target) { goTo(target, true); focusTarget(target); } // salto imediato por baixo do menu que recolhe (0,75 s)
  }));
// âncoras normais (logo, botões do hero, rodapé) usam o mesmo goTo
qa<HTMLAnchorElement>('a[href^="#"]:not([data-menu-link])').forEach((a) =>
  a.addEventListener('click', (e) => {
    const target = q<HTMLElement>(a.getAttribute('href') || '');
    if (!target) return;
    e.preventDefault();
    if (a.hasAttribute('data-loader')) { heroLoader(target, a.dataset.loader || ''); return; } // botões do Hero: véu com carregador
    goTo(target);
  }));

// ---------- Cursor dinâmico ----------
const cur = q<HTMLElement>('#cursor');
if (cur && root.classList.contains('has-cursor')) {
  const label = q<HTMLElement>('#cursor-label')!;
  gsap.set(cur, { xPercent: -50, yPercent: -50, x: innerWidth / 2, y: innerHeight / 2 });
  // acompanha o ponteiro quase sem atraso (antes 0,35 s: em movimento rápido o ponto ficava para trás e parecia sumir)
  const mx = gsap.quickTo(cur, 'x', { duration: 0.1, ease: 'power3' });
  const my = gsap.quickTo(cur, 'y', { duration: 0.1, ease: 'power3' });
  let curSize = 14;
  // Estados do cursor (act/flag/tamanho/cor) só mudam por MOVIMENTO do mouse ou quando a rolagem PARA (120 ms): durante a rolagem
  // rápida o conteúdo passa sob o ponteiro parado e disparava pointerover/classes em sequência (o cursor encolhia/crescia e piscava).
  let lx = -1, ly = -1, lastMove = 0, scrolling = false, idleT = 0;
  const grow = (size: number, text = '', solid = true) => {
    curSize = size;
    gsap.to(cur, { width: size, height: size, duration: 0.3, ease: 'expo.out', overwrite: 'auto',
      backgroundColor: solid ? 'var(--fg)' : 'color-mix(in srgb, var(--fg) 14%, transparent)' });
    label.textContent = text;
    gsap.to(label, { opacity: text.trim() ? 1 : 0, duration: 0.2 });
  };
  const applyState = (target: Element | null) => {
    // sobre o rodapé (cartão azul) o cursor fica verde; sobre slides escuros, claro
    cur.classList.toggle('on-foot', !!target?.closest('footer.foot'));
    cur.classList.toggle('on-dark', !!target?.closest('.shot'));
    const el = target?.closest<HTMLElement>('[data-cursor], a, button') ?? null;
    const onFlag = !!el && el.matches('[data-lang-link]'); // bandeiras: ponto pequeno sem blend
    cur.classList.toggle('flag', onFlag);
    cur.classList.toggle('act', !!el && !onFlag && !(el.dataset.cursor ?? '').trim());
    if (onFlag) return grow(8);
    if (!el) return grow(14);
    const t = el.dataset.cursor;
    if (t !== undefined && t.trim()) grow(84, t); else grow(30, '', true);
  };
  addEventListener('scroll', () => {
    scrolling = true; clearTimeout(idleT);
    idleT = window.setTimeout(() => { scrolling = false; if (lx >= 0 && curSize !== 0) applyState(document.elementFromPoint(lx, ly)); }, 120);
  }, { passive: true });
  addEventListener('pointermove', (e) => {
    lx = e.clientX; ly = e.clientY; lastMove = performance.now();
    mx(e.clientX); my(e.clientY);
    if (curSize === 0) grow(14); // garante que ele reaparece se algum evento de saída o escondeu
  }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    if (scrolling && performance.now() - lastMove > 80) return; // conteúdo passando sob o ponteiro parado: espera a rolagem parar
    applyState(e.target as Element);
  });
  // só some quando o ponteiro realmente sai da janela (antes, qualquer pointerleave rápido o escondia)
  document.documentElement.addEventListener('pointerleave', (e) => {
    if (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= innerWidth - 1 || e.clientY >= innerHeight - 1) grow(0);
  });
  document.documentElement.addEventListener('pointerenter', (e) => {
    if (curSize === 0) { gsap.set(cur, { x: e.clientX, y: e.clientY }); mx(e.clientX); my(e.clientY); grow(14); } // só reaparece de onde saiu: nunca teleporta o ponto visível
  });
}

// ---------- Progresso da página: anel do botão + régua de partículas ----------
// altura rolável real em cache (recalculada em resize, refresh do ScrollTrigger e mudança de altura do body), não lida a cada quadro
let maxScroll = 0;
const measure = () => { maxScroll = document.documentElement.scrollHeight - innerHeight; };
measure(); addEventListener('resize', measure); ScrollTrigger.addEventListener('refresh', measure); new ResizeObserver(measure).observe(document.body);
// DESEMPENHO: ler `scrollY` dentro do ticker, depois das escritas de estilo do quadro, força recálculo de estilo (medido: ~1,1 s de CPU
// numa rolagem inteira com CPU 4x). O ScrollTrigger guarda a posição em cache (atualizada no evento de scroll do document): mesma posição, sem tocar o DOM.
const scrollPos = ScrollTrigger.getScrollFunc(window);
const progress = () => (maxScroll > 0 ? Math.min(1, Math.max(0, scrollPos() / maxScroll)) : 0);
const arc = q<SVGCircleElement>('#fab-arc');
const ring = { k: 1 }; // 0 -> 1: o anel "carrega" quando o botão nasce
let arcLast = '';
gsap.ticker.add(() => { if (!arc) return; const v = String(1 - progress() * ring.k); if (v !== arcLast) { arcLast = v; arc.style.strokeDashoffset = v; } }); // só escreve quando muda

// Botão flutuante: no topo o menu fica no header; ao rolar, o botão nasce embaixo à direita.
let fabOn = false;
function setFab(on: boolean) {
  if (on === fabOn) return;
  fabOn = on;
  root.classList.toggle('fab-on', on);
  if (reduced) return;
  gsap.killTweensOf('.dock'); gsap.killTweensOf(ring);
  if (on) {
    ring.k = 0;
    gsap.to('.dock', { autoAlpha: 1, scale: 1, duration: 0.7, ease: 'back.out(1.8)' });
    gsap.to(ring, { k: 1, duration: 1.1, ease: 'power2.out', delay: 0.15 });
  } else {
    gsap.to('.dock', { autoAlpha: 0, scale: 0.4, duration: 0.35, ease: 'power2.in' });
  }
}
// no fim da página o dock sobe para ficar acima da faixa do rodapé (© · Privacidade · Termos · Topo), sem cobrir "Voltar ao topo"
const dockEl = q<HTMLElement>('.dock'), footStrip = q<HTMLElement>('footer.foot .tab');
let lift = -1;
const liftDock = () => {
  if (!dockEl || !footStrip) return;
  const l = Math.round(Math.max(0, innerHeight - footStrip.getBoundingClientRect().top));
  if (l !== lift) { lift = l; dockEl.style.setProperty('--dock-lift', l + 'px'); }
};
const checkFab = () => { setFab(scrollY > (fabOn ? 100 : 160)); if (fabOn) liftDock(); };
addEventListener('scroll', checkFab, { passive: true });
checkFab();
const hg = q<HTMLCanvasElement>('#hourglass');
if (hg && !reduced) afterSplash(() => initHourglass(hg, () => lenis?.velocity ?? 0, progress));
// parallax (data-parallax) e motion blur opt-in (data-mblur): módulos próprios
afterSplash(() => { initParallax(); initMotionBlur(() => lenis?.velocity ?? 0); });

// ---------- Texto do "Sobre" por palavras + troca de cor ao rolar ----------
// Divide o texto em palavras (spans aria-hidden; o <p> ganha aria-label com o texto original). As últimas N (data-mark) vão para o marca-texto.
const st = q<HTMLElement>('[data-split]');
if (st) {
  const txt = st.textContent!.trim().replace(/\s+/g, ' '), words = txt.split(' '), nMark = Number(st.dataset.mark || 0);
  const cut = Math.max(0, words.length - nMark);
  st.setAttribute('aria-label', txt);
  st.innerHTML = words.map((w, i) => {
    const sp = `<span class="rw" aria-hidden="true">${w}</span>`;
    if (i < cut) return sp + ' ';
    return (i === cut ? '<span class="hl" aria-hidden="true">' : '') + `<span class="hlw"><i class="hlb"></i><span class="rw">${w}</span></span>` + (i === words.length - 1 ? '</span>' : '');
  }).join('');
  // pílulas de foto entre as palavras (About.astro, <template id="pilulas">)
  const tpl = q<HTMLTemplateElement>('#pilulas'), palavras = [...st.querySelectorAll<HTMLElement>(':scope > .rw')];
  tpl?.content.querySelectorAll<HTMLElement>('.pill').forEach((p) => palavras[Number(p.dataset.apos)]?.after(' ', p.cloneNode(true)));
  initPills(st);
}

function scrollAnimations() {
  if (reduced) return;
  // Sobre: a revelação do texto por blocos (scrub) e o marca-texto estão em reveal-text.ts (chamado em sections.ts).
  // texto do hero desfoca e some conforme a página desce (como no Inácio)
  // fromTo + immediateRender:false: o valor inicial é sempre 1 (não depende do CSS/intro no momento em que o gatilho é criado)
  gsap.fromTo('.hero .copy, .hero .aside', { opacity: 1, filter: 'blur(0px)', y: 0 }, { opacity: 0, filter: 'blur(12px)', y: -40, ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: '.hero', start: 'top -5%', end: '60% top', scrub: 0.5,
      // DESEMPENHO: camada própria só enquanto o scrub está ativo: o blur vira efeito do compositor em vez de repintar o texto borrado a cada
      // quadro (medido, GPU real + CPU 4x: 1º segundo de rolagem ~20 -> ~26 fps). Fora do trecho a camada é liberada.
      onToggle: (self) => qa<HTMLElement>('.hero .copy, .hero .aside').forEach((e) => (e.style.willChange = self.isActive ? 'transform, opacity, filter' : '')) } });
  // transição de cor entre seções: o fundo e o texto trocam (animado via @property), sem recorte
  qa('[data-invert]').forEach((sec) => ScrollTrigger.create({
    trigger: sec, start: 'top 55%', end: 'bottom 55%',
    // html.tone-lock: a Carreira (career.ts) está no comando do tom (chegada e pin); ela devolve o tom do Sobre ao sair para cima
    onToggle: (self) => { if (root.classList.contains('tone-lock')) return; root.classList.toggle('invert', self.isActive); root.classList.toggle('pri', self.isActive && (sec as HTMLElement).dataset.invert === 'pri'); },
  }));
}

// ---------- Figura do Rian no Sobre (sequência de quadros) ----------
const figEl = q<HTMLElement>('#fig'), aboutEl = q<HTMLElement>('#sobre');
if (figEl && aboutEl) afterSplash(() => initFigure(figEl, aboutEl, reduced));

// ---------- Intro do hero ----------
// Tudo que a intro anima DENTRO do hero ganha camada própria só enquanto anima (will-change), senão cada quadro de opacidade/posição
// repinta e re-rasteriza o hero inteiro (com retrato filtrado, brilho e grão; no pullback, ainda por cima, na escala do zoom).
const INTRO_FADE = '.hero .glow, .hero .text, .hero .cta, .hero .a-title, .hero .a-text';
const INTRO_MOVE = '.hero .portrait, .hero .portrait > picture, .hero .title .in';
function promoteIntro(on: boolean) {
  qa<HTMLElement>(INTRO_FADE).forEach((e) => (e.style.willChange = on ? 'opacity' : ''));
  qa<HTMLElement>(INTRO_MOVE).forEach((e) => (e.style.willChange = on ? 'transform' : ''));
}
function heroIntro() {
  if (reduced) return;
  (window as any).__heroIntroed = true; dispatchEvent(new Event('hero:intro')); // reveal-text.ts começa a revelação em barras dos textos do hero
  promoteIntro(true);
  gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => promoteIntro(false) })
    .to('header.top', { opacity: 1, duration: 0.9 }, 0.1)
    .to('.hero .glow', { opacity: 1, duration: 1.8, ease: 'power2.out' }, 0)
    // retrato: a janela (.portrait, overflow:clip) sobe e o conteúdo desce na mesma medida = mesmo recorte do antigo clip-path inset(),
    // só com transform (camadas próprias durante o tween): o retrato com filtro não é repintado a cada quadro
    .to('.hero .portrait, .hero .portrait > picture', { y: 0, yPercent: 0, duration: 1.4 }, 0.05)
    // título: agora é revelado por barras (reveal-text.ts), não sobe mais por máscara
    .to(INTRO_FADE.replace('.hero .glow, ', ''), { opacity: 1, duration: 0.9, stagger: 0.12 }, 0.6);
}

// tarefas pesadas fatiadas: cada uma no seu próprio idle (depois de `delay` s), nunca todas num quadro só
function idleRun(tasks: (() => void)[], delay: number) {
  const idle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 700 }) : setTimeout(fn, 50));
  const next = (i: number) => { if (i < tasks.length) idle(() => { tasks[i](); next(i + 1); }); };
  gsap.delayedCall(delay, () => next(0));
}

// ---------- Splash: a assinatura é ESCRITA, traço a traço; depois o "pullback" ----------
// DESEMPENHO (medido com Playwright + trace de CDP; detalhes em Brain/Decisoes do Portfolio). O que travava era o GPU, não o JS:
//  - escrita: a máscara SVG (1299x517) era re-rasterizada a cada quadro (caneta cx/cy no mesmo <svg>)
//    -> canvas 2D incremental (splash-ink.ts) + caneta HTML que anda só por transform;
//  - voo: o .hero escalado era re-rasterizado em toda escala nova porque FILHOS dele mudavam opacidade/posição sem camada própria
//    (brilho, textos, retrato com clip-path + drop-shadow) -> promoteIntro() e retrato revelado por transform (overflow:clip);
//  - o hero escalado "cobria" as seções seguintes: re-layerização + repintura da raiz por quadro -> z-index temporário;
//  - camada do hero estabelecida em scale(1) (raster 1×); WAAPI foi testado e rasterizava na escala máxima (+200 MB, picos);
//  - fundo encolhendo por clip-path -> disco por transform (nunca scale(0)); vidro (backdrop-filter/refração) e grão (mix-blend)
//    viravam render passes por quadro -> html.splash-lite durante o pullback; controles/marca com opacidade .001 (pré-raster);
//  - início: a escrita esperava só 0,3 s e colidia com o layout de carga -> espera fontes, PNG e retrato + 2 quadros calmos;
//  - fim: tudo num quadro (limpar camadas + is-splash + refresh + inits) -> idleRun() fatiado; figura/ampulheta/parallax/mblur
//    só nascem depois (afterSplash). scrollbar-gutter estável evita o relayout (e o pulo de ~15 px) quando o splash sai.
scrollAnimations();
const splash = q<HTMLElement>('#splash');
if (reduced || !root.classList.contains('is-splash') || !splash) {
  root.classList.remove('is-splash');
  // sem splash (?splash=0, troca de idioma, reduced-motion): a intro do hero espera o layout de carga assentar (2 quadros calmos,
  // teto ~1,5 s: load + fontes, depois 2 quadros calmos) para não animar por cima de tarefas de 300–700 ms; o resto (afterSplash) nasce depois dela, em idle.
  let n = 0, calm = 0, last = performance.now();
  if (import.meta.env.DEV) (window as any).__splashPhase = 'pre'; // marcas só para o QA de desempenho
  // modo leve durante a intro (igual ao do splash): sem refração/blur de vidro nem grão enquanto o hero entra
  const refr = root.classList.contains('glass-refract');
  if (!reduced) { root.classList.remove('glass-refract'); root.classList.add('splash-lite'); }
  const go = () => { if (import.meta.env.DEV) (window as any).__splashPhase = 'intro'; heroIntro(); idleRun([
    () => { root.classList.remove('splash-lite'); if (refr) root.classList.add('glass-refract'); },
    () => dispatchEvent(new Event('splash:done')), () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); }], reduced ? 0 : 1.6); };
  if (reduced) go();
  else {
    const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise<void>((r) => addEventListener('load', () => r(), { once: true }));
    Promise.race([Promise.all([document.fonts?.ready, loaded]), new Promise((r) => setTimeout(r, 1000))]).then(() =>
      requestAnimationFrame(function wait(t) { calm = t - last < 24 ? calm + 1 : 0; last = t; if (calm >= 2 || ++n > 30) go(); else requestAnimationFrame(wait); }));
  }
} else {
  // ===== CONSTANTES E QUALIDADE ADAPTATIVA =====
  // Tier 'hi' = efeito completo. Tier 'lo' = mesmo resultado (assinatura -> canto, hero aparecendo), mais barato:
  //   sem blur, zoom menor e um pouco mais curto. Cai para 'lo' se o aparelho é modesto (núcleos/memória) ou se a
  //   média de FPS_SAMPLE quadros da escrita ficar abaixo de FPS_MIN. QA: ?q=hi ou ?q=lo força o tier.
  const TIERS = {
    hi: { ZOOM_FROM: 4.5, ZOOM_BLUR: 4, ZOOM_DUR: 1.45 }, // zoom-out da câmera: de ZOOM_FROM× até 1× (expo.out); blur (px) que some em ZOOM_DUR×0,8
    lo: { ZOOM_FROM: 2.5, ZOOM_BLUR: 0, ZOOM_DUR: 1.25 },
  };
  const WEAK_CORES = 4, WEAK_MEM = 4; // navigator.hardwareConcurrency / deviceMemory (GB) <= isso -> 'lo'
  const FPS_MIN = 50, FPS_SAMPLE = 20; // amostra da escrita (descarta os 6 primeiros quadros)
  const WRITE_TOTAL = 3.2, LIFT = 0.07; // escrita: duração total (s) e pausa entre traços (s)
  const FLY_DUR = 1.1, WIPE_DUR = 0.9, LAND_AT = 1.15; // voo da assinatura, disco do fundo encolhendo, pouso na marca (s)
  const START_CAP = 1.5; // espera máxima (s) por fontes/retrato antes de começar a escrever
  const SIG_TARGET = '#top .sig', SIG_ASPECT = 1299 / 517; // alvo do voo e proporção do ativo (assinatura 1299x517)
  // TROCAR PELO MONOGRAMA RP: (1) o ativo central é o #sig em Splash.astro (data-src + traços); (2) o ALVO é SIG_TARGET, cuja marca
  // (Header.astro, .sig i) também troca; (3) SIG_ASPECT = largura/altura do ativo. O voo mede o alvo sozinho (contain, alinhado à esquerda).

  const nav = navigator as Navigator & { deviceMemory?: number };
  const forced = /[?&]q=(hi|lo)\b/.exec(location.search)?.[1] as 'hi' | 'lo' | undefined;
  let tier: 'hi' | 'lo' = forced ?? ((nav.hardwareConcurrency || 8) <= WEAK_CORES || (nav.deviceMemory || 8) <= WEAK_MEM ? 'lo' : 'hi');
  let Z = TIERS[tier];
  root.dataset.splashQ = tier;
  const phase = (p: string) => { if (import.meta.env.DEV) (window as any).__splashPhase = p; };
  phase('pre');

  const sig = q<HTMLElement>('#sig')!;
  const pen = q<HTMLElement>('#pen')!;
  const bg = q<HTMLElement>('#s-bg')!;
  const canvas = q<HTMLCanvasElement>('#ink')!;
  const logoI = q<HTMLElement>(`${SIG_TARGET} i`);
  const ctrls = qa<HTMLElement>('#top > :not(.sig)');
  const zoomEl = q<HTMLElement>('.hero');
  const heroImg = q<HTMLImageElement>('.hero .portrait img');
  const fly = { p: 0 }, wipe = { r: 1 }, zoom = { z: Z.ZOOM_FROM, b: Z.ZOOM_BLUR };
  let closed = false, skipped = false, closing = false;
  const sleep = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
  const frame = () => new Promise<number>((r) => requestAnimationFrame(r));

  // vidro: a refração SVG do backdrop-filter é recalculada a cada quadro sobre o hero em movimento; volta no fim (estado final igual)
  const refract = root.classList.contains('glass-refract');
  root.classList.remove('glass-refract');
  root.classList.add('splash-lite');

  // ---- geometria: medida UMA vez (e no resize), só leituras ----
  let sx = 0, sy = 0, tx = 0, ty = 0, ts = 1, r0 = 1, penK = 1, bgKey = '';
  const measure = () => {
    const el = q<HTMLElement>(SIG_TARGET);
    if (!el) return;
    const r = el.getBoundingClientRect(), w = Math.min(r.width, r.height * SIG_ASPECT);
    tx = r.left + w / 2; ty = r.top + r.height / 2; ts = w / Math.min(innerWidth * 0.66, 620); // largura CSS do #sig (min(66vw, 620px))
    sx = root.clientWidth / 2; sy = root.clientHeight / 2;
    r0 = Math.hypot(Math.max(tx, root.clientWidth - tx), Math.max(ty, root.clientHeight - ty)) + 4;
    penK = Math.min(innerWidth * 0.66, 620) / 1299;
    // fundo = disco de raio r0 centrado na marca (cobre a tela); só muda o layout se a geometria mudou
    const key = `${tx.toFixed(1)}|${ty.toFixed(1)}|${r0.toFixed(1)}`;
    if (key !== bgKey) {
      bgKey = key;
      // canto do disco fica em (0,0) e a posição vai no transform: mudar left/top contaria como layout shift (CLS ~1 medido)
      Object.assign(bg.style, { width: `${(2 * r0).toFixed(1)}px`, height: `${(2 * r0).toFixed(1)}px` });
      bg.classList.add('disc');
      if (zoomEl) zoomEl.style.transformOrigin = `${tx.toFixed(1)}px ${ty.toFixed(1)}px`;
    }
  };
  const place = () => {
    gsap.set(sig, { x: (tx - sx) * fly.p, y: (ty - sy) * fly.p, scale: 1 + (ts - 1) * fly.p });
    // nunca scale(0) (transform não inversível: o Chrome re-layeriza tudo nesse quadro); no fim o disco só some (visibility)
    bg.style.transform = `translate(${(tx - r0).toFixed(1)}px, ${(ty - r0).toFixed(1)}px) scale(${Math.max(0.002, wipe.r).toFixed(4)})`;
    bg.style.visibility = wipe.r <= 0.002 ? 'hidden' : '';
  };
  const onResize = () => { measure(); place(); };
  history.scrollRestoration = 'manual'; scrollTo(0, 0); // alvo medido com a página no topo
  measure(); place();
  addEventListener('resize', onResize);

  // ---- zoom da câmera: tween por quadro numa camada estabelecida em scale(1) ----
  // A camada do hero nasce em 1× (raster 1×, ~4–20× menos memória de GPU que rasterizar a 2,5×/4,5×) e o Chrome não a re-rasteriza
  // a cada escala (will-change: transform). Medido: animação de compositor (WAAPI) rasterizava na escala MÁXIMA — renderer ~340 MB
  // contra ~140 MB e frames longos no início do voo. A ampliação fica suave (o blur, no tier hi, e o movimento escondem).
  const applyZoom = () => {
    if (!zoomEl) return;
    zoomEl.style.transform = `scale(${zoom.z.toFixed(4)})`;
    zoomEl.style.filter = zoom.b > 0.05 ? `blur(${zoom.b.toFixed(2)}px)` : '';
  };
  const speed = (k: number) => close.timeScale(k);
  if (zoomEl) {
    zoomEl.style.willChange = Z.ZOOM_BLUR ? 'transform, filter' : 'transform';
    zoomEl.style.transform = 'scale(1)';
    // hero ACIMA das seções seguintes durante o zoom: escalado, ele "cobre" a página inteira e, com as irmãs pintando por cima,
    // o teste de sobreposição re-layerizava e repintava a raiz a cada quadro. Elas estão fora da tela: nada muda no visual.
    zoomEl.style.zIndex = '2';
    promoteIntro(true); // camadas da intro já prontas (rasterizadas sob o splash), não criadas no meio do voo
    frame().then(frame).then(applyZoom);
  }
  const setTier = (t: 'hi' | 'lo') => { // troca de tier antes do pullback (o hero ainda está escondido): reaplica o estado inicial
    if (t === tier || closing) return;
    tier = t; Z = TIERS[t]; root.dataset.splashQ = t;
    zoom.z = Z.ZOOM_FROM; zoom.b = Z.ZOOM_BLUR;
    if (zoomEl) zoomEl.style.willChange = Z.ZOOM_BLUR ? 'transform, filter' : 'transform';
    applyZoom();
  };

  // ---- fim: espalhado em quadros (nada de limpar camadas + is-splash + refresh no mesmo quadro) ----
  const finish = () => {
    removeEventListener('resize', onResize); removeEventListener('keydown', onKey);
    root.classList.remove('is-splash'); lenis?.start(); phase('intro');
    frame().then(() => { if (zoomEl) ['transform', 'filter', 'transformOrigin', 'willChange', 'zIndex'].forEach((k) => ((zoomEl.style as any)[k] = '')); });
    // depois que a intro do hero assentou, em idles separados: vidro/grão de volta, inicializações adiadas (afterSplash; parallax e
    // motion blur também podem ouvir 'splash:done'), e por fim os gatilhos voltam à ordem da página e são recalculados
    idleRun([
      () => { root.classList.remove('splash-lite'); if (refract) root.classList.add('glass-refract'); },
      () => dispatchEvent(new Event('splash:done')),
      () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); },
    ], 0.5);
  };
  const close = gsap.timeline({ paused: true, onStart: () => { closing = true; phase('fly'); }, onComplete: finish });
  const build = () => { // montado na hora de tocar (o tier pode ter mudado durante a escrita)
    close
      .set('header.top', { opacity: 1 }, 0) // sob o splash; só a marca e os controles ficam ocultos (CSS) até pousar/entrar
      .call(() => { splash.style.pointerEvents = 'none'; measure(); place(); }, undefined, 0) // re-mede (fontes podem ter mexido no header); o disco só muda se mudou
      .to(pen, { opacity: 0, duration: 0.2 }, 0)
      .to(['#s-label', '#skip', '#s-pct'], { opacity: 0, duration: 0.3 }, 0)
      .to(fly, { p: 1, duration: FLY_DUR, ease: 'power3.inOut', onUpdate: place }, 0.05)
      .to(wipe, { r: 0, duration: WIPE_DUR, ease: 'power3.inOut', onUpdate: place }, 0.1)
      .to(zoom, { z: 1, duration: Z.ZOOM_DUR, ease: 'expo.out', onUpdate: applyZoom }, 0.1);
    if (Z.ZOOM_BLUR) close.to(zoom, { b: 0, duration: Z.ZOOM_DUR * 0.8, ease: 'power2.out', onUpdate: applyZoom }, 0.1);
    close
      // pouso: troca exata (mesma cor/posição/tamanho) do voo pela marca do header, sem salto
      .call(() => { fly.p = 1; place(); if (logoI) gsap.set(logoI, { opacity: 1 }); gsap.set(sig, { opacity: 0 }); }, undefined, LAND_AT)
      .add(heroIntro, 0.15)
      .to(ctrls, { opacity: 1, duration: 0.7, ease: 'power2.out' }, 0.8)
      .to({}, { duration: 0.05 }, Math.max(1.55, 0.1 + Z.ZOOM_DUR));
  };
  // retrato do hero decodificado antes do pullback (teto curto para não segurar a cortina)
  const heroReady = heroImg ? Promise.race([heroImg.decode().catch(() => {}), sleep(0.8)]) : Promise.resolve();
  let playTimer: gsap.core.Tween | null = null, queued = false, wantScale = 1;
  const playClose = (scale = 1) => {
    if (close.isActive() || close.progress() > 0) { speed(Math.max(close.timeScale(), scale)); return; }
    playTimer?.kill(); playTimer = null;
    wantScale = Math.max(wantScale, scale);
    if (queued) return; queued = true;
    heroReady.then(() => { build(); close.timeScale(wantScale).play(); });
  };

  // ---- escrita: canvas incremental + caneta por transform ----
  type Ink = Awaited<ReturnType<typeof createInk>>;
  let ink: Ink | null = null;
  let progs: { v: number }[] = [];
  const penAt = (i: number) => {
    const [x, y] = ink!.point(i, progs[i].v);
    pen.style.transform = `translate3d(${(x * penK).toFixed(2)}px, ${(y * penK).toFixed(2)}px, 0)`;
  };
  const draw = (i: number) => { ink!.draw(i, progs[i].v); penAt(i); };
  // contador %: progresso real = comprimento já escrito / total; textContent a cada ~50 ms (sem layout: caixa de largura fixa, tabular-nums)
  const pctEl = q<HTMLElement>('#s-pct');
  let pctShown = -1, pctAt = 0;
  const pct = (force = false) => {
    if (!pctEl || !ink) return;
    const now = performance.now(); if (!force && now - pctAt < 50) return; pctAt = now;
    const tot = ink.lens.reduce((a, b) => a + b, 0) || 1;
    const v = Math.min(100, Math.floor(progs.reduce((a, p, i) => a + p.v * ink!.lens[i], 0) / tot * 100));
    if (v !== pctShown) { pctShown = v; pctEl.textContent = v + '%'; }
  };
  let write: gsap.core.Timeline | null = null;
  // amostra de fps durante a escrita: se o aparelho não sustenta FPS_MIN, o pullback toca no tier 'lo'
  let nFr = 0, acc = 0;
  const sampleFps = (_t: number, dt: number) => {
    if (++nFr <= 6) return;
    acc += dt;
    if (nFr === 6 + FPS_SAMPLE) {
      gsap.ticker.remove(sampleFps);
      if (!forced && acc / FPS_SAMPLE > 1000 / FPS_MIN) setTier('lo');
    }
  };

  const start = async () => {
    const strokes = JSON.parse(sig.dataset.strokes || '[]');
    const color = getComputedStyle(q<HTMLElement>('#panel')!).color;
    const inkP = createInk(canvas, strokes, sig.dataset.src!, color);
    // fontes, retrato e o layout inicial antes do 1º traço (teto START_CAP): sem arranque aos trancos
    await Promise.race([Promise.all([document.fonts?.ready, heroReady]), sleep(START_CAP)]);
    ink = await inkP;
    for (let calm = 0, n = 0; calm < 2 && n < 30; n++) { const a = performance.now(); await frame(); calm = performance.now() - a < 24 ? calm + 1 : 0; }
    if (skipped) { progs = ink.lens.map(() => ({ v: 1 })); progs.forEach((_, i) => ink!.draw(i, 1)); pct(true); return; } // pulou antes do 1º traço: assinatura inteira
    progs = ink.lens.map(() => ({ v: 0 }));
    const sum = ink.lens.reduce((a, b) => a + b, 0);
    const speed = sum / (WRITE_TOTAL - LIFT * (ink.lens.length - 1)); // px/s
    phase('write');
    gsap.ticker.add(sampleFps);
    // ao terminar: dispara o pullback
    write = gsap.timeline({ delay: 0.05, onComplete: () => { if (!closed) { closed = true; playClose(); } } });
    write.to('#s-label', { opacity: 0.7, duration: 0.6 }, 0).call(() => penAt(0), undefined, 0.05).set(pen, { opacity: 1 }, 0.05);
    ink.lens.forEach((len, i) => {
      write!.to(progs[i], {
        v: 1, duration: len / speed, ease: 'sine.inOut', // leve aceleração só dentro do traço; entre traços a caneta quase não para
        onUpdate: () => { draw(i); pct(); },
      }, i === 0 ? 0.1 : '>' + LIFT);
    });
    write.call(() => pct(true), undefined, '>').to(pen, { opacity: 0, duration: 0.25 }, '>').to({}, { duration: 0.5 }); // segura ~0,75 s (pena some + 0,5) com 100% e a assinatura inteira antes do pullback
  };
  start();

  // Enter/Esc/botão: 1º toque termina os traços restantes (~1 s), segura a assinatura inteira ~1,2 s e abre a cortina.
  // Toque durante essa espera: abre já (3×). Toque durante o voo: conclui 4× mais rápido.
  const skip = () => {
    if (closed) { if (close.progress() > 0 || close.isActive()) speed(4); else playClose(3); return; }
    if (skipped) return; skipped = true;
    write?.kill(); gsap.ticker.remove(sampleFps);
    if (!ink) { closed = true; if (pctEl) pctEl.textContent = '100%'; playClose(3); return; } // nem começou a escrever (carregando): vai direto, a tinta surge quando decodificar
    gsap.killTweensOf(progs);
    const rest = progs.map((p, i) => (1 - p.v) * ink!.lens[i]);
    const total = rest.reduce((a, b) => a + b, 0);
    const fin = gsap.timeline({ onComplete: () => {
      progs.forEach((p, i) => { if (p.v < 1) { p.v = 1; draw(i); } });
      pct(true);
      gsap.set(pen, { opacity: 0 });
      gsap.set('#s-label', { opacity: 0.7 });
      closed = true;
      playTimer = gsap.delayedCall(0.4, () => playClose()); // 100% visível >= 0,25 s
    } });
    fin.to('#s-label', { opacity: 0.7, duration: 0.2 }, 0);
    if (total > 0.5) fin.set(pen, { opacity: 1 }, 0); // caneta só reaparece se ainda há traço (sem piscar quando já terminou)
    progs.forEach((p, i) => {
      if (p.v >= 1) return;
      fin.to(p, { v: 1, duration: Math.max(0.05, (rest[i] / total) * 1.0), ease: 'none', onUpdate: () => { draw(i); pct(); } }, '>');
    });
    fin.to(pen, { opacity: 0, duration: 0.15 }, '>');
  };
  q('#skip')?.addEventListener('click', skip);
  function onKey(e: KeyboardEvent) { if (!menuOpen && (e.key === 'Enter' || e.key === 'Escape')) skip(); }
  addEventListener('keydown', onKey);
}
