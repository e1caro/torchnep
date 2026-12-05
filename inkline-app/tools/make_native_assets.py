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
