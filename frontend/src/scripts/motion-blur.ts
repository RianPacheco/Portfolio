// Motion blur barato e opt-in (caráter da referência "motion blur" do Rian: borrão no EIXO do movimento,
// proporcional à velocidade, que some quando para; texto que revela entra borrado e assenta nítido).
// Opt-in por atributo data-mblur (lista separada por espaço):
//   "scroll"   título grande: borrão vertical + leve skew proporcionais à velocidade do Lenis (teto 2,5 px / 2°). Cobre o goTo.
//   "reveal"   entra com borrão horizontal que assenta nítido (uma vez, ao entrar na tela)
//   "reveal-y" idem, borrão vertical (títulos em máscara que sobem)
//   "glass"    botão de vidro: borrão horizontal curto pela velocidade do ponteiro ao entrar/mover; pulso ao nascer (dock)
// Menu em tela cheia: os itens (#menu .inner) ganham borrão vertical enquanto sobem (lido do próprio tween, sem mexer no main.ts).
// Desligado: reduced-motion, aparelho fraco (hardwareConcurrency ≤ 4) ou fps < 45 medido DURANTE a rolagem.
// QA: ?mblur=1 força ligado (ignora aparelho/fps), ?mblur=0 força desligado.
// Em repouso a propriedade filter é REMOVIDA (nada de blur(0)/url() parado segurando camada).
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const NS = 'http://www.w3.org/2000/svg';
const qa = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const q4 = (n: number) => Math.round(n * 4) / 4; // stdDeviation em passos de 0,25

export function initMotionBlur(getVelocity: () => number) {
  const root = document.documentElement;
  const flag = /[?&]mblur=([01])/.exec(location.search)?.[1];
  if (flag === '0' || root.classList.contains('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const forced = flag === '1';
  if (!forced && (navigator.hardwareConcurrency || 8) <= 4) return;
  root.classList.add('mblur');
  let on = true;

  // um <svg> com filtros próprios (o #container-glass do vidro fica intocado)
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none');
  document.body.appendChild(svg);
  let uid = 0;
  const makeFilter = () => {
    const f = document.createElementNS(NS, 'filter');
    const id = `mb-${++uid}`;
    f.id = id;
    // região folgada no eixo do borrão para o rastro não ser cortado
    f.setAttribute('x', '-20%'); f.setAttribute('y', '-30%'); f.setAttribute('width', '140%'); f.setAttribute('height', '160%');
    f.setAttribute('color-interpolation-filters', 'sRGB');
    const g = document.createElementNS(NS, 'feGaussianBlur');
    g.setAttribute('stdDeviation', '0 0');
    f.appendChild(g); svg.appendChild(f);
    let lx = -1, ly = -1;
    return { url: `url(#${id})`, set: (x: number, y: number) => { x = q4(x); y = q4(y); if (x !== lx || y !== ly) { lx = x; ly = y; g.setAttribute('stdDeviation', `${x} ${y}`); } } };
  };
  const clearFilter = (el: HTMLElement) => { el.style.removeProperty('filter'); };

  // ---------- (b) rolagem rápida: títulos grandes ----------
  const scrollEls = qa<HTMLElement>('[data-mblur~="scroll"]').filter((el) => !el.closest('#carreira, footer'));
  const visible = new Set<HTMLElement>();
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const el = e.target as HTMLElement;
    if (e.isIntersecting) visible.add(el); else { visible.delete(el); clearFilter(el); gsap.set(el, { skewY: 0 }); }
  }));
  scrollEls.forEach((el) => io.observe(el));
  const fScroll = makeFilter();
  let cur = 0, curSkew = 0, applied = false;

  // ---------- fps durante a rolagem: abaixo de 45 desliga tudo ----------
  let fT = 0, fN = 0, lastT = performance.now();
  const disable = () => {
    on = false; root.classList.remove('mblur');
    scrollEls.forEach((el) => { clearFilter(el); gsap.set(el, { skewY: 0 }); });
    qa<HTMLElement>('[data-mblur], #menu .inner').forEach(clearFilter);
  };

  gsap.ticker.add(() => {
    const now = performance.now(), dt = now - lastT; lastT = now;
    if (!on) return;
    const v = getVelocity();
    if (!forced && Math.abs(v) > 1 && dt < 250) { // só conta quadros com a página rolando (nunca o load)
      fT += dt; fN++;
      if (fN >= 120) { if (1000 * fN / fT < 45) { disable(); return; } fT = 0; fN = 0; }
    }
    // alvo proporcional à velocidade (px/quadro do Lenis), com teto baixo; volta a zero ao parar
    const tb = Math.min(2.5, Math.max(0, (Math.abs(v) - 2) * 0.07));
    const ts = Math.max(-2, Math.min(2, v * 0.03));
    cur += (tb - cur) * 0.25; curSkew += (ts - curSkew) * 0.2;
    if (cur < 0.12 && Math.abs(curSkew) < 0.05) {
      if (applied) { applied = false; cur = 0; curSkew = 0; visible.forEach((el) => { clearFilter(el); gsap.set(el, { skewY: 0 }); }); }
      return;
    }
    applied = true;
    fScroll.set(0, cur);
    visible.forEach((el) => { if (el.style.filter !== fScroll.url) el.style.filter = fScroll.url; gsap.set(el, { skewY: Math.round(curSkew * 20) / 20 }); });
  });

  // ---------- pulso: borrão que cai a zero e some (revelação, vidro, dock) ----------
  const pulse = (el: HTMLElement, fx: ReturnType<typeof makeFilter>, x: number, y: number, dur: number, delay = 0) => {
    if (!on) return;
    const o = { x, y };
    fx.set(x, y);
    if (!delay) el.style.filter = fx.url; // sem atraso: já no mesmo quadro do evento
    return gsap.to(o, { x: 0, y: 0, duration: dur, delay, ease: 'expo.out',
      onStart: () => { if (on) el.style.filter = fx.url; },
      onUpdate: () => fx.set(o.x, o.y),
      onComplete: () => clearFilter(el) });
  };

  // (revelação) mesmo momento da entrada do sections.ts (top 88%); só o que está abaixo da dobra ao carregar
  qa<HTMLElement>('[data-mblur~="reveal"], [data-mblur~="reveal-y"]').forEach((el) => {
    if (el.closest('#carreira, footer') || el.getBoundingClientRect().top < innerHeight * 0.88) return;
    const fx = makeFilter();
    const yAxis = el.matches('[data-mblur~="reveal-y"]');
    ScrollTrigger.create({ trigger: el, start: 'top 88%', // sem once: repete a cada nova descida
      onEnter: () => pulse(el, fx, yAxis ? 0 : 7, yAxis ? 6 : 0, 0.9, 0.05) });
  });

  // (a) vidro: velocidade horizontal do ponteiro (medida no documento inteiro, então já chega com velocidade ao entrar)
  let px = 0, pt = 0, pvx = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now();
    pvx = pt && now - pt < 120 ? (e.clientX - px) / Math.max(8, now - pt) : 0; // px/ms
    px = e.clientX; pt = now;
  }, { passive: true, capture: true });
  qa<HTMLElement>('[data-mblur~="glass"]').forEach((el) => {
    const fx = makeFilter();
    let tw: gsap.core.Tween | undefined;
    const hit = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const b = Math.min(3, Math.abs(pvx) * 2.2);
      if (b > 0.5 && !(tw && tw.isActive())) tw = pulse(el, fx, b, 0, 0.35);
    };
    el.addEventListener('pointerenter', hit);
    el.addEventListener('pointermove', hit);
  });
  // dock nasce (main.ts põe html.fab-on): pulso curto no eixo da escala
  const dock = document.querySelector<HTMLElement>('.dock[data-mblur~="glass"]');
  const fDock = dock ? makeFilter() : null;
  let fabWas = root.classList.contains('fab-on'), menuWas = root.classList.contains('menu-open');

  // (c) menu em tela cheia: itens sobem com borrão vertical proporcional ao deslocamento por quadro
  const items = qa<HTMLElement>('#menu .inner');
  const fMenu = makeFilter();
  let menuUntil = 0;
  const prevY = new Map<HTMLElement, number>();
  const menuTick = () => {
    if (!on || performance.now() > menuUntil) { items.forEach(clearFilter); gsap.ticker.remove(menuTick); return; }
    let m = 0;
    items.forEach((el) => {
      const y = Number(gsap.getProperty(el, 'y')) || 0;
      const h = el.offsetHeight || 1;
      const yp = (Number(gsap.getProperty(el, 'yPercent')) || 0) * h / 100 + y;
      const d = Math.abs(yp - (prevY.get(el) ?? yp)); prevY.set(el, yp);
      m = Math.max(m, d);
    });
    const b = Math.min(3, m * 0.12);
    if (b < 0.2) { items.forEach(clearFilter); return; }
    fMenu.set(0, b);
    items.forEach((el) => { if (el.style.filter !== fMenu.url) el.style.filter = fMenu.url; });
  };

  new MutationObserver(() => {
    const fab = root.classList.contains('fab-on'), menu = root.classList.contains('menu-open');
    if (fab && !fabWas && dock && fDock) pulse(dock, fDock, 2.5, 1.5, 0.6, 0.05);
    if (menu !== menuWas && items.length) { prevY.clear(); menuUntil = performance.now() + 1700; gsap.ticker.remove(menuTick); gsap.ticker.add(menuTick); }
    fabWas = fab; menuWas = menu;
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
}
