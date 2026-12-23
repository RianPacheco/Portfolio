"""QA dos botões líquidos (scripts/liquid.ts). Uso: python -I tools/qa_liquid.py [url] [--shots pasta] [--cpu 4]
- Copiar (Contato): copia de verdade (lê o clipboard), fallback execCommand (writeText rejeitado), teclado (Enter), etiqueta "Copiado" + aria-live (sem toast).
- Go (rodapé/Contato): onda lenta e só depois navega (âncora interna); externo abre nova aba no gesto.
- Hero: véu + carregador + ✓ + salto (quadros hero-loader-*.png), cancelamento ao rolar, foco na seção.
- Quadros do copiar (repouso, gota, onda, check, respingos) e do pressionar (onda + squash) congelando as animações WAAPI.
- Pressionar: o clique segue (CTA do Hero rola até #trabalhos; seta do slider troca o slide).
- reduced-motion: sem onda/gotas; copiar só troca de estado. fps (rAF) durante o efeito com CPU throttling. Console sem erros.
Exit 1 se algo falhar."""
import sys, os
from playwright.sync_api import sync_playwright
args = sys.argv[1:]
URL = next((a for a in args if a.startswith('http')), 'http://localhost:4321/pt/?splash=0')
def opt(n, d): return args[args.index(n) + 1] if n in args else d
SHOTS = opt('--shots', os.path.join(os.path.dirname(__file__), '..', '..', 'material', 'capturas-limpeza'))
CPU = float(opt('--cpu', '4'))
os.makedirs(SHOTS, exist_ok=True)
fails, errs = [], []
FREEZE = """(t) => { const as = document.getAnimations().filter(a => { const e = a.effect && a.effect.target; return e && (e.closest('[data-liquid]') || e.closest('.lq-layer')); });
  as.forEach(a => { a.pause(); a.currentTime = Math.min(t, (a.effect.getTiming().duration || 0) + (a.effect.getTiming().delay || 0)); }); return as.length; }"""
REC = """() => { window.__fr = []; let last = performance.now(); window.__stop = 0;
  const f = (t) => { window.__fr.push(t - last); last = t; if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f); }"""

def ctx_page(b, w, h, theme='light', reduced=False, dsf=1):
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, reduced_motion='reduce' if reduced else 'no-preference')
    c.grant_permissions(['clipboard-read', 'clipboard-write'], origin='http://localhost:4321')
    p = c.new_page()
    p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); p.on('pageerror', lambda e: errs.append(str(e)))
    p.add_init_script(f"try{{localStorage.setItem('theme','{theme}');sessionStorage.setItem('splashSeen','1')}}catch(e){{}}")
    p.goto(URL); p.wait_for_timeout(2500)
    return c, p

def goto_el(p, sel):
    p.evaluate("(s) => { const e = document.querySelector(s); scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight * .5); }", sel)
    p.wait_for_timeout(1400)

def clip_of(p, sel, up=90, side=70, down=30):
    r = p.locator(sel).first.bounding_box()
    return {'x': max(0, r['x'] - side), 'y': max(0, r['y'] - up), 'width': r['width'] + 2 * side, 'height': r['height'] + up + down}

def copy_frames(p, sel, tag):
    goto_el(p, sel)
    clip = clip_of(p, sel)
    p.screenshot(path=os.path.join(SHOTS, f'liquid-{tag}-0-repouso.png'), clip=clip)
    p.evaluate("navigator.clipboard.writeText('-')")
    p.locator(sel).first.click(); p.wait_for_timeout(60)
    n = p.evaluate(FREEZE, 0)
    if n < 5: fails.append(f'{tag}: animações do copiar não nasceram ({n})')
    for t, name in [(260, '1-gota'), (480, '2-onda'), (1000, '3-check'), (1130, '4-respingos'), (1600, '5-cheio')]:
        p.evaluate(FREEZE, t); p.wait_for_timeout(50)
        p.screenshot(path=os.path.join(SHOTS, f'liquid-{tag}-{name}.png'), clip=clip)
    p.evaluate("document.getAnimations().forEach(a => a.playState === 'paused' && a.play())")
    p.wait_for_timeout(2600)
    left = p.evaluate("document.querySelectorAll('.lq-fx, .lq-tag, .lq-drop, .lq-neck').length")
    if left: fails.append(f'{tag}: sobraram {left} camadas depois do efeito')
    clip_ok = p.evaluate("(s) => getComputedStyle(document.querySelector(s)).clipPath", sel)
    if clip_ok not in ('none', ''): fails.append(f'{tag}: clip-path ficou {clip_ok}')

def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        # ---- desktop claro: copiar Contato (quadros + clipboard real) ----
        c, p = ctx_page(b, 1440, 900)
        email = p.evaluate("document.querySelector('#contato [data-liquid=copy]').dataset.copy")
        copy_frames(p, '#contato [data-liquid=copy]', 'copiar-contato')
        got = p.evaluate("navigator.clipboard.readText()")
        if got != email: fails.append(f'clipboard real: {got!r} != {email!r}')
        live = p.evaluate("[...document.querySelectorAll('[aria-live]')].map(e => e.textContent).join('|')")
        if 'Copiado' not in live: fails.append(f'aria-live sem "Copiado": {live!r}')
        if p.evaluate("!!document.querySelector('.toast')"): fails.append('toast visual ainda existe')
        # fallback: writeText rejeita -> execCommand
        p.evaluate("navigator.clipboard.writeText('-')")
        p.evaluate("() => { navigator.clipboard.writeText = () => Promise.reject(new Error('negado')); }")
        p.locator('#contato [data-liquid=copy]').first.click(); p.wait_for_timeout(150)
        fx = p.evaluate("!!document.querySelector('#contato .lq-fx-copy')")
        got = p.evaluate("navigator.clipboard.readText()")
        if got != email or not fx: fails.append(f'fallback execCommand: clipboard={got!r} efeito={fx}')
        p.evaluate("() => { delete navigator.clipboard.writeText; }")  # volta ao método do protótipo
        p.wait_for_timeout(2600)
        # teclado: Enter no botão de copiar -> mesmo efeito; foco visível preservado (não encolhe)
        p.locator('#contato [data-liquid=copy]').first.focus(); p.keyboard.press('Enter'); p.wait_for_timeout(120)
        kb = p.evaluate("(() => { const b = document.querySelector('#contato [data-liquid=copy]'); return [!!b.querySelector('.lq-fx-copy'), b.matches(':focus-visible'), getComputedStyle(b).outlineStyle]; })()")
        if not kb[0]: fails.append(f'teclado (Enter) não disparou o copiar: {kb}')
        p.wait_for_timeout(2600)
        # ---- pressionar: CTA do Hero (quadros + navegação segue) ----
        p.evaluate("scrollTo(0,0)"); p.wait_for_timeout(1500)
        sel = '.hero [data-liquid=press]'; prev = 0
        clip = clip_of(p, sel, up=20, side=30, down=20)
        p.screenshot(path=os.path.join(SHOTS, 'liquid-press-hero-0-repouso.png'), clip=clip)
        r = p.locator(sel).first.bounding_box()
        p.mouse.move(r['x'] + r['width'] * .3, r['y'] + r['height'] * .6); p.mouse.down(); p.wait_for_timeout(30)
        n = p.evaluate(FREEZE, 0)
        if n < 2: fails.append(f'press: animações não nasceram ({n})')
        for t, name in [(90, '1-esmaga'), (220, '2-onda'), (400, '3-volta')]:
            p.evaluate(FREEZE, t); p.wait_for_timeout(50)
            p.screenshot(path=os.path.join(SHOTS, f'liquid-press-hero-{name}.png'), clip=clip)
        p.evaluate("document.getAnimations().forEach(a => a.playState === 'paused' && a.play())")
        y0 = p.evaluate('scrollY'); p.mouse.up()
        for t, name in [(170, '1-veu'), (560, '2-anel'), (1100, '3-check'), (1420, '4-abre')]:
            p.wait_for_timeout(t - (0 if name.startswith('1') else prev)); prev = t
            p.screenshot(path=os.path.join(SHOTS, f'hero-loader-{name}.png'))
        p.wait_for_timeout(1200)
        st = p.evaluate("[scrollY, document.activeElement?.id, !!document.querySelector('.hero-ld'), Math.round(document.querySelector('#trabalhos').getBoundingClientRect().top)]")
        p.screenshot(path=os.path.join(SHOTS, 'hero-loader-5-destino.png'))
        if st[0] - y0 < 300 or st[1] != 'trabalhos' or st[2] or abs(st[3]) > 4: fails.append(f'Hero loader: {st}')
        # cancelamento: rolar durante o véu (antes do salto) desfaz sem saltar
        p.evaluate("scrollTo(0,0)"); p.wait_for_timeout(1500)
        p.locator(sel).first.click(); p.wait_for_timeout(250); p.mouse.wheel(0, 120); p.wait_for_timeout(500)
        st = p.evaluate("[scrollY, !!document.querySelector('.hero-ld')]")
        if st[0] > 600 or st[1]: fails.append(f'Hero loader: cancelamento falhou {st}')
        # go: link interno do rodapé (#faq) espera a onda e só depois navega
        goto_el(p, 'footer .col.l a[href="#faq"]')
        gl = 'footer .col.l a[href="#faq"]'
        p.locator(gl).scroll_into_view_if_needed(); p.wait_for_timeout(1500)
        y1 = p.evaluate('scrollY'); p.locator(gl).click(); p.wait_for_timeout(330)
        gclip = clip_of(p, gl, up=16, side=40, down=16)
        p.screenshot(path=os.path.join(SHOTS, 'liquid-go-rodape-1-enchendo.png'), clip=gclip)
        mid = p.evaluate("[scrollY, !!document.querySelector('footer .lq-going')]")
        p.wait_for_timeout(2600)
        if abs(mid[0] - y1) > 2 or not mid[1] or abs(p.evaluate('scrollY') - y1) < 300: fails.append(f'go interno: {mid} -> {p.evaluate("scrollY")}')
        # go externo (nova aba no próprio gesto)
        goto_el(p, '#contato a.val[data-liquid=go]')
        try:
            with c.expect_page(timeout=4000) as np: p.locator('#contato a.val[data-liquid=go]').first.click()
            np.value.close()
        except Exception as ex: fails.append(f'go externo não abriu nova aba: {str(ex)[:80]}')
        if p.evaluate("document.querySelectorAll('.lq-fx').length"): fails.append('press: camada .lq-fx sobrou')
        # seta do slider de Trabalhos troca o slide
        goto_el(p, '[data-show] [data-go="1"]')
        before = p.evaluate("[...document.querySelectorAll('[data-show] [data-slide]')].findIndex(s => s.classList.contains('on'))")
        p.locator('[data-show] [data-go="1"]').click(); p.wait_for_timeout(1500)
        after = p.evaluate("[...document.querySelectorAll('[data-show] [data-slide]')].findIndex(s => s.classList.contains('on'))")
        if before == after: fails.append('seta do slider não trocou o slide')
        # fps durante os efeitos (CPU throttling)
        cdp = c.new_cdp_session(p)
        goto_el(p, '#contato [data-liquid=copy]')
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': CPU})
        p.evaluate(REC); p.locator('#contato [data-liquid=copy]').first.click(); p.wait_for_timeout(2400)
        fr = [x for x in p.evaluate("() => { window.__stop = 1; return window.__fr; }")[2:] if x < 500]
        p.evaluate(REC)
        for _ in range(6): p.locator('[data-show] [data-go="1"]').hover(); p.mouse.down(); p.mouse.up(); p.wait_for_timeout(350)
        fr2 = [x for x in p.evaluate("() => { window.__stop = 1; return window.__fr; }")[2:] if x < 500]
        p.evaluate("scrollTo(0,0)"); p.wait_for_timeout(1500)
        p.evaluate(REC); p.locator('.hero [data-loader]').first.click(); p.wait_for_timeout(1900)
        fr3 = [x for x in p.evaluate("() => { window.__stop = 1; return window.__fr; }")[2:] if x < 500]
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
        for lab, f in [('copiar', fr), ('pressionar (slider)', fr2), ('hero véu+loader', fr3)]:
            if f: print(f'fps {lab} cpu {CPU}x: {1000 * len(f) / sum(f):.1f} | p95 {sorted(f)[int(len(f) * .95) - 1]:.1f} ms')
        c.close()
        # ---- rodapé escuro + mobile 390 ----
        c, p = ctx_page(b, 390, 844, theme='dark', dsf=2)
        copy_frames(p, '#contato [data-liquid=copy]', 'copiar-contato-mob-escuro')
        c.close()
        c, p = ctx_page(b, 1440, 900, theme='dark')
        copy_frames(p, '#contato [data-liquid=copy]', 'copiar-contato-escuro')
        c.close()
        # ---- reduced-motion ----
        c, p = ctx_page(b, 1440, 900, reduced=True)
        goto_el(p, '#contato [data-liquid=copy]')
        p.locator('#contato [data-liquid=copy]').first.click(); p.wait_for_timeout(200)
        st = p.evaluate("(() => ({lab: getComputedStyle(document.querySelector('#contato .lq-label') || document.body).opacity, drops: document.querySelectorAll('.lq-drop,.lq-tag,.lq-neck').length, anims: document.getAnimations().filter(a => a.effect?.target?.closest?.('[data-liquid], .lq-layer')).length}))()")
        p.screenshot(path=os.path.join(SHOTS, 'liquid-copiar-reduced.png'), clip=clip_of(p, '#contato [data-liquid=copy]'))
        if st['lab'] != '1' or st['drops'] or st['anims']: fails.append(f'reduced-motion: {st}')
        p.evaluate("scrollTo(0,0)"); p.wait_for_timeout(800)
        p.locator('.hero [data-liquid=press]').first.dispatch_event('pointerdown', {'button': 0, 'pointerType': 'mouse', 'clientX': 5, 'clientY': 5})
        if p.evaluate("document.querySelectorAll('.hero .lq-fx').length"): fails.append('reduced-motion: press criou onda')
        c.close()
        # alvos de toque >= 44 px
        c, p = ctx_page(b, 390, 844)
        small = p.evaluate("[...document.querySelectorAll('[data-liquid]')].map(e => { const a = getComputedStyle(e, '::after'); const pw = a.content !== 'none' ? parseFloat(a.width) || 0 : 0, ph = a.content !== 'none' ? parseFloat(a.height) || 0 : 0; return [e.className || e.textContent.trim(), Math.max(e.offsetWidth, pw), Math.max(e.offsetHeight, ph)]; }).filter(x => x[1] && (x[1] < 44 || x[2] < 44))")
        if small: fails.append(f'alvos < 44px: {small}')
        c.close(); b.close()
    real = [e for e in errs if 'favicon' not in e]
    if real: fails.append(f'console: {real[:5]}')
    print('\n'.join(fails) if fails else 'OK: liquid copy/press')
    sys.exit(1 if fails else 0)

main()
