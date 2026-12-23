"""Recorte do retrato do hero (material/hero-foto/retrato-polo.jpg) -> PNG com alfa em resolução cheia.

Roda local. Entrada: a foto + uma máscara grossa (prévia 150 px do remove-background do Canva, ou, sem ela,
a segmentação do mediapipe). Refino: trimapa -> matting por diferença de fundo (fundo liso e claro, cabelo e
roupa escuros) + guided filter, e descontaminação de cor na borda (tira o halo cinza do fundo).

Uso: .venv\\Scripts\\python.exe tools\\recortar_retrato.py --img FOTO --coarse PREVIA.png --out SAIDA.png
"""
import argparse
import cv2, numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('--img', required=True)
ap.add_argument('--coarse', default='')
ap.add_argument('--out', required=True)
ap.add_argument('--band', type=int, default=22, help='meia largura (px) da faixa de incerteza')
a = ap.parse_args()

bgr = cv2.imread(a.img, cv2.IMREAD_COLOR)
H, W = bgr.shape[:2]
img = bgr.astype(np.float32) / 255.0

# 1) máscara grossa
if a.coarse:
    c = np.array(Image.open(a.coarse).convert('RGBA'))[:, :, 3].astype(np.float32) / 255.0
    coarse = cv2.resize(c, (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1)
else:
    import mediapipe as mp
    with mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=0) as s:
        coarse = s.process(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)).segmentation_mask.astype(np.float32)

# 2) trimapa
k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * a.band + 1, 2 * a.band + 1))
hard = (coarse > 0.5).astype(np.uint8)
fg = cv2.erode(hard, k)
bg = 1 - cv2.dilate(hard, k)
unk = (1 - fg - bg).astype(bool)

# 3) fundo estimado em toda a imagem (inpaint da região de fundo, em escala reduzida)
s = 4
small = cv2.resize(bgr, (W // s, H // s), interpolation=cv2.INTER_AREA)
holes = cv2.resize((1 - bg).astype(np.uint8) * 255, (W // s, H // s), interpolation=cv2.INTER_NEAREST)
holes = cv2.dilate(holes, np.ones((5, 5), np.uint8))
bgest = cv2.inpaint(small, holes, 12, cv2.INPAINT_TELEA)
bgest = cv2.GaussianBlur(bgest, (0, 0), 6)
B = cv2.resize(bgest, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255.0

# 4) matting por diferença: quanto o pixel se afasta do fundo, relativo a um "primeiro plano escuro" típico
lum = lambda x: x[..., 0] * .114 + x[..., 1] * .587 + x[..., 2] * .299
dist = np.linalg.norm(img - B, axis=2)
ref = np.percentile(np.linalg.norm(img - B, axis=2)[fg.astype(bool)], 35)  # distância típica do sujeito
a_diff = (dist / max(ref, 1e-3)).clip(0, 1)
a_diff = np.where(lum(img) > lum(B) + 0.02, a_diff * 0.6, a_diff)  # pixel mais claro que o fundo: brilho do fundo

alpha = coarse.copy()
alpha[fg.astype(bool)] = 1.0
alpha[bg.astype(bool)] = 0.0
# na faixa: mistura da diferença (pega fios) com a máscara grossa (segura regiões de pele de tom próximo ao fundo)
gate = ((coarse - 0.05) / 0.25).clip(0, 1)  # longe do sujeito a diferença não vale (sombras/manchas do fundo)
sure = ((coarse - 0.75) / 0.2).clip(0, 1)  # onde o Canva tem certeza (pele com tom próximo ao fundo: orelha)
alpha[unk] = np.maximum((a_diff[unk] ** 1.25) * gate[unk], sure[unk])
# guided filter: borda segue a imagem
gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0
gf = cv2.ximgproc.guidedFilter(gray, alpha.astype(np.float32), 2, 1e-4)
alpha = np.where(unk, np.minimum(gf, alpha + 0.15), alpha).clip(0, 1)
alpha = cv2.GaussianBlur(alpha, (0, 0), 0.5)
alpha[fg.astype(bool)] = 1.0
alpha[alpha < 0.03] = 0

# 5) descontaminação: F = (I - (1-a)B)/a na faixa
aa = alpha[..., None]
F = np.where(aa > 0.05, (img - (1 - aa) * B) / np.maximum(aa, 0.05), img)
F = np.where(unk[..., None], F, img).clip(0, 1)
# fios finos tendem ao tom do cabelo: puxa a borda para escuro onde alfa é baixo
F = np.where((unk & (alpha < 0.6))[..., None], F * 0.85, F)

out = np.dstack([cv2.cvtColor((F * 255).astype(np.uint8), cv2.COLOR_BGR2RGB), (alpha * 255).astype(np.uint8)])
Image.fromarray(out, 'RGBA').save(a.out)
Image.fromarray((coarse * 255).astype(np.uint8)).save(a.out.replace('.png', '-coarse.png'))
print('ok', W, H)
