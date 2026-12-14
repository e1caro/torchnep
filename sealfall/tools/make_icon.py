"""Sealfall icon: draws the logo (a round seal broken in two, a gold spark in the crack) at every size.

The logo stands alone: three solid colours, no tile behind it and no outline. Each size is drawn from the
same shapes, never scaled from another file.

Writes:
    sealfall/icons/icon.svg, icon-192.png, icon-512.png, favicon.png      logo on a clear background
    sealfall/icons/apple-touch-icon.png, icon-maskable-512.png           logo on ivory (these two cannot be clear)
    android-sealfall/app/src/main/res/mipmap-*/ic_launcher*.png           logo on a clear background
    android-sealfall/app/src/main/res/drawable-nodpi/ic_launcher_*.png    ivory back, logo, one-colour logo
    sealfall-pc/sealfall_v1.ico                                           the PC program's icon, 16 to 256 px
    sealfall/tools/icon-check.png                                         the logo on light and dark, to look at

usage:
    python sealfall/tools/make_icon.py
    python sealfall/tools/make_icon.py --help
"""
import argparse
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

RED = (240, 74, 42)
DEEP = (190, 38, 34)
GOLD = (255, 185, 46)
IVORY = (244, 234, 214)
NIGHT = (13, 18, 22)

R_OUT, R_RING, R_IN = 0.38, 0.27, 0.215
ANGLE = math.radians(-60)
CRACK = (math.cos(ANGLE), math.sin(ANGLE))
NORMAL = (-CRACK[1], CRACK[0])
GAP, SLIP = 0.035, 0.06
OFF_A = (-NORMAL[0] * GAP, -NORMAL[1] * GAP)
OFF_B = (NORMAL[0] * GAP - CRACK[0] * SLIP, NORMAL[1] * GAP - CRACK[1] * SLIP)
STAR_C = (0.5 - CRACK[0] * 0.03, 0.5 - CRACK[1] * 0.03)
STAR_TALL, STAR_WIDE, STAR_WAIST = 0.2, 0.135, 0.045
CLEAR = 1.42


def star_points(scale=1.0):
    pts = []
    for k in range(8):
        a = math.pi / 4 * k - math.pi / 2
        if k % 2:
            r = STAR_WAIST * scale
            pts.append((STAR_C[0] + r * math.cos(a) * 1.0, STAR_C[1] + r * math.sin(a)))
        else:
            r = (STAR_TALL if k % 4 == 0 else STAR_WIDE) * scale
            pts.append((STAR_C[0] + r * math.cos(a), STAR_C[1] + r * math.sin(a)))
    return pts


def half_mask(n, offset, side):
    ys, xs = np.mgrid[0:n, 0:n]
    x = (xs + 0.5) / n - 0.5 - offset[0]
    y = (ys + 0.5) / n - 0.5 - offset[1]
    r = np.hypot(x, y)
    seal = (r < R_OUT) & ~((r >= R_IN) & (r < R_RING))
    dot = x * NORMAL[0] + y * NORMAL[1]
    return seal & ((dot < 0) if side < 0 else (dot >= 0))


def poly_mask(n, pts):
    im = Image.new("L", (n, n), 0)
    ImageDraw.Draw(im).polygon([(px * n, py * n) for px, py in pts], fill=255)
    return np.array(im) > 0


def bounds():
    n = 1024
    any_ = half_mask(n, OFF_A, -1) | half_mask(n, OFF_B, 1) | poly_mask(n, star_points())
    ys, xs = np.nonzero(any_)
    x0, x1, y0, y1 = xs.min() / n, (xs.max() + 1) / n, ys.min() / n, (ys.max() + 1) / n
    side = max(x1 - x0, y1 - y0)
    return (x0 + x1) / 2 - side / 2, (y0 + y1) / 2 - side / 2, side


def draw(size, fill=1.0, back=None, mono=False):
    n = max(size * 6, 1536)
    rgba = np.zeros((n, n, 4), dtype=np.uint8)
    hole = poly_mask(n, star_points(CLEAR)) if mono else np.zeros((n, n), dtype=bool)
    a = half_mask(n, OFF_A, -1) & ~hole
    b = half_mask(n, OFF_B, 1) & ~hole
    s = poly_mask(n, star_points())
    for mask, colour in ((a, RED), (b, DEEP), (s, GOLD)):
        rgba[mask, :3] = (0, 0, 0) if mono else colour
        rgba[mask, 3] = 255
    bx, by, side = bounds()
    logo = Image.fromarray(rgba, "RGBA").crop((round(bx * n), round(by * n), round((bx + side) * n), round((by + side) * n)))
    inner = max(1, round(size * fill))
    logo = logo.resize((inner, inner), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (*back, 255) if back else (0, 0, 0, 0))
    at = (size - inner) // 2
    canvas.alpha_composite(logo, (at, at))
    return canvas


def svg_text():
    def pts(points):
        return " ".join(f"{x * 100:.2f},{y * 100:.2f}" for x, y in points)

    def plane(side):
        far = 2.0
        p1 = (0.5 + CRACK[0] * far, 0.5 + CRACK[1] * far)
        p2 = (0.5 - CRACK[0] * far, 0.5 - CRACK[1] * far)
        p3 = (p2[0] + NORMAL[0] * far * side, p2[1] + NORMAL[1] * far * side)
        p4 = (p1[0] + NORMAL[0] * far * side, p1[1] + NORMAL[1] * far * side)
        return pts([p1, p2, p3, p4])

    def ring(r):
        r *= 100
        return f"M{50 - r:.2f},50a{r:.2f},{r:.2f} 0 1,0 {2 * r:.2f},0a{r:.2f},{r:.2f} 0 1,0 {-2 * r:.2f},0Z"

    seal = ring(R_OUT) + ring(R_RING) + ring(R_IN)
    hexa = lambda c: "#%02x%02x%02x" % c
    bx, by, side = bounds()
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{bx * 100:.2f} {by * 100:.2f} {side * 100:.2f} {side * 100:.2f}"><defs>'
        f'<clipPath id="a"><polygon points="{plane(-1)}"/></clipPath>'
        f'<clipPath id="b"><polygon points="{plane(1)}"/></clipPath>'
        '</defs><g>'
        f'<g transform="translate({OFF_A[0] * 100:.2f} {OFF_A[1] * 100:.2f})"><path clip-path="url(#a)" fill-rule="evenodd" fill="{hexa(RED)}" d="{seal}"/></g>'
        f'<g transform="translate({OFF_B[0] * 100:.2f} {OFF_B[1] * 100:.2f})"><path clip-path="url(#b)" fill-rule="evenodd" fill="{hexa(DEEP)}" d="{seal}"/></g>'
        '</g>'
        f'<polygon points="{pts(star_points())}" fill="{hexa(GOLD)}"/></svg>\n'
    )


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.parse_args()
    root = Path(__file__).resolve().parents[2]
    web = root / "sealfall" / "icons"
    res = root / "android-sealfall" / "app" / "src" / "main" / "res"
    web.mkdir(parents=True, exist_ok=True)

    (web / "icon.svg").write_text(svg_text(), encoding="utf-8", newline="\n")
    for name, size in (("icon-192.png", 192), ("icon-512.png", 512), ("favicon.png", 64)):
        draw(size, 0.96).save(web / name)
    draw(180, 0.72, IVORY).convert("RGB").save(web / "apple-touch-icon.png")
    draw(512, 0.6, IVORY).convert("RGB").save(web / "icon-maskable-512.png")

    for folder, size in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
        for name in ("ic_launcher.png", "ic_launcher_round.png"):
            draw(size, 0.96).save(res / f"mipmap-{folder}" / name)
    Image.new("RGB", (432, 432), IVORY).save(res / "drawable-nodpi" / "ic_launcher_background.png")
    draw(432, 0.56).save(res / "drawable-nodpi" / "ic_launcher_foreground.png")
    draw(432, 0.56, mono=True).save(res / "drawable-nodpi" / "ic_launcher_monochrome.png")

    pc = root / "sealfall-pc"
    if pc.is_dir():
        sizes = (16, 20, 24, 32, 40, 48, 64, 128, 256)
        draw(256, 0.96).save(pc / "sealfall_v1.ico", sizes=[(s, s) for s in sizes], append_images=[draw(s, 0.96) for s in sizes[:-1]])

    sheet = Image.new("RGB", (900, 520), (255, 255, 255))
    ImageDraw.Draw(sheet).rectangle((450, 0, 900, 520), fill=NIGHT)
    for col, back in enumerate(((255, 255, 255), NIGHT)):
        x = col * 450
        big = draw(300, 0.96, back)
        sheet.paste(big.convert("RGB"), (x + 20, 20))
        for i, size in enumerate((96, 64, 48, 32)):
            sheet.paste(draw(size, 0.96, back).convert("RGB"), (x + 330, 20 + sum((96, 64, 48, 32)[:i]) + 16 * i))
        sheet.paste(draw(150, 0.6, IVORY).convert("RGB"), (x + 20, 350))
    sheet.save(Path(__file__).resolve().parent / "icon-check.png")
    print("icons written:", web, "and", res)


if __name__ == "__main__":
    main()
