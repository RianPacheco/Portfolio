"""Gera uma figura PROVISÓRIA (silhueta em pé acenando) em duas roupas: preta e branca.
Serve só para testar o motor da cena do Sobre até chegar a gravação real do Rian.
Uso: python -I tools/gerar_figura_provisoria.py   (requer Pillow)"""
import math, os
from PIL import Image, ImageDraw

W, H, N, S = 360, 640, 48, 3  # tamanho final, nº de quadros, superamostragem
ROOT = os.path.join(os.path.dirname(__file__), '..', 'public', 'figure')

def frame(t, color):
    im = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    k = S
    sway = math.sin(t * 2 * math.pi) * 6
    cx = (W / 2 + sway) * k
    # pernas
    for dx in (-26, 26):
        d.rounded_rectangle([cx + (dx - 20) * k, 330 * k, cx + (dx + 20) * k, 600 * k], radius=18 * k, fill=color)
    # tronco
    d.rounded_rectangle([cx - 70 * k, 150 * k, cx + 70 * k, 350 * k], radius=40 * k, fill=color)
    # braço esquerdo (parado)
    d.line([cx - 66 * k, 175 * k, cx - 92 * k, 320 * k], fill=color, width=34 * k)
    # braço direito: acena na metade da animação
    wave = max(0, math.sin(t * math.pi)) ** 2
    ang = math.radians(20 + 140 * wave + math.sin(t * 14 * math.pi) * 12 * wave)
    ex, ey = cx + 66 * k + math.sin(ang) * 120 * k, 175 * k + math.cos(ang) * 120 * k
    d.line([cx + 66 * k, 175 * k, ex, ey], fill=color, width=34 * k)
    d.ellipse([ex - 20 * k, ey - 20 * k, ex + 20 * k, ey + 20 * k], fill=color)
    # pescoço e cabeça
    tilt = math.sin(t * 2 * math.pi) * 8
    d.rounded_rectangle([cx - 16 * k, 110 * k, cx + 16 * k, 160 * k], radius=8 * k, fill=color)
    d.ellipse([cx - 46 * k + tilt * k, 30 * k, cx + 46 * k + tilt * k, 128 * k], fill=color)
    return im.resize((W, H), Image.LANCZOS)

for name, col in (('black', (20, 22, 30, 255)), ('white', (240, 240, 238, 255))):
    os.makedirs(os.path.join(ROOT, name), exist_ok=True)
    for i in range(N):
        frame(i / (N - 1), col).save(os.path.join(ROOT, name, f'f_{i:03d}.webp'), quality=80, method=4)
print('ok', N, 'quadros x 2 roupas')
