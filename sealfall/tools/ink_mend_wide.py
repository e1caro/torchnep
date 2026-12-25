"""ink_mend.py for pictures of any size: places are pixels of the picture itself, nothing is squeezed to 800x1120.

  python ink_mend_wide.py patch SPEC.json OUT
  KINEMA\\venv\\Scripts\\python ink_mend_wide.py paint SPEC.json OUT [--tries 4] [--only cards]
"""
from pathlib import Path
src = Path(__file__).with_name("ink_mend.py").read_text(encoding="utf-8")
for a, b in ((".resize((800, 1120))", ""), ("np.mgrid[0:1120, 0:800]", "np.mgrid[0:im.size[1], 0:im.size[0]]"), ("0, 1119)", "0, im.size[1] - 1)"), ("0, 799)", "0, im.size[0] - 1)"),
             ("min(800, max(200", "min(min(im.size), max(200"), ("min(800 - side", "min(im.size[0] - side"), ("min(1120 - side", "min(im.size[1] - side")):
    if a not in src and a != "x":
        raise SystemExit(f"ink_mend.py has changed: {a}")
    src = src.replace(a, b)
exec(compile(src, "ink_mend_wide", "exec"))
