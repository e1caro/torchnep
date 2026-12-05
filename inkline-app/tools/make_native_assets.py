"""Draws the iOS app icon (1024 px, no transparency, as Apple requires) and the launch images.

Reuses the icon drawing from inkline/tools/make_icons.py so the app and the web icons match.
Run from anywhere: python inkline-app/tools/make_native_assets.py
"""
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(ROOT / "inkline" / "tools"))
from make_icons import icon  # noqa: E402

ASSETS = HERE.parent / "ios" / "App" / "App" / "Assets.xcassets"

# App icon: one 1024 px image, opaque.
icon(1024).convert("RGB").save(ASSETS / "AppIcon.appiconset" / "AppIcon-512@2x.png")

# Launch image: white with the flourish small in the middle, like the first frame of the app.
splash = Image.new("RGB", (2732, 2732), (255, 255, 255))
mark = icon(560).convert("RGB")
splash.paste(mark, ((2732 - 560) // 2, (2732 - 560) // 2))
for name in ("splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"):
    splash.save(ASSETS / "Splash.imageset" / name)

print("iOS icon and launch images written to", ASSETS)

# Android: replace every launcher icon and launch image the template made, keeping each file's size.
from PIL import ImageDraw  # noqa: E402

RES = HERE.parent / "android" / "app" / "src" / "main" / "res"
if RES.exists():
    for f in RES.glob("mipmap-*/*.png"):
        n = Image.open(f).size[0]
        if f.stem == "ic_launcher_foreground":
            # Adaptive icon layer: the mark inside the middle 61 %, which every launcher mask keeps.
            im = icon(n, pad=0.2)
        elif f.stem == "ic_launcher_round":
            im = icon(n, pad=0.06)
            mask = Image.new("L", (n * 4, n * 4), 0)
            ImageDraw.Draw(mask).ellipse([0, 0, n * 4 - 1, n * 4 - 1], fill=255)
            im.putalpha(mask.resize((n, n), Image.LANCZOS))
        else:
            im = icon(n, pad=0.06)
        im.save(f)
    for f in RES.glob("drawable*/splash.png"):
        w, h = Image.open(f).size
        m = min(w, h) // 4
        im = Image.new("RGB", (w, h), (255, 255, 255))
        im.paste(icon(m).convert("RGB"), ((w - m) // 2, (h - m) // 2))
        im.save(f)
    print("Android icons and launch images written to", RES)
