"""Mend small spots of a painted card without painting the whole picture again.

  python ink_mend.py patch SPEC.json OUT            copies, darkens or fills spots; no graphics card
  KINEMA\\venv\\Scripts\\python ink_mend.py paint SPEC.json OUT [--tries 4] [--only cards]     paints the spots again with the graphics card
  python ink_mend.py --help

SPEC: {CARD: {"from": PICTURE, "patch": [...], "paint": [...]}}, all places in pixels of the 800x1120 picture. PICTURE is a full path.
patch steps, in order:
  {"op": "clone", "poly": [[x,y],...], "by": [dx,dy]}   the shape is covered with what lies dx,dy beside it (paper, wash, hatching, black cloth)
  {"op": "fill", "poly": [...]}                         closed from its own edges, for small marks on plain paper or wash
  {"op": "ink", "poly": [...], "tone": 18}              covered with black brush ink of this grey
  {"op": "shade", "poly": [...], "times": 0.4}          darkened, the drawing stays visible (pale stockings to dark hose)
  every step takes "soft": pixels of soft edge (2 if not given)
paint steps: {"box": [x0,y0,x1,y1], "words": what is to be seen inside the box, "way": W}
  near: keeps the drawing and changes tone or cloth, free: draws the box new, edit: draws the neighbourhood again and takes the box out of it; without a way, free and edit take turns
patch writes OUT/CARD/patched.png; paint starts from it when it is there and writes OUT/CARD/try_SEED.jpg
"""
import argparse, json, random, sys, time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

LOOK = ("The same black pen and brush drawing with fine hatching and one muted wash on cream paper as the rest of the picture, the same light. "
        "Realistic anatomy drawn from life. Everything outside the changed spot stays as it is and joins it without a seam. No text.")


def shape(size, poly, soft):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon([tuple(p) for p in poly], fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(soft)) if soft else m).astype(float)[..., None] / 255


def patch(spec, out):
    from scipy import ndimage as ndi
    for card, s in spec.items():
        if not s.get("patch"):
            continue
        im = Image.open(s["from"]).convert("RGB").resize((800, 1120))
        a = np.asarray(im).astype(float)
        for st in s["patch"]:
            m = shape(im.size, st["poly"], st.get("soft", 2))
            if st["op"] == "clone":
                dx, dy = st["by"]
                yy, xx = np.mgrid[0:1120, 0:800]
                b = a[np.clip(yy + dy, 0, 1119), np.clip(xx + dx, 0, 799)]
            elif st["op"] == "fill":
                hard = ndi.binary_dilation(shape(im.size, st["poly"], 0)[..., 0] > .5, iterations=2)
                i, j = ndi.distance_transform_edt(hard, return_distances=False, return_indices=True)
                b = ndi.median_filter(a, (5, 5, 1))[i, j]
                for _ in range(200):
                    c = ndi.uniform_filter(b, (5, 5, 0))
                    b = np.where(hard[..., None], c, a)
                b += np.random.default_rng(1).normal(0, 2, a.shape[:2])[..., None]
            elif st["op"] == "ink":
                b = np.full_like(a, st.get("tone", 18)) + np.random.default_rng(2).normal(0, 4, a.shape[:2])[..., None]
            else:
                b = a * st.get("times", .4)
            a = np.clip(a * (1 - m) + b * m, 0, 255)
        home = Path(out) / card
        home.mkdir(parents=True, exist_ok=True)
        Image.fromarray(a.astype("uint8")).save(home / "patched.png")
        print(card, "patched")


def paint(spec, out, tries):
    sys.path.insert(0, str(Path.home() / "Kinema"))
    from kinema.painter import Painter, guard_on
    guard_on()
    spec = {c: s for c, s in spec.items() if s.get("paint")}
    say = {(c, i): f"{st['words'].rstrip('.')}. {LOOK}" for c, s in spec.items() for i, st in enumerate(s["paint"])}
    p = Painter()
    edit = {k: "Keep this drawing exactly as it is and change one spot only. In that spot: " + v for k, v in say.items()}
    text = p.read(list(say.values()) + list(edit.values()))
    k, total = 0, len(spec) * tries
    for turn in range(tries):
        for c, s in spec.items():
            home = Path(out) / c
            home.mkdir(parents=True, exist_ok=True)
            src = home / "patched.png"
            im = Image.open(src if src.exists() else s["from"]).convert("RGB").resize((800, 1120))
            seed, t, k = random.randrange(1, 999999), time.time(), k + 1
            for i, st in enumerate(s["paint"]):
                x0, y0, x1, y1 = st["box"]
                side = int(min(800, max(200, 2.2 * max(x1 - x0, y1 - y0))))
                cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
                u, v = max(0, min(800 - side, cx - side // 2)), max(0, min(1120 - side, cy - side // 2))
                crop = im.crop((u, v, u + side, v + side)).resize((1024, 1024), Image.LANCZOS)
                f = 1024 / side
                m = Image.new("L", (1024, 1024), 0)
                ImageDraw.Draw(m).rounded_rectangle([(x0 - u) * f, (y0 - v) * f, (x1 - u) * f, (y1 - v) * f], radius=int(.25 * min(x1 - x0, y1 - y0) * f), fill=255)
                way = st.get("way") or ("free", "edit")[turn % 2]
                if way == "edit":
                    got = p.paint(text[edit[c, i]], [crop], (1024, 1024), seed=seed + i)
                else:
                    got = p.repair(text[say[c, i]], crop, m, [crop] if way == "near" else [], seed + i, 8, st.get("strength", .85 if way == "near" else 1.0)).resize((1024, 1024))
                got = Image.composite(got, crop, m.filter(ImageFilter.GaussianBlur(12))).resize((side, side), Image.LANCZOS)
                edge = m.filter(ImageFilter.MaxFilter(25)).resize((side, side)).filter(ImageFilter.GaussianBlur(3))
                im.paste(got, (u, v), edge)
            im.save(home / f"try_{seed}.jpg", quality=95)
            print(f"{k}/{total} {c} {seed} {way} {time.time() - t:.0f} s", flush=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["patch", "paint"])
    ap.add_argument("spec")
    ap.add_argument("out")
    ap.add_argument("--tries", type=int, default=4)
    ap.add_argument("--only")
    a = ap.parse_args()
    s = json.load(open(a.spec, encoding="utf-8"))
    if a.only:
        s = {c: s[c] for c in a.only.split(",")}
    patch(s, a.out) if a.cmd == "patch" else paint(s, a.out, a.tries)
