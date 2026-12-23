// Parallax sutil por atributo: data-parallax="0.15" (velocidade relativa).
//   positivo = o elemento anda MAIS DEVAGAR que a página (fica para trás); negativo = mais rápido.
//   Curso máximo = velocidade × meia altura da tela (0.2 em 800 px de tela ≈ ±80 px). No mobile (≤820 px) vale metade.
//   Opcionais: data-parallax-max="32" (teto em px, ex.: fundo com pouca sobra), data-parallax-min="1024" (só a partir dessa largura).
// Canal: a propriedade CSS `translate` (separada de `transform`). Assim não disputa y/opacity/filter com as entradas do GSAP,
// com o figure.ts nem com o scrub do hero, e nenhum overwrite/killTweensOf/clearProps desliga o parallax.
// Sem scrub extra: o progresso já vem suavizado pelo Lenis (mesmo lerp do resto do site).
// Nunca roda: com reduced-motion, dentro da Carreira (#carreira, pinada) nem no rodapé.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

export function initParallax() {
  const root = document.documentElement;
  if (root.classList.contains('reduced') || /[?&]parallax=0\b/.test(location.search)) return; // ?parallax=0: QA/comparação de fps
  const mm = gsap.matchMedia();
  mm.add({ small: '(max-width: 820px)', ok: '(prefers-reduced-motion: no-preference)' }, (ctx) => {
    if (!ctx.conditions!.ok) return;
    const k = ctx.conditions!.small ? 0.5 : 1;
    const els = [...document.querySelectorAll<HTMLElement>('[data-parallax]')]
      .filter((el) => !el.closest('#carreira, footer') && innerWidth >= Number(el.dataset.parallaxMin || 0));
    const sts = els.map((el) => {
      const speed = Number(el.dataset.parallax) || 0;
      const cap = Number(el.dataset.parallaxMax || 0);
      const amp = () => { const a = Math.abs(speed) * innerHeight * 0.5 * k; return Math.sign(speed) * (cap ? Math.min(cap, a) : a); };
      // hero: começa parado no topo (0) e só se desloca ao descer; Sobre: a cena é sticky, o gatilho é a seção inteira
      const hero = el.closest<HTMLElement>('.hero');
      const sec = hero || el.closest<HTMLElement>('#sobre') || el;
      let last = NaN;
      const apply = (p: number) => {
        const y = Math.round((hero ? p * 2 : (p - 0.5) * 2) * amp() * 4) / 4; // passos de 0,25 px: menos repinturas
        if (y !== last) { last = y; el.style.translate = `0 ${y}px`; }
      };
      return ScrollTrigger.create({
        trigger: sec, start: hero ? 'top top' : 'top bottom', end: 'bottom top',
        onUpdate: (self) => apply(self.progress),
        onRefresh: (self) => apply(self.progress),
        // will-change só enquanto o trecho está na tela
        onToggle: (self) => { el.style.willChange = self.isActive ? 'translate' : ''; },
      });
    });
    return () => { sts.forEach((s) => s.kill()); els.forEach((el) => { el.style.translate = ''; el.style.willChange = ''; }); };
  });
}
