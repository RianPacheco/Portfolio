"""Gera a sequência de quadros da figura do Rian: recorte do fundo + preto e branco de pontos (dither).
Roda 100% local (mediapipe + OpenCV). O vídeo NÃO sai do computador.

Uso (com o ambiente local):
  .venv\\Scripts\\python.exe tools\\processar_figura.py --video ARQ.mp4 --rotate 270 --segments 2.4:7.4:56 --out public\\figure

Etapas:
  1) segmentação em 2 passadas (caixa grossa no quadro todo, depois de novo só no recorte, que dá borda/cabelo melhores)
     e refino das bordas com GrabCut numa faixa estreita; o resultado (cinza + máscara) fica em --cache.
  2) dither ordenado com ruído azul (void-and-cluster, estável entre quadros: o padrão é fixo, não cintila).
Dois conjuntos (WebP lossless, pontos brancos sobre transparência; o site pinta com a cor do tema): l/ para tema claro (tinta escura sobre partes escuras) e d/ para tema escuro (tinta clara sobre partes claras, com tom próprio: rosto e roupa saem 'positivos' nos dois).
"""
import argparse, json, os
import cv2, numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('--video', required=True)
ap.add_argument('--segments', required=True, help='trechos INI:FIM:QUADROS separados por vírgula (ex.: 2.4:7.4:56)')
ap.add_argument('--rotate', type=int, default=0, choices=[0, 90, 180, 270], help='girar horário (celular costuma gravar de lado)')
ap.add_argument('--gh', type=int, default=600, help='células na ALTURA da figura (a largura sai da proporção)')
ap.add_argument('--cell', type=int, default=2, help='pixels de cada célula no arquivo final')
ap.add_argument('--lo', type=float, default=0.02); ap.add_argument('--hi', type=float, default=0.85)
ap.add_argument('--gamma', type=float, default=1.45)
ap.add_argument('--clahe', type=float, default=2.5)
ap.add_argument('--sharp', type=float, default=1.0, help='força do unsharp (realça olhos/boca/roupa)')
ap.add_argument('--dlo', type=float, default=0.0); ap.add_argument('--dhi', type=float, default=0.9)
ap.add_argument('--dgamma', type=float, default=0.95); ap.add_argument('--dfloor', type=float, default=0.13, help='densidade mínima no tema escuro (mantém a silhueta)')
ap.add_argument('--soft', type=float, default=1.0, help='desfoque (em células) só na região do rosto: deixa o rosto um pouco mais abstrato')
ap.add_argument('--dither', default='bn', choices=['bn', 'bayer'])
ap.add_argument('--refine', type=int, default=1, help='1 = GrabCut nas bordas')
ap.add_argument('--cache', default='', help='arquivo .npz com cinza+máscara (reaproveita a etapa 1)')
ap.add_argument('--out', required=True)
a = ap.parse_args()

# ---------------- etapa 1: quadros, máscara, recorte ----------------
def rot(bgr):
    return {0: bgr, 90: cv2.rotate(bgr, cv2.ROTATE_90_CLOCKWISE), 180: cv2.rotate(bgr, cv2.ROTATE_180),
            270: cv2.rotate(bgr, cv2.ROTATE_90_COUNTERCLOCKWISE)}[a.rotate]

times = []
for sg in a.segments.split(','):
    i0, i1, n = sg.split(':'); i0, i1, n = float(i0), float(i1), int(n)
    times += [i0 + (i1 - i0) * k / max(1, n - 1) for k in range(n)]
N = len(times)

def stage1():
    import mediapipe as mp
    seg0 = mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=0)
    cap = cv2.VideoCapture(a.video)
    def read(t):
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000); ok, bgr = cap.read()
        if not ok: raise SystemExit(f'falha ao ler t={t:.2f}s')
        return rot(bgr)
    # passada 1: caixa grossa
    bx = None
    for t in times:
        bgr = read(t); H, W = bgr.shape[:2]
        m = seg0.process(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)).segmentation_mask
        ys, xs = np.where(m > 0.5)
        b = (xs.min(), ys.min(), xs.max(), ys.max())
        bx = b if bx is None else (min(bx[0], b[0]), min(bx[1], b[1]), max(bx[2], b[2]), max(bx[3], b[3]))
    pw, ph = int(0.08 * W), int(0.04 * H)
    x0, y0, x1, y1 = max(0, bx[0] - pw), max(0, bx[1] - ph), min(W, bx[2] + pw), min(H, bx[3] + ph)
    print('caixa grossa', x0, y0, x1, y1)
    grays, masks = [], []
    for i, t in enumerate(times):
        crop = read(t)[y0:y1, x0:x1]
        rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
        # passada 2: no recorte (o modelo trabalha em 256 px, então o corpo ganha resolução); média com espelho não é usada (borda assimétrica)
        m = seg0.process(rgb).segmentation_mask.astype(np.float32)
        m = cv2.GaussianBlur(m, (0, 0), 1.5)
        if a.refine:
            gc = np.full(m.shape, cv2.GC_PR_BGD, np.uint8)
            gc[m > 0.35] = cv2.GC_PR_FGD
            fg = cv2.erode((m > 0.9).astype(np.uint8), np.ones((15, 15), np.uint8))
            bg = cv2.erode((m < 0.08).astype(np.uint8), np.ones((15, 15), np.uint8))
            gc[bg > 0] = cv2.GC_BGD; gc[fg > 0] = cv2.GC_FGD
            try:
                bm, fm = np.zeros((1, 65)), np.zeros((1, 65))
                cv2.grabCut(crop, gc, None, bm, fm, 3, cv2.GC_INIT_WITH_MASK)
                m2 = np.isin(gc, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.float32)
                m2 = cv2.GaussianBlur(m2, (0, 0), 1.2)
                # segurança: o refino só vale perto da borda do modelo e não pode comer o corpo todo
                if abs(float((m2 > 0.5).sum()) - float((m > 0.5).sum())) < 0.12 * float((m > 0.5).sum()): m = m2
            except cv2.error as e:
                print('grabcut falhou', i, e)
        grays.append(cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)); masks.append((np.clip(m, 0, 1) * 255).astype(np.uint8))
        print(f'\rquadro {i+1}/{N}', end='', flush=True)
    print()
    return np.stack(grays), np.stack(masks)

if a.cache and os.path.exists(a.cache):
    z = np.load(a.cache); grays, masks = z['g'], z['m']
else:
    grays, masks = stage1()
    if a.cache: np.savez_compressed(a.cache, g=grays, m=masks)

# ---------------- ruído azul (void-and-cluster), cacheado ----------------
def blue_noise(n=64, sigma=1.9, seed=7):
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), f'.bn{n}.npy')
    if os.path.exists(path): return np.load(path)
    rng = np.random.RandomState(seed)
    y, x = np.mgrid[0:n, 0:n]; dy = np.minimum(y, n - y); dx = np.minimum(x, n - x)
    K = np.fft.fft2(np.exp(-(dx ** 2 + dy ** 2) / (2 * sigma ** 2)))
    en = lambda b: np.fft.ifft2(np.fft.fft2(b) * K).real
    bp = np.zeros((n, n)); bp.flat[rng.permutation(n * n)[:n * n // 10]] = 1
    for _ in range(5000):
        e = en(bp); c = np.argmax(np.where(bp > 0, e, -1e9)); bp.flat[c] = 0
        e = en(bp); v = np.argmin(np.where(bp > 0, 1e9, e)); bp.flat[v] = 1
        if v == c: break
    rank = np.zeros(n * n); ones = int(bp.sum())
    b = bp.copy()
    for r in range(ones - 1, -1, -1):
        e = en(b); c = np.argmax(np.where(b > 0, e, -1e9)); rank[c] = r; b.flat[c] = 0
    b = bp.copy()
    for r in range(ones, n * n):
        e = en(b); v = np.argmin(np.where(b > 0, 1e9, e)); rank[v] = r; b.flat[v] = 1
    out = ((rank + 0.5) / (n * n)).reshape(n, n).astype(np.float32)
    np.save(path, out); return out

BAYER = np.array([[0,32,8,40,2,34,10,42],[48,16,56,24,50,18,58,26],[12,44,4,36,14,46,6,38],[60,28,52,20,62,30,54,22],
                  [3,35,11,43,1,33,9,41],[51,19,59,27,49,17,57,25],[15,47,7,39,13,45,5,37],[63,31,55,23,61,29,53,21]]) / 64.0
THR = blue_noise() if a.dither == 'bn' else BAYER

# ---------------- etapa 2: caixa final, tom, dither ----------------
ys, xs = np.where(np.max(masks, axis=0) > 128)
pad = 4
x0, x1 = max(0, xs.min() - pad), min(grays.shape[2], xs.max() + 1 + pad)
y0, y1 = max(0, ys.min() - pad), min(grays.shape[1], ys.max() + 1 + pad)
cw, ch = x1 - x0, y1 - y0
gh = a.gh; gw = int(round(gh * cw / ch))
tile = np.tile(THR, (gh // THR.shape[0] + 1, gw // THR.shape[1] + 1))[:gh, :gw]
clahe = cv2.createCLAHE(clipLimit=a.clahe, tileGridSize=(8, 12))
print('caixa final', cw, 'x', ch, '-> grade', gw, 'x', gh, 'px', gw * a.cell, 'x', gh * a.cell)

for sub in ('l', 'd'):  # l = pontos sobre as partes ESCURAS (tema claro, tinta escura); d = pontos sobre as CLARAS (tema escuro, tinta clara)
    os.makedirs(os.path.join(a.out, sub), exist_ok=True)
    for f in os.listdir(os.path.join(a.out, sub)):
        if f.endswith('.webp'): os.remove(os.path.join(a.out, sub, f))
for f in os.listdir(a.out):  # restos do formato antigo
    if f.startswith('f_') and f.endswith('.webp'): os.remove(os.path.join(a.out, f))
# rosto por quadro (detector local do mediapipe, só no terço de cima) para suavizar só a cabeça
def face_boxes():
    import mediapipe as mp
    fd = mp.solutions.face_detection.FaceDetection(model_selection=1, min_detection_confidence=0.25)
    out, last = [], None
    for i in range(N):
        gr = grays[i]; top = gr[:int(gr.shape[0] * 0.4)]
        r = fd.process(cv2.cvtColor(top, cv2.COLOR_GRAY2RGB))
        if r.detections:
            bb = max(r.detections, key=lambda d: d.score[0]).location_data.relative_bounding_box
            last = ((bb.xmin + bb.width / 2) * gr.shape[1], (bb.ymin + bb.height / 2) * top.shape[0], bb.width * gr.shape[1], bb.height * top.shape[0])
        out.append(last)
    first = next((b for b in out if b), None)
    return [b or first for b in out]
FACES = face_boxes()
print('rostos', sum(1 for b in FACES if b), '/', N)
yy, xx = np.mgrid[0:gh, 0:gw].astype(np.float32)
total = {'l': 0, 'd': 0}; feet_y = 0.0; feet_x0, feet_x1 = 1.0, 0.0
for i in range(N):
    g = grays[i][y0:y1, x0:x1]
    g = clahe.apply(g)
    g = cv2.resize(g, (gw, gh), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    gs = g
    if a.sharp > 0:
        bl = cv2.GaussianBlur(g, (0, 0), 1.1); gs = np.clip(g + a.sharp * (g - bl), 0, 1)
    fb = FACES[i]
    if fb and a.soft > 0:  # elipse suave em volta do rosto: sem nitidez extra + desfoque
        cx, cy, fw, fh = (fb[0] - x0) / cw * gw, (fb[1] - y0) / ch * gh, fb[2] / cw * gw, fb[3] / ch * gh
        rx, ry = fw * 0.95, fh * 1.05
        d2 = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
        fm = np.clip((1.45 - d2) / 0.6, 0, 1)  # 1 dentro, cai a 0 na borda
        fm = cv2.GaussianBlur(fm, (0, 0), 1.5)
        gsoft = cv2.GaussianBlur(g, (0, 0), a.soft)
        g = fm * gsoft + (1 - fm) * gs
    else:
        g = gs
    mfull = (masks[i][y0:y1, x0:x1] > 127).astype(np.uint8)
    core = cv2.morphologyEx(mfull, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))  # tira fiapos/riscos soltos
    nl, lab, st, _ = cv2.connectedComponentsWithStats(core)
    if nl > 1: core = (lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    mfull = mfull & cv2.dilate(core, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    mk = cv2.resize(mfull.astype(np.uint8) * 255, (gw, gh), interpolation=cv2.INTER_AREA) > 127
    tl = np.clip((g - a.lo) / (a.hi - a.lo), 0, 1) ** a.gamma
    td = np.clip((g - a.dlo) / (a.dhi - a.dlo), 0, 1) ** a.dgamma
    sets = {'l': (tl < tile) & mk, 'd': (np.maximum(td, a.dfloor) > tile) & mk}
    for sub, dots in sets.items():
        out = np.kron(dots, np.ones((a.cell, a.cell), dtype=bool))
        rgba = np.zeros(out.shape + (4,), np.uint8); rgba[out] = (255, 255, 255, 255)
        p = os.path.join(a.out, sub, f'f_{i:03d}.webp')
        Image.fromarray(rgba, 'RGBA').save(p, lossless=True, quality=100, method=6)
        total[sub] += os.path.getsize(p)
    rows = np.where(mk.any(axis=1))[0]
    if len(rows):
        feet_y = max(feet_y, (rows.max() + 1) / gh)
        cols = np.where(mk[max(0, rows.max() - 12):rows.max() + 1].any(axis=0))[0]
        feet_x0, feet_x1 = min(feet_x0, cols.min() / gw), max(feet_x1, (cols.max() + 1) / gw)
json.dump({'count': N, 'w': gw * a.cell, 'h': gh * a.cell, 'feetY': round(feet_y, 4), 'feetX0': round(feet_x0, 4), 'feetX1': round(feet_x1, 4)},
          open(os.path.join(a.out, 'meta.json'), 'w'))
print('ok', N, 'quadros', gw * a.cell, 'x', gh * a.cell, '| claro', total['l'] // 1024, 'KB | escuro', total['d'] // 1024, 'KB | pés y', round(feet_y, 3), 'x', round(feet_x0, 3), round(feet_x1, 3))
