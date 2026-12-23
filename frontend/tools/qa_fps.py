"""Mede fps da rolagem por seção (Playwright headless + CPU throttling via CDP). Uso: python -I tools/qa_fps.py [url] [--cpu 4] [--only desk|mob] [--runs 1]
Rola com a roda do mouse (Lenis) do topo ao fim, grava o intervalo de cada requestAnimationFrame e o scrollY daquele quadro,
e agrupa pela seção que ocupa o centro da tela. Saída: fps médio (quadros / tempo) e p95 do intervalo (ms) por seção."""
import sys, json, statistics
from playwright.sync_api import sync_playwright

args = sys.argv[1:]
URL = next((a for a in args if a.startswith('http')), 'http://localhost:4321/pt/?splash=0')
def opt(name, default):
    return args[args.index(name) + 1] if name in args else default
CPU = float(opt('--cpu', '4')); ONLY = opt('--only', ''); RUNS = int(opt('--runs', '1')); CSS = opt('--css', '')
SECS = [('hero', '#inicio'), ('sobre', '#sobre'), ('carreira', '#carreira'), ('professor', '#professor'), ('trabalhos', '#trabalhos'),
        ('marquee', 'section.mq'), ('faq', '#faq'), ('contato', '[data-cover]'), ('rodape', 'footer.foot')]
REC = """() => { window.__fr = []; let last = performance.now();
  const f = (t) => { window.__fr.push([t - last, scrollY]); last = t; if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f); }"""
TOPS = "(secs) => secs.map(([n, s]) => { const e = document.querySelector(s); return [n, e ? e.getBoundingClientRect().top + scrollY : null]; })"

def run(pw, w, h, dsf):
    # GPU real (no PC do Rian: Intel HD 4600 via D3D11); --soft = SwiftShader (rasterização por software, padrão do headless)
    b = pw.chromium.launch(args=[] if '--soft' in args else ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf)
    p = ctx.new_page()
    cdp = ctx.new_cdp_session(p)
    p.goto(URL)
    if CSS: p.add_style_tag(content=CSS)  # --css "...": experimento A/B (ex.: desligar um efeito e ver o ganho)
    p.wait_for_timeout(4500)         # intro + idleRun (afterSplash: figura, ampulheta, parallax)
    p.evaluate("scrollTo(0,0)"); p.wait_for_timeout(800)
    tops = [t for t in p.evaluate(TOPS, SECS) if t[1] is not None]
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': CPU})
    p.mouse.move(w * 0.5, h * 0.5)
    p.evaluate(REC)
    maxy = p.evaluate("document.documentElement.scrollHeight - innerHeight")
    for _ in range(4000):
        p.mouse.wheel(0, 90); p.wait_for_timeout(45)
        if p.evaluate("scrollY") >= maxy - 4: break
    p.wait_for_timeout(600)
    fr = p.evaluate("() => { window.__stop = 1; return window.__fr; }")
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
    b.close()
    out = {}
    for dt, y in fr[2:]:
        c = y + h / 2; name = tops[0][0]
        for n, t in tops:
            if c >= t: name = n
        out.setdefault(name, []).append(dt)
    res = {}
    for n, _ in SECS:
        d = out.get(n)
        if not d or len(d) < 5: continue
        d = [x for x in d if x < 500]
        res[n] = (round(1000 * len(d) / sum(d), 1), round(sorted(d)[int(len(d) * .95) - 1], 1), len(d))
    allf = [x for v in out.values() for x in v if x < 500]
    res['TOTAL'] = (round(1000 * len(allf) / sum(allf), 1), round(sorted(allf)[int(len(allf) * .95) - 1], 1), len(allf))
    return res

with sync_playwright() as pw:
    for label, (w, h, dsf) in [('desk 1440x900', (1440, 900, 1)), ('mob 390x844', (390, 844, 2))]:
        if ONLY and not label.startswith(ONLY): continue
        def safe():  # o dev server pode recarregar a página (HMR) no meio: tenta de novo
            for k in range(4):
                try: return run(pw, w, h, dsf)
                except Exception as ex:
                    if k == 3: raise
                    print('  (recarga no meio, repetindo)', str(ex)[:60])
        rs = [safe() for _ in range(RUNS)]
        print(f'== {label} (cpu {CPU}x) == secao: fps | p95 ms | quadros')
        for n in rs[0]:
            vals = [r[n] for r in rs if n in r]
            print(f'  {n:10s} {statistics.mean(v[0] for v in vals):6.1f} | {statistics.mean(v[1] for v in vals):6.1f} | {vals[0][2]}')
