"""QA do dock flutuante: prints + checagens (tema, idioma, menu, teclado, toque, tamanho dos alvos, rolagem horizontal, console).
Uso: python -I tools/qa_dock.py [pasta_de_prints]"""
import sys, os
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '../material/dock-flutuante'
os.makedirs(OUT, exist_ok=True)
fails = []; base = 'http://localhost:4321'
def scroll(p, y): p.evaluate(f'scrollTo(0,{y})'); p.wait_for_timeout(1300)
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for (w, h, touch) in [(1440, 800, False), (820, 1100, False), (390, 844, True)]:
        for theme in ['light', 'dark']:
            for lang in ['pt', 'en']:
                if lang == 'en' and (w != 1440 or theme != 'light') and not (w == 390 and theme == 'dark'): continue
                ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, device_scale_factor=1)
                p = ctx.new_page(); errs = []
                p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); p.on('pageerror', lambda e: errs.append(str(e)))
                p.add_init_script(f"try{{localStorage.setItem('theme','{theme}');sessionStorage.setItem('splashSeen','1')}}catch(e){{}}")
                p.goto(f'{base}/{lang}/'); p.wait_for_timeout(2500)
                tag = f'{w}_{theme}_{lang}'
                dock = p.locator('.dock')
                if dock.evaluate("e => getComputedStyle(e).visibility") != 'hidden': fails.append(f'{tag}: dock visível no topo')
                scroll(p, 1800)
                if dock.evaluate("e => getComputedStyle(e).visibility") == 'hidden': fails.append(f'{tag}: dock não apareceu ao rolar')
                if p.evaluate('document.documentElement.scrollWidth > innerWidth'): fails.append(f'{tag}: scroll horizontal')
                p.screenshot(path=f'{OUT}/dock_{tag}_fechado.png')
                if not touch:
                    dock.locator('.dock-menu').hover(); p.wait_for_timeout(700)
                    p.screenshot(path=f'{OUT}/dock_{tag}_hover.png', clip={'x': max(0, w - 420), 'y': h - 140, 'width': min(420, w), 'height': 140})
                if not touch: dock.locator('.dock-menu').hover(); p.wait_for_timeout(700)
                # alvos >= 44px
                for sel in ['.theme', '.flag', '.dock-menu']:
                    for bb in [x.bounding_box() for x in dock.locator(sel).all()]:
                        if bb and (bb['width'] < 43.5 or bb['height'] < 43.5): fails.append(f'{tag}: alvo {sel} {bb["width"]:.0f}x{bb["height"]:.0f}')
                # tema (clique)
                before = p.evaluate('document.documentElement.dataset.theme')
                if not touch: dock.locator('.dock-menu').hover(); p.wait_for_timeout(500)
                dock.locator('.theme').click(); p.wait_for_timeout(1100)
                after = p.evaluate('document.documentElement.dataset.theme')
                if before == after: fails.append(f'{tag}: tema não alternou')
                dock.locator('.theme').click(); p.wait_for_timeout(300)
                # teclado: ordem de tabulação e Esc
                p.evaluate("document.activeElement.blur()"); 
                order = []
                p.locator('.dock .theme').focus()
                for _ in range(3):
                    order.append(p.evaluate("document.activeElement.className.split(' ').slice(0,2).join('.')")); p.keyboard.press('Tab')
                order.append(p.evaluate("document.activeElement.className.split(' ').slice(0,2).join('.')"))
                if order != ['it.theme', 'it.flag', 'it.flag', 'it.dock-menu']: fails.append(f'{tag}: ordem Tab {order}')
                if not touch:
                    p.screenshot(path=f'{OUT}/dock_{tag}_foco.png', clip={'x': max(0, w - 420), 'y': h - 140, 'width': min(420, w), 'height': 140})
                    p.keyboard.press('Escape'); p.wait_for_timeout(200)
                    if p.evaluate("!!document.activeElement.closest('.dock')"): fails.append(f'{tag}: Esc não recolheu o dock')
                # menu pelo dock: abre, Esc fecha
                dock.locator('.dock-menu').click(); p.wait_for_timeout(1500)
                if p.evaluate("document.documentElement.classList.contains('menu-open')") is not True: fails.append(f'{tag}: menu não abriu')
                p.screenshot(path=f'{OUT}/dock_{tag}_menu.png')
                p.keyboard.press('Escape'); p.wait_for_timeout(1300)
                if p.evaluate("document.documentElement.classList.contains('menu-open')"): fails.append(f'{tag}: Esc não fechou o menu')
                # idioma (só 1 vez por tamanho/tema pt): vai para o outro idioma e confere que o dock continua lá
                if lang == 'pt' and theme == 'light':
                    if not touch: dock.locator('.dock-menu').hover(); p.wait_for_timeout(500)
                    dock.locator('.flag').nth(1).click(); p.wait_for_timeout(2500)
                    if '/en/' not in p.url: fails.append(f'{tag}: bandeira EN não navegou')
                if errs: fails.append(f'{tag}: console {errs[:2]}')
                ctx.close()
    b.close()
print('\n'.join(fails) or 'OK dock'); sys.exit(1 if fails else 0)
