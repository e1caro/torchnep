# Interface paintings

Backdrops of the game's screens (title, duel table, one per crew). Made with Kinema:

    venv\Scripts\python scripts\stills.py <this file> OUT --size 704x1280 --only ui_title,ui_table --seeds 1,2,3
    venv\Scripts\python scripts\stills.py <this file> OUT --size 1280x704 --only ui_cinder,ui_grove,ui_tide,ui_dusk --seeds 1,2
    venv\Scripts\python scripts\stills.py <this file> OUT --size 1280x704 --only ui_title_wide,ui_table_wide --seeds 1,2,3

then `python tools/pick-ui-art.py OUT` copies the chosen tries into `sealfall/ui/`.

## Style block

> Beautiful detailed anime background illustration, storybook fantasy, elegant fine black ink line art with delicate
> hatching, soft watercolour colouring in warm colour, light and airy, warm paper tone, quiet and grand, scenery
> only, no people, no characters, no animals, no text, no letters, no symbols, no border, no frame, no logo,
> no watermark, no signature.

## Portrait

| id | name | prompt |
|---|---|---|
| `ui_title` | Title screen | A storybook town of crooked rooftops, small towers and chimneys seen from above at golden hour, drifting clouds and a few floating paper lanterns, wide open pale sky filling the upper half of the picture with nothing in it, soft cream, gold and dusty teal washes, the lower third fading into empty bare parchment paper, no sun, no moon. |
| `ui_table` | Duel table | Top-down view of one plain sheet of aged parchment filling the whole picture, one large faint circle drawn in fine sepia ink in the centre with small ornamental leaf marks around it, soft stains and fibres of old paper, very pale, low contrast, even light, nothing lying on it. |

## Wide

| id | name | prompt |
|---|---|---|
| `ui_cinder` | Cinder Vanguard | A forge city built into a volcano slope, rivers of glowing metal, tall chimneys, drifting embers, plain banners, washes of vermilion and warm orange. |
| `ui_grove` | Verdant Circle | A ring of colossal ancient trees around a sunlit clearing, hanging lanterns, thick moss and roots, washes of moss green and gold. |
| `ui_tide` | Glass Tide | A calm sea with waves like clear glass, a thin glass lighthouse far away on a rock, washes of sea blue and pale teal. |
| `ui_dusk` | Umbral Court | A hollow palace hall with tall broken arches open to an evening sky, rows of dim paper lanterns, long shadows, washes of dusky violet and grey. |
| `ui_storm` | Storm Aerie | A high cloudscape at sunrise seen from a mountain top, towers of golden cloud, a small stone eyrie with banners on a far peak, thin lightning in a distant cloud, gold and pale blue washes. |
| `ui_stone` | Stone Hold | A great hall carved inside a mountain, tall square stone pillars with bronze runes, a wide stair, warm forge light and cold daylight from a high opening, grey, bronze and snow-white washes. |
| `ui_title_wide` | Title screen on a PC | A very wide view of a storybook town of crooked rooftops, small towers and chimneys seen from above at golden hour, the town only as a low band along the bottom edge of the picture, drifting clouds and a few small floating paper lanterns near the left and right edges, calm open pale sky filling the whole centre and upper part of the picture with nothing in it, soft cream, gold and dusty teal washes, no sun, no moon. |
| `ui_table_wide` | Duel table on a PC | Top-down view of one plain wide sheet of aged parchment filling the whole picture, one large faint circle drawn in fine sepia ink in the centre with small ornamental leaf marks around it and a thin faint ink line across the middle from left to right, soft stains and fibres of old paper, very pale, low contrast, even light, nothing lying on it. |
