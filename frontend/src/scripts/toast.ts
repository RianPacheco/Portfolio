// Copiar (data-copy) + aviso para leitor de tela. O toast visual foi removido em 2026-12-19: o único aviso visual do copiar é a etiqueta "Copiado" do liquid.ts.
// Copia texto: Clipboard API; sem ela (http, permissão negada, navegador antigo) cai no execCommand com textarea temporário.
async function writeText(s: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(s); return true; } catch { /* tenta o fallback */ }
  const prev = document.activeElement as HTMLElement | null;
  const ta = document.createElement('textarea');
  ta.value = s; ta.setAttribute('readonly', ''); ta.setAttribute('aria-hidden', 'true');
  // o site inteiro tem user-select: none (global.css): o textarea precisa liberar a seleção para o select() funcionar
  ta.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none;-webkit-user-select:text;user-select:text';
  document.body.appendChild(ta);
  let ok = false;
  try { ta.select(); ta.setSelectionRange(0, s.length); ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  prev?.focus?.({ preventScroll: true });
  return ok;
}
// Aviso SÓ para leitor de tela (região aria-live invisível): o copiar não usa mais o toast visual (pedido do Rian, 2026-12-19).
let sr: HTMLElement | null = null;
export function announce(text: string) {
  if (!sr || !sr.isConnected) {
    sr = document.createElement('div');
    sr.className = 'sr-only'; sr.setAttribute('role', 'status'); sr.setAttribute('aria-live', 'polite'); sr.setAttribute('aria-atomic', 'true');
    document.body.appendChild(sr);
  }
  const r = sr;
  r.textContent = ''; // zera para anunciar de novo em cliques repetidos
  requestAnimationFrame(() => { r.textContent = text; });
}
// Botões [data-copy] (valor) + data-lq-done (texto "Copiado"): copia; no sucesso anuncia (aria-live) e dispara 'liquid:copied'
// no botão (a etiqueta flutuante "Copiado" do liquid.ts é o único aviso visual). Chamado uma vez por página.
export function initCopy() {
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    if (await writeText(b.dataset.copy || '')) { announce(b.dataset.lqDone || 'OK'); b.dispatchEvent(new CustomEvent('liquid:copied', { bubbles: true })); }
  }));
}
