"""The picture of the riddles page: the old man at the well of Lidwell.

ART = {name: ((width, height), prompt)}, painted like the pictures of ink_shop.py. Afterwards:

  python ink_x_riddles.py install OUT PICKS.json UI_FOLDER     PICKS.json: {"riddles": 123}, the number of the chosen try in OUT/riddles/try_123.jpg
  python ink_x_riddles.py --help prints this text

riddles      riddles.jpg 1200x800, without the paper around it; the page shows a wide strip of it, so the well and the man stand in the middle and the top third is only houses and sky
"""
import json
import sys
from pathlib import Path

ART = {
    "riddles": ((1216, 832), "A wide picture like a page of an old storybook, seen from low down and a little from the left, early on a market morning in an old medieval town. "
                "In the middle, large, a big round well built of rough stones, its broad flat rim as high as a table, under a small wooden roof on two posts. On the rim lie eight small plain playing cards in two rows of four, facing each other, their faces blank and pale. "
                "Behind the rim, to the right of the middle, stands a thin old man of about seventy with a short white beard, a big nose and laughing wrinkles, in a long patched brown wool robe pulled over the head, its hood pushed back. He leans far forward over the rim on his left forearm, his head tilted to one side and one eyebrow raised, and looks across the cards straight at us; his right arm is hidden behind the well. "
                "To the left of the cards a wicker basket full of brown onions stands on the rim, and one onion has rolled in between the cards. At the far left a young woman in a long dark wool dress and a white head cloth with a loaf of bread under her arm has stopped walking and stretches her neck to see the cards. "
                "Behind them, small and soft, crooked timber houses with steep roofs, two market stalls with striped cloths and a grey cat asleep on a barrel. Low warm sun from the left behind the houses, long shadows on wet cobblestones. "
                "Realistic black ink drawing with pen and brush on warm paper, deep black brush shadows, very fine hatching, diluted ink washes for the air, muted ochre and brown with one small touch of brick red on the cloth of a stall. The painting runs to every edge. "
                "No text, no letters, no numbers, no signs on the cards, no frame, no sun in the picture, no circles in the sky."),
}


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
    if len(sys.argv) != 5 or sys.argv[1] != "install":
        print(__doc__)
    else:
        install(sys.argv[2], json.loads(Path(sys.argv[3]).read_text(encoding="utf-8")), sys.argv[4])
