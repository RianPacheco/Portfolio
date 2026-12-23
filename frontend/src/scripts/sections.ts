// Seções novas (Professor, Trabalhos, FAQ, Contato, Rodapé). Importado no Home.astro DEPOIS de main.ts:
// assim estes ScrollTriggers nascem depois do pin da Carreira e já calculam as posições com o espaço do pin.
// Regras: só transform/opacity; nada roda com reduced-motion (tudo já está visível no HTML).
import { duoMask } from './duo-mask';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initCopy } from './toast';
import { initRevealText } from './reveal-text';
gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const reduced = root.classList.contains('reduced');
const qa = <T extends Element>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];

// ---------- Copiar e-mail: toast único (scripts/toast.ts), usado no Contato e no rodapé ----------
initCopy();

// ---------- FAQ: acordeão (Enter/Espaço são nativos do <button>). A altura anima no CSS (grid-template-rows). ----------
qa<HTMLButtonElement>('#faq [data-faq-btn]').forEach((b) => {
  const p = document.getElementById(b.getAttribute('aria-controls') || '');
  b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open));
    p?.classList.toggle('is-open', open);
    // o ScrollTrigger mede de novo depois que a altura assenta (Contato e rodapé descem)
    setTimeout(() => ScrollTrigger.refresh(), reduced ? 0 : 480);
  });
});

// ---------- Menu aberto: o rodapé fica fora do <main> (que o main.ts torna inert), então também fica inert ----------
const siteFoot = document.querySelector<HTMLElement>('footer.foot');
if (siteFoot) new MutationObserver(() => siteFoot.toggleAttribute('inert', root.classList.contains('menu-open')))
  .observe(root, { attributes: true, attributeFilter: ['class'] });

// abaixo da dobra? (página aberta já rolada / recarga no meio: o que já passou não fica escondido esperando onEnter)
const below = (el: Element) => el.getBoundingClientRect().top > innerHeight * 0.88;

// ---------- Tom do Professor e do Contato ----------
// A Carreira (desktop) força html.invert enquanto está perto da tela e termina na cena "Para onde vou" (fundo do tema).
// Professor e Contato são do tom do tema: ao ficarem ativos, garantem invert = false (o data-invert do main.ts só liga/desliga
// os próprios trechos e não "limpa" o que a Carreira deixou). Trabalhos NÃO inverte mais (sem data-invert); só o Sobre usa o data-invert do main.ts.
if (!reduced) {
  qa<HTMLElement>('#professor, #faq, #contato').forEach((sec) => ScrollTrigger.create({
    trigger: sec, start: 'top 55%', end: 'bottom 55%',
    onToggle: (self) => { if (self.isActive && !root.classList.contains('in-career')) root.classList.remove('invert', 'pri'); },
  }));
}

if (!reduced) {

  // REGRA: toda animação é bidirecional e repetível (ver Decisoes do Portfolio). Entradas: descendo, entram; subindo além do gatilho, voltam.
  qa<HTMLElement>('[data-sec]').forEach((sec) => {
    const els = qa<HTMLElement>('[data-rv]', sec);
    if (!els.length) return;
    gsap.set(els.filter(below), { y: 32, opacity: 0 }); // o que já está na tela ao carregar fica visível até sair por cima
    ScrollTrigger.batch(els, { start: 'top 88%',
      onEnter: (b) => gsap.to(b, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.08, overwrite: true }),
      onLeaveBack: (b) => gsap.to(b, { y: 32, opacity: 0, duration: 0.45, ease: 'power2.out', stagger: 0.03, overwrite: true }) });
  });
  // títulos do Contato e do rodapé: revelação por blocos (reveal-text.ts, no fim deste arquivo)
}


// ---------- "Dev × Professor": palavras entram dos lados e se juntam (scrub = totalmente reversível) ----------
// Distância de scrub 1,22 viewport: 0,6 de aproximação + 0,62 de repouso, com a faixa fixa por position: sticky (CSS, sem pin do ScrollTrigger).
// reduced-motion: não roda, o HTML já está no estado final.
if (!reduced) qa<HTMLElement>('[data-duo]').forEach((el) => {
  const a = el.querySelector('.duo-a'), b = el.querySelector('.duo-b'), x = el.querySelector('.duo-x');
  const small = innerWidth < 700, k = small ? 45 : 80; // vw de deslocamento
  const wrap = el.closest<HTMLElement>('[data-duo-wrap]')!, photo = wrap.querySelector<HTMLElement>('[data-duo-photo]'), img = photo?.querySelector('img');
  const tl = gsap.timeline({ scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true } });
  tl.fromTo(a, { x: () => -k * innerWidth / 100, opacity: 0 }, { x: 0, opacity: 1, ease: 'power2.inOut', duration: 1.4 }, 0)
    .fromTo(b, { x: () => k * innerWidth / 100, opacity: 0 }, { x: 0, opacity: 1, ease: 'power2.inOut', duration: 1.4 }, 0)
    .fromTo(x, { scale: 0, rotate: -180, opacity: 0 }, { scale: 1, rotate: -12, opacity: 1, ease: 'back.out(1.6)', duration: .7 }, 1.0)
    .to({}, { duration: .5 });
  if (!photo || !img) return;
  // a pintura já está dentro das letras de "Professor" e abre por elas (scripts/duo-mask.ts)
  const canvas = photo.querySelector('canvas')!, stage = el.parentElement!;
  const draw = duoMask(stage, b as HTMLElement, img, canvas);
  // a cor transparente de "Professor" é decidida dentro do duoMask (volta a ter cor se o canvas falhar)
  const o = { p: 0 };
  tl.to(o, { p: 1, duration: 3, ease: 'sine.inOut' }, 1.9)
    .to([a, x], { opacity: 0, duration: .45, ease: 'power1.out', immediateRender: false }, 1.9)
    .fromTo(wrap.querySelector('[data-duo-quote]'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, ease: 'power2.out', duration: .8 }, 4.8)
    .to({}, { duration: 1.2 });
  tl.eventCallback('onUpdate', () => draw(o.p));
});

// ---------- Linha que se desenha com a rolagem DENTRO do FAQ (components/ScrollLine.astro) ----------
// Centrada na rolagem: traço em ~50% quando o centro do FAQ está no centro da tela; só fecha depois que o FAQ passa do centro.
if (!reduced) qa<SVGPathElement>('[data-scrollline] path').forEach((p) => {
  const sec = p.closest<HTMLElement>('.faq')!;
  // CAUSA DO "NASCE DE UMA VEZ": o GSAP arredonda valores em px de CSS (strokeDashoffset 1px -> 0px, sem meio-termo).
  // Por isso o proxy numérico + style.strokeDashoffset sem unidade (fração real, 0..1 com pathLength=1).
  const o = { v: 1 };
  gsap.to(o, { v: 0, ease: 'none', onUpdate: () => { p.style.strokeDashoffset = o.v.toFixed(4); }, scrollTrigger: { trigger: sec, start: 'top 83%', end: 'bottom 17%', scrub: 1 } });
  // Mapeamento: início com o FAQ a ~750 px abaixo do centro e fim ~750 px acima (≈2x o intervalo anterior); no meio exato do FAQ o traço está em ~50%.
  // scrub: 1 = ~1 s de atraso suave nos dois sentidos.
});

// ---------- Rodapé cobre o Contato (CSS sticky; sem pin do GSAP) ----------
// .cover (Contact.astro) ganha padding-bottom = altura do rodapé e o rodapé sobe com margem negativa; o Contato fica sticky com o FIM dele
// no fim da tela (--ch = altura do Contato). Aqui: medir as duas alturas e ligar o escurecer/recuar (--cover 0->1) à rolagem (scrub, reversível).
// reduced-motion: nada disso (fluxo normal).
const cover = document.querySelector<HTMLElement>('[data-cover]');
const contactEl = document.querySelector<HTMLElement>('#contato');
const footEl = document.querySelector<HTMLElement>('footer.foot');
if (!reduced && cover && contactEl && footEl) {
  const measure = () => {
    root.style.setProperty('--foot-h', footEl.offsetHeight + 'px');
    root.style.setProperty('--ch', contactEl.offsetHeight + 'px');
  };
  measure();
  new ResizeObserver(measure).observe(footEl); new ResizeObserver(measure).observe(contactEl);
  ScrollTrigger.addEventListener('refreshInit', measure);
  gsap.fromTo(contactEl, { '--cover': 0 }, { '--cover': 1, ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: footEl, start: 'top bottom', end: 'top top', scrub: true } });
}

// Revelação de texto reutilizável ([data-reveal="words"]) e sublinhado ondulado (.wavy): ver reveal-text.ts. Por último, para os gatilhos nascerem depois dos pins.
initRevealText();
