// Puxar para atualizar (só toque). No topo da página, arrastar para baixo mostra um anel verde (#93e522) que enche;
// passou do limiar e soltou: anel completo, check desenhado e location.reload(). Antes do limiar: volta e some.
// Só transform/opacity/stroke-dashoffset. O touchmove só é registrado (e não passivo) enquanto há um toque começando no topo.
const THRESHOLD = 80;     // px de arrasto do dedo para valer
const ELASTIC = 45;       // quanto menor, mais rápido o indicador "trava" (resistência)
const RELOAD_DELAY = 650; // ms entre o check aparecer e recarregar

export function initPullRefresh(): () => void {
  const el = document.querySelector<HTMLElement>('[data-pull-refresh]');
  if (!el || !matchMedia('(pointer: coarse)').matches) return () => {};
  const root = document.documentElement;
  const ring = el.querySelector<SVGCircleElement>('.pr-ring')!;
  const status = document.querySelector<HTMLElement>('[data-pull-status]');
  const C = 2 * Math.PI * Number(ring.getAttribute('r'));
  const reduced = () => root.classList.contains('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HIDE = -72, SHOW = 0; // translateY (px) escondido / em repouso (o topo seguro já vem do CSS)

  let sx = 0, sy = 0, dy = 0, mode: 'idle' | 'wait' | 'pull' | 'done' = 'idle';

  const blocked = (t: EventTarget | null) => {
    if (root.classList.contains('menu-open') || root.classList.contains('is-splash')) return true;
    for (let n = t as HTMLElement | null; n && n !== document.body; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 1 && n.scrollTop > 0 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return true; // área rolável interna
    }
    return false;
  };
  const paint = (p: number, ty: number, op: number) => {
    ring.style.strokeDashoffset = String(C * (1 - p));
    el.style.transform = `translate3d(0,${ty}px,0)`;
    el.style.opacity = String(op);
  };
  // "esticar a tela": o Hero só DESCE (propriedade `translate`, sem escalar a foto), como o elástico do app; o carregador não deforma.
  const hero = document.querySelector<HTMLElement>('.hero');
  const stretch = (k: number) => { if (hero) hero.style.translate = k ? `0 ${(90 * k).toFixed(1)}px` : ''; }; // k: 0..1
  const spring = (on: boolean) => { if (hero) hero.style.transition = on ? 'translate .45s cubic-bezier(.2,.9,.2,1)' : ''; };
  const reset = (animate: boolean) => {
    spring(animate); stretch(0);
    el.classList.toggle('drag', false);
    el.classList.toggle('back', animate);
    el.setAttribute('aria-hidden', 'true');
    paint(0, HIDE, 0);
    mode = 'idle'; dy = 0;
  };
  const stopMove = () => document.removeEventListener('touchmove', move);

  function move(e: TouchEvent) {
    if (e.touches.length !== 1) { stopMove(); if (mode === 'pull') reset(true); else mode = 'idle'; return; }
    const t = e.touches[0];
    const dx = t.clientX - sx; dy = t.clientY - sy;
    if (mode === 'wait') {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      // decide na primeira intenção: para baixo e mais vertical que horizontal, ainda no topo
      if (dy > 0 && dy > Math.abs(dx) && scrollY <= 0) { mode = 'pull'; el.classList.remove('back'); el.classList.add('drag'); spring(false); el.setAttribute('aria-hidden', 'false'); }
      else { stopMove(); mode = 'idle'; return; }
    }
    if (mode !== 'pull') return;
    if (dy <= 0 || scrollY > 0) { stopMove(); reset(true); return; }
    if (e.cancelable) e.preventDefault(); // evita a atualização/elástico nativo durante o gesto
    if (reduced()) return; // sem arrasto animado
    const e1 = 1 - Math.exp(-dy / ELASTIC);
    paint(Math.min(1, dy / THRESHOLD), HIDE + (SHOW - HIDE) * e1, Math.min(1, e1 * 1.6));
    stretch(1 - Math.exp(-dy / 140));
  }
  function start(e: TouchEvent) {
    if (mode === 'done') return;
    if (e.touches.length !== 1 || scrollY > 0 || blocked(e.target)) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; dy = 0; mode = 'wait';
    document.addEventListener('touchmove', move, { passive: false });
  }
  function end() {
    stopMove();
    if (mode === 'pull' && dy >= THRESHOLD) {
      mode = 'done';
      el.classList.remove('drag'); el.classList.add('back', 'ok');
      spring(true); stretch(0); // solta: volta com mola
      el.setAttribute('aria-hidden', 'false');
      if (status) status.textContent = status.dataset.text || '';
      paint(1, SHOW, 1);
      setTimeout(() => location.reload(), reduced() ? 500 : RELOAD_DELAY);
    } else if (mode === 'pull') reset(true);
    else mode = 'idle';
  }

  document.addEventListener('touchstart', start, { passive: true });
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', end, { passive: true });
  // volta do cache de navegação (bfcache): sem estado preso
  const pageshow = (e: PageTransitionEvent) => { if (e.persisted) { el.classList.remove('ok'); reset(false); if (status) status.textContent = ''; } };
  addEventListener('pageshow', pageshow);
  reset(false);
  return () => {
    stopMove();
    document.removeEventListener('touchstart', start);
    document.removeEventListener('touchend', end);
    document.removeEventListener('touchcancel', end);
    removeEventListener('pageshow', pageshow);
  };
}
