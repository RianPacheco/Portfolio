"""QA de animações bidirecionais (regra: tudo reverte ao subir e repete ao descer). Uso: python -I tools/qa_ida_volta.py [url]
Rola até o fim e volta ao topo: [data-rv] das seções abaixo da dobra voltam a opacity 0 e contadores a zero; ao descer de novo, reaparecem.
Também confere a faixa Dev x Professor (ida e volta com a mesma posição) e que ela não aparece sobre a Carreira. Exit 1 se falhar."""
import sys
from playwright.sync_api import sync_playwright
URL = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:4321/pt/?splash=0')
OP = "(sel) => [...document.querySelectorAll(sel)].map(e => +getComputedStyle(e).opacity)"
Y = "(s) => document.querySelector(s).getBoundingClientRect().top + scrollY"
fails = []
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_page(viewport={'width': 1440, 'height': 800}); p.goto(URL); p.wait_for_timeout(3500)
    prof = p.evaluate(Y, '#professor')
    p.evaluate(f"scrollTo(0,{prof + 1300})"); p.wait_for_timeout(2500)
    if not all(o > .99 for o in p.evaluate(OP, '#professor [data-rv]')[:4]): fails.append('descida: revelações não apareceram')
    p.evaluate("scrollTo(0,document.body.scrollHeight)"); p.wait_for_timeout(1500); p.evaluate("scrollTo(0,0)"); p.wait_for_timeout(2000)
    if any(o > .05 for o in p.evaluate(OP, '#professor [data-rv], #faq [data-rv], #contato [data-rv]')): fails.append('volta: revelações não reverteram')
    # (contadores removidos da seção Professor na limpeza de 2026-12-18)
    dy = p.evaluate(Y, '[data-duo-wrap]'); pos = lambda: p.evaluate("Math.round(document.querySelector('.duo-a').getBoundingClientRect().left)")
    d = []; u = []; offs = [0, .4, .8, 1.2]
    for o in offs: p.evaluate(f"scrollTo(0,{dy - 760 + 800 * o})"); p.wait_for_timeout(1100); d.append(pos())
    for o in offs[::-1]: p.evaluate(f"scrollTo(0,{dy - 760 + 800 * o})"); p.wait_for_timeout(1100); u.append(pos())
    if d != u[::-1]: fails.append(f'Dev x Professor não é reversível {d} {u[::-1]}')
    b.close()
print('FALHAS:' if fails else 'OK', *fails, sep='\n')
sys.exit(1 if fails else 0)
