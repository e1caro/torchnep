"""Paint the pictures of the dungeons, tales, riddles and things to wear (lists in ink_x_*.py) with the pen of ink_fav.py.

  KINEMA\\venv\\Scripts\\python ink_mods.py OUT [--only names] [--sets dungeon,tales] [--tries 3] [--after LOG...] [--again FILE] [--prompts]
     OUT/NAME/try_SEED.jpg and prompt.txt; install afterwards with the script of each list
  --again FILE paints only the pictures of FILE, {name: {"text": ..., "guides": [pictures]}}; people and made things keep their own guides
  --prompts writes the texts only, without the graphics card
"""
import argparse, importlib, json, random, re, sys, time
from collections import Counter
from pathlib import Path

import ink_fav as fav

UI = fav.HERE.parent / "ui"
SETS = ["dungeon", "tales", "cosmetics", "riddles"]
MADE = {"du_osk", "du_tock", "du_crispin", "du_gudrun", "du_plumb", "du_hinge", "back_doll"}
PLACE = ("Draw a new picture by the same hand as images 1 and 2: the same black pen and brush on toned paper, the same solid blacks, the same fine hatching, the same dark quiet night air. Another place, not the same buildings. Everything belongs to an old country of the thirteenth century: rough timber, stone, oil lamps and candles, people in long wool robes and hoods, nothing newer. "
         "The new picture shows {w}. {k} One muted wash of {c} over black ink, no other strong colour except what is named and the light. A serious, quiet drawing from an old book, large plain areas of black, not too many details. The ink runs to every edge: no border, no torn paper edge, no frame, no text, no signature.")
SHEET = ("{w}. {k} Drawn by hand with black pen and thin muted washes of {c} on real old paper, uneven and a little worn, seen exactly from above and going on beyond every edge of the picture. No border, no seal, no coin, no button, no table under it, no text, no signature.")
FLAT = {"back_map", "back_weave", "back_knot"}


def jobs(sets):
    out = {}
    for s in sets:
        m = importlib.import_module(f"ink_x_{s}")
        land = getattr(m, "CLAN", None) or getattr(m, "LAND", {})
        for n, (size, w) in m.ART.items():
            c = land.get(n, "stone")
            wash, k = fav.WASH[c], ""
            if s == "cosmetics":
                k = m.LAY[m.kind(n)].replace(", with nothing big in the middle, because a ribbon and a seal lie on top", ", the same in the middle as at the edges")
            if n.startswith("paper_") or n == "dun_map" or n in FLAT:
                out[n] = (size, SHEET.format(w=w[0].upper() + w[1:], k=k, c=wash), "none", c)
            elif n in MADE and s != "cosmetics":
                out[n] = (size, fav.THING.format(w=w, c=wash), "things", c)
            elif s in ("dungeon", "tales") and not n.startswith("dun_"):
                t = fav.TEXT.format(w=w, r=fav.RULES, c=wash)
                if s == "tales":
                    t = t.replace("The figure is large and in the upper two thirds; round it large areas of empty cream paper.", m.FIT + " Round it large areas of empty cream paper.")
                out[n] = (size, t.replace("no violet anywhere, " if c == "dusk" else chr(0), ""), "people", c)
            elif s == "riddles":
                out[n] = (size, w, "place", c)
            else:
                out[n] = (size, PLACE.format(w=w, k=k, c=wash), "place", c)
    return out


def guide(kind, c):
    from PIL import Image
    if isinstance(kind, tuple):
        return [Image.open(f).convert("RGB") for f in kind]
    if kind == "people":
        return fav.guides(c)
    if kind == "things":
        return fav.guides("dusk", ("r_mole", "t_crab"))
    if kind == "place":
        return [Image.open(UI / f"{c}.jpg").convert("RGB"), Image.open(UI / "land_well_bot.webp").convert("RGB")]
    return []


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("out")
    ap.add_argument("--only")
    ap.add_argument("--sets", default=",".join(SETS))
    ap.add_argument("--tries", type=int, default=3)
    ap.add_argument("--after", nargs="*", default=[], help="logs of stopped runs: their pictures are not painted again")
    ap.add_argument("--again", help="JSON with new texts and guide pictures")
    ap.add_argument("--prompts", action="store_true")
    a = ap.parse_args()
    todo = jobs(a.sets.split(","))
    new = json.loads(Path(a.again).read_text(encoding="utf-8")) if a.again else {}
    if new:
        old, todo = todo, {}
        for n, v in new.items():
            size, _, kind, c = old[n]
            if kind == "people":
                t = fav.TEXT.format(w=v["text"], r=fav.RULES, c=fav.WASH[c]).replace("no violet anywhere, " if c == "dusk" else chr(0), "")
                if n.startswith("x_tale"):
                    t = t.replace("The figure is large and in the upper two thirds; round it large areas of empty cream paper.", importlib.import_module("ink_x_tales").FIT + " Round it large areas of empty cream paper.")
                    i, j = t.index(fav.RULES), t.index("One muted wash of")
                    t = re.sub(": legs are under a long robe.*?at the knee[.]", ".", t[:i] + t[j:] + " " + t[i:j]).replace("..", ".")
            else:
                t = fav.THING.format(w=v["text"], c=fav.WASH[c]) if n.startswith("du_") else v["text"]
            todo[n] = (size, t, tuple(v["guides"]) if "guides" in v else kind, c)
    if a.only:
        todo = {n: todo[n] for n in a.only.split(",")}
    for n, (_, w, _, _) in todo.items():
        (Path(a.out) / n).mkdir(parents=True, exist_ok=True)
        (Path(a.out) / n / "prompt.txt").write_text(w, encoding="utf-8")
    if a.prompts:
        print(len(todo), "texts written")
        return
    sys.path.insert(0, str(Path.home() / "Kinema"))
    from kinema.painter import Painter, guard_on
    guard_on()
    ref = {kc: guide(*kc) for kc in {v[2:] for v in todo.values()}}
    p = Painter()
    text = p.read([v[1] for v in todo.values()])
    had = Counter(re.findall(r"(?m)^\d+/\d+ (\S+)", "".join(Path(f).read_text(encoding="utf-8") for f in a.after)))
    k, total = 0, sum(max(0, a.tries - had[n]) for n in todo)
    for t in range(a.tries):
        for n, (size, w, kind, c) in todo.items():
            if t < had[n]:
                continue
            seed, s, k = random.randrange(1, 999999), time.time(), k + 1
            p.paint(text[w], ref[kind, c], size, seed=seed).save(Path(a.out) / n / f"try_{seed}.jpg", quality=95)
            print(f"{k}/{total} {n} {seed} {time.time() - s:.0f} s", flush=True)


if __name__ == "__main__":
    main()
