"""Pictures of the shop and of The Twelfth Wave: card backs, tables and the wave of the announcement.

The descriptions are read by ink_art.py (kind ui). After painting, this script turns the chosen tries into the game's files.

  KINEMA\\venv\\Scripts\\python ink_art.py paint OUT --kind ui --only back_cinder,sea_tall
  python ink_shop.py install OUT PICKS.json UI_FOLDER     PICKS.json: {"back_cinder": 123, "wave_wide": 456}
  python ink_shop.py --help prints this text

card backs   back_NAME.webp 500x700 and back_NAME_s.webp 240x336; the paper around the card is cut away
tables       land_NAME_top/bot.webp and landw_NAME_top/bot.webp with the torn edge of ink_lands.py
wave_wide    wave.jpg 1216x800, without the paper around it
"""
import json, os, sys
from pathlib import Path

_B = ("The back side of one playing card seen exactly from the front, filling the whole picture to every edge. An old woodcut printed in cream ink on deep black paper with one second colour, {c}. "
      "In the middle, large, seen exactly from the front and perfectly symmetrical: {m}. Around it, filling every corner: {o}. Strong clear shapes that can be read from far away, thick and thin carved lines, plain black between them, "
      "a double cream line along the four edges. No circle, no ring, no medallion, no people, no letters, no numbers, no text, no table.")
_BACKS = {
    "cinder": ("burnt vermilion red", "one big fire salamander seen from above, climbing upwards, its smooth wet body and long tail bent in one slow S curve, a broad rounded head, four short legs with small soft toes spread to the sides, large bright spots along its back", "tongues of fire, sparks, chains and forge tongs"),
    "grove": ("moss green", "the head of a stag with very wide antlers looking straight at us, small birds sitting in the antlers", "oak branches with leaves and acorns, ferns and mushrooms"),
    "tide": ("deep sea blue", "an octopus seen from the front, its round head on top and its eight arms curling out evenly to both sides", "curling waves with foam, shells and seaweed"),
    "dusk": ("dusty violet", "an owl with its wings half open, looking straight at us, standing on a crown", "burning candles with dripping wax, moths and bare thorn branches"),
    "storm": ("old gold", "an eagle with both wings spread wide, its head turned up, seen from the front", "storm clouds, long feathers, rain and forked lightning"),
    "stone": ("bronze brown", "the head of a mountain ram with two huge curled horns looking straight at us", "rock crystals, mountain peaks and carved stone knots"),
}
_T = ("Black ink drawing with pen and brush, painted over with dark inks, at night: {s}. Very dark and quiet picture in {c}, the only light comes from {l}. {p} "
      "Fine hatching on the near things, soft dark washes for the air. No people, no animals, no moon, no circles, no text, no letters, no frame, the painting runs to every edge.")
_TALL = "The buildings and shapes stand in the middle third of the tall picture, above them only dark cloudy sky, below them only dark plain ground with little detail."
_WIDE = "A very wide low panorama, the largest shapes near the left and right ends, the middle low and calm, dark cloudy sky above."
_TABLES = {
    "well": ("the market square of an old medieval town with a big old stone well under a wooden roof, crooked houses with steep roofs around it, wet cobblestones", "deep brown and blue-grey", "a few small warm windows and one lantern hanging at the well"),
    "snow": ("a mountain pass deep in snow with a small wooden hut, tall fir trees bent by the snow and a sledge track", "cold blue-grey and white", "the two small windows of the hut and the pale snow itself"),
    "sea": ("one gigantic curling sea wave far out on the water, made of dark streaked water, its long crest of white foam bending over to the right and about to break, and in front of it a small medieval harbour with a stone quay, two lighthouses and moored boats", "deep sea blue and black with pale foam", "the two lighthouses and a few small harbour windows"),
}
SHOP = {f"back_{k}": ((800, 1120), _B.format(c=c, m=m, o=o)) for k, (c, m, o) in _BACKS.items()}
SHOP["back_wave"] = ((800, 1120), "The back side of one playing card seen exactly from the front, filling the whole picture to every edge. An old woodcut printed in cream ink on deep black paper with two more colours, deep sea blue and a little old gold: "
                     "one gigantic curling wave with claws of foam rises from the lower left and bends over a tiny harbour with a lighthouse at the bottom right; black sky with a few small golden stars between long carved clouds. Strong clear shapes that can be read from far away, thick and thin carved lines, "
                     "a double cream line along the four edges. No circle, no ring, no medallion, no people, no letters, no numbers, no text, no table.")
for _k, (_s, _c, _l) in _TABLES.items():
    SHOP[f"{_k}_tall"] = ((832, 1024), _T.format(s=_s, c=_c, l=_l, p=_TALL))
    SHOP[f"{_k}_wide"] = ((1536, 512), _T.format(s=_s, c=_c, l=_l, p=_WIDE))
SHOP["wave_wide"] = ((1216, 832), "A wide picture like a page of an old storybook, at dusk: from the end of a long stone quay we look out to sea, where a single dark wave as high as a mountain stands over the whole horizon and has not fallen yet, white foam along its top. "
                     "Six very small people in long hooded cloaks stand side by side on the quay, all seen from behind, their arms hidden under the cloaks, looking up at the wave; one of them has a lantern standing on the stones beside the feet. Small medieval boats pull at their ropes. "
                     "Realistic black ink drawing with pen and brush on warm paper, deep black brush shadows, very fine hatching, diluted ink washes for the air, muted sea blue with one warm lantern light. The painting runs to every edge. No text, no letters, no frame, no sun, no moon.")


def install(out, picks, ui):
    import numpy as np
    from PIL import Image, ImageDraw
    sys.path.insert(0, str(Path(__file__).parent))
    import ink_lands as L

    def crop(im, w, h, at=.5):
        k = max(w / im.width, h / im.height)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        x, y = (im.width - w) // 2, round((im.height - h) * at)
        return im.crop((x, y, x + w, y + h))

    for name, seed in picks.items():
        im = Image.open(Path(out) / name / f"try_{seed}.jpg").convert("RGB")
        if name.startswith("back_"):
            x, y = round(im.width * .02), round(im.height * .02)
            im = crop(im.crop((x, y, im.width - x, im.height - y)), 500, 700)
            for suf, size, r in (("", (500, 700), 30), ("_s", (240, 336), 14)):
                m = Image.new("L", (size[0] * 3, size[1] * 3), 0)
                ImageDraw.Draw(m).rounded_rectangle((0, 0, size[0] * 3 - 1, size[1] * 3 - 1), r * 3, fill=255)
                t = im.resize(size, Image.LANCZOS).convert("RGBA")
                t.putalpha(m.resize(size, Image.LANCZOS))
                t.save(Path(ui) / f"{name}{suf}.webp", quality=84, method=6)
        elif name == "wave_wide":
            x, y = round(im.width * .05), round(im.height * .07)
            im = crop(im.crop((x, y, im.width - x, im.height - y)), 1216, 800)
            im.save(Path(ui) / "wave.jpg", quality=84, optimize=True, progressive=True)
        else:
            key, kind = name.rsplit("_", 1)
            size = "phone" if kind == "tall" else "pc"
            for side in ("top", "bot"):
                w, h = L.SIZE[size][side]
                c = np.asarray(crop(im, w, h, .3 if side == "bot" else .45), np.float32) / 255
                A, rim, f = L.torn(side, size)
                c = L.settle(L.calm(c, side, size), A) * (1 - .45 * rim[..., None])
                L.write(np.clip(c, 0, 1), A, os.path.join(ui, ("land_" if size == "phone" else "landw_") + f"{key}_{side}.webp"), L.LIMIT[size])
        print(name, "installed")


if __name__ == "__main__":
    if len(sys.argv) != 5 or sys.argv[1] != "install":
        print(__doc__)
    else:
        install(sys.argv[2], json.loads(Path(sys.argv[3]).read_text(encoding="utf-8")), sys.argv[4])
