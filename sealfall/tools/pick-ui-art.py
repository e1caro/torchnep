"""Sealfall interface paintings: copy the chosen try of each backdrop into sealfall/ui as a JPG.

The pictures come from Kinema (scripts/stills.py with tools/ui-art-prompts.md), named <id>_s<seed>.png.
The chosen try of each one is kept in tools/ui-art-picks.json (the lowest seed found when there is no choice yet).
Writes ui/title.jpg and ui/table.jpg (tall), ui/title_wide.jpg and ui/table_wide.jpg (for the PC program, 1920 wide)
and ui/cinder.jpg, grove.jpg, tide.jpg, dusk.jpg (wide), and one
sheet with every try (ui-sheet.jpg in the pictures folder) to choose from.

usage:
    python tools/pick-ui-art.py STILLS_FOLDER                     copy the chosen pictures
    python tools/pick-ui-art.py STILLS_FOLDER ui_title=2 ui_tide=1   choose other tries first, then copy
    python tools/pick-ui-art.py --help
"""
import argparse
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw

SIZES = {"ui_title": (720, 1280), "ui_table": (720, 1280), "ui_title_wide": (1920, 1056), "ui_table_wide": (1920, 1056)}
WIDE = (960, 528)
QUALITY = {"ui_table": 72, "ui_title_wide": 86, "ui_table_wide": 78}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("stills")
    ap.add_argument("choices", nargs="*")
    a = ap.parse_args()
    here = Path(__file__).resolve().parent
    out = here.parent / "ui"
    out.mkdir(exist_ok=True)
    picks_file = here / "ui-art-picks.json"
    picks = json.loads(picks_file.read_text(encoding="utf-8")) if picks_file.exists() else {}
    for c in a.choices:
        k, v = c.split("=")
        picks[k] = int(v)

    tries = {}
    for f in sorted(Path(a.stills).glob("ui_*_s*.png")):
        m = re.match(r"(ui_[a-z_]+)_s(\d+)$", f.stem)
        if m:
            tries.setdefault(m.group(1), {})[int(m.group(2))] = f
    if not tries:
        raise SystemExit("no ui_*_s*.png pictures in " + a.stills)

    cell_w, cell_h = 300, 300
    cols = max(len(v) for v in tries.values())
    sheet = Image.new("RGB", (cols * cell_w, len(tries) * cell_h), (20, 20, 20))
    for row, (name, seeds) in enumerate(sorted(tries.items())):
        seed = picks.get(name, min(seeds))
        if seed not in seeds:
            seed = min(seeds)
        picks[name] = seed
        size = SIZES.get(name, WIDE)
        im = Image.open(seeds[seed]).convert("RGB")
        scale = max(size[0] / im.width, size[1] / im.height)
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
        x, y = (im.width - size[0]) // 2, (im.height - size[1]) // 2
        im.crop((x, y, x + size[0], y + size[1])).save(out / (name[3:] + ".jpg"), quality=QUALITY.get(name, 80), optimize=True, progressive=True)
        for col, (s, f) in enumerate(sorted(seeds.items())):
            th = Image.open(f).convert("RGB")
            th.thumbnail((cell_w - 8, cell_h - 8))
            sheet.paste(th, (col * cell_w + 4, row * cell_h + 4))
            ImageDraw.Draw(sheet).text((col * cell_w + 8, row * cell_h + 6), f"{name} s{s}" + (" *" if s == seed else ""), fill=(255, 255, 0))
    sheet.save(Path(a.stills) / "ui-sheet.jpg", quality=80)
    picks_file.write_text(json.dumps(picks, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    print("copied", len(tries), "pictures to", out)


if __name__ == "__main__":
    main()
