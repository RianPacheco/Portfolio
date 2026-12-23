// Botões líquidos (referência: Brain/08_Referencias/Liquid Copy.md). Utilitário ÚNICO, delegação de eventos no document.
//   data-liquid="copy"  + data-lq-done (texto de ui.ts): toca quando o toast.ts confirma a cópia (evento 'liquid:copied'):
//                         gota sobe e vira a etiqueta "Copiado" (ÚNICO aviso visual; leitor de tela ouve pelo aria-live do toast.ts),
//                         onda de cor entra pela direita e enche a pílula, ✓ + "Copiado" com a pílula encolhendo (clip-path),
//                         4 gotículas lentas, volta ao repouso (~2,3 s).
//   data-liquid="press" : esmaga/estica (mola curta) + onda curta partindo do ponto do toque. Sem check, sem texto.
//   data-liquid="go"    : links que levam a algum lugar (rodapé/Contato): "hover lento" (onda enche em ~0,7 s) e SÓ DEPOIS navega.
//                         Âncora interna (#...): o clique é segurado e refeito no fim (o goTo do main.ts segue igual).
//                         Externo/nova aba/mailto: também espera a onda e então abre (bloqueado -> mesma aba).
// Regras: só transform/opacity/clip-path (PC fraco); press/copy nunca fazem preventDefault/stopPropagation (navegação, goTo e slider seguem);
// o squash usa a propriedade CSS `scale` (compõe com o `transform` do hover/GSAP); camadas nascem na interação e são removidas.
// Reduced-motion (html.reduced ou preferência do sistema): sem esmagar/onda/gotas; o copiar só troca de estado (verde + ✓ + texto).
// Teclado: Enter/Espaço disparam o click nativo -> mesmo efeito, a partir do centro.
import '../styles/liquid.css';

const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const T = 2300; // duração total do copiar (ms)
const root = document.documentElement;
const reducedNow = () => root.classList.contains('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const mk = (tag: string, cls: string, parent?: Element) => { const e = document.createElement(tag); e.className = cls; parent?.appendChild(e); return e; };

type Run = { anims: Animation[]; nodes: Element[]; timers: number[] };
const copyRuns = new WeakMap<HTMLElement, Run>();
const pressedAt = new WeakMap<HTMLElement, number>();
let layer: HTMLElement | null = null;
const getLayer = () => {
  if (!layer || !layer.isConnected) { layer = mk('div', 'lq-layer', document.body); layer.setAttribute('aria-hidden', 'true'); }
  return layer;
};
const off = (el: Element) => (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true';

// ---------- PRESS ----------
function press(el: HTMLElement, cx: number | null, cy: number | null) {
  if (reducedNow() || off(el)) return;
  const r = el.getBoundingClientRect(), W = el.offsetWidth, H = el.offsetHeight;
  if (!W || !H || !r.width) return;
  // squash & stretch com mola curta (achata e alarga; volta passando do ponto)
  el.animate([{ scale: '1 1' }, { scale: '1.07 .88', offset: .2 }, { scale: '.97 1.05', offset: .48 }, { scale: '1.01 .99', offset: .74 }, { scale: '1 1' }],
    { duration: 460, easing: 'cubic-bezier(.3,.7,.4,1)' });
  // onda (coordenadas no espaço do botão: desfaz o scale do hover)
  const lx = cx == null ? W / 2 : (cx - r.left) * W / r.width, ly = cy == null ? H / 2 : (cy - r.top) * H / r.height;
  const R = Math.hypot(Math.max(lx, W - lx), Math.max(ly, H - ly));
  const fx = mk('span', 'lq-fx', el); fx.setAttribute('aria-hidden', 'true');
  const w = mk('i', 'lq-wave', fx);
  w.style.cssText = `left:${lx}px;top:${ly}px;width:${2 * R}px;height:${2 * R}px`;
  const a = w.animate([
    { transform: 'translate(-50%,-50%) scale(0)', opacity: .6 },
    { transform: 'translate(-50%,-50%) scale(.75)', opacity: .42, offset: .45 },
    { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 },
  ], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' });
  const done = () => fx.remove();
  a.onfinish = done; a.oncancel = done;
}

// ---------- GO (hover lento e depois navega) ----------
const GO_MS = 700;
const goPending = new WeakSet<HTMLElement>(), goBypass = new WeakSet<HTMLElement>();
function goFx(el: HTMLElement, cx: number | null, cy: number | null) {
  const r = el.getBoundingClientRect(), W = el.offsetWidth, H = el.offsetHeight;
  if (!W || !H || !r.width) return;
  const lx = cx == null ? W / 2 : (cx - r.left) * W / r.width, ly = cy == null ? H / 2 : (cy - r.top) * H / r.height;
  const R = Math.hypot(Math.max(lx, W - lx), Math.max(ly, H - ly));
  const fx = mk('span', 'lq-fx', el); fx.setAttribute('aria-hidden', 'true');
  const w = mk('i', 'lq-wave', fx);
  w.style.cssText = `left:${lx}px;top:${ly}px;width:${2 * R}px;height:${2 * R}px`;
  el.classList.add('lq-going');
  const total = GO_MS + 650;
  const a = w.animate([
    { transform: 'translate(-50%,-50%) scale(0)', opacity: 1, easing: 'cubic-bezier(.45,.05,.25,1)' },
    { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: GO_MS / total },
    { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: (GO_MS + 250) / total },
    { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 },
  ], { duration: total });
  const t = window.setTimeout(() => el.classList.remove('lq-going'), GO_MS + 300);
  const done = () => { fx.remove(); clearTimeout(t); el.classList.remove('lq-going'); };
  a.onfinish = done; a.oncancel = done;
}

// ---------- COPY ----------
function stopCopy(el: HTMLElement) {
  const run = copyRuns.get(el);
  if (!run) return;
  copyRuns.delete(el);
  run.timers.forEach(clearTimeout);
  run.anims.forEach((a) => { a.onfinish = null; a.cancel(); });
  run.nodes.forEach((n) => n.remove());
  el.classList.remove('lq-solid');
}

function copyFx(el: HTMLElement) {
  stopCopy(el);
  const W = el.offsetWidth, H = el.offsetHeight;
  if (!W || !H) return;
  const run: Run = { anims: [], nodes: [], timers: [] };
  copyRuns.set(el, run);
  const reduced = reducedNow();

  // camada recortada: duas ondas (clara e cheia) + rótulo ✓ "Copiado"
  const fx = mk('span', 'lq-fx lq-fx-copy', el); fx.setAttribute('aria-hidden', 'true');
  const fa = mk('i', 'lq-fill lq-fill-a', fx), fb = mk('i', 'lq-fill lq-fill-b', fx);
  const lab = mk('span', 'lq-label', fx), inn = mk('span', 'lq-in', lab);
  inn.innerHTML = CHECK; mk('b', '', inn).textContent = el.dataset.lqDone || 'OK';
  run.nodes.push(fx);
  const path = inn.querySelector('path')!;
  // largura compacta (✓ + texto + respiro); se o texto não couber, reduz só o rótulo
  const iw = inn.offsetWidth, pad = Math.min(18, H * .38);
  const k = Math.min(1, (W - 12) / iw);
  if (k < 1) inn.style.transform = `scale(${k.toFixed(3)})`;
  const cw = Math.min(W, iw * k + 2 * pad);
  // foco de teclado visível: não encolhe (o clip-path cortaria o contorno de foco)
  const s = el.matches(':focus-visible') ? 0 : Math.max(0, (W - cw) / 2);
  const xIn = `translateX(${W}px)`, xFull = `translateX(${(-.3 * W).toFixed(1)}px)`;
  const end = () => stopCopy(el);

  if (reduced) { // só troca de estado: verde + ✓ + texto, sem movimento
    fa.style.transform = fb.style.transform = xFull; lab.style.opacity = '1'; path.style.strokeDashoffset = '0';
    el.classList.add('lq-solid');
    run.timers.push(window.setTimeout(end, 1800));
    return;
  }

  const o = (ms: number) => +(ms / T).toFixed(4);
  const A = (n: Element, kf: Keyframe[], opts: KeyframeAnimationOptions = {}) => { const a = n.animate(kf, { duration: T, fill: 'both', ...opts }); run.anims.push(a); return a; };

  // 1) toque: a pílula estica para cima (mola curta)
  A(el, [{ scale: '1 1' }, { scale: '.97 1.08', offset: .3 }, { scale: '1.02 .96', offset: .65 }, { scale: '1 1' }], { duration: 480, fill: 'none', easing: 'cubic-bezier(.3,.7,.4,1)' });

  // 2) gota que se solta (pescoço fino) e vira a dica "pronto para copiar" acima do botão
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, top = r.top;
  const cs = getComputedStyle(el);
  const tone = cs.getPropertyValue('--fg').trim() || '#06257f', ink = cs.getPropertyValue('--bg').trim() || '#fff';
  const L = getLayer();
  const neck = mk('i', 'lq-neck', L); neck.style.background = tone;
  run.nodes.push(neck);
  A(neck, [
    { transform: `translate(${cx - 6}px,${top - 24}px) scaleY(0)`, transformOrigin: '50% 100%', opacity: 1 },
    { transform: `translate(${cx - 6}px,${top - 24}px) scaleY(1)`, transformOrigin: '50% 100%', opacity: 1, offset: o(160) },
    { transform: `translate(${cx - 6}px,${top - 24}px) scaleY(0)`, transformOrigin: '50% 0%', opacity: 1, offset: o(380) },
    { transform: `translate(${cx - 6}px,${top - 24}px) scaleY(0)`, opacity: 0 },
  ], { easing: 'cubic-bezier(.3,.7,.4,1)' });
  if (el.dataset.lqDone) { // a etiqueta é o ÚNICO aviso visual (sem toast): diz só "Copiado"/"Copied"
    const tag = mk('span', 'lq-tag', L); tag.textContent = el.dataset.lqDone;
    tag.style.background = tone; tag.style.color = ink;
    run.nodes.push(tag);
    const tw = tag.offsetWidth, th = tag.offsetHeight, tx = cx - tw / 2, ty = top - th - 14;
    const at = (y: number, sx: number, sy: number) => `translate(${tx}px,${ty + y}px) scale(${sx},${sy})`;
    A(tag, [
      { transform: at(th + 10, .12, .3), opacity: 0, easing: 'cubic-bezier(.3,1.45,.5,1)' },
      { transform: at(th * .5, .3, .5), opacity: 1, offset: o(110), easing: 'cubic-bezier(.3,1.45,.5,1)' },
      { transform: at(0, 1, 1), opacity: 1, offset: o(430) },
      { transform: at(0, 1, 1), opacity: 1, offset: o(1750), easing: 'cubic-bezier(.5,0,.75,0)' },
      { transform: at(-22, .9, .9), opacity: 0, offset: o(2050) },
      { transform: at(-22, .9, .9), opacity: 0 },
    ]);
  }

  // 3) onda de cor entra pela direita e enche a pílula (clara na frente, cheia logo atrás); 4) sai no fim
  const fill = (n: Element, t0: number, t1: number) => A(n, [
    { transform: xIn, opacity: 1 },
    { transform: xIn, opacity: 1, offset: o(t0), easing: 'cubic-bezier(.45,.05,.2,1)' },
    { transform: xFull, opacity: 1, offset: o(t1) },
    { transform: xFull, opacity: 1, offset: o(1850) },
    { transform: xFull, opacity: 0, offset: o(2150) },
    { transform: xFull, opacity: 0 },
  ]);
  fill(fa, 150, 560); fill(fb, 240, 660);
  run.timers.push(window.setTimeout(() => el.classList.add('lq-solid'), 660), window.setTimeout(() => el.classList.remove('lq-solid'), 1900));

  // 4) ✓ + "Copiado" e a pílula encolhe para a forma compacta (morph de largura por clip-path)
  A(lab, [
    { opacity: 0, transform: 'translateY(6px)' },
    { opacity: 0, transform: 'translateY(6px)', offset: o(640), easing: 'cubic-bezier(.2,.9,.2,1)' },
    { opacity: 1, transform: 'none', offset: o(900) },
    { opacity: 1, transform: 'none', offset: o(1820) },
    { opacity: 0, transform: 'none', offset: o(2000) },
    { opacity: 0, transform: 'none' },
  ]);
  A(path, [{ strokeDashoffset: 1 }, { strokeDashoffset: 1, offset: o(680), easing: 'cubic-bezier(.3,.7,.3,1)' }, { strokeDashoffset: 0, offset: o(980) }, { strokeDashoffset: 0 }]);
  if (s > 1) {
    const rr = 'round 999px';
    A(el, [
      { clipPath: `inset(0px 0px 0px 0px ${rr})` },
      { clipPath: `inset(0px 0px 0px 0px ${rr})`, offset: o(620), easing: 'cubic-bezier(.3,1.35,.5,1)' },
      { clipPath: `inset(0px ${s}px 0px ${s}px ${rr})`, offset: o(1000) },
      { clipPath: `inset(0px ${s}px 0px ${s}px ${rr})`, offset: o(1820), easing: 'cubic-bezier(.5,0,.2,1)' },
      { clipPath: `inset(0px 0px 0px 0px ${rr})`, offset: o(2200) },
      { clipPath: `inset(0px 0px 0px 0px ${rr})` },
    ], { fill: 'none' });
  }

  // 5) respingos: 4 gotículas voam para o canto superior direito e somem (lentas o bastante para serem vistas: ~0,9 s cada)
  const ox = cx + cw / 2 - 10, oy = top + 6;
  [[16, -26, 7], [30, -12, 5], [8, -40, 4], [36, -32, 3]].forEach(([dx, dy, d], i) => {
    const g = mk('i', 'lq-drop', L) as HTMLElement; g.style.width = g.style.height = d + 'px';
    run.nodes.push(g);
    const t0 = 780 + i * 45;
    A(g, [
      { transform: `translate(${ox}px,${oy}px) scale(.4)`, opacity: 0 },
      { transform: `translate(${ox}px,${oy}px) scale(.4)`, opacity: 1, offset: o(t0), easing: 'cubic-bezier(.2,.8,.3,1)' },
      { transform: `translate(${ox + dx}px,${oy + dy}px) scale(1)`, opacity: 1, offset: o(t0 + 460), easing: 'ease-in' },
      { transform: `translate(${ox + dx * 1.25}px,${oy + dy * 1.3}px) scale(.3)`, opacity: 0, offset: o(t0 + 920) },
      { transform: `translate(${ox + dx * 1.25}px,${oy + dy * 1.3}px) scale(.3)`, opacity: 0 },
    ]);
  });

  run.anims[run.anims.length - 1].onfinish = end;
}

// ---------- init idempotente (delegação; sobrevive a HMR sem duplicar ouvintes) ----------
export function initLiquid() {
  const w = window as unknown as { __lqInit?: boolean };
  if (w.__lqInit) return;
  w.__lqInit = true;
  const pick = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>('[data-liquid="press"]') ?? null;
  // mouse/caneta: já no pointerdown (resposta imediata); toque: no click (um arrasto do Lenis não dispara onda)
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.pointerType === 'touch') return;
    const el = pick(e); if (!el) return;
    pressedAt.set(el, performance.now());
    press(el, e.clientX, e.clientY);
  }, { capture: true, passive: true });
  document.addEventListener('click', (e) => {
    const el = pick(e); if (!el) return;
    if (e.detail !== 0 && performance.now() - (pressedAt.get(el) ?? -1e9) < 1500) return; // já tocou no pointerdown
    const kb = e.detail === 0; // teclado (Enter/Espaço): a partir do centro
    press(el, kb ? null : e.clientX, kb ? null : e.clientY);
  }, { capture: true, passive: true });
  // "go": onda lenta e depois navega. Clique modificado (nova aba/janela) e reduced-motion: nativo, direto.
  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-liquid="go"]');
    if (!el) return;
    if (goBypass.has(el)) { goBypass.delete(el); return; } // o clique refeito no fim: segue para o goTo do main.ts
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reducedNow()) return;
    const href = el.getAttribute('href') || '';
    const internal = href.startsWith('#') && !el.hasAttribute('target');
    if (internal) {
      e.preventDefault(); e.stopImmediatePropagation(); // segura a navegação interna até a onda encher
      if (goPending.has(el)) return; // clique repetido durante a espera: ignora
      goPending.add(el);
      window.setTimeout(() => { goPending.delete(el); goBypass.add(el); el.click(); }, GO_MS);
    } else if (href) {
      // externo/mailto: também espera a onda (pedido do Rian). window.open ~0,75 s depois ainda conta como gesto do usuário;
      // se o navegador bloquear (retorna null), abre na mesma aba para o clique não se perder.
      e.preventDefault(); e.stopImmediatePropagation();
      if (goPending.has(el)) return;
      goPending.add(el);
      const url = (el as HTMLAnchorElement).href, blank = el.getAttribute('target') === '_blank';
      window.setTimeout(() => {
        goPending.delete(el);
        const tab = blank ? window.open(url, '_blank') : null;
        if (tab) tab.opener = null; else window.location.assign(url);
      }, GO_MS + 80);
    }
    const kb = e.detail === 0;
    goFx(el, kb ? null : e.clientX, kb ? null : e.clientY);
  }, { capture: true });
  document.addEventListener('liquid:copied', (e) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-liquid="copy"]');
    if (el) copyFx(el);
  });
}
