"""Pictures of the dungeons: 25 people who live down there, seven views and the paper of the map.

FAV:  person -> who it is, what the body does, the light, in the manner of ink_fav.py (its RULES and TEXT add the style when painting).
VIEW: place -> what stands where and the one light, without people. PAPER: the sheet the map is drawn on.
LAND: name -> the clan whose colour washes the picture. ART: all of them as {name: ((width, height), description)}.

  python ink_x_dungeon.py list                            every name, clan, size and description
  python ink_x_dungeon.py install OUT PICKS.json GAME     PICKS.json: {"du_clinker": 123, "dun_cinder": 456}   GAME: the sealfall folder
  python ink_x_dungeon.py --help                          prints this text

people   OUT/NAME/try_SEED.jpg -> art/NAME.jpg 800x1120, art/s/NAME.jpg 360x504 and the name in the list "art" of art/index.json
views    -> ui/dun_LAND.jpg 1200x800 and dun_LAND in the list "dun" of art/index.json
map      -> ui/dun_map.jpg 900x1400 and dun_map in the list "dun"
make_thumbs.py writes art/index.json again without the list "dun": run this script after it.
"""
import json, sys
from pathlib import Path

_CINDER = {
"du_clinker": "a thin old man of seventy with skin black as charcoal, thin glowing cracks on his cheeks and hair like grey ash, in a dark patched wool tunic to the knee, walking bent through ankle-deep ash in a low brick vault and pushing a long wooden rake before him with both hands, seen from the side; one open oven door ahead of him is the only light",
"du_gritta": "a broad strong woman of fifty with short grey hair under a dark kerchief, in a dark wool dress, coming down a plank bent far forward under a huge basket of coal on her back, both hands on the strap at her shoulders, looking at us from under her brow; one oil lamp on the floor lights her from below",
"du_osk": "a jointed wooden machine as big as a tall man, bare dark oak without any clothes, a smooth round ball for a head with a plain carved mask, round balls at the shoulders, elbows and knees, seen from the side in a black furnace room, leaning with its whole weight on the long wooden beam of a leather bellows as big as a cow, both wooden hands flat on the beam; the glow from the furnace draws a thin orange edge along its front",
"du_slag": "a very large grandmother of eighty with skin black as charcoal, thin glowing cracks in a kind heavy face and a pale cloth round her head, in one wide dark wool dress, turning away from an oven as high as a church door with a long wooden bread shovel in both hands and looking back over her shoulder; the oven behind her is the only light",
}
_GROVE = {
"du_pod": "a small round man of sixty with skin like bark and oak leaves for hair, in a dark wool tunic too short for him, sitting on a barrel in a larder cut into living roots and leaning back against the wall, asleep with one eye open, both arms round one big empty clay jar; daylight falls from a small hole above him",
"du_loam": "a dreamy young woman of twenty-five with skin like smooth young bark and moss for hair, in a long dark green dress, on her knees and bending down until her ear almost touches a mushroom as tall as a stool, both hands flat on the earth, eyes closed; the pale mushroom gives the only light",
"du_hob": "a huge man of forty with wide branching antlers full of old empty birds' nests, soft goat ears and a brown beard, in a long dark cloak, ducking sideways through a tunnel of roots too narrow for him, one open hand pressed against the earth, the other out of sight under the cloak; the light comes from the end of the tunnel behind him",
"du_nettie": "a tiny very old woman with skin like bark and bramble twigs for hair, wrapped in a big dark shawl, standing on tiptoe at a pale root as thick as a tower and pouring water over it from one long wooden spoon, looking round at us, displeased; cold light falls down along the root",
}
_TIDE = {
"du_limpet": "a stooping friendly man of sixty with smooth blue-grey skin, gill lines on his neck and a short beard of seaweed, in a dark wet tunic with bare feet, sweeping a wave down a long stone stair with a straw broom, both hands on its handle, seen from the side; one lantern stands on the step above him",
"du_marl": "a weather-beaten woman of forty-five with long wet red-brown hair, in a dark wool dress and shawl, sitting in a small rowing boat that hangs from two ropes under a stone vault and leaning far out over its side, one hand on the rope above her, the other under the shawl; light comes up from the black water below",
"du_weir": "the pale half-drawn ghost of a tall old captain with a long moustache, in a wide dark cloak, standing knee deep in water in a drowned hall with both hands on the long tiller of a ship that is not there, leaning against it, seen from the side; he himself is the only light",
"du_tamsin": "a powerful woman of fifty-five with smooth blue-grey skin, gill lines on her neck and a shaved head, in a long dark robe, pulling down a wooden beam taller than herself with both hands and all her weight, seen from the side; behind her two huge timber gates stand open by a hand's breadth and the light falls through the gap",
}
_STORM = {
"du_whistle": "a skinny young man of twenty with grey pigeon wings growing from his back and an embarrassed face, in a dark wool tunic, one shoe missing, falling slowly backwards down a deep stone shaft, seen from the side, wings folded up above him, arms close to his chest, a few loose feathers; the light comes from the small opening far above",
"du_gusta": "a tall gaunt woman of sixty with a wind-burnt face, in a black widow's dress and black veil blown to one side, standing at the edge of a shaft and leaning back on one single rope that runs down into the dark, both fists closed round it at her hip, seen from the side; pale evening light from behind her",
"du_tock": "a slim walking machine of black iron and oak with a small plain mask and the tail of an iron weathercock on its back, turning on one foot on top of a wooden post in a stone shaft, seen from below, one arm pointing straight ahead with the wind, the other held behind its back; one strip of light falls on the arm and the mask",
"du_thrum": "a big tired man of sixty-five with a wild grey beard and eyebrows blown upwards, in a long dark cloak over a pale shirt, sitting on the edge of a huge stone bed at the bottom of a shaft and drawing a heavy blanket up over a heap of dark cloud with both hands, singing with his mouth hardly open; one candle on the floor lights him from below",
}
_DUSK = {
"du_posy": "a pale slender young woman of twenty with two feathered moth antennae and big dusty moth wings folded down her back, in a long black dress, walking away down a dark corridor with a pile of white sheets in both arms and looking back over her shoulder; the last candle on the wall beside her has just gone out and still smokes, moonlight from one window",
"du_sexton": "a very thin polite man of seventy with a long nose, in a black hooded gown, half risen from the end of a long laid table and leaning over it, one hand flat on the cloth, the other out of sight in his sleeve, eleven empty chairs behind him; one candle on the table lights his face from below",
"du_crispin": "a slender walking machine in the shape of a man, dark polished wood with round ball joints and a smooth carved mask for a face, in a long plain dark tunic, bowing low and holding up a wide black cloak by its shoulders with both wooden hands, ready for somebody to step into it; cool light from one narrow window at the side",
"du_perdita": "a tall woman of fifty made of dark violet shadow with a pale calm face, in a long black robe that turns to smoke near the floor, walking between two rows of beds and drawing one heavy bed curtain aside with one hand, the other lost in her sleeve; a thin stripe of light from behind the curtain falls down her face",
}
_STONE = {
"du_pick": "a stocky man of thirty grey with dust from head to foot, tufts of wool in his ears, in a dark sleeveless tunic, kneeling in a tunnel hardly higher than himself with both hands on a pickaxe he has just driven into the rock, looking round as if somebody had called; one candle on a stone lights him from below",
"du_gudrun": "a stone giantess of forty with grey granite skin and a braid of moss, in a dark hide, crawling on her elbows out of a mine tunnel far too small for her, seen from the front, filling it completely, a small lamp hanging by its ring from her closed teeth; the lamp is the only light",
"du_plumb": "an enormous old man of cracked grey stone with a beard of roots, a dark hide round his hips, carrying the ceiling of a mine on his bent neck and both forearms, seen from far below, his head pushed to one side, looking down patiently; pale light through one crack above his shoulder, a tiny ladder leaning on his leg",
"du_hinge": "a gatekeeper of dark grey stone as tall as his door, moss on his shoulders, leaning with one shoulder against a huge stone door and pushing it open just far enough to look out, one hand round its edge, the rest of him black behind it; one small lamp on the ground outside lights his face",
}
_WELL = {
"du_drina": "a strong old woman of seventy with a long wet grey plait, in a dark soaked wool dress, climbing up a rope out of a deep round well, seen from above, both hands on the rope, a wooden bucket hanging from her elbow, her amused face lifted to us; daylight falls on her face, everything below her is black water",
}
FAV, LAND = {}, {}
for _f, _d in dict(cinder=_CINDER, grove=_GROVE, tide=_TIDE, storm=_STORM, dusk=_DUSK, stone=_STONE).items():
    FAV.update(_d)
    LAND.update({k: _f for k in _d})
FAV.update(_WELL)
LAND["du_drina"] = "tide"

VIEW = {
"dun_cinder": "a long row of low brick vaults under a city, thick pillars black with soot, a floor deep in grey ash with one plank laid across it; one oven door as high as a man stands open in the middle distance on the left and is the only light; nobody is there",
"dun_grove": "the inside of the earth under a gigantic tree, black roots as thick as houses coming down like pillars, one small crooked wooden door set right into the foot of the thickest root and a stair of roots winding down on the right; one shaft of daylight falls in at the upper left; nobody is there",
"dun_tide": "a wide old stone stair going down into black sea water, its lower steps still to be seen under the surface, the dark bow of a sunken wooden ship leaning against the wall on the right; one lantern on a hook at the left and its broken reflection are the only light; nobody is there",
"dun_storm": "a deep square stone shaft seen from its edge looking down, wooden galleries and one rope bridge along the walls, torn clouds blowing up through it; yellow evening light falls in at the upper left and does not reach the bottom; nobody is there",
"dun_dusk": "a very long dark corridor in an old castle, open doors on both sides and behind each door the end of one made bed, one white sheet lying on the floor; a single candle on a stand in the middle distance is the only light; nobody is there",
"dun_stone": "a gigantic closed stone door in a wall of raw black rock at the end of a mine, twenty times as high as the wooden cart before it, one shovel leaning against it at the left; one small lamp on the ground beside the shovel is the only light, the top of the door is lost in the dark; nobody is there",
"dun_well": "the inside of an endless old well seen from above, dark wet stones, one rope running down the middle, a few small wooden doors in the wall one below the other, smaller and smaller; the lowest door stands open and a weak yellow light falls out of it; nobody is there",
}
LAND.update({k: k[4:] for k in VIEW})
LAND["dun_well"] = "tide"
PAPER = ("a tall empty sheet of old warm brown paper seen exactly from above, filling the whole picture, folded twice and flattened again, darker at the edges, a few soft stains of candle wax and one burnt corner at the lower right; "
         "the whole middle is empty and even in tone, nothing is drawn or written on it")
LAND["dun_map"] = "stone"
ART = {**{k: ((800, 1120), t) for k, t in FAV.items()}, **{k: ((1216, 832), t) for k, t in VIEW.items()}, "dun_map": ((896, 1344), PAPER)}


def install(out, picks, folder):
    from PIL import Image
    folder = Path(folder)
    index = folder / "art" / "index.json"
    j = json.loads(index.read_text(encoding="utf-8"))
    j.setdefault("dun", [])

    def crop(im, w, h, edge):
        x, y = round(im.width * edge), round(im.height * edge)
        im = im.crop((x, y, im.width - x, im.height - y))
        k = max(w / im.width, h / im.height)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        x, y = (im.width - w) // 2, (im.height - h) // 2
        return im.crop((x, y, x + w, y + h))

    for name, seed in picks.items():
        if name not in ART:
            raise SystemExit(f"{name}: no such picture here")
        im = Image.open(Path(out) / name / f"try_{seed}.jpg").convert("RGB")
        if name.startswith("du_"):
            im = crop(im, 800, 1120, 0)
            im.save(folder / "art" / f"{name}.jpg", quality=86, optimize=True, progressive=True)
            im.resize((360, 504), Image.LANCZOS).save(folder / "art" / "s" / f"{name}.jpg", quality=82, optimize=True, progressive=True)
            if name not in j["art"]:
                j["art"].append(name)
        else:
            im = crop(im, 900, 1400, .02) if name == "dun_map" else crop(im, 1200, 800, .04)
            im.save(folder / "ui" / f"{name}.jpg", quality=84, optimize=True, progressive=True)
            if name not in j["dun"]:
                j["dun"].append(name)
        print(name, "installed")
    index.write_text(json.dumps(j, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    if len(sys.argv) == 2 and sys.argv[1] == "list":
        for k, (size, text) in ART.items():
            print(f"{k:12} {LAND[k]:7} {size[0]}x{size[1]}  {text}")
        print(len(ART), "pictures")
    elif len(sys.argv) == 5 and sys.argv[1] == "install":
        install(sys.argv[2], json.loads(Path(sys.argv[3]).read_text(encoding="utf-8")), sys.argv[4])
    else:
        print(__doc__)
