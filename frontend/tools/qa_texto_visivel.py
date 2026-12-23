"""Regressão: nenhum texto de revelação pode ficar oculto depois de interagir (menu, tema, idioma, âncoras, voltar ao hero).
Uso: python -I tools/qa_texto_visivel.py [url] [--shots pasta]   (dev server em http://localhost:4321)
Falha (exit 1) se algum elemento de texto do hero/seções ficar com opacity < 0.99 quando está no viewport parado."""
import sys, time
from playwright.sync_api import sync_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:4321/pt/?splash=0')
HERO = ['.hero .copy', '.hero .title', '.hero .text', '.hero .cta', '.hero .aside', '.hero .a-title', '.hero .a-text']
JS_OP = """(sels) => sels.map(s => { const e = document.querySelector(s); if (!e) return [s, null];
  let o = 1; for (let n = e; n && n !== document.documentElement; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity); return [s, +o.toFixed(3)]; })"""
JS_SEC = """() => [...document.querySelectorAll('[data-rv], [data-sec] h2, [data-sec] p')].filter(e => { if (e.closest('[data-slide]:not(.on)')) return false; const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; })
  .map(e => { let o = 1; for (let n = e; n && n !== document.documentElement; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity); return [e.className || e.tagName, +o.toFixed(3)]; }).filter(x => x[1] < 0.99)"""
fails = []
def check(p, label, hero=True, sections=True):
    time.sleep(1.2)
    if hero and p.evaluate('scrollY') < 30:  # o hero só precisa estar visível quando a página está no topo (rolando, ele some de propósito)
        for s, o in p.evaluate(JS_OP, HERO):
            if o is None or o < 0.99: fails.append(f'{label}: {s} opacity={o}')
    if sections:
        for c, o in p.evaluate(JS_SEC): fails.append(f'{label}: seção {c} opacity={o}')
def run(w, h, theme, url):
    with sync_playwright() as pw:
        b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': w, 'height': h}); p = ctx.new_page()
        errs = []; p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); p.on('pageerror', lambda e: errs.append(str(e)))
        p.add_init_script(f"try{{localStorage.setItem('theme','{theme}');sessionStorage.setItem('splashSeen','1')}}catch(e){{}}")
        p.goto(url); p.wait_for_timeout(2500)
        tag = f'{w}x{h}/{theme}'
        check(p, f"{tag} carga", sections=False)
        mb = p.locator('header.top [data-menu-toggle]')
        mb.click(); p.wait_for_timeout(1200); p.keyboard.press('Escape'); p.wait_for_timeout(1200); check(p, f'{tag} menu abrir/fechar', sections=False)
        mb.click(); p.wait_for_timeout(1200); p.locator('#menu [data-menu-link]').nth(3).click(); p.wait_for_timeout(3500); check(p, f'{tag} menu->trabalhos')
        for sel in ['[data-theme-toggle]']:
            p.locator(sel).first.evaluate('e => e.click()'); p.wait_for_timeout(500); check(p, f'{tag} tema', hero=False)
        p.evaluate("document.querySelectorAll('[data-theme-toggle]')[0].click()")
        for i in range(3):
            p.evaluate("scrollTo(0, document.body.scrollHeight * %s)" % (0.3 + i * 0.3)); p.wait_for_timeout(900)
        check(p, f'{tag} scroll longo', hero=False)
        p.evaluate("document.querySelector('a[href=\"#inicio\"]').click()"); p.wait_for_timeout(4500)
        check(p, f'{tag} volta ao hero')
        p.evaluate("window.__ST && window.__ST.refresh()"); p.wait_for_timeout(1500); check(p, f'{tag} ScrollTrigger.refresh')
        p.set_viewport_size({'width': w + 40, 'height': h}); p.wait_for_timeout(1500); check(p, f'{tag} resize')
        p.goto(url.replace('/pt/', '/en/')); p.wait_for_timeout(2500); check(p, f'{tag} EN', sections=False)
        if errs: fails.append(f'{tag} console: {errs[:3]}')
        b.close()
for w, h in [(1440, 800), (820, 1100), (390, 844)]:
    for th in ['light', 'dark']: print('run', w, th, flush=True); run(w, h, th, URL)
print('\n'.join(fails) or 'OK: textos visíveis em todas as interações'); sys.exit(1 if fails else 0)
