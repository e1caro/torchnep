"""Paint the Sealfall card pictures in the ink look with Kinema's card studio (anatomy model, real photos, FLUX.2 klein on this PC).

The briefs are in ink_briefs.py. Normal cards are ink on paper with one colour per clan; alternates (Rare and up) are full colour to the edges.
Tries are kept in OUT/CARD/try_SEED.jpg, alternates in OUT/CARD_alt. Run it with Kinema's Python from any folder:

  C:\\Users\\javic\\Kinema\\venv\\Scripts\\python ink_art.py paint OUT [--only a,b] [--kind normal|alt|both|ui] [--tries 2] [--missing]
  C:\\Users\\javic\\Kinema\\venv\\Scripts\\python ink_art.py sheet OUT FILE.jpg [--only a,b] [--kind normal|alt|both] [--cols 6] [--last 2]
  C:\\Users\\javic\\Kinema\\venv\\Scripts\\python ink_art.py install OUT PICKS.json ART_FOLDER
  ink_art.py --help prints this text

paint     builds the models and paints; --missing skips cards that already have that many tries. Shows a bar in Command Room.
sheet     puts the last tries of each card side by side with card and seed.
ui        as --kind: the title, table and clan backgrounds (installed next to ART_FOLDER in ui).
install   copies the chosen seeds ({"c_pup": 123, "c_pup_alt": 456}) to the game's art folder as 800 x 1120 jpg.
KINEMA in the environment points to another Kinema folder.
"""
import argparse, json, os, random, sys, time
from pathlib import Path

KINEMA = Path(os.environ.get("KINEMA", r"C:\Users\javic\Kinema"))
sys.path[:0] = [str(KINEMA), str(Path(__file__).parent)]
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageOps, ImageFilter
from ink_briefs import ALTS, BRIEFS, RING, SHORT, UI

SIZE = (800, 1120)
CLAN = {"c": "cinder", "g": "grove", "t": "tide", "d": "dusk", "s": "storm", "r": "stone"}
HEADS = dict(ch_vael="cinder", ch_ashka="cinder", ch_oma="grove", ch_rowan="grove", ch_seren="tide", ch_nereo="tide", ch_vesper="dusk", ch_lazar="dusk", ch_zeph="storm", ch_ravik="storm", ch_brokk="stone", ch_marga="stone")
WASH = {"cinder": "burnt vermilion", "grove": "moss green", "tide": "deep sea blue", "dusk": "dusty violet", "storm": "old gold", "stone": "bronze brown"}
NORMAL = ("Realistic black ink drawing with pen and brush on warm cream paper, like a page of an old storybook of magic: deep black brush shadows, very fine hatching in the lights, "
          "true adult proportions and real faces as if drawn from life, cloth drawn fold by fold, diluted ink for the air behind, almost no colour except one muted wash of {}. "
          "The edges of the drawing fade out into the empty cream paper. The main subject is large and sits in the upper two thirds of the picture")
FULL = ("Realistic ink painting with pen and brush like the best page of an old storybook of magic: deep black brush shadows, very fine hatching, true adult proportions and real faces as if drawn from life, "
        "then painted in rich saturated full colour with glowing inks and gouache, right up to every edge of the picture without any border or empty paper. "
        "Extreme dynamic camera angle, strong foreshortening, cloth, hair, dust and drops flying, dramatic coloured light. The main subject is huge and fills the picture")


def clan(cid):
    return HEADS.get(cid) or CLAN[cid[0]]


def jobs(only, kind):
    want = [w for w in only.split(",") if w]
    out = []
    for cid, (who, look, place, opt) in BRIEFS.items():
        if kind in ("normal", "both") and (not want or cid in want):
            out.append((cid, cid, who, look, place, opt, NORMAL.format(WASH[clan(cid)])))
        if kind in ("alt", "both") and cid in ALTS and (not want or cid in want or cid + "_alt" in want):
            act, there, o = ALTS[cid]
            out.append((cid + "_alt", cid, f"{SHORT.get(cid, who)}, {act}", look, there, o, FULL))
    return out


def words(job, clay, pics):
    name, cid, who, look, place, opt, style = job
    t = []
    if clay:
        t.append(f"Repaint image 1 as a finished drawing of {who}.")
        t.append("Image 1 is a grey clay model: keep its exact pose, camera angle, body proportions, position in the frame, number of limbs and the direction of its light.")
    else:
        t.append(f"A finished drawing of {who}.")
    if pics:
        n = 2 if clay else 1
        t.append(f"Image {n} shows the real animal" if len(pics) == 1 else f"Images {n} and {n + 1} show the real animal")
        t[-1] += ": take the true shape of the head, feet, fur, feathers and skin from there, but not its pose, background or photo look."
    t += [look.rstrip(".") + ".", f"Place: {place}.", style + ".", "Every object is whole, built like the real thing and held firmly or standing on something.", "No text, no letters, no signature, no frame."]
    return " ".join(t).replace("{R}", RING)


def model(home, opt):
    from kinema import anatomy
    keys = ("body", "pose", "az", "el", "zoom", "shift", "light", "tweak", "change", "fov", "roll")
    recipe = {k: opt[k] for k in keys if k in opt}
    note = home / "model.json"
    if (home / "clay.png").exists() and note.exists() and json.loads(note.read_text()) == recipe:
        return Image.open(home / "clay.png").convert("RGB")
    pose = opt.get("pose", "stand")
    fig = anatomy.build(opt["body"], pose, opt.get("change"), opt.get("tweak"))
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
    sys.path.insert(0, r"C:\Users\javic\ClaudeHub")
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
        clay = model(home, j[5]) if j[5].get("body") else None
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


def cut_out(img):
    """the packet alone: everything outside its ink outline becomes clear"""
    w, h = img.size
    wide = ImageOps.expand(img, 4, img.getpixel((1, 1)))
    ImageDraw.floodfill(wide, (0, 0), (0, 255, 0), thresh=70)
    mask = Image.new("L", wide.size, 255)
    mask.putdata([0 if p == (0, 255, 0) else 255 for p in wide.getdata()])
    img = img.convert("RGBA")
    img.putalpha(mask.crop((4, 4, 4 + w, 4 + h)).filter(ImageFilter.GaussianBlur(.8)))
    return img


def install(a):
    picks = json.loads(Path(a.file).read_text())
    for name, seed in picks.items():
        if name in UI:
            size = {"title": (720, 1280), "table": (720, 1280), "title_wide": (1920, 1056), "table_wide": (1920, 1056), "back": (500, 700)}.get(name, (960, 528))
            img = Image.open(Path(a.out) / name / f"try_{seed}.jpg").convert("RGB")
            if name == "pack":
                cut_out(img.crop((95, 141, 611, 987))).save(Path(a.art).parent / "ui" / "pack.webp", quality=86)
                continue
            if name == "back":
                img = img.crop((8, 11, 792, 1109))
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
    a = ap.parse_args()
    {"paint": paint, "sheet": sheet, "install": install}[a.do](a)


if __name__ == "__main__":
    main()
