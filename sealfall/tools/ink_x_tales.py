"""The 24 opening pictures of the leaders' tales, described like FAV in ink_fav.py: who it is, what the body does, the one light.

ART = {name: ((width, height), description)}   CLAN = {name: clan}, for the colour of the wash (WASH in ink_fav.py)
FIT is the one sentence about the wide shape of these pictures; the hand, the rules and the wash are added when painting (TEXT and RULES in ink_fav.py).

  python ink_x_tales.py list                                 every name, its clan and its description
  python ink_x_tales.py install OUT PICKS.json UI_FOLDER     PICKS.json: {"x_tale_vael": 123}, the number of the chosen try in OUT/x_tale_vael/try_123.jpg
  python ink_x_tales.py --help prints this text

install writes x_tale_NAME.jpg, 1200x800, without the paper round it. A phone shows the whole width and lets the lowest fifth fade into paper,
a PC shows the middle square, so everybody stands in the middle two thirds. The page takes every picture that is in ui/ when it is built
(splice.py --with tales); the other tales show the land of the clan.
"""
import json
import sys
from pathlib import Path

FIT = "A wide picture. Whoever is named stays in the middle two thirds of it, and the lowest fifth is only ground."

B = {
"cinder": {
    "vael": "a broad old king with a long braided grey beard and a plain iron crown, in one heavy dark fur cloak, up on his toes in a low forge and knocking on a thick roof beam with the knuckles of one hand, seen from the side, his head tilted to listen; the open mouth of the kiln behind him is the only light",
    "ashka": "a short old woman with brown wrinkled skin and white hair in a knot, wrapped in a dark hooded cloak, climbing a steep street at night, bent to one side by a heavy iron bucket of glowing coals; the coals light her face from below, and a row of small lamp flames on the wall beside her all lean the same way",
    "kestra": "a lean woman of thirty with freckles and one short copper-red braid, in a dark tunic and cloak, sitting on the ridge of a high tiled roof, a big map unrolled over her knees and both hands flat on it, looking down with a closed smile at two small dark figures who climb the slope towards her; low evening light from the left",
    "nadira": "a bridge builder, a woman of forty with dark brown skin and short curly hair, in a dark wool tunic and short cloak, seen from the side, one hand flat on a very high pale wall, her head bent far back to look at a single chalk line high above her; grey morning light from the left",
},
"grove": {
    "oma": "a very old woman with long white hair full of leaves, wrapped in one great dark green cloak, standing still in the middle of a forest road with both hands on a knotted staff, nose to nose with an ox that has had to stop; on the cart behind the ox lies a flat cake of dark red wax as wide as the road; low evening light between the trunks",
    "rowan": "a very big strong man of thirty-five with dark brown skin and a shaved head, in a dark sleeveless tunic, barefoot, tiptoeing between two rows of young beans in a ruined abbey, seen from the side, shoulders drawn up, holding his breath; a faint light comes up out of the old well behind him",
    "hollin": "a broad man of thirty with short sandy hair and a broken nose, in a dark wool tunic, sitting on top of a long wall of loose stones with his hands under his thighs and looking the other way, while below him an old king in a heavy dark fur cloak, seen from behind, listens with one ear against the stones; the wall bends away over snowy hills, cold light from the right",
    "ansel": "a broad calm beekeeper of sixty with a round weathered face and a short white beard, in a long dark cloak, stopped beside his ox on a misty forest road, his straw hat held against his chest in both hands, about to ask something and not asking it; pale light in the mist in front of him",
},
"tide": {
    "seren": "a woman of thirty-five with olive skin and very long wet black hair, in a long dark green dress, sinking back into a big wooden chair in a tower room, both arms on its arms, eyes half shut, water running from her hem over the floor; one oil lamp stands on the floor",
    "nereo": "a thin old man with a long white beard and a tall broad man of fifty with dark brown skin and a short grey beard, kneeling on a flat rock in the rain under one great dark oiled cloak, their heads together over two open books; a small lantern under the cloak is the only light",
    "liora": "a very big strong man of thirty-five with dark brown skin and a shaved head, in a dark sleeveless tunic, walking bent over a wide wet beach at low tide, seen from the side, his hands behind his back, one heavy foot stopped in the air above a small crab; bright low light from the sea",
    "pelagia": "a woman of thirty-five with olive skin and very long wet black hair, in a long dark green dress, leaning with her whole body against a jar of grey stone twice as high as she is, seen from the side, one hand on its handle, her other arm stretched along its belly and much too short for the handle on the far side; cold daylight from one open door above",
},
"dusk": {
    "vesper": "a tall gaunt woman of fifty with a lined pale face and long black hair streaked with white, in a black robe with very wide sleeves, bent over a stone table between leaning piles of paper higher than her head, both hands flat on one sheet, only her eyes lifted to somebody who has come in; one candle between the piles",
    "lazar": "an elegant gaunt man of sixty with black and grey hair combed back, in a long dark wine-red robe, politely drawing a tall empty chair away from the head of a long laid table, seen from the side, both hands on its back; pale guests one can see through sit behind one row of candles",
    "teodor": "a slim man of twenty-five with light brown skin, long black hair tied back and a short beard, in a black hooded cloak, stepping up out of a low cellar door into a rainy street with a steaming bowl in both hands, looking across at somebody very big who sits on a barrel as one dark shape; warm light from the door behind him",
    "casimir": "a thin prince of thirty with chestnut hair to the chin and a small moustache, in a long dark cloak, seen from the bottom of a freshly dug grave, kneeling at its edge and reaching a steaming cup down to us with both hands; a lantern beside him is the only light",
},
"storm": {
    "zeph": "a weathered woman of forty-five with East Asian features and wind-blown black hair with one white streak, in a long dark cloak, pouring tea from a clay jug held high in both hands, the thin stream bent sideways by the wind and still meeting the cup on the low table; white storm light from one open window",
    "ravik": "a very big strong man of thirty-five with dark brown skin and a shaved head, in a dark sleeveless tunic, stooping under the low black beam of an inn that he has just hit with his head, one palm on the beam, eyes shut; one lamp on the table below him",
    "oren": "a tall broad man of fifty with dark brown skin and a short grey beard, in a long heavy oiled cloak with something square hidden under it at the chest, rowing a small boat through hard rain, seen from the stern with his face to us, back bent, both fists on the oars; a lantern on a black rock far behind him is the only light",
    "ilse": "a raider captain, a strong woman of fifty with a broken nose and a thick blond-grey braid, in a dark quilted coat with a fur edge, squatting in the snow with her hands on her knees and studying the heels of a broad dark figure that leans with its whole back against a gigantic stone gate; cold light from the left",
},
"stone": {
    "brokk": "a broad old king with a long braided grey beard and a plain iron crown, in one heavy dark fur cloak with snow on the shoulders, just come in through a tall black door, holding a folded letter against his chest in both hands, his eyes lowered, about to speak; one candle on the table before him",
    "marga": "a broad heavy woman of sixty with short white hair, in a thick dark coat, leaning with her whole back against a gigantic stone gate, arms folded, only her head turned to look down the snowy road, where one small figure comes up leaning back under the weight of a square stone; late light from the left",
    "dagna": "a lean old gravedigger with a long iron-grey braid, all in black, a spade over one shoulder, standing in a dark stone hall and holding out a bill so long that its end lies on the floor, seen from the side; one candle on the table before her is the only light",
    "runa": "a small old stone cutter of seventy with brown skin, white hair in two short braids and a leather cap, in a dark dress, sitting at a workbench with both forearms laid over something round and heavy in a thick grey wool sock, as if over a sleeping cat, and looking up at somebody tall; one oil lamp above the bench",
},
}
CLAN = {f"x_tale_{k}": f for f, l in B.items() for k in l}
ART = {f"x_tale_{k}": ((1216, 832), t) for l in B.values() for k, t in l.items()}


def install(out, picks, ui):
    from PIL import Image
    for name, seed in picks.items():
        im = Image.open(Path(out) / name / f"try_{seed}.jpg").convert("RGB")
        x, y = round(im.width * .04), round(im.height * .05)
        im = im.crop((x, y, im.width - x, im.height - y))
        k = max(1200 / im.width, 800 / im.height)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        x, y = (im.width - 1200) // 2, (im.height - 800) // 2
        im.crop((x, y, x + 1200, y + 800)).save(Path(ui) / f"{name}.jpg", quality=84, optimize=True, progressive=True)
        print(name, "installed")


if __name__ == "__main__":
    if len(sys.argv) == 2 and sys.argv[1] == "list":
        for k, (_, t) in ART.items():
            print(f"{k:15} {CLAN[k]:7} {t}")
    elif len(sys.argv) == 5 and sys.argv[1] == "install":
        install(sys.argv[2], json.loads(Path(sys.argv[3]).read_text(encoding="utf-8")), sys.argv[4])
    else:
        print(__doc__)
