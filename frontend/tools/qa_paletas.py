"""Folhas de comparação das paletas (dev): python -I tools/qa_paletas.py [n1 n2 n3 n4 a ...]
Gera ../material/paletas/folha-<pal>.jpg (desktop 1440x800, claro e escuro, 9 quadros) e, se houver n1..n4, folha-n-comparativo.jpg.
Requer o dev server em http://localhost:4321 e Playwright + Pillow (Python do sistema)."""
import sys, os, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'material', 'paletas'); os.makedirs(OUT, exist_ok=True)
BASE = 'http://localhost:4321/pt/paletas/'
W, H = 1440, 800
pals = sys.argv[1:] or ['n1', 'n2', 'n3', 'n4']
TITLES = {'a': 'A azul + limão (referência)', 'n1': 'N1 azul vivo #0047f7 + limão', 'n2': 'N2 azul vivo #0047f7 + laranja', 'n3': 'N3 azul vivo + limão + laranja (2º destaque)', 'n4': 'N4 azul vivo + vermelho da regra'}
def font(sz):
    for f in ('arial.ttf', 'C:/Windows/Fonts/arial.ttf'):
        try: return ImageFont.truetype(f, sz)
        except Exception: pass
    return ImageFont.load_default()

def frames(p):
    """lista (nome, y) dos 9 quadros: centro de cada seção + 2 cenas da Carreira"""
    return p.evaluate("""() => {
      const out = []; const ws = [...document.querySelectorAll('.pal')];
      const abs = (e) => e.getBoundingClientRect().top + scrollY;
      for (const w of ws) {
        const n = w.dataset.name; const top = abs(w);
        if (n === 'Carreira') {
          const pin = w.querySelector('.pin-spacer') || w; const h = pin.getBoundingClientRect().height; const t = abs(pin);
          out.push(['carreira-a', t + 5]); out.push(['carreira-b', t + h * 0.55]);
        } else if (n === 'Rodapé') out.push([n, document.documentElement.scrollHeight - innerHeight]);
        else out.push([n, top + (n === 'Sobre' ? 60 : n === 'Contato' ? 0.3 * Math.max(0, w.offsetHeight - innerHeight) : 2)]);
      }
      return out; }""")

def shoot(pw, pal):
    b = pw.chromium.launch(); res = {}
    for theme in ('light', 'dark'):
        ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        p = ctx.new_page(); errs = []
        p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); p.on('pageerror', lambda e: errs.append(str(e)))
        p.add_init_script(f"try{{localStorage.setItem('theme','{theme}');sessionStorage.setItem('splashSeen','1')}}catch(e){{}}")
        p.goto(f'{BASE}?pal={pal}'); p.wait_for_timeout(3000)
        fl = frames(p); imgs = []
        for name, y in fl:
            p.evaluate(f'scrollTo(0,{y})'); p.wait_for_timeout(2600 if name == 'Sobre' else 1500)
            imgs.append((name, Image.open(io.BytesIO(p.screenshot(type='jpeg', quality=85))).convert('RGB')))
        res[theme] = imgs
        if errs: print(pal, theme, 'erros de console:', errs[:3])
        ctx.close()
    b.close(); return res

def sheet(pal, res):
    k = 3; tw = 600; th = tw * H // W; pad = 10; hdr = 36; sec = 28
    rows = 3; Wd = k * tw + (k + 1) * pad
    Ht = 70 + 2 * (sec + rows * (th + pad)) + pad
    im = Image.new('RGB', (Wd, Ht), (17, 17, 17)); d = ImageDraw.Draw(im)
    d.text((pad, 14), f'Paleta {TITLES[pal]} - 1440x800 (9 quadros)', fill='white', font=font(26))
    y = 60
    for theme, lab in (('light', 'Desktop - tema claro'), ('dark', 'Desktop - tema escuro')):
        d.text((pad, y), lab, fill=(220, 220, 220), font=font(16)); y += sec
        for i, (n, fr) in enumerate(res[theme]):
            im.paste(fr.resize((tw, th), Image.LANCZOS), (pad + (i % k) * (tw + pad), y + (i // k) * (th + pad)))
        y += rows * (th + pad)
    im.save(os.path.join(OUT, f'folha-{pal}.jpg'), quality=88)

def comparativo(allres):
    ps = [p for p in ('n1', 'n2', 'n3', 'n4') if p in allres]
    tw = 700; th = tw * H // W; pad = 10
    im = Image.new('RGB', (2 * tw + 3 * pad, 60 + len(ps) * (th + 30 + pad)), (17, 17, 17)); d = ImageDraw.Draw(im)
    d.text((pad, 14), 'N1..N4 lado a lado - Hero, tema claro (esq.) e escuro (dir.)', fill='white', font=font(24))
    y = 56
    for p in ps:
        d.text((pad, y), TITLES[p], fill=(220, 220, 220), font=font(16)); y += 24
        for j, t in enumerate(('light', 'dark')):
            im.paste(allres[p][t][0][1].resize((tw, th), Image.LANCZOS), (pad + j * (tw + pad), y))
        y += th + pad + 6
    im.save(os.path.join(OUT, 'folha-n-comparativo.jpg'), quality=88)

with sync_playwright() as pw:
    allres = {}
    for pal in pals:
        allres[pal] = shoot(pw, pal); sheet(pal, allres[pal]); print('ok', pal)
    if any(p.startswith('n') for p in pals): comparativo(allres)
