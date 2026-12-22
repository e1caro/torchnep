"""The six home pictures of Sealfall: the home land of each clan, the same places as on the duel table, with one small person in it.

Usage (Python of Kinema: KINEMA\\venv\\Scripts\\python -I ink_home.py ...):
  ink_home.py clay  OUT [--only home_1,home_5b] [--briefs FILE.json]   pose the animal models, no painting, writes OUT/clays.jpg
  ink_home.py paint OUT [--only ...] [--tries 4] [--briefs FILE.json]  paint OUT/NAME/try_SEED.jpg (graphics card)
  ink_home.py sheet OUT [--only ...]                                   OUT/NAME/sheet.jpg: every try as the phone and the PC show it
  ink_home.py edit  SRC.jpg OUT.jpg "what to change" [--tries 1]       repaint a whole picture from itself with one change
  ink_home.py depth SRC.jpg OUT.png [--tries 3]                         ask the painter for a grey depth picture of a painting (graphics card)
  ink_home.py maps  SPEC.json UI_DIR [--only home_1] [--sheet FILE.jpg]  write UI_DIR/home_N.jpg and its notes home_Nm.webp, home_Nf.webp
  ink_home.py --help
A map spec: {"home_1": {"src": "try.jpg", "depth": "depth.png", "sky": 0.12, "near": [[x, y, w, h, value], ...], "set": [[[[x, y], ...], value], ...], "light": 1.0, "cool": 0,
"lit": [[x, y, r, strength], ...], "dark": [[x, y, r], ...], "clouds": 0.5, "move": [[[[x, y], [x, y], ...], strength], ...], "fall": same as move for lava falls and waterfalls,
"water": same as move for water and lava rivers, "hot": 1 when only the bright part of those places flows}}; places are 0 to 1.
A brief: {"text": "...", "colours": "...", "opt": {"body","pose","az","el","zoom","shift","fov","light","tweak","change"}, "photos": ["rhino/head_1"]}.
--briefs reads a JSON file {name: brief} that is laid over the ones in this file.
The picture is 1024 x 1216. The phone shows x 13 to 87 %, the title covers y 9 to 45 %, the picture ends in paper from y 83 %;
the PC shows the full width and y 7 to 84 %, with paper over the left 15 %.
"""
import argparse
import json
import random
import sys
import time
from pathlib import Path

from PIL import Image, ImageDraw

KINEMA = Path.home() / "Kinema"
sys.path.insert(0, str(KINEMA))
SIZE = (1024, 1216)

LOOK = ("A grand landscape painting for an old illustrated book, deep space with a near, a middle and a far plane: realistic black ink drawing with pen and brush, very fine hatching, deep black shadows, "
        "over it rich saturated watercolour in {A}. Dramatic light, strong contrast, glowing windows and lamps. Medieval world, buildings that could really stand. "
        "The upper part of the picture, more than a third of it, is only open sky, dark enough for pale letters. The bottom edge sinks into dark ground and mist. "
        "The painting runs to every edge. No text, no letters, no frame, no circle, no halo, no rays of light, no signature, no giant animals.")

SCENES = {
    "home_1": {"text": "The forge city of a fire clan on the slope of a volcano at night: a black stone fortress of forges with many glowing doors and tall smoking chimneys stands in the middle on a crag. Wide falls of lava pour down on both sides of it, under arched stone bridges, into a glowing river of lava. "
               "In front, on a dark stone bridge, small and seen from behind, a broad smith with a long hammer over the shoulder walks towards the city.", "colours": "blazing orange and vermilion against blue black"},
    "home_1b": {"text": "Inside the crater of a volcano at night: a black castle on a rock pillar in the middle, its windows glowing, linked to us by one long narrow stone bridge with burning braziers on both sides. A lake of cracked glowing lava below, falls of lava at the far walls, smoke lit from below. "
                "On the bridge, small, a person in a long red cloak with a torch.", "colours": "blazing orange and vermilion against blue black"},
    "home_2": {"text": "The tree city of a forest clan in the blue hour: colossal old oaks, wide as towers, with round wooden houses built round the trunks at many heights, warm windows, stairs winding up the bark, long rope bridges with hanging lanterns from tree to tree, a misty river with a small waterfall far below between the roots. "
               "On the nearest rope bridge, small, a ranger woman in a green cloak with a longbow on her back.", "colours": "deep emerald and blue green against warm lantern gold"},
    "home_2b": {"text": "A deep forest valley in the evening: one gigantic ancient oak in the middle, a whole village built in its crown and round its trunk with warm windows, ladders and lanterns, its roots reaching over a clear river with stepping stones, waterfalls and giant ferns at both sides, fireflies. "
                "On the stepping stones, small, a ranger in a green cloak holding a lantern.", "colours": "deep emerald and blue green against warm lantern gold"},
    "home_3": {"text": "The mountain hall of a stone clan in falling snow at dusk: a gigantic gate with pillars carved into the face of a cliff, its tall open doors shining warm from inside, a very long stone stair with burning lamps on both sides leading up to it, two huge carved stone guards beside the gate, snowy peaks behind. "
               "On the stair, small, a monk in a brown robe with a lantern on a staff climbs up through the snow.", "colours": "cold slate blue and violet snow against warm amber"},
    "home_3b": {"text": "A monastery fortress on a needle of rock high in snowy mountains at dusk, towers and roofs with warm windows stacked up the rock, a big bronze bell in an open tower, a narrow stair with lamps winding round the rock down to us, clouds deep below, peaks with the last pink light. "
                "On the stair in front, small, a monk in a brown robe with a lantern on a staff.", "colours": "cold slate blue and rose snow light against warm amber"},
    "home_4": {"text": "The harbour of a sea clan on a stormy evening: a tall three-masted sailing ship with full sails leans through huge breaking waves towards us, a tall stone lighthouse with a bright warm lamp on a black cliff beside it, a round observatory with a dome further back, the last strip of golden light on the horizon under dark clouds. "
               "At the bow of the ship, small, a sailor woman holds up a lantern.", "colours": "deep teal and ink blue against gold"},
    "home_4b": {"text": "A sea clan's town at night built on steep black cliffs round a small bay: houses with warm windows stacked up the rocks, a tall lighthouse, an observatory with a dome on the highest cliff, two sailing ships at anchor, moonlight on the moving dark water, foam round the rocks. "
                "On the end of a wooden pier in front, small, a sailor woman with a lantern.", "colours": "deep teal and ink blue and silver against gold"},
    "home_5": {"text": "The watchtowers of a storm clan on needle peaks in a thunderstorm: tall stone towers with wooden galleries and burning beacons on three sharp mountain tops, long rope bridges swinging between them over a sea of cloud, long torn banners in the wind, one great lightning bolt far behind. "
               "On the nearest rope bridge, small, a guard with a spear and a flying cloak walks against the wind.", "colours": "slate blue and storm green against pale gold lightning light"},
    "home_5b": {"text": "A castle of a storm clan on the edge of a sea cliff in a thunderstorm: high thin towers with burning beacons, long torn banners straight in the wind, huge dark towering clouds that turn above it, rain, waves crashing far below, lightning inside the clouds. "
                "On the cliff path in front, small, a rider with a flying cloak on a galloping horse.", "colours": "slate blue and storm green against pale gold lightning light"},
    "home_6": {"text": "The ruined cathedral of a shadow clan at night: a huge broken gothic cathedral with a shattered rose window and violet light inside, bare black trees, a hill of old leaning gravestones with small burning candles, thick violet ground mist, a pale moon half hidden in clouds. "
               "On the worn steps, small, a hooded person with a lantern.", "colours": "deep violet and indigo against small amber candles"},
    "home_6b": {"text": "The old city of a shadow clan at night seen from the roofs: steep slate roofs, crooked chimneys and thin towers crowded down a hill to a huge gothic cathedral in the middle, hundreds of small amber windows, violet mist in the streets, a big pale moon behind thin clouds. "
                "On the nearest roof ridge, small, a hooded thief crouches with a cloak in the wind.", "colours": "deep violet and indigo against small amber windows"},
}
for _b in SCENES.values():
    _b.setdefault("opt", {})
    _b.setdefault("photos", [])


DEPTH = ("Turn image 1 into its depth map: a smooth grey picture of the same scene with exactly the same outlines and the same composition, where the nearest things are white, the middle distance is grey, "
         "far mountains are dark grey and the sky is pure black. Flat even greys, no lines, no texture, no light, no colour.")


def briefs(a):
    out = {k: dict(v) for k, v in SCENES.items()}
    if a.briefs:
        for k, v in json.loads(Path(a.briefs).read_text(encoding="utf-8")).items():
            out[k] = {**out.get(k, {"opt": {}, "photos": []}), **v}
    want = [w for w in (a.only or "").split(",") if w]
    return {k: v for k, v in out.items() if not want or k in want}


def words(b, clay, pics):
    t = []
    if clay:
        t.append("Repaint image 1 as a finished drawing of this scene. Image 1 is a grey clay model of the big animal: keep its exact pose, camera angle, body proportions, position in the frame and number of limbs.")
    if pics:
        n = 2 if clay else 1
        t.append(f"Image {n} shows the real animal: take the true shape of head, feet, skin, fur and feathers from there, but not its pose, background or photo look.")
    t += [b["text"], LOOK.replace("{A}", b["colours"])]
    return " ".join(t)


def clay(home, opt):
    from kinema import anatomy
    fig = anatomy.build(opt["body"], opt.get("pose", "stand"), opt.get("change"), opt.get("tweak"))
    p = opt.get("pose", "stand")
    p = p if isinstance(p, dict) else anatomy.POSES[p]
    got = anatomy.render(fig, (SIZE[0] // 2, SIZE[1] // 2), az=opt.get("az", 45), el=opt.get("el", -6), zoom=opt.get("zoom", 1.0), fov=opt.get("fov", 45),
                         roll=opt.get("roll", 0), shift=tuple(opt.get("shift", (0, 0))), light=tuple(opt.get("light", (-50, 48))), ground=p.get("legs") not in ("tuck", "strike"), device="cpu")
    img = got["clay"].convert("RGB").resize(SIZE, Image.LANCZOS)
    img.save(home / "clay.png")
    got["depth"].convert("L").resize(SIZE, Image.LANCZOS).save(home / "clay_depth.png")
    return img


def notes(q):
    import numpy as np
    from PIL import ImageFilter
    W, H = 256, 304
    im = Image.open(q["src"]).convert("RGB")
    big = np.asarray(im.resize((W * 2, H * 2), Image.LANCZOS)).astype(float) / 255
    yy, xx = np.mgrid[0:H * 2, 0:W * 2]
    x, y = (xx + .5) / (W * 2), (yy + .5) / (H * 2)
    step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    soft = lambda v, s: np.asarray(Image.fromarray((np.clip(v, 0, 1) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(s))).astype(float) / 255
    d = np.asarray(Image.open(q["depth"]).convert("L").resize((W * 2, H * 2), Image.LANCZOS)).astype(float) / 255
    lo, hi = np.percentile(d, 2), np.percentile(d, 99)
    d = np.clip((d - lo) / max(.05, hi - lo), 0, 1) * .95 + .03
    for a, b, w, h, v in q.get("near", []):
        k = step(0, .03, x - a) * step(0, .03, a + w - x) * step(0, .03, y - b) * step(0, .03, b + h - y)
        d = d * (1 - k) + v * k
    for poly, v in q.get("set", []):
        area = Image.new("L", (W * 2, H * 2), 0)
        ImageDraw.Draw(area).polygon([(a * W * 2, b * H * 2) for a, b in poly], fill=255)
        k = np.asarray(area.filter(ImageFilter.GaussianBlur(2))).astype(float) / 255
        d = d * (1 - k) + v * k
    r_, g_, b_ = big[..., 0], big[..., 1], big[..., 2]
    top = big.max(-1)
    warm = np.clip((r_ * .75 + g_ * .25 - b_) * 2.2 - .35, 0, 1) * step(.5, .85, top)
    cool = np.clip((b_ - g_ * .8) * 2, 0, 1) * step(.6, .9, top) * q.get("cool", 0)
    l = np.maximum(warm * q.get("light", 1), cool)
    for a, b, rad, k in q.get("lit", []):
        l = np.maximum(l, k * np.exp(-(((x - a)) ** 2 + ((y - b) * 1.1875) ** 2) / rad ** 2))
    for a, b, rad in q.get("dark", []):
        l = l * (1 - np.exp(-((((x - a)) ** 2 + ((y - b) * 1.1875) ** 2) / rad ** 2) ** 2))
    l = np.clip(soft(l, 1.2) * .8 + soft(l, 7) * .75 + soft(l, 22) * .5, 0, 1)
    sky = 1 - step(q.get("sky", .12), q.get("sky", .12) + .1, d)
    def areas(name, base=0.0, blur=3):
        m = np.zeros_like(x) + base
        for poly, k in q.get(name, []):
            area = Image.new("L", (W * 2, H * 2), 0)
            ImageDraw.Draw(area).polygon([(a * W * 2, b * H * 2) for a, b in poly], fill=int(255 * k))
            m = np.maximum(m, np.asarray(area.filter(ImageFilter.GaussianBlur(blur))).astype(float) / 255)
        return m * step(0, .03, x) * step(0, .03, 1 - x) * step(0, .03, y) * step(0, .03, 1 - y)

    put = lambda *c: Image.fromarray((np.clip(np.dstack(c), 0, 1) * 255).round().astype("uint8")).resize((W, H), Image.LANCZOS)
    hot = step(.25, .6, top) if q.get("hot") else 1.0
    m = soft(areas("move", sky * q.get("clouds", .5)), 2)
    return im, put(soft(d, 1.0), l, m), put(soft(areas("fall") * hot, 1.2), soft(areas("water", blur=5) * hot, 1.2), np.zeros_like(x))


def guides(im):
    im = im.convert("RGB").copy()
    w, h = im.size
    d = ImageDraw.Draw(im)
    for x in (.134, .866):
        d.line((x * w, 0, x * w, h), fill=(255, 40, 40), width=3)
    for y in (.09, .45, .83):
        d.line((0, y * h, w, y * h), fill=(255, 200, 0), width=3)
    return im


def row(pics, side):
    w = sum(int(p.width * side / p.height) + 6 for p in pics)
    s = Image.new("RGB", (w, side), (240, 230, 208))
    x = 0
    for p in pics:
        q = p.resize((int(p.width * side / p.height), side), Image.LANCZOS)
        s.paste(q, (x, 0))
        x += q.width + 6
    return s


def shown(im):
    w, h = im.size
    paper = Image.new("RGB", im.size, (243, 232, 207))
    fade = Image.new("L", (1, h))
    fade.putdata([0 if y < .83 * h else min(255, int((y - .83 * h) / (.12 * h) * 255)) for y in range(h)])
    phone = Image.composite(paper, im, fade.resize(im.size)).crop((int(.134 * w), int(.01 * h), int(.866 * w), h))
    left = Image.new("L", (w, 1))
    left.putdata([max(0, 255 - int(max(0, x - .08 * w) / (.10 * w) * 255)) for x in range(w)])
    pc = Image.composite(paper, im, left.resize(im.size)).crop((0, int(.07 * h), w, int(.84 * h)))
    return phone, pc


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("what", choices=["clay", "paint", "sheet", "edit", "depth", "maps"])
    p.add_argument("out")
    p.add_argument("more", nargs="*")
    p.add_argument("--only", default="")
    p.add_argument("--tries", type=int, default=4)
    p.add_argument("--steps", type=int, default=4)
    p.add_argument("--briefs")
    p.add_argument("--sheet")
    a = p.parse_args()
    if a.what == "sheet":
        for home in sorted(x for x in Path(a.out).iterdir() if x.is_dir() and (not a.only or x.name in a.only.split(","))):
            f = sorted(home.glob("try_*.jpg"), key=lambda x: x.stat().st_mtime)[-8:]
            if f:
                pairs = [shown(Image.open(x).convert("RGB")) for x in f]
                rows = [row([q for pr in pairs[i:i + 4] for q in pr], 460) for i in range(0, len(pairs), 4)]
                s = Image.new("RGB", (max(r.width for r in rows), 466 * len(rows)), "white")
                for i, r in enumerate(rows):
                    s.paste(r, (0, i * 466))
                s.save(home / "sheet.jpg", quality=88)
                print(home.name, " ".join(x.stem for x in f))
        return
    if a.what == "maps":
        base, got = Path(a.out).resolve().parent, []
        for k, q in json.loads(Path(a.out).read_text(encoding="utf-8")).items():
            if a.only and k not in a.only.split(","):
                continue
            q = {**q, "src": str(base / q["src"]), "depth": str(base / q["depth"])}
            im, note, flow = notes(q)
            ui, n = Path(a.more[0]), k.replace("home_", "place_")
            im.save(ui / f"{n}.jpg", quality=86, optimize=True, progressive=True)
            note.save(ui / f"{n}m.webp", quality=90, method=6)
            flow.save(ui / f"{n}f.webp", quality=86, method=6)
            got += [im, *(c.resize(SIZE) for c in note.split()), *(c.resize(SIZE) for c in flow.split()[:2])]
            print(k, (ui / f"{n}.jpg").stat().st_size // 1024, "KB,", (ui / f"{n}m.webp").stat().st_size // 1024, "KB")
        if a.sheet and got:
            rows = [row([c.convert("RGB") for c in got[i:i + 6]], 380) for i in range(0, len(got), 6)]
            s = Image.new("RGB", (max(r.width for r in rows), 386 * len(rows)), "white")
            for i, r in enumerate(rows):
                s.paste(r, (0, i * 386))
            s.save(a.sheet, quality=88)
        return
    if a.what == "clay":
        got = []
        for k, b in briefs(a).items():
            if b["opt"].get("body"):
                home = Path(a.out) / k
                home.mkdir(parents=True, exist_ok=True)
                got.append(guides(clay(home, b["opt"])))
                print(k)
        row(got, 620).save(Path(a.out) / "clays.jpg", quality=88)
        return
    from kinema.painter import CLAY, Painter, guard_on
    guard_on()
    say = lambda t: print(t, flush=True)
    if a.what in ("edit", "depth"):
        text = a.more[1] if a.what == "edit" else DEPTH
        files = [a.out, a.more[0]] if a.what == "edit" else [a.out, *a.more]
        painter = Painter(say)
        read = painter.read([text])
        for src, dst in zip(files[::2], files[1::2]):
            pic = Image.open(src).convert("RGB").resize((SIZE[0] // 32 * 16, SIZE[1] // 32 * 16), Image.LANCZOS)
            for i in range(a.tries if a.tries != 4 else 1):
                to = Path(dst) if i == 0 else Path(dst).with_stem(f"{Path(dst).stem}_{i}")
                painter.paint(read[text], [pic], SIZE, random.randrange(1, 10 ** 6), a.steps).save(to, quality=95)
                say(str(to))
        painter.drop()
        return
    ready = []
    for k, b in briefs(a).items():
        home = Path(a.out) / k
        home.mkdir(parents=True, exist_ok=True)
        c = clay(home, b["opt"]) if b["opt"].get("body") else None
        pics = [f for f in (KINEMA / "cards" / "refs" / f"{x}.jpg" for x in b.get("photos", [])) if f.exists()][:2]
        ready.append((home, c, pics, words(b, c, pics)))
    sys.path.insert(0, str(Path.home() / "ClaudeHub"))
    import jobtrack
    job = jobtrack.Job("sealfall_home_art", total=len(ready) * a.tries, project="Sealfall", show=False)
    painter = Painter(say)
    read = painter.read([r[3] for r in ready])
    painter.load()
    done = 0
    for home, c, pics, text in ready:
        refs = ([c.resize((int(SIZE[0] * CLAY) // 16 * 16, int(SIZE[1] * CLAY) // 16 * 16), Image.LANCZOS)] if c else []) + pics
        (home / "prompt.txt").write_text(text, encoding="utf-8")
        for _ in range(a.tries):
            seed, t = random.randrange(1, 10 ** 6), time.time()
            painter.paint(read[text], refs, SIZE, seed, a.steps).save(home / f"try_{seed}.jpg", quality=95)
            done += 1
            job.step(done)
            say(f"{done}/{len(ready) * a.tries} {home.name} {seed} {time.time() - t:.0f} s")
    painter.drop()
    job.done()


if __name__ == "__main__":
    main()
