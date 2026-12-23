// Carreira, LINHA DO TEMPO (desktop >= 1024 px, sem reduced-motion). Ref.: Tracing Art (Getty). Marcação: components/CareerT.astro.
// Motor: stage fixado (pin) e a rolagem vertical vira uma posição lateral contínua `pos` (0..N-1),
// com pausa em cada ano (dwell) e amortecimento (~0,8 s). Tudo deriva de `pos` => reversível por construção (subir desfaz exatamente).
//  • fundo: 3 camadas (trás/meio/frente) andam para o lado em velocidades diferentes (um transform por camada);
//  • imagem central: crossfade + leve deslize lateral entre o ano que sai e o que entra;
//  • ano (rodapé da cena): odômetro troca quando Math.round(pos) muda; a linha fina mostra o progresso; aria-live anuncia o ano;
//  • legenda e texto: revelação por barras (reveal-text.ts, revealBlocks) a cada troca, reverte no que sai.
// Também cuida da trava de tom (tone-lock/in-career/bg-fade) e a entrada por camadas vinda do Sobre.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { revealBlocks } from './reveal-text';
gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const D = 0.8, M = 1.3;      // tempo de pausa em cada ano e de passagem entre anos (unidades relativas da rolagem)
const SCREENS_PER_UNIT = 0.5; // altura de rolagem do pin = (N*D + (N-1)*M) * 0,5 telas
const FIG_SLIDE = 7;          // deslize lateral da imagem central na troca (vw por período)

export function initTimeline() {
  const stage = document.querySelector<HTMLElement>('.career-t .stage-t');
  if (!stage) return;
  const layers = [...stage.querySelectorAll<HTMLElement>('.tl-layer')].map((el) => ({ el, sp: Number(el.dataset.sp) || 1, last: '' }));
  const figs = [...stage.querySelectorAll<HTMLElement>('.tl-fig')].map((el) => ({ el, last: '' }));
  const arts = [...stage.querySelectorAll<HTMLElement>('.tl-p')];
  const reveals = arts.map((a) => [...a.querySelectorAll<HTMLElement>('[data-reveal="blocks-manual"]')].map((el) => revealBlocks(el)));
  const col = stage.querySelector<HTMLElement>('.tl-col')!;
  const fillL = stage.querySelector<HTMLElement>('.tl-line.l i')!, fillR = stage.querySelector<HTMLElement>('.tl-line.r i')!;
  const live = stage.querySelector<HTMLElement>('.tl-live')!;
  const years = [...col.children].map((s) => s.textContent || '');
  const N = arts.length;
  let pos = 0, target = 0, dirty = true, act = -1, shown = -1, lastF = -1;

  const T = N * D + (N - 1) * M;
  const toPos = (u: number) => {
    let t = u * T;
    for (let k = 0; k < N; k++) {
      if (t < D) return k; t -= D;
      if (k < N - 1) { if (t < M) { const e = t / M; return k + e * e * (3 - 2 * e); } t -= M; }
    }
    return N - 1;
  };

  // troca de ano: odômetro (rolagem vertical do número), aria-live, artigo ativo
  function setActive(k: number) {
    if (k === act) return;
    const first = act < 0; act = k;
    arts.forEach((a, i) => a.classList.toggle('on', i === k));
    gsap.to(col, { yPercent: -100 * k / N, duration: first ? 0 : 0.6, ease: 'power3.inOut', overwrite: true });
    live.textContent = `${live.dataset.label || ''} ${years[k]}`;
  }
  // revelação do texto: só quando a cena está na tela (shown = índice revelado; -1 = nenhum)
  function setShown(k: number) {
    if (k === shown) return;
    if (shown >= 0) reveals[shown].forEach((r) => r.reverse());
    shown = k; infos?.classList.toggle('hid', k < 0); // fora da cena o bloco de texto some (sem barras cobrindo à mostra)
    if (k >= 0) reveals[k].forEach((r) => r.play());
  }

  function render() {
    for (const L of layers) {
      const v = `translate3d(${(-pos * L.sp * 100).toFixed(3)}vw,0,0)`;
      if (v !== L.last) { L.last = v; L.el.style.transform = v; }
    }
    figs.forEach((f, k) => {
      const off = k - pos, a = Math.abs(off);
      const s = clamp(a / 0.6), op = a >= 1 ? 0 : 1 - s * s * (3 - 2 * s);
      const key = op === 0 ? '0' : `${op.toFixed(3)}|${off.toFixed(4)}`;
      if (key === f.last) return; f.last = key;
      f.el.style.opacity = op.toFixed(3);
      if (op > 0) f.el.style.transform = `translate3d(${(off * FIG_SLIDE).toFixed(3)}vw,0,0) scale(${(1 - 0.05 * Math.min(1, a)).toFixed(4)})`;
    });
    const f = +(pos / Math.max(1, N - 1)).toFixed(4);
    if (f !== lastF) { lastF = f; fillL.style.transform = `scaleX(${clamp(f * 2)})`; fillR.style.transform = `scaleX(${clamp(f * 2 - 1)})`; }
    setActive(Math.round(pos));
    dirty = false;
  }

  const st = ScrollTrigger.create({
    trigger: stage.parentElement!, start: 'top top', end: () => '+=' + Math.round(T * SCREENS_PER_UNIT * innerHeight),
    pin: stage, anticipatePin: 1, invalidateOnRefresh: true,
    onUpdate: (self) => { target = toPos(self.progress); },
    onRefresh: () => { dirty = true; },
  });

  // ---- ENTRADA por camadas (scrub, reversível): enquanto a seção sobe até o pin, imagem/texto chegam de baixo (+14% da tela), o fundo
  // um pouco menos (+8%) e o indicador de ano mais atrás e mais devagar (+35% + fade). Igual à entrada anterior (transição Sobre -> Carreira).
  const sec = stage.closest('section')!;
  // carrega (e decodifica) as fotos antes de a linha do tempo aparecer: sem cartão em branco no meio da rolagem
  new IntersectionObserver((es, obs) => { if (!es[0].isIntersecting) return; obs.disconnect();
    stage.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; i.decode?.().catch(() => {}); });
  }, { rootMargin: '150% 0px' }).observe(sec);
  const center = stage.querySelector('.tl-center'), infos = stage.querySelector('.tl-infos'), year = stage.querySelector('.tl-year'), bg = stage.querySelector('.tl-bg');
  gsap.set([center, infos, year], { xPercent: -50, x: 0 });
  const sc = { trigger: sec, start: 'top bottom', end: 'top top', scrub: 0.8, invalidateOnRefresh: true };
  const ins = [
    gsap.fromTo([center, infos], { y: () => innerHeight * 0.14 }, { y: 0, ease: 'none', scrollTrigger: { ...sc } }),
    gsap.fromTo(bg, { y: () => innerHeight * 0.08 }, { y: 0, ease: 'none', scrollTrigger: { ...sc } }),
    gsap.fromTo(year, { y: () => innerHeight * 0.35, opacity: 0 }, { y: 0, opacity: 1, ease: 'none', scrollTrigger: { ...sc } }),
  ];

  // ---- TOM: a Carreira tem UMA cor de fundo (a do Sobre). html.tone-lock impede o
  // data-invert do Sobre de trocar o tom no caminho; html.in-career desliga a transição de cor no pin; saída por baixo = tom da seção seguinte.
  const toneOf = (el: Element | null | undefined) => {
    const e = el as HTMLElement | null; const inv = !!e?.hasAttribute('data-invert'); return [inv, inv && e!.dataset.invert === 'pri'] as const;
  };
  const [prevInv, prevPri] = toneOf(sec.previousElementSibling), [nextInv, nextPri] = toneOf(sec.nextElementSibling);
  let inCareer = false, locked = false, fadeT = 0;
  const setTone = (inv: boolean, pri: boolean) => {
    if (root.classList.contains('invert') !== inv) root.classList.toggle('invert', inv);
    if (root.classList.contains('pri') !== pri) root.classList.toggle('pri', pri);
  };
  const tick = (_t: number, dt: number) => {
    const d = target - pos;
    if (Math.abs(d) > 1e-4) { pos += d * (1 - Math.exp(-Math.min(dt, 100) / 260)); if (Math.abs(target - pos) < 1e-4) pos = target; dirty = true; }
    if (dirty) render();
    // st.scroll(): posição em cache do ScrollTrigger (scrollY aqui, depois do render(), forçava recálculo de estilo a cada quadro)
    const y = st.scroll(), top = st.start, end = st.end + innerHeight * 0.45;
    // texto revelado só com a cena visível (chegando: a partir de ~70% da tela; saindo: até a cena deixar a tela)
    setShown(y >= top - innerHeight * 0.7 && y <= st.end + innerHeight ? act : -1);
    const pinZone = y >= top && y <= st.end;
    const lock = y >= top - innerHeight && y <= end;
    if (pinZone !== inCareer) { inCareer = pinZone; root.classList.toggle('in-career', pinZone); }
    if (lock !== locked) {
      locked = lock; root.classList.toggle('tone-lock', lock);
      const [inv, pri] = lock || y < top ? [prevInv, prevPri] : [nextInv, nextPri];
      if (root.classList.contains('invert') !== inv || root.classList.contains('pri') !== pri) {
        root.classList.add('bg-fade'); setTone(inv, pri);
        clearTimeout(fadeT); fadeT = window.setTimeout(() => root.classList.remove('bg-fade'), 1000);
      }
    }
  };
  gsap.ticker.add(tick);
  pos = target = toPos(st.progress); dirty = true;

  return () => { // ao sair do modo desktop (resize para tablet/celular)
    gsap.ticker.remove(tick); root.classList.remove('in-career', 'tone-lock', 'bg-fade');
    st.kill(); ins.forEach((tw) => { tw.scrollTrigger?.kill(); tw.kill(); });
    setShown(-1);
    gsap.set([center, infos, year, bg, col], { clearProps: 'transform,opacity' });
    [...layers, ...figs].forEach((o) => { o.el.style.transform = ''; o.el.style.opacity = ''; });
    fillL.style.transform = fillR.style.transform = '';
  };
}
