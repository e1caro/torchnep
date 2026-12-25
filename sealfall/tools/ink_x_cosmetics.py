"""Pictures of the things to wear: 16 card backs, 8 tables (tall and wide) and 5 booster papers, all still to be painted.

ART    {name: ((width, height), description)}: what is to be seen, in the manner of FAV in ink_fav.py; one big dark shape and one light, no word about the style
CLAN   {name: clan}: whose wash the picture gets
LAY    {kind: what a card back, a table and a booster paper need from every picture of theirs, to be said beside the description}; kind(name) gives the kind

usage:
    python ink_x_cosmetics.py list                              names, sizes, clans and descriptions
    python ink_x_cosmetics.py install OUT PICKS.json UI_FOLDER  PICKS.json: {"back_lamp": 123, "market_tall": 456, "paper_map": 789}
    python ink_x_cosmetics.py --help

install reads OUT/NAME/try_SEED.jpg and writes
    back_X.webp back_X_s.webp                   500x700 and 240x336
    land_X_top/bot.webp landw_X_top/bot.webp    with the torn edge of ink_lands.py
    pack_paint_X.webp                           507x867; run make_x_cosmetics.py pack afterwards, which puts the folds, the ribbon and the seal on it

The shop shows a back or a table as soon as its files are in the ui folder and the page has been built again.
"""
import json
import sys
from pathlib import Path

LAY = {
    "back": "The picture runs to all four edges and is dark at the corners; the main shape stands in the middle and is still clear when the picture is as small as a thumbnail. No writing.",
    "tall": "The picture runs to all four edges and is dark enough for bright cards to lie on it. The shapes stand in the middle third; above them only sky or ceiling, below them only plain ground. Nobody is there, no moon, no writing.",
    "wide": "A very wide low view that runs to all four edges and is dark enough for bright cards to lie on it. The largest shapes stand near the left and the right end, the middle is low and calm. Nobody is there, no moon, no writing.",
    "paper": "One flat sheet seen from straight above, evenly lit, that runs to all four edges; it is even all over, with nothing big in the middle, because a ribbon and a seal lie on top. No folds, no writing.",
}
_BACKS = {
    "lamp": ("storm", "a street lantern lighter in a long black hooded cloak down to the feet, seen from behind and from low down, standing on a wooden ladder that leans on a house wall, stretching up with one long thin pole to a square iron oil lantern on a hook; it has just caught, and is the only light in a street of dark houses"),
    "cook": ("cinder", "a broad old man with a grey moustache, in a dark wool tunic, seen from the side, bent low over a big black kettle and tasting from a long wooden ladle, his other arm behind his back; the fire under the kettle lights his chin and his belly"),
    "clock": ("stone", "the inside of a tower clock seen from the front, six black iron toothed wheels of different sizes that bite into each other, one stone weight hanging on a rope on each side; thin daylight falls between the wheels from the left"),
    "doll": ("cinder", "a clockwork dancer of dark wood, a jointed woman with a quiet carved face and a wide bell-shaped skirt, turning on the tip of one foot, both smooth wooden arms raised and joined above her head, a big winding key in her back; one candle on the floor lights her from below"),
    "map": ("tide", "an old map of a coast lying flat and filling everything, one great black sea with a ragged shore, a river with three branches, a few pointed hills and one dotted road that runs in a loop back to where it began; one corner is burnt away"),
    "ship": ("tide", "a tall old ship with every sail full of wind, coming straight at us out of the dark, seen from the water in front of the bow, with nobody on board; one lantern burns at the bow"),
    "bridge": ("cinder", "a deep black gorge crossed by twelve narrow stone bridges one above another, some straight and some crooked, seen from the bottom looking up; one tiny woman with a basket is crossing the highest, and lava far below lights the arches from underneath"),
    "light": ("tide", "a slim black lighthouse on a bare rock, seen from a rowing boat at its foot, with a crooked stair winding up the outside; the lamp at the top is dark and one small window half way up is lit"),
    "weave": ("dusk", "a piece of old heavy tapestry seen from so near that it fills everything, thick wool threads, bands of black stepped diamonds between bands of black zigzags, the same from side to side, worn thin in one place"),
    "knot": ("stone", "one piece of black oak filling everything, carved with a single broad band that goes over and under itself in one large knot, the same on the left as on the right, the light lying low across the chisel marks"),
    "bean": ("grove", "one tall bean plant climbing a pole out of a cracked clay pot, its two stems winding round each other, big dark heart-shaped leaves and long open pods with the beans showing; pale morning light behind it"),
    "tools": ("stone", "the tools of three trades hanging on a dark plank wall, a smith's hammer and a pair of tongs crossed in the middle, a trowel on the left, a pair of tailor's shears on the right, each big and black with one bright edge of light"),
    "kite": ("storm", "one big black kite of patched cloth and willow sticks, seen from below against a pale windy sky, pulled hard to one side, its long tail of knotted rags whipping behind it, the string running down out of sight"),
    "forge": ("cinder", "a strong woman smith of forty with dark hair tied back, in a dark wool tunic with the sleeves pushed up, seen from the side at her anvil, the hammer in her fist just coming down, her other arm hidden behind her; the glowing bar on the anvil is the only light"),
    "gate": ("stone", "a huge black gate of two stone doors shut in the side of a mountain, seen from the height of a child, seven heavy square stones stacked against it from side to side; one small lantern stands on the step in front"),
    "well": ("grove", "a wide old stone well with a mossy rim, seen from above and in front, a bucket hanging still on its rope over the black opening; a faint light comes up from very far down and touches only the lowest stones"),
}
_TABLES = {
    "market": ("cinder", "an empty night market in a city of forges, two rows of black wooden stalls with sagging awnings and tall chimneys behind; a few paper lanterns on one string are the only light, on wet cobbles"),
    "supper": ("dusk", "a very long table in the hall of an old manor, laid for thirteen, with high-backed black chairs that stand empty, tin plates and one big covered dish; three low candles are the only light"),
    "glass": ("tide", "a narrow street of glass blowers going down to the sea, tall black houses with wide windows and rows of bottles hanging under the beams; the glow of one oven behind a window shines through the bottles"),
    "barley": ("grove", "a field of ripe barley bent by the wind, a wooden gate and one black line of old trees on the hill behind a low farmhouse; its kitchen window is the only light"),
    "mill": ("stone", "the inside of an old water mill, great black wooden toothed wheels that bite into each other and one thick upright shaft, sacks of flour against the wall; one lantern hangs on a nail in the flour dust"),
    "wreck": ("tide", "the wreck of a big old ship on the bottom of the sea, its black ribs standing up out of the sand like a gate, one mast leaning over it; a pale light falls from very far above"),
    "hall": ("stone", "the great hall of a mountain fortress before a feast, thick black stone pillars, long empty tables and benches; one huge fire burns in the hearth at the far end"),
    "edge": ("grove", "the rim of an old stone well seen from close by, so big that it crosses everything like a low black wall, a bucket and a coil of rope on it, the roofs of a small town behind; one lantern stands on the stones"),
}
_PAPERS = {
    "sail": ("tide", "old cream sailcloth with a clear weave, two upright seams sewn with dark blue thread, one small square patch near a corner"),
    "bake": ("cinder", "a baker's wrapping paper with thin slanted brush stripes in brick red and a dusting of flour, small loaves drawn here and there between the stripes"),
    "night": ("dusk", "nearly black paper with soft dark clouds and many very small golden stars, closer together towards the top"),
    "map": ("stone", "an old map used again as wrapping paper, thin hill lines, small pointed mountains, a river, two lakes and one dotted red road that leads nowhere"),
    "moss": ("grove", "grey-green paper with moss, fern leaves and clover pressed all over it in darker green"),
}
ART = {f"back_{k}": ((800, 1120), t) for k, (_, t) in _BACKS.items()}
CLAN = {f"back_{k}": c for k, (c, _) in _BACKS.items()}
for _k, (_c, _t) in _TABLES.items():
    ART[f"{_k}_tall"], ART[f"{_k}_wide"] = ((832, 1024), _t), ((1536, 512), _t)
    CLAN[f"{_k}_tall"] = CLAN[f"{_k}_wide"] = _c
for _k, (_c, _t) in _PAPERS.items():
    ART[f"paper_{_k}"], CLAN[f"paper_{_k}"] = ((832, 1424), _t), _c


def kind(name):
    return "back" if name.startswith("back_") else "paper" if name.startswith("paper_") else name.rsplit("_", 1)[1]


def install(out, picks, folder):
    from PIL import Image, ImageOps
    sys.path.insert(0, str(Path(__file__).parent))
    import ink_shop

    ink_shop.install(out, {n: s for n, s in picks.items() if not n.startswith("paper_")}, folder)
    for name, seed in picks.items():
        if name.startswith("paper_"):
            im = Image.open(Path(out) / name / f"try_{seed}.jpg").convert("RGB")
            x, y = round(im.width * .03), round(im.height * .03)
            ImageOps.fit(im.crop((x, y, im.width - x, im.height - y)), (507, 867), Image.LANCZOS).save(Path(folder) / f"pack_paint_{name[6:]}.webp", quality=88, method=6)
            print(name, "installed, now run make_x_cosmetics.py pack")


if __name__ == "__main__":
    if sys.argv[1:] == ["list"]:
        for n, (size, text) in ART.items():
            print(f"{n:14} {size[0]}x{size[1]}  {CLAN[n]:7} {text}")
    elif len(sys.argv) == 5 and sys.argv[1] == "install":
        install(sys.argv[2], json.loads(Path(sys.argv[3]).read_text(encoding="utf-8")), sys.argv[4])
    else:
        print(__doc__)
