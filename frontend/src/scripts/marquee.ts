// Marquee de tecnologias: cor da marca só no hover (nunca acende sozinha), rótulo no hover, freio no hover, aceleração leve pela rolagem, arrasto opcional.
// A faixa SEMPRE anda (inclusive com reduced-motion, mais lenta: ver Marquee.astro). Só a aceleração pela rolagem respeita reduced-motion.
import { ScrollTrigger } from 'gsap/ScrollTrigger';
const ARRASTAVEL = false;  // true = arrastar a faixa com o mouse/dedo
const BOOST_MAX = 1.8;      // teto da aceleração pela rolagem (1 = sem efeito)
const BOOST_GANHO = 0.0012; // por px/s de rolagem

const root = document.documentElement;
const reduced = root.classList.contains('reduced');
const el = document.querySelector<HTMLElement>('[data-marquee]');
if (el) {
  const track = el.querySelector<HTMLElement>('.mq-track')!;
  const tip = el.parentElement!.querySelector<HTMLElement>('.mq-tip')!;
  let hover = false;

  const host = el.parentElement!; // .mq: o rótulo vive aqui, fora do overflow da faixa
  let tipTimer = 0;
  const show = (it: HTMLElement) => {
    const r = it.getBoundingClientRect(), b = host.getBoundingClientRect();
    tip.textContent = it.dataset.nome || '';
    const w = tip.offsetWidth;
    const x = Math.min(Math.max(r.left + r.width / 2 - b.left - w / 2, 8), b.width - w - 8);
    tip.style.transform = `translate3d(${x.toFixed(0)}px, ${(r.bottom - b.top + 4).toFixed(0)}px, 0)`;
    tip.style.opacity = '1';
  };
  const hide = () => { tip.style.opacity = '0'; };
  el.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    hover = true; const it = (e.target as HTMLElement).closest<HTMLElement>('.mq-item'); if (it) show(it);
  });
  el.addEventListener('pointerout', (e) => { if (e.pointerType !== 'touch' && (e.target as HTMLElement).closest('.mq-item')) hide(); });
  el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hover = false; });
  // toque: o 1º toque destaca a logo (cor + nome) e freia a faixa; toque fora (ou 3 s) solta
  const clearTouch = () => { el.querySelectorAll('.mq-item.on').forEach((x) => x.classList.remove('on')); hide(); hover = false; clearTimeout(tipTimer); };
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    const it = (e.target as HTMLElement).closest<HTMLElement>('.mq-item'); clearTouch(); if (!it) return;
    it.classList.add('on'); hover = true; show(it); tipTimer = window.setTimeout(clearTouch, 3000);
  });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !el.contains(e.target as Node)) clearTouch(); }, { passive: true });

  // visível? (tudo abaixo só roda na tela)
  // DESEMPENHO: scrollY e getAnimations() dentro do rAF forçavam recálculo de estilo a cada quadro, e reescrever playbackRate todo quadro
  // reenvia a animação ao compositor. Agora: posição em cache do ScrollTrigger, animação guardada, playbackRate só quando muda (assenta no alvo).
  const sp = ScrollTrigger.getScrollFunc(window);
  let visivel = false, raf = 0, last = sp(), lastT = performance.now(), rate = 1, rateSet = -1;
  let A: Animation | undefined;
  const anim = () => (A && A.playState !== 'idle' ? A : (A = track.getAnimations()[0]));
  // freio no hover + aceleração pela rolagem: playbackRate da animação CSS, suavizado
  const tick = (now: number) => {
    const y = sp(), v = Math.abs(y - last) / Math.max(1, now - lastT) * 1000; last = y; lastT = now;
    const alvo = hover ? 0 : reduced ? 1 : Math.min(BOOST_MAX, 1 + v * BOOST_GANHO);
    rate += (alvo - rate) * 0.1;
    if (Math.abs(alvo - rate) < 0.001) rate = alvo;
    const r = Math.max(rate, 0.001), a = anim();
    if (a && (r !== rateSet || a.playbackRate !== r)) { rateSet = r; a.playbackRate = r; }
    raf = visivel ? requestAnimationFrame(tick) : 0;
  };
  new IntersectionObserver(([en]) => {
    visivel = en.isIntersecting;
    if (visivel && !raf) { last = sp(); lastT = performance.now(); raf = requestAnimationFrame(tick); }
  }).observe(el);

  if (ARRASTAVEL) {
    let down = false, x0 = 0, t0 = 0;
    el.addEventListener('pointerdown', (e) => { down = true; x0 = e.clientX; t0 = (anim()?.currentTime as number) ?? 0; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => { const a = anim(); if (down && a) { a.pause(); a.currentTime = t0 - (e.clientX - x0) * 20; } });
    const up = () => { down = false; anim()?.play(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
}
