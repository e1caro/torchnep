# Interface paintings

Backdrops of the game's screens (title, duel table, one per crew). Made with Kinema:

    venv\Scripts\python scripts\stills.py <this file> OUT --size 704x1280 --only ui_title,ui_table --seeds 1,2,3
    venv\Scripts\python scripts\stills.py <this file> OUT --size 1280x704 --only ui_cinder,ui_grove,ui_tide,ui_dusk --seeds 1,2

then `python tools/pick-ui-art.py OUT` copies the chosen tries into `sealfall/ui/`.

## Style block

> Anime film background painting, hand-painted gouache with ink-wash shadows, visible brush texture, night scene,
> deep ink-black and dark teal palette with vermilion red and gold leaf accents, soft moonlight, quiet and grand,
> wide empty composition, scenery only, no people, no characters, no animals, no text, no letters, no symbols,
> no border, no frame, no logo, no watermark.

## Portrait

| id | name | prompt |
|---|---|---|
| `ui_title` | Title screen | A lonely shrine tower on a sea cliff under a huge pale moon, a ring of plain vermilion paper charms floating in the air around the tower and glowing softly, one charm breaking into gold sparks that fall toward the dark sea, the tower and moon in the upper half of the picture, the lower third dark calm water and mist. |
| `ui_table` | Duel table | Top-down view of an old black lacquer table surface filling the whole picture, fine gold inlay lines forming one large faint circle in the centre, worn wood grain, a few specks of gold dust, very dark, low contrast, even dim light, nothing lying on the table. |

## Wide

| id | name | prompt |
|---|---|---|
| `ui_cinder` | Cinder Vanguard | A forge city built into a volcano slope at night, rivers of glowing orange metal, tall chimneys, drifting embers, vermilion banners without marks, orange and crimson light against black rock. |
| `ui_grove` | Verdant Circle | A ring of colossal ancient trees around a moonlit clearing, hanging lanterns of green fireflies, thick moss and roots, pale green mist, deep emerald light against black trunks. |
| `ui_tide` | Glass Tide | A calm sea made of clear glass under the moon, frozen crystal waves, a thin glass lighthouse far away, pale blue and silver light, mirror reflections. |
| `ui_dusk` | Umbral Court | A hollow palace hall with tall broken arches open to a violet night sky, rows of dim purple paper lanterns, long shadows, drifting ash, violet and black. |
