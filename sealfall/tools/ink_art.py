"""Paint the Sealfall card pictures in the ink look with Kinema's card studio (anatomy model, real photos, FLUX.2 klein on this PC).

The briefs are in ink_briefs.py. Normal cards are ink on paper with one colour per clan; alternates (Rare and up) are full colour to the edges.
Tries are kept in OUT/CARD/try_SEED.jpg, alternates in OUT/CARD_alt. Run it with Kinema's Python from any folder:

  KINEMA\\venv\\Scripts\\python ink_art.py paint OUT [--only a,b] [--kind normal|alt|both|ui] [--tries 2] [--missing] [--look ink|paint]
  KINEMA\\venv\\Scripts\\python ink_art.py sheet OUT FILE.jpg [--only a,b] [--kind normal|alt|both] [--cols 6] [--last 2]
  KINEMA\\venv\\Scripts\\python ink_art.py install OUT PICKS.json ART_FOLDER
  ink_art.py --help prints this text

paint     builds the models and paints; --missing skips cards that already have that many tries. Shows a bar in Command Room.
sheet     puts the last tries of each card side by side with card and seed.
ui        as --kind: the title, table and clan backgrounds (installed next to ART_FOLDER in ui).
--look    ink (default, black ink storybook) or paint (painted oil card illustration); paint into another OUT folder.
install   copies the chosen seeds ({"c_pup": 123, "c_pup_alt": 456}) to the game's art folder as 800 x 1120 jpg.
KINEMA in the environment points to another Kinema folder.
"""
import argparse, json, math, os, random, sys, time
from pathlib import Path

KINEMA = Path(os.environ.get("KINEMA", Path.home() / "Kinema"))
sys.path[:0] = [str(KINEMA), str(Path(__file__).parent)]
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageOps, ImageFilter
from ink_people import HANDS
from ink_moves import BEASTS, LEAP, MOVE, MOVES, shot
from ink_races import RACES
from ink_briefs import _PERSON, RITES, ALTS, ALT_FX, ALT_LOOK, ALT_WHO, BRIEFS, RING, SHORT, UI

SIZE = (800, 1120)
CLAN = {"c": "cinder", "g": "grove", "t": "tide", "d": "dusk", "s": "storm", "r": "stone"}
HEADS = dict(ch_vael="cinder", ch_ashka="cinder", ch_oma="grove", ch_rowan="grove", ch_seren="tide", ch_nereo="tide", ch_vesper="dusk", ch_lazar="dusk", ch_zeph="storm", ch_ravik="storm", ch_brokk="stone", ch_marga="stone", ch_kestra="cinder", ch_oren="storm", ch_liora="tide", ch_hollin="grove", ch_dagna="stone", ch_teodor="dusk", ch_nadira="cinder", ch_ansel="grove", ch_pelagia="tide", ch_casimir="dusk", ch_ilse="storm", ch_runa="stone")
WASH = {"cinder": "burnt vermilion", "grove": "moss green", "tide": "deep sea blue", "dusk": "dusty violet", "storm": "old gold", "stone": "bronze brown"}
NORMAL = ("Realistic black ink drawing with pen and brush on warm cream paper, like a page of an old storybook of magic: deep black brush shadows, very fine hatching in the lights, "
          "true adult proportions and real faces as if drawn from life, cloth drawn fold by fold, diluted ink for the air behind, almost no colour except one muted wash of {}. "
          "The edges of the drawing fade out into the empty cream paper. The main subject is large and sits in the upper two thirds of the picture")
CALM = ('A calm face with the mouth closed, both eyes looking at the same point. Each hand does one job with the fingers together and the thumb opposite. Exactly two arms, one at each shoulder on opposite sides of the body, and two legs, one at each hip')
PAINT_N = ("Painted fantasy card illustration in oils by a skilled human illustrator: visible brushwork, soft painterly edges, a limited palette led by {} with one warm key light and cool shadows, "
           "atmospheric depth, the figure seen three-quarter at medium distance standing in a real place that tells its story, the main subject in the upper two thirds of the picture")
PAINT_F = ("Painted fantasy card illustration in oils by a skilled human illustrator: visible brushwork, soft painterly edges, true adult proportions and real faces, "
           "a striking action moment caught at its peak with real weight: a strong diagonal through the body, seen from a dramatic low or high camera, cloth, hair, dust and drops flying; "
           "one big striking magic effect drawn as a bold shape across the picture, as named; rich bold colour built on two strong colours that fight each other, one warm and one cool, "
           "the warm one in the key light and the cool one in the shadows and the sky, deep darks between them, painted right up to every edge of the picture; no rainbow, no neon glow")
LOOK = "ink"
COMPOSE = ('Seen three-quarter or in profile, looking at something in the scene, not at the viewer; behind the subject only plain sky, walls or landscape')
BODY = ('Adults have adult proportions with a small head. Animals have their true legs and toes, a tail only where the real animal has one, and their real closed animal mouth. Stones, shields and cloth are plain and smooth. Only the objects named appear. The subject is whole, easy to recognise at a glance and the clear centre of the picture')
FULL = ("Ink drawing with pen and brush like the best fantasy card art, then painted in rich full colour with inks and gouache by a skilled human illustrator, right up to every edge of the picture without any border or empty paper: "
        "solid black shadows, varied line weight, true adult proportions and real faces drawn from life; a striking action pose caught at its peak like the best modern card art: a strong diagonal through the body, a twisted torso, the weight thrown, seen from a dramatic low or high camera with foreshortening, cropped tight so the action bursts past the edges of the picture, cloth, hair, dust and drops flying with the action; every person has exactly two arms, one at the left shoulder and one at the right shoulder on opposite sides of the body, and two legs, one at each hip, never a third hand, and every animal has its true number of legs; rich bold colour built on two strong colours that fight each other, one warm and one cool, as named for the place, the warm one in the key light and the cool one in the shadows and the sky, with deep darks between them; no rainbow, no neon glow, no fireworks")


def clan(cid):
    return HEADS.get(cid) or CLAN[cid[0]]


def jobs(only, kind):
    want = [w for w in only.split(",") if w]
    out = []
    for cid, (who, look, place, opt) in BRIEFS.items():
        if kind in ("normal", "both") and (not want or cid in want):
            out.append((cid, cid, who, look, place, opt, (PAINT_N if LOOK == "paint" else NORMAL).format(WASH[clan(cid)])))
        if kind in ("alt", "both") and cid in ALTS and (not want or cid in want or cid + "_alt" in want):
            act, there, o = ALTS[cid]
            out.append((cid + "_alt", cid, f"{ALT_WHO.get(cid, SHORT.get(cid, who))}, {act}" + (f"; the effect: {ALT_FX[cid]}" if cid in ALT_FX else ""), ALT_LOOK.get(cid, look), there, o, PAINT_F if LOOK == "paint" else FULL))
    return out


def words(job, clay, pics):
    who_p = job[1] not in RITES and bool(_PERSON.search(job[2]))
    name, cid, who, look, place, opt, style = job
    moving = cid in MOVES and not name.endswith("_alt")
    race = cid in RACES and not name.endswith("_alt")
    if race:
        style = style.replace("almost no colour except one muted wash of", "little colour except its own muted skin colour and one muted wash of")
    if who_p and not race:
        style = style.replace("almost no colour except one muted wash of", "little colour except natural skin and one muted wash of")
    t = []
    if clay:
        t.append(f"Repaint image 1 as a finished drawing of {who}.")
        t.append("Image 1 is a grey clay model: keep its exact pose, camera angle, body proportions, position in the frame, number of limbs and the direction of its light.")
    else:
        t.append(f"A finished drawing of {who}.{shot(cid) if moving else chr(0)}".replace(chr(0), ""))
    if pics:
        n = 2 if clay else 1
        t.append(f"Image {n} shows the real animal" if len(pics) == 1 else f"Images {n} and {n + 1} show the real animal")
        t[-1] += ": take the true shape of the head, feet, fur, feathers and skin from there, but not its pose, background or photo look."
    t += [look.rstrip(".") + ".", f"Place: {place}.", style + ".", *([COMPOSE + "."] if who_p and not clay and not moving else []), *([(MOVE if moving else CALM) + ".", (HANDS[HANDS.index("The hands are"):] if race else HANDS) + "."] if who_p or race else []), *([LEAP + "."] if cid in BEASTS and not name.endswith("_alt") else []), BODY + ".", *(["A spell picture: no person and no face, only the magic and the things named; a hand only where named."] if job[1] in RITES else []), "Every object is whole, built like the real thing and held firmly or standing on something.", ("No text, no letters, no signature, no frame, no magic circle drawn as a diagram with marks or runes, and no halo behind a head; the one effect named is drawn big and bold." if name.endswith("_alt") else "No text, no letters, no signature, no frame, no magic circle, no ring and no halo behind anything.")]
    return " ".join(t).replace("{R}", "a faint trace of light in the air")


def model(home, opt):
    from kinema import anatomy
    keys = ("body", "pose", "az", "el", "zoom", "shift", "light", "tweak", "change", "fov", "roll")
    recipe = {k: opt[k] for k in keys if k in opt}
    note = home / "model.json"
    if (home / "clay.png").exists() and note.exists() and json.loads(note.read_text()) == recipe:
        return Image.open(home / "clay.png").convert("RGB")
    pose = opt.get("pose", "stand")
    fig = anatomy.build(opt["body"], pose, opt.get("change"), opt.get("tweak"))
    if opt.get("rider"):
        import numpy as np
        x, y, k = opt["rider"]
        man = anatomy.build("human", "guard")
        lo = min(c[1] for c, *_ in man.balls)
        def at(q):
            return (np.asarray(q) - np.array([0, lo, 0])) * k + np.array([x, y, 0])
        fig.cones += [(at(a), at(b), ra * k, rb * k, *r) for a, b, ra, rb, *r in man.cones]
        fig.balls += [(at(c), np.asarray(r) * k, *rest) for c, r, *rest in man.balls]
    p = pose if isinstance(pose, dict) else anatomy.POSES[pose]
    got = anatomy.render(fig, (SIZE[0] // 2, SIZE[1] // 2), az=opt.get("az", 45), el=opt.get("el", -6), zoom=opt.get("zoom", 1.0), fov=opt.get("fov", 45), roll=opt.get("roll", 0),
                         shift=tuple(opt.get("shift", (0, .06))), light=tuple(opt.get("light", (-50, 48))), ground=p.get("legs") not in ("tuck", "strike"))
    img = got["clay"].convert("RGB").resize(SIZE, Image.LANCZOS)
    img.save(home / "clay.png")
    note.write_text(json.dumps(recipe))
    return img


def tries(out, name):
    return sorted((Path(out) / name).glob("try_*.jpg"), key=lambda f: f.stat().st_mtime)


def paint(a):
    from kinema.painter import CLAY, Painter, guard_on
    guard_on()
    sys.path.insert(0, str(Path.home() / "ClaudeHub"))
    import jobtrack
    todo = []
    for j in jobs(a.only, a.kind):
        n = a.tries - (len(tries(a.out, j[0])) if a.missing else 0)
        if n > 0:
            todo.append((j, n))
    want = [w for w in a.only.split(",") if w]
    scenes = [(n, *UI[n], a.tries - (len(tries(a.out, n)) if a.missing else 0)) for n in UI if a.kind == "ui" and (not want or n in want)]
    scenes = [x for x in scenes if x[3] > 0]
    if not todo and not scenes:
        return print("nothing to paint")
    ready = []
    for j, n in todo:
        home = Path(a.out) / j[0]
        home.mkdir(parents=True, exist_ok=True)
        clay = model(home, j[5]) if j[5].get("body") else Image.open(home / "clay.png").convert("RGB") if j[5].get("clay") else None
        pics = [f for f in (KINEMA / "cards" / "refs" / f"{p}.jpg" for p in j[5].get("photos", [])) if f.exists()][:2]
        ready.append((home, clay, pics, words(j, clay, pics), n))
    ready = [(*x, SIZE) for x in ready]
    for name, size, text, n in scenes:
        home = Path(a.out) / name
        home.mkdir(parents=True, exist_ok=True)
        ready.append((home, None, [], text.replace("{R}", RING), n, size))
    total = sum(r[4] for r in ready)
    job = jobtrack.Job("sealfall_ink_art", total=total, project="Sealfall", show=False)
    p = Painter(lambda t: print(t, flush=True))
    read = p.read([r[3] for r in ready])
    p.load()
    done = 0
    for home, clay, pics, text, n, size in ready:
        refs = ([clay.resize((int(SIZE[0] * CLAY) // 16 * 16, int(SIZE[1] * CLAY) // 16 * 16), Image.LANCZOS)] if clay else []) + pics
        (home / "prompt.txt").write_text(text, encoding="utf-8")
        for _ in range(n):
            seed = random.randrange(1, 10 ** 6)
            t = time.time()
            p.paint(read[text], refs, size, seed, a.steps).save(home / f"try_{seed}.jpg", quality=95)
            done += 1
            job.step(done)
            print(f"{done}/{total} {home.name} {seed} {time.time() - t:.0f} s", flush=True)
    p.drop()
    job.done()


def sheet(a):
    w, h = 400, 560
    f = ImageFont.truetype("arial.ttf", 18)
    names = [n for n in UI if not a.only or n in a.only.split(",")] if a.kind == "ui" else [j[0] for j in jobs(a.only, a.kind)]
    cells = [(n, t) for n in names for t in tries(a.out, n)[-a.last:]]
    rows = -(-len(cells) // a.cols)
    im = Image.new("RGB", (a.cols * w, rows * (h + 24)), (30, 28, 26))
    d = ImageDraw.Draw(im)
    for i, (name, t) in enumerate(cells):
        x, y = i % a.cols * w, i // a.cols * (h + 24)
        im.paste(ImageOps.contain(Image.open(t).convert("RGB"), (w - 4, h), Image.LANCZOS), (x + 2, y + 24))
        d.text((x + 6, y + 2), f"{name} {t.stem[4:]}", fill=(240, 235, 225), font=f)
    im.save(a.file, quality=88)
    print(len(cells), "pictures")


def fill_in(img, hole):
    """paints over the hole with the colours around it, spread smoothly"""
    a = np.asarray(img).astype(float)
    q = 4
    h, w = hole.shape[0] // q * q, hole.shape[1] // q * q
    known = (~hole[:h, :w]).reshape(h // q, q, w // q, q).astype(float)
    n = known.sum((1, 3))
    c = (a[:h, :w].reshape(h // q, q, w // q, q, 3) * known[..., None]).sum((1, 3)) / np.maximum(n, 1)[..., None]
    free = n == 0
    dark = c.sum(2) < 655
    c[free] = c[~free & ~dark].mean(0)
    soft = free | dark
    c[soft] = c[~soft].mean(0)
    for _ in range(4000):
        p = np.pad(c, ((1, 1), (1, 1), (0, 0)), mode="edge")
        c[soft] = ((p[2:, 1:-1] + p[:-2, 1:-1] + p[1:-1, 2:] + p[1:-1, :-2]) / 4)[soft]
    big = np.asarray(Image.fromarray(np.clip(c, 0, 255).astype("uint8")).resize((w, h), Image.BICUBIC)).astype(float)
    a[:h, :w][hole[:h, :w]] = big[hole[:h, :w]]
    return a


def packet(img, ui):
    """takes the painted packet apart for the opening: bare paper, the wax seal, and the four arms of the ribbon, each turned so that its outer end is at the bottom"""
    x0, y0, x1, y1 = 99, 133, 606, 1000
    pix = np.asarray(img).astype(int)
    cx, cy, rx, ry = 354, 556, 117, 119
    ink = (pix[..., 0] - pix[..., 1] > 45) & (pix[..., 1] < 110)

    def save(im, name):
        im.save(ui / f"pack_{name}.webp", quality=88, method=6)

    def arm(box, turn, real):
        part = img.crop(box).rotate(turn, expand=True)
        m = Image.fromarray((ink[box[1]:box[3], box[0]:box[2]] * 255).astype("uint8")).rotate(turn, expand=True)
        w, h = part.size
        m = np.asarray(m) > 0
        keep = np.zeros((h, w), bool)
        ends = [(np.nonzero(r)[0].min(), np.nonzero(r)[0].max()) if r.sum() > w * .2 else None for r in m]
        usual = np.median([e[1] - e[0] for e in ends if e])
        ends = [e if e and e[1] - e[0] > usual * .85 else None for e in ends]
        near = []
        for y in range(h):
            near = [e for e in ends[max(0, y - 9):y + 10] if e] or near
            if near:
                keep[y, max(0, int(np.median([e[0] for e in near])) - 2):int(np.median([e[1] for e in near])) + 3] = True
        top = h - real
        rgba = np.dstack([np.asarray(part), keep.astype("uint8") * 255])
        rgba[:top] = rgba[top:2 * top][::-1]
        return Image.fromarray(rgba, "RGBA")

    save(arm((320, 564, 391, 982), 0, 270), "d")
    save(arm((320, 148, 391, 564), 180, 270), "t")
    save(arm((101, 524, 355, 597), 90, 130), "l")
    save(arm((355, 524, 607, 597), -90, 130), "r")

    big = Image.new("L", (img.width * 4, img.height * 4), 0)
    ImageDraw.Draw(big).ellipse([(cx - rx) * 4, (cy - ry) * 4, (cx + rx) * 4, (cy + ry) * 4], fill=255)
    wax = img.convert("RGBA")
    wax.putalpha(big.resize(img.size, Image.LANCZOS))
    save(wax.crop((235, 442, 474, 685)), "wax")

    hole = np.zeros(ink.shape, "uint8")
    hole[138:990, 316:395] = 255
    hole[520:604, 92:614] = 255
    yy, xx = np.mgrid[0:hole.shape[0], 0:hole.shape[1]]
    hole[np.hypot(xx - 355, yy - 572) < 138] = 255
    small = fill_in(img, hole > 0)
    grain = np.random.default_rng(3).normal(0, 2.2, hole.shape)[..., None] * (hole[..., None] > 0)
    paper = Image.fromarray(np.clip(small + grain, 0, 255).astype("uint8"))
    for box, at in (((398, 930, 480, 990), (315, 930)), ((232, 138, 314, 180), (315, 138)), ((92, 434, 136, 520), (92, 520)), ((570, 434, 614, 520), (570, 520))):
        paper.paste(img.crop(box), at)
    w, h = x1 - x0, y1 - y0
    paper = paper.crop((x0, y0, x1, y1)).convert("RGBA")
    wide = ImageOps.expand(img.crop((x0, y0, x1, y1)), 4, img.getpixel((x0, y0)))
    ImageDraw.floodfill(wide, (0, 0), (0, 255, 0), thresh=70)
    out = np.all(np.asarray(wide) == (0, 255, 0), axis=2)[4:4 + h, 4:4 + w]
    edge = np.ones_like(out)
    edge[14:-14, 14:-14] = False
    out &= edge
    out[370:470, :8] = out[370:470, 508:] = True
    out[:8, 215:305] = out[839:, 215:305] = True
    paper.putalpha(Image.fromarray((~out * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(.8)))
    save(paper, "paper")


MASKS = {**{f"stroke_{x}": (f"stroke_{x}", 640) for x in "abcde"}, "btn_fill": ("brush_fill", 640), "btn_frame": ("brush_frame", 640), "circle": ("brush_circle", 384), "chip_frame": ("chip_frame", 480), "panel_frame": ("panel_frame", 640), "rule": ("rule", 640), "dot": ("dot", 128), "card_frame": ("card_frame", 500), "card_edge": ("card_edge", 500), "big_frame": ("big_frame", 640), "ring_thin": ("ring_thin", 160)}


def install(a):
    picks = json.loads(Path(a.file).read_text())
    for name, seed in picks.items():
        if name in MASKS:
            g = np.asarray(Image.open(Path(a.out) / name / f"try_{seed}.jpg").convert("L"), dtype=float)
            m = Image.fromarray((np.clip((215 - g) / 145, 0, 1) * 255).astype("uint8"))
            if name == "dot":
                out = ImageOps.expand(m.point(lambda v: 255 if v > 110 else 0), 2, 0)
                ImageDraw.floodfill(out, (0, 0), 128)
                m = ImageChops.lighter(m, ImageOps.crop(out, 2).point(lambda v: 255 if v == 0 else 0).filter(ImageFilter.GaussianBlur(1)))
            m = m.crop(m.point(lambda v: 255 if v > 110 else 0).getbbox())
            w, h = m.size
            m = m.resize((min(w, MASKS[name][1]), round(h * min(w, MASKS[name][1]) / w)), Image.LANCZOS)
            for tag, rgb in ((MASKS[name][0], (36, 27, 21)),) + (((MASKS[name][0] + "_red", (168, 52, 31)),) if name == "dot" else ()):
                Image.merge("RGBA", [Image.new("L", m.size, c) for c in rgb] + [m]).save(Path(a.art).parent / "ui" / f"{tag}.webp", quality=86, method=6)
            continue
        if name in UI:
            size = {"title": (720, 1280), **{f"home_{i}": (720, 1280) for i in range(1, 20)}, "table": (720, 1280), "title_wide": (1920, 1056), "table_wide": (1920, 1056), "back": (500, 700)}.get(name, (960, 528))
            img = Image.open(Path(a.out) / name / f"try_{seed}.jpg").convert("RGB")
            if name == "pack":
                packet(img, Path(a.art).parent / "ui")
                continue
            if name == "back":
                img = img.crop((8, 11, 792, 1109))
            if name == "title" or name.startswith("home_"):
                g = np.asarray(img.convert("L")).astype(float)
                rows, cols = g.std(1) > 9, g.std(0) > 9
                y0, y1 = rows.argmax(), len(rows) - rows[::-1].argmax()
                x0, x1 = cols.argmax(), len(cols) - cols[::-1].argmax()
                m = 6
                img = img.crop((x0 + m, y0 + m, x1 - m, y1 - m)) if (x1 - x0) * (y1 - y0) < .97 * g.size else img
                pix = np.asarray(img).astype(float)
                h = pix.shape[0]
                paper = np.array([239.0, 228.0, 203.0])
                t = np.clip((np.arange(h) / h - .58) / .38, 0, 1)[:, None, None]
                t = t * t * (3 - 2 * t)
                img = Image.fromarray((pix * (1 - t) + paper * t).astype("uint8"))
            if name.startswith("table"):
                w, h = img.size
                img = img.crop((int(w * .09), int(h * .09), int(w * .91), int(h * .91)))
                img = ImageChops.multiply(img, Image.new("RGB", img.size, (252, 241, 217)))
            ImageOps.fit(img, size, Image.LANCZOS).save(Path(a.art).parent / "ui" / f"{name}.jpg", quality=84, optimize=True, progressive=True)
            continue
        img = Image.open(Path(a.out) / name / f"try_{seed}.jpg").convert("RGB")
        if name.endswith("_alt"):
            w, h = img.size
            img = img.crop((int(w * .025), int(h * .025), int(w * .975), int(h * .975)))
        img.resize(SIZE, Image.LANCZOS).save(Path(a.art) / f"{name}.jpg", quality=78, optimize=True, progressive=True)
    print(len(picks), "pictures installed")


def main():
    if len(sys.argv) < 3 or sys.argv[1] in ("-h", "--help"):
        return print(__doc__)
    ap = argparse.ArgumentParser(add_help=False)
    ap.add_argument("do", choices=["paint", "sheet", "install"])
    ap.add_argument("out")
    ap.add_argument("file", nargs="?")
    ap.add_argument("art", nargs="?")
    ap.add_argument("--only", default="")
    ap.add_argument("--kind", default="both", choices=["normal", "alt", "both", "ui"])
    ap.add_argument("--tries", type=int, default=2)
    ap.add_argument("--steps", type=int, default=4)
    ap.add_argument("--cols", type=int, default=6)
    ap.add_argument("--last", type=int, default=2)
    ap.add_argument("--missing", action="store_true")
    ap.add_argument("--look", default="ink", choices=["ink", "paint"])
    a = ap.parse_args()
    global LOOK
    LOOK = a.look
    {"paint": paint, "sheet": sheet, "install": install}[a.do](a)


if __name__ == "__main__":
    main()
