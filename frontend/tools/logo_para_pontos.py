import sys, json
import numpy as np, cv2
src, out = sys.argv[1], sys.argv[2]
im = cv2.imread(src, cv2.IMREAD_UNCHANGED)
h, w = im.shape[:2]
if im.shape[2] == 4: a = im[:,:,3]; rgb = im[:,:,:3]
else: a = np.full((h,w),255,np.uint8); rgb = im
K = 4  # amplia com Lanczos para amostrar bordas sem borrar
big = cv2.resize(rgb, (w*K,h*K), interpolation=cv2.INTER_LANCZOS4)
abig = cv2.resize(a, (w*K,h*K), interpolation=cv2.INTER_LANCZOS4)
hsv = cv2.cvtColor(big, cv2.COLOR_BGR2HSV)
opaque = abig > 127
color = opaque & (hsv[:,:,1] > 70)            # avatares (saturados)
dark = opaque & (hsv[:,:,2] < 110) & ~color   # texto preto
# separa avatares x texto pela coluna: texto começa após o último pixel colorido
xs = np.where(color.any(axis=0))[0]
xcut = xs.max() + 1 if len(xs) else 0
avatar = opaque.copy(); avatar[:, xcut:] = False
text = dark.copy(); text[:, :xcut] = False
# letras: vãos de colunas vazias
cols = np.where(text.any(axis=0))[0]
groups = []; start = cols[0]; prev = cols[0]
for c in cols[1:]:
    if c - prev > 3: groups.append((start, prev)); start = c
    prev = c
groups.append((start, prev))
print('grupos de letras (x/K):', [(a_/K, b/K) for a_, b in groups], file=sys.stderr)
STEP = 2  # em pixels da imagem original
def sample(mask, x0=0, x1=None):
    pts = []
    m = mask if x1 is None else np.pad(mask[:, x0:x1+1], ((0,0),(x0,mask.shape[1]-x1-1)))
    for y in range(0, h, STEP):
        for x in range(0, w, STEP):
            cell = m[y*K:(y+STEP)*K, x*K:(x+STEP)*K]
            if cell.size and cell.mean() > 0.45: pts += [x, y]
    return pts
res = {'w': w, 'h': h, 'step': STEP, 'letters': [], 'together': sample(avatar)}
# P e cruz: junta os grupos finais (P e a cruz) se vierem separados
for i, (x0, x1) in enumerate(groups):
    res['letters'].append(sample(text, x0, x1))
json.dump(res, open(out, 'w'), separators=(',', ':'))
print({'avatar': len(res['together'])//2, 'letters': [len(l)//2 for l in res['letters']]}, file=sys.stderr)
