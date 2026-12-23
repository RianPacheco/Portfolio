// Só para a página de comparação /pt/paletas/ (dev). Faz duas coisas:
// 1) escreve em cada seção a etiqueta "Paleta X — hex" com o contraste REAL (cores computadas, WCAG) de cada par;
// 2) copia as cores da seção ativa para o root (cabeçalho, FAB, ampulheta, figura e cursor leem do root).
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const root = document.documentElement;
const wraps = [...document.querySelectorAll<HTMLElement>('.pal')];
const NAMES: Record<string, string> = { a: 'A azul+limão', b: 'B azul+vermelho', d: 'D roxo+verde', f: 'F índigo+laranja', atual: 'Atual (provisória)',
  n1: 'N1 azul vivo+limão', n2: 'N2 azul vivo+laranja', n3: 'N3 azul vivo+limão+laranja', n4: 'N4 azul vivo+vermelho' };

function parse(c: string): [number, number, number] {
  const m = c.match(/color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)/);
  if (m) return [+m[1] * 255, +m[2] * 255, +m[3] * 255];
  const n = c.match(/[\d.]+/g)!.map(Number);
  return [n[0], n[1], n[2]];
}
const lum = ([r, g, b]: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// cor computada de uma expressão CSS no contexto de um elemento (sonda invisível)
function colorOf(ctx: Element, expr: string, prop: 'color' | 'backgroundColor' = 'color') {
  const p = document.createElement('i'); p.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden;' + (prop === 'color' ? 'color:' : 'background-color:') + expr;
  ctx.appendChild(p); const v = getComputedStyle(p)[prop]; p.remove(); return parse(v);
}
const rate = (r: number) => (r >= 7 ? ['ok', 'AAA'] : r >= 4.5 ? ['mid', 'AA'] : r >= 3 ? ['mid', 'só grande/UI'] : ['no', 'falha']);
const chip = (name: string, r: number) => { const [cl, t] = rate(r); return `<span class="r">${name} <span class="${cl}">${r.toFixed(1)}:1 ${t}</span></span>`; };

function label(w: HTMLElement) {
  const el = w.querySelector<HTMLElement>('.pal-lbl'); if (!el) return;
  const cs = getComputedStyle(w);
  const hex = ['--c-principal', '--c-destaque', '--c-claro', '--c-escuro'].map((v) => cs.getPropertyValue(v).trim());
  const pal = w.dataset.palette || 'a';
  const ctx = (w.dataset.probe && w.querySelector(w.dataset.probe)) || w;
  const pair = (fg: string, bg: string) => ratio(colorOf(ctx, `var(${fg})`), colorOf(ctx, `var(${bg})`, 'backgroundColor'));
  let rows = '';
  if (w.dataset.probe === '.career-h') {
    rows = chip('cena clara/escura: texto', pair('--n-fg', '--n-bg')) + chip('suave', pair('--n-mute', '--n-bg')) + '<br>' +
      chip('cena principal: texto', pair('--i-fg', '--i-bg')) + chip('suave', pair('--i-mute', '--i-bg'));
  } else {
    rows = chip('texto', pair('--fg', '--bg')) + chip('suave', pair('--mute', '--bg')) + chip('acento/bg', pair('--accent', '--bg'));
  }
  // marcador "(03)": texto escuro sobre o destaque (pílula do cabeçalho de seção)
  rows += chip('escuro sobre destaque', ratio(colorOf(w, 'var(--c-escuro)'), colorOf(w, 'var(--c-destaque)')));
  // pares fixos da paleta (independem do tema): destaque/claro sobre ESCURO e PRINCIPAL, texto claro sobre o botão primário
  const c = (v: string) => colorOf(w, `var(${v})`);
  rows += '<br>' + chip('destaque s/ escuro', ratio(c('--c-destaque'), c('--c-escuro'))) + chip('destaque s/ principal', ratio(c('--c-destaque'), c('--c-principal'))) +
    chip('claro s/ principal (botão)', ratio(c('--c-lb'), c('--c-principal')));
  if (pal === 'n3') rows += chip('laranja s/ claro', ratio(c('--c-d2'), c('--c-lb'))) + chip('laranja s/ escuro', ratio(c('--c-d2'), c('--c-escuro')));
  const role = { norm: 'fundo do tema', inv: 'fundo invertido', pri: 'fundo PRINCIPAL' }[w.dataset.role || 'norm'];
  el.innerHTML = `<b><span class="sw">${hex.map((h) => `<i style="background:${h}"></i>`).join('')}</span>Paleta ${NAMES[pal]} — ${hex.join(' · ')}</b><span>${w.dataset.name} · ${role}</span><span>${rows}</span>`;
}
const relabel = () => wraps.forEach(label);
relabel();
new MutationObserver(relabel).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
document.fonts?.ready.then(relabel);

// ---- root segue a seção ativa ----
const VARS = ['--bg', '--fg', '--mute', '--line', '--accent', '--focus'];
function apply(w: HTMLElement) {
  const career = w.dataset.probe === '.career-h';
  root.classList.toggle('pal-career', career && !!w.querySelector('.career-h'));
  const cs = getComputedStyle(w);
  VARS.forEach((v) => {
    if (career && w.querySelector('.career-h') && v !== '--accent') root.style.removeProperty(v); // a Carreira alterna cenas: usa html.invert (career.ts)
    else root.style.setProperty(v, cs.getPropertyValue(v));
  });
  // a Carreira não tem mais cenas com tom próprio (cor única do root): o --accent vem da própria seção, se houver
  const ch = career ? w.querySelector<HTMLElement>('.career-h') : null;
  if (ch) root.style.setProperty('--accent', getComputedStyle(ch).getPropertyValue('--accent'));
  // acorda o que só relê cores quando class/data-theme mudam (figura do Sobre)
  root.classList.toggle('pal-sync');
}
wraps.forEach((w) => ScrollTrigger.create({ trigger: w, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => { if (s.isActive) apply(w); } }));
new MutationObserver(() => { const a = wraps.find((w) => { const r = w.getBoundingClientRect(); return r.top <= innerHeight / 2 && r.bottom > innerHeight / 2; }); if (a) apply(a); })
  .observe(root, { attributes: true, attributeFilter: ['data-theme'] });
