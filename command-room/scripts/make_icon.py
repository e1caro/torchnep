"""Draw the Command Room icon and save it where the program uses it.

The icon is the logo by itself, with no tile behind it: a blue disc (a soft top-to-bottom shade of the app's
blue) holding the logo in white, a ring with four ticks and a core. The colours are strong enough to read
on light and dark taskbars and on desktop photos, so no edge line is drawn around it. At 16 and 20 px the
ring is left out and only the ticks and the core stay, so the small icon is not crowded.

Every size is drawn on its own, eight times larger and then shrunk, so the edges are smooth.
It writes commandroom/ui/icon.ico (window, taskbar and shortcut icon; also the page's tab icon) and
commandroom/ui/icon.png (a 256 px picture).

usage:
    python scripts/make_icon.py
    python scripts/make_icon.py --help
"""
import argparse
from pathlib import Path

from PIL import Image, ImageDraw

UI = Path(__file__).resolve().parents[1] / "commandroom" / "ui"
SIZES = [256, 128, 64, 48, 40, 32, 24, 20, 16]
TOP, BOTTOM = (74, 170, 255), (10, 104, 214)
WHITE = (255, 255, 255, 255)
DISC, RING, TICK_OUT, TICK_IN, CORE = 9.6, 6.2, 1.4, 2.2, 2.6


def shade(n):
    column = Image.new("RGBA", (1, n))
    for y in range(n):
        t = y / max(1, n - 1)
        column.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOTTOM)) + (255,))
    return column.resize((n, n))


def draw(size, scale=8):
    n = size * scale
    u, c = n / 20, n / 2
    disc = Image.new("L", (n, n), 0)
    ImageDraw.Draw(disc).ellipse([c - DISC * u, c - DISC * u, c + DISC * u, c + DISC * u], fill=255)
    im = shade(n)
    im.putalpha(disc)
    d = ImageDraw.Draw(im)
    small = size <= 20
    w = (1.9 if size <= 24 else 1.5) * u
    if small:
        far, near = DISC * u, 5.6 * u
    else:
        r = RING * u
        d.ellipse([c - r - w / 2, c - r - w / 2, c + r + w / 2, c + r + w / 2], outline=WHITE, width=round(w))
        far, near = r + w / 2 + TICK_OUT * u, r - TICK_IN * u
    for sx, sy in ((0, -1), (0, 1), (-1, 0), (1, 0)):
        a, b = sorted((sx * far + sy * far, sx * near + sy * near))
        if sx == 0:
            d.rectangle([c - w / 2, c + a, c + w / 2, c + b], fill=WHITE)
        else:
            d.rectangle([c + a, c - w / 2, c + b, c + w / 2], fill=WHITE)
    k = (3.0 if small else CORE) * u
    d.ellipse([c - k, c - k, c + k, c + k], fill=WHITE)
    return im.resize((size, size), Image.LANCZOS)


def main():
    argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter).parse_args()
    icons = [draw(s) for s in SIZES]
    icons[0].save(UI / "icon.png")
    icons[0].save(UI / "icon.ico", format="ICO", sizes=[(s, s) for s in SIZES], append_images=icons[1:])
    print("wrote", UI / "icon.ico", "and", UI / "icon.png")


if __name__ == "__main__":
    main()
