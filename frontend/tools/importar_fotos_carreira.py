"""Importa fotos da linha do tempo da Carreira.

Uso (a partir de frontend/):  tools\\.venv\\Scripts\\python.exe -I tools\\importar_fotos_carreira.py [--previews PASTA] [--origem PASTA ...]

- Varre a Desktop, material/carreira-originais/<ano>/ (so arquivos de imagem com ano 2023-2027 no nome) e public/carreira/<ano>/ (originais).
- Lê as escolhas em tools/fotos_carreira.json (central, fundos, foco/zoom, flags de rosto de terceiros).
- Grava public/carreira/<ano>/central.webp (4:5, lado maior <= 2000 px, q90) e fundo-1..6.webp
  (proporção do slot de CareerT.astro, lado maior <= 900 px, q70) + LEIAME-fotos.md. Nunca move nem apaga originais.
- --origem PASTA (repetivel): varre tambem essa pasta (JPG/PNG/WEBP/HEIC; videos sao ignorados). O ANO vem do nome
  (2023-2027) ou, se nao houver, da data EXIF (DateTimeOriginal). Sem ano confiavel (sem EXIF ou fora de 2023-2027) =
  "ano a definir": a foto NAO e publicada; sai uma previa em material/carreira-sem-ano/ e fica listada no terminal.
- Orientacao EXIF sempre respeitada (exif_transpose). Os .webp gerados nao carregam EXIF/GPS.
- Fotos novas (sem entrada no JSON) são listadas; --previews gera cópias de ~900 px para você escolher e editar o JSON.
"""
import json, re, sys
from pathlib import Path
from PIL import Image, ImageOps

try:
    import pillow_heif; pillow_heif.register_heif_opener()
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
CAR = ROOT / "public" / "carreira"
DESK = Path.home() / "Desktop"
ORIG = ROOT.parent / "material" / "carreira-originais"  # originais grandes tirados de public/ (<ano>/arquivo)
EXT = {".jpg", ".jpeg", ".png", ".webp", ".heic"}
YEAR = re.compile(r"(?<!\d)(202[3-7])(?!\d)")
SLOT_AR = [0.8, 1.25, 1.0, 0.8, 1.25, 0.75]
CENTER_AR = 0.8

def exif_year(path):
    """Ano da data EXIF (DateTimeOriginal, senao DateTime) ou None."""
    try:
        ex = Image.open(path).getexif()
        d = ex.get_ifd(0x8769).get(0x9003) or ex.get(0x0132)
        m = re.match(r"(\d{4}):", str(d or ""))
        return m.group(1) if m else None
    except Exception:
        return None

def scan(origens=()):
    found = {}  # nome -> (caminho, ano ou None, fonte_do_ano)
    if DESK.is_dir():
        for p in DESK.iterdir():
            if p.is_file() and p.suffix.lower() in EXT and (m := YEAR.search(p.name)):
                found[p.name] = (p, m.group(1), "nome")
    for o in origens:
        for p in sorted(Path(o).iterdir()):
            if not (p.is_file() and p.suffix.lower() in EXT): continue
            if m := YEAR.search(p.name): found[p.name] = (p, m.group(1), "nome"); continue
            y = exif_year(p)
            ok = y if y and "2023" <= y <= "2027" else None
            found[p.name] = (p, ok, f"EXIF {y}" if y else "sem EXIF")
    for d in sorted([*CAR.glob("20[2][3-7]"), *ORIG.glob("20[2][3-7]")]):
        for p in d.iterdir():
            if p.is_file() and p.suffix.lower() in EXT and p.stem not in ("central",) and not p.stem.startswith("fundo-"):
                found.setdefault(p.name, (p, d.name, "pasta"))
    return found

_cache = {}
def load(path):
    if path not in _cache:
        _cache[path] = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    return _cache[path]

def crop(im, ar, fx, fy, z):
    W, H = im.size
    h = H; w = h * ar
    if w > W: w = W; h = w / ar
    w /= z; h /= z
    x = min(max(fx * W - w / 2, 0), W - w); y = min(max(fy * H - h / 2, 0), H - h)
    return im.crop((round(x), round(y), round(x + w), round(y + h)))

def save(im, out, maxside, q):
    s = min(1, maxside / max(im.size))
    if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(out, "WEBP", quality=q, method=6)
    return im.size, out.stat().st_size // 1024

def main():
    cfg = json.loads((ROOT / "tools" / "fotos_carreira.json").read_text(encoding="utf-8"))
    origens = [sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == "--origem"]
    found = scan(origens)
    semano = sorted(n for n, v in found.items() if v[1] is None)
    if semano:
        dest = ROOT.parent / "material" / "carreira-sem-ano"; dest.mkdir(parents=True, exist_ok=True)
        print("ANO A DEFINIR (nao publicadas; previas em", dest, "):")
        for n in semano:
            im = load(found[n][0]).copy(); im.thumbnail((900, 900)); im.save(dest / (Path(n).stem.replace(" ", "_") + ".jpg"), quality=70)
            print("  ", n, "-", found[n][2])
    fontes = cfg["fontes"]
    used = {e["src"] for a in cfg["anos"].values() for e in [a["central"], *a["fundos"]]}
    novas = sorted(n for n in found if n not in fontes and found[n][1] is not None)
    if novas:
        print("FOTOS NOVAS sem decisao (adicione em tools/fotos_carreira.json):")
        for n in novas: print("  ", n, "-> ano", found[n][1], f"({found[n][2]})")
        if "--previews" in sys.argv:
            dest = Path(sys.argv[sys.argv.index("--previews") + 1]); dest.mkdir(parents=True, exist_ok=True)
            for n in novas:
                im = load(found[n][0]).copy(); im.thumbnail((900, 900)); im.save(dest / (Path(n).stem.replace(" ", "_") + ".jpg"), quality=70)
            print("previews em", dest)
    for ano, a in cfg["anos"].items():
        out = CAR / ano; out.mkdir(parents=True, exist_ok=True)
        L = [f"# Fotos de {ano}", "", "Gerado por `tools/importar_fotos_carreira.py` (edite `tools/fotos_carreira.json`, nao este arquivo).", ""]
        if a.get("prov"): L += [f"> Ano sem fotos proprias: todas as imagens abaixo sao PROVISORIAS (fotos de outros anos). Troque quando houver fotos de {ano}.", ""]
        L += ["| saida | origem | descricao | aviso |", "|---|---|---|---|"]
        for nome, e, ar, mx, q in [("central.webp", a["central"], CENTER_AR, 2000, 90)] + [(f"fundo-{i+1}.webp", f, SLOT_AR[i], 900, 70) for i, f in enumerate(a["fundos"])]:
            if e["src"] not in found:
                print("ORIGINAL AUSENTE:", e["src"], "(", ano, nome, ") - mantido o arquivo atual"); continue
            im = crop(load(found[e["src"]][0]), ar, e["fx"], e["fy"], e["z"])
            size, kb = save(im, out / nome, mx, q)
            f = fontes[e["src"]]
            desc = e.get("d") or f["d"]
            aviso = []
            if f["flag"]: aviso.append("rosto de terceiros: " + f["flag"])
            if e.get("prov"): aviso.append("provisoria")
            if nome == "central.webp" and f["flag"] and "fora do recorte" not in f["flag"] and "adultos" not in f["flag"]:
                print("ATENCAO: central de", ano, "vem de foto com terceiros:", e["src"])
            L.append(f"| {nome} ({size[0]}x{size[1]}, {kb} KB) | {e['src']} | {desc} | {'; '.join(aviso) or '-'} |")
            print(ano, nome, size, kb, "KB", "<-", e["src"])
        (out / "LEIAME-fotos.md").write_text("\n".join(L) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
