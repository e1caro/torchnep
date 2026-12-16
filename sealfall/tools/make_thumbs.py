"""Small copies of the Sealfall card pictures, so the game loads them fast and keeps the full ones for the big card view.

Usage: python make_thumbs.py [WIDTH]
  WIDTH  width of the small pictures in pixels (default 360)
Reads sealfall/art/*.jpg, writes sealfall/art/s/<same name>.jpg and sealfall/art/index.json (the list of cards that have a picture and an alternate).
Run it after any change in sealfall/art.
--help prints this text.
"""
import json
import sys
from pathlib import Path

from PIL import Image

if "--help" in sys.argv:
    print(__doc__)
    sys.exit(0)
W = int(sys.argv[1]) if len(sys.argv) > 1 else 360
art = Path(__file__).resolve().parent.parent / "art"
out = art / "s"
out.mkdir(exist_ok=True)
names = sorted(p.stem for p in art.glob("*.jpg"))
for i, n in enumerate(names, 1):
    src, dst = art / f"{n}.jpg", out / f"{n}.jpg"
    if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime:
        im = Image.open(src).convert("RGB")
        im.resize((W, round(im.height * W / im.width)), Image.LANCZOS).save(dst, quality=80, optimize=True, progressive=True)
    print(f"\r{i}/{len(names)}", end="", flush=True)
for p in out.glob("*.jpg"):
    if p.stem not in names:
        p.unlink()
base = [n for n in names if not n.endswith("_alt")]
alt = [n[:-4] for n in names if n.endswith("_alt")]
(art / "index.json").write_text(json.dumps({"art": base, "alt": alt}, separators=(",", ":")), encoding="utf-8")
print(f"\n{len(base)} pictures, {len(alt)} alternates, {sum(p.stat().st_size for p in out.glob('*.jpg')) // 1024} KB small")
