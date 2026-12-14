"""Sealfall card art: copy the chosen try of every card into sealfall/art as a JPG.

The pictures come from Kinema (scripts/stills.py), named <card id>_s<seed>.png, several tries (seeds) per card.
This script keeps which try was chosen for each card in tools/art-picks.json (the lowest seed found when a card
has no choice yet) and writes art/<card id>.jpg, 5:7, ready for the game. When a card has a second try, the
lowest other one becomes its alternate art, art/<card id>_alt.jpg (found in boosters in the game). It also draws
one sheet with every chosen picture and its alternate (art-sheet.jpg in the pictures folder) to look at them all.

usage:
    python tools/pick-art.py STILLS_FOLDER                 copy the chosen pictures
    python tools/pick-art.py STILLS_FOLDER c_fox=2 t_levi=3   choose other tries first, then copy
    python tools/pick-art.py STILLS_FOLDER c_fox_alt=3        choose the try used as alternate art
    python tools/pick-art.py STILLS_FOLDER --alt-from FOLDER  alternate art from another folder of pictures
                                                              (a second style) for the cards found there
    python tools/pick-art.py --help
"""
import argparse
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ART = HERE.parent / "art"
PICKS = HERE / "art-picks.json"
SIZE = (800, 1120)


def fit(img):
    k = max(SIZE[0] / img.width, SIZE[1] / img.height)
    img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
    x = (img.width - SIZE[0]) // 2
    return img.crop((x, 0, x + SIZE[0], SIZE[1]))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("stills")
    ap.add_argument("choices", nargs="*")
    ap.add_argument("--quality", type=int, default=88)
    ap.add_argument("--alt-from")
    a = ap.parse_args(argv)

    stills = Path(a.stills)
    found = {}
    for file in sorted(stills.glob("*_s*.png")):
        m = re.fullmatch(r"(\w+)_s(\d+)", file.stem)
        if m:
            found.setdefault(m.group(1), {})[int(m.group(2))] = file
    other = {}
    if a.alt_from:
        for file in sorted(Path(a.alt_from).glob("*_s*.png")):
            m = re.fullmatch(r"(\w+)_s(\d+)", file.stem)
            if m:
                other.setdefault(m.group(1), file)
    picks = json.loads(PICKS.read_text(encoding="utf-8")) if PICKS.exists() else {}
    for choice in a.choices:
        card, seed = choice.split("=")
        if int(seed) not in found.get(card.removesuffix("_alt"), {}):
            ap.error(f"no picture {card}_s{seed}.png in {stills}")
        picks[card] = int(seed)
    ART.mkdir(exist_ok=True)
    chosen = []
    for card in sorted(found):
        seed = picks.get(card)
        if seed not in found[card]:
            seed = min(found[card])
        picks[card] = seed
        img = fit(Image.open(found[card][seed]).convert("RGB"))
        img.save(ART / f"{card}.jpg", quality=a.quality, optimize=True, progressive=True)
        chosen.append((card, seed, img))
        others = [n for n in sorted(found[card]) if n != seed]
        if card in other and not isinstance(picks.get(card + "_alt"), int):
            picks[card + "_alt"] = "other style"
            img = fit(Image.open(other[card]).convert("RGB"))
            img.save(ART / f"{card}_alt.jpg", quality=a.quality - 4, optimize=True, progressive=True)
            chosen.append((card + "_alt", "F", img))
        elif others:
            alt = picks.get(card + "_alt")
            if alt not in others:
                alt = others[0]
            picks[card + "_alt"] = alt
            img = fit(Image.open(found[card][alt]).convert("RGB"))
            img.save(ART / f"{card}_alt.jpg", quality=a.quality - 4, optimize=True, progressive=True)
            chosen.append((card + "_alt", alt, img))
    PICKS.write_text(json.dumps(picks, indent=1, sort_keys=True) + "\n", encoding="utf-8")

    cols, w, h = 12, 200, 280
    rows = (len(chosen) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w, rows * h), "#15112a")
    pen = ImageDraw.Draw(sheet)
    for i, (card, seed, img) in enumerate(chosen):
        x, y = (i % cols) * w, (i // cols) * h
        sheet.paste(img.resize((w, h), Image.LANCZOS), (x, y))
        pen.rectangle((x, y, x + 120, y + 14), fill="black")
        pen.text((x + 3, y + 1), f"{card} s{seed}", fill="white")
    sheet.save(stills / "art-sheet.jpg", quality=86)
    size = sum(f.stat().st_size for f in ART.glob("*.jpg")) / 2**20
    print(f"{len(chosen)} pictures in {ART} ({size:.1f} MB), sheet in {stills / 'art-sheet.jpg'}")


if __name__ == "__main__":
    main()
