// Destaques em palavras-chave dentro dos textos de ui.ts/data: {{m:palavra}} = marca-texto (faixa que se pinta), {{w:palavra}} = sublinhado ondulado.
// rich() escapa o HTML e converte os tokens (use com set:html); plain() tira os tokens (para aria-label/title/meta).
// traço suave: amplitude ~2,6 px, 2 ondas, pontas arredondadas, espessura 3 px (non-scaling), esticado à largura da palavra
const WAVE = '<svg aria-hidden="true" focusable="false" viewBox="0 0 120 10" preserveAspectRatio="none"><path d="M3 5 C 13 1.4 23 1.4 33 5 S 53 8.6 63 5 S 83 1.4 93 5 S 110 8.2 117 5" fill="none" stroke="#93e522" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const rich = (s: string) => esc(s)
  .replace(/\{\{m:([^}]+)\}\}/g, '<mark class="hl">$1</mark>')
  .replace(/\{\{w:([^}]+)\}\}/g, `<span class="wavy">$1${WAVE}</span>`);
export const plain = (s: string) => s.replace(/\{\{[mw]:([^}]+)\}\}/g, '$1');
