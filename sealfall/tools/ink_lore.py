"""ink_lore.py - paint the nine pictures of the world history and install them.

Usage (Python of Kinema: KINEMA\\venv\\Scripts\\python -I ink_lore.py ...):
  ink_lore.py paint OUT [--only 1,5] [--tries 4]     paint OUT/N/try_SEED.jpg (graphics card)
  ink_lore.py sheet OUT [--only 1,5]                 OUT/N/sheet.jpg with every try
  ink_lore.py install PICKS.json UI_DIR              write UI_DIR/tale_N.jpg from {"1": "path of the chosen try", ...}
  ink_lore.py --help
"""
import argparse
import json
import random
import sys
import time
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path.home() / "Kinema"))
SIZE = (1216, 832)
STYLE = ("A painting for an old illustrated book, deep space with a near, a middle and a far plane: realistic black ink drawing with pen and brush, very fine "
         "hatching, deep black shadows, over it rich watercolour in {c}. Dramatic light, strong contrast. Medieval world, plain medieval clothes, people of real "
         "proportions with five fingers on each hand, animals and buildings that could really stand. The painting runs to every edge. No text, no letters, no frame, "
         "no halo, no rays of light, no signature.")
B = {
 "1": ("A green hillside above a small medieval village on a bright windy morning. A stream runs uphill: it climbs the slope from the valley to the top, splashing over the stones. In front a brown "
       "cow floats in the air, two metres above the meadow, calm, its four legs hanging straight down, a rope around its neck tied to a wooden fence post below. A farmer woman in a headscarf "
       "stands under it with her hands on her hips and looks up at the cow.", "fresh green, turquoise and warm gold"),
 "9": ("Six empty wooden chairs, all different, stand in a row at the end of a long wooden table on a grass shore under old trees at dawn. On the table burn a few candles. Behind them lies the wide flat grey "
       "sea, and far out on the horizon one single dark wave stands higher than all the others, like a wall. A small old woman in a plain brown medieval dress and a white cap puts the last chair in its place. "
       "A few crows on the table.", "cold sea blue and grey, with warm gold candlelight"),
 "2": ("Six medieval people, three men and three women of different ages and from different lands, sit around one big round wooden table in an open meadow at dusk, next to an old round stone well. "
       "On the table lie a lump of dark red wax, a small brazier with fire, a jug of water and a carved stone stamp. They lean in and look at the wax. Far behind them hills and a dark sky.",
       "blue dusk, with vermilion and gold light from the brazier on the faces"),
 "3": ("A quiet wide valley in late summer sunlight: a stone abbey with a square tower stands among bean fields and apple trees, a river winds slowly past it down to the plain, far behind it blue mountains. "
       "In front a monk with a hoe leans on a low wall and two children and a dog run along a path.", "soft gold, olive green and pale blue"),
 "4": ("A royal funeral at noon on the first day of spring that goes wrong. In an old graveyard with melting snow and first white flowers a long low open wooden coffin rests on two trestles. The old "
       "white-bearded king who lay in it, with a crown and a red cloak, sits up straight in the coffin and looks around, puzzled, both hands on the edges of the coffin; only his upper body shows above the "
       "edge. Five mourners in long black hooded cloaks, men and women, stand around at a distance and step back with open mouths, one has dropped a shovel. Behind them the dark open door of a stone crypt "
       "with a pointed arch. Bare trees, pale sun.", "violet, black and pale yellow, with one red cloak"),
 "5": ("The night inside a great stone abbey church as it breaks apart: in the middle of the floor a gigantic flat round disc of dark red sealing wax, as wide as a mill wheel, bursts into thick jagged "
       "pieces that fly up. Huge tree trunks and roots break through the floor and the roof, and through the broken roof stand stars. Pale green light comes up from a deep well under the disc. "
       "At the side a small monk falls back and covers his face with his arm.", "deep blue black, blood red and glowing green"),
 "6": ("Close view from above into the open drawer of an old wooden kitchen table. In the drawer, on a folded linen cloth, lie five broken pieces of thick dark red sealing wax, jagged like pieces of a "
       "broken plate, glowing faintly at their broken edges, among everyday things: an iron key, a ball of string, two coins, a wooden spoon, a thimble and dried beans. On the table top beside the drawer a "
       "burning candle in a clay holder and half a loaf of bread. A still life, an empty quiet kitchen in the dark behind it.", "warm brown and candle gold, with deep red"),
 "7": ("A bare stone room in a mountain castle at night, lit only by five thick candles that stand on a long wooden table. An old stout grey-haired woman in a brown dress with a bunch of keys at her belt "
       "leans with her back against a heavy closed wooden door, arms crossed, calm. At the table six envoys in cloaks of different colours, men and women, quarrel: one has jumped up and points at another, "
       "one holds his own forehead in his hands, the others talk at the same time. A young woman clerk writes with a feather at the end of the table. The table has only candles and paper on it. The ceiling is empty.",
       "warm ochre and brown with grey blue shadows"),
 "8": ("A colossal dark green wave as high as a mountain stands above a medieval harbour town with two lighthouses, its foam crest about to fall. In front, on a steep path up the hill, townspeople, men and "
       "women, carry wooden beds, mattresses and a chair on their shoulders and backs, calmly, as if they did it every year. One child carries a pillow and looks back at the wave.",
       "teal, deep green and a strip of yellow evening light"),
}


def paint(a):
    from kinema.painter import Painter, guard_on
    guard_on()
    only = [k for k in B if not a.only or k in a.only.split(",")]
    text = {k: B[k][0] + " " + STYLE.format(c=B[k][1]) for k in only}
    p = Painter(lambda t: print(t, flush=True)); emb = p.read(list(text.values())); p.load()
    for k in only:
        d = Path(a.out) / k; d.mkdir(parents=True, exist_ok=True); (d / "prompt.txt").write_text(text[k], encoding="utf-8")
        for _ in range(a.tries):
            seed = random.randrange(1, 10 ** 6); t = time.time()
            p.paint(emb[text[k]], [], SIZE, seed, 4).save(d / f"try_{seed}.jpg", quality=95)
            print(k, seed, f"{time.time() - t:.0f} s", flush=True)
    p.drop()


def sheet(a):
    for d in sorted(x for x in Path(a.out).iterdir() if x.is_dir() and (not a.only or x.name in a.only.split(","))):
        t = sorted(d.glob("try_*.jpg")); s = Image.new("RGB", (2 * 1000, (len(t) + 1) // 2 * 690), "white")
        for i, f in enumerate(t):
            s.paste(Image.open(f).resize((992, 679)), (i % 2 * 1000, i // 2 * 690))
        s.save(d / "sheet.jpg", quality=88); print(d.name, [f.stem[4:] for f in t])


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("what", choices=["paint", "sheet", "install"]); p.add_argument("out"); p.add_argument("more", nargs="*")
    p.add_argument("--only", default=""); p.add_argument("--tries", type=int, default=4)
    a = p.parse_args()
    if a.what == "install":
        for k, f in json.loads(Path(a.out).read_text(encoding="utf-8")).items():
            o = Path(a.more[0]) / f"tale_{k}.jpg"; Image.open(f).convert("RGB").crop((29, 20, 1187, 812)).resize((1080, 739), Image.LANCZOS).save(o, quality=80, progressive=True, optimize=True)
            print(o.name, o.stat().st_size // 1024, "KB")
    else:
        {"paint": paint, "sheet": sheet}[a.what](a)


if __name__ == "__main__":
    main()
