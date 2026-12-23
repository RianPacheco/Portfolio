// Carreira. Duas versões isoladas:
//  - DESKTOP (>=1024px e sem reduced-motion): linha do tempo fixada (pin), motor em career-t.ts.
//  - VERTICAL (celular, tablet estreito, reduced-motion): trilho com fio que se desenha; cartões que expandem.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initTimeline } from './career-t';
gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;

// Cartões que expandem ([data-acc] + aria-controls): fechados com JS; sem JS ficam abertos.
export function initToggles(scope: ParentNode = document) {
  const sync = (b: HTMLButtonElement, open: boolean) => {
    b.setAttribute('aria-expanded', String(open));
    const more = document.getElementById(b.getAttribute('aria-controls') || '');
    if (more) more.hidden = !open;
  };
  scope.querySelectorAll<HTMLButtonElement>('[data-acc]').forEach((b) => {
    sync(b, false); // sem JS tudo fica aberto e legível
    b.addEventListener('click', () => { sync(b, b.getAttribute('aria-expanded') !== 'true'); ScrollTrigger.refresh(); });
  });
}
initToggles();

// ================= VERTICAL =================
function initVertical() {
  const track = document.querySelector<HTMLElement>('.career-v .track');
  if (!track) return;
  gsap.fromTo('.career-v .thread-fill', { scaleY: 0 }, { scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: track, start: 'top 60%', end: 'bottom 70%', scrub: 0.5 } });
  gsap.utils.toArray<HTMLElement>('.career-v .year').forEach((y) => {
    gsap.fromTo(y.querySelector('.yr'), { y: 60 }, { y: -60, ease: 'none',
      scrollTrigger: { trigger: y, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  });
  gsap.utils.toArray<HTMLElement>('.career-v .card, .career-v .shots').forEach((c) => {
    gsap.from(c, { opacity: 0, y: 36, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: c, start: 'top 88%', toggleActions: 'play reverse play reverse' } });
  });
}

// ================= liga a versão certa =================
const mm = gsap.matchMedia();
if (!root.classList.contains('reduced')) {
  // desktop: linha do tempo fixada (CareerT, career-t.ts); devolve a limpeza ao sair do breakpoint
  mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => initTimeline());
  mm.add('(max-width: 1023.98px), (prefers-reduced-motion: reduce)', () => { initVertical(); });
}
