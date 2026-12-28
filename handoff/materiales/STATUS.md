# Surfaces and street things: status (2026-12-28)

## The request
The player: "todo realista, como si fuera el gta 6", not "just rendered rectangles and spheres", higher resolution of streets and details, and the graphics cards at work. This stream: walls, floors, doors, plants, windows and props, made in Blender on the desktop's card.

## What gave the game away (14 views before, `llavise-tools/out/materiales/antes`)
Clean flat walls with no age; setts in a regular bluish grid that repeats; doors as flat dark planks with greenish pyramids; windows blank black or blank yellow; mottled iron; orange trees as lumpy balls with oranges like lamps; pots like chewing gum; simple lanterns.

## Done, seen in the game
| What | Where |
| --- | --- |
| 17 carved surfaces: lime, ochre, almagra, plaster, brick, two stones, setts, flags, earth, river pebbles, roof tile, two woods, iron, brass, marble; world-space ageing, dirt low on the wall, flakes to brick | `assets/mat`, `js/mats.js` (`carve`, `weather`, `CARVED`) |
| Joiner's sheet: 8 door and shutter leaves with knockers, studs, letter plates, louvres | `assets/mat/puertas*`, `M.puertas`, `joinery` in `js/kit.js` |
| 16 sprigs modelled leaf by leaf, for trees, pots, vines, bougainvillea | `assets/props/hojas*`, `M.hojas` |
| Four rooms behind the glass, by day and lit | `assets/props/ventanas.webp`, `roomGlass` |
| 12 things of the street in one sheet and one material: lantern, bracket, lamp post, barrel, rush chair, flower pot, great jar, water jug, basket, crate, cafe table, marble fountain; each with a light version (`NAME_l`) | `assets/props/enseres*`, `M.enseres`, `M.piezas` |
| Fuller house fronts: at med a house may spend 1.5 times, at high and ultra 2.4 times the triangles its district allows; grilles with cast knots and crests, round bars, ring frieze on rich balconies | `PLENTY`, `rejaBox`, `balcony` in `js/kit.js` |

Kept as they were, after looking at them close: the three glazed tile dados and the terracotta floor (`barro`), which are painted in code and hold up.

New download: 14.7 MB (`assets/mat` 13 MB, of which 0.9 MB for low; `assets/props` 1.7 MB).

## Measured (laptop card, 1280 x 720, median of 90 frames, before / after)
| View, q=high | ms | least draw calls |
| --- | --- | --- |
| ch12b house | 10.7, 10.6 / 11.4, 11.6 | 244 / 250 |
| ch12b square | 11.4, 12.0 / 11.9, 11.3 | 312 / 350 |
| ch03 market | 13.2, 13.4 / 13.4, 13.7 | 525 / 536 |
| ch07 Triana | 12.7, 14.0 / 13.0, 11.9 | 1028 / 944 |
| ch10 Sierpes | 18.6, 15.9 / 16.2, 16.8 | 1336 / 1435 |

q=low: 5.2 / 5.0, 7.6 / 7.4, 6.0 / 5.8 ms. Triangles per frame grow 28 to 65% at high; the whole ch03 level grows 7% at low. Loading of the materials is shorter (3.5 to 5.5 s before, 1.3 to 2.5 s now, at high).

Texture memory in the square of ch12b, before / after: low 100 / 98 MB, med 202 / 239, high about 484 / 643 (high before was measured in ch03).

The packed copy (`tools/pack.mjs`) was built and ch03 opened from it at low: all 24 pieces there, no errors.

Test player: ch01 to ch05, ch07, ch10 at low, ch06, ch08, ch09, ch11, ch12, ch12b at high: all finished, no errors. ch12 gives 5 warps, and gives the same 5 without this work.

## Not done
- Awning, market stall and water cart are not sculpted (they use the new woods).
- No Seville pavement tile. The river pebbles (`chino`) are made and not loaded: take `spare` off in `CARVED` to have `M.chino`.
- No separate wear on the corners of walls.
- Not tried on a phone, nor on any card but the laptop's.

## To know
- `js/main.js` has one line of ours: `await eng.M.ready` after `makeMaterials`. Without it the levels are built before the sheets are there and use the old shapes.
- Tile sizes changed: adoquin 3.2 m, bronce 0.6, yeso 1.6, azulejoB 1.08.
- `M.vidrio` and `M.negro`: uv.x above 50 means "a room behind this pane".
- `M.piezas` is not enumerable: copying `M` with a spread loses it (`js/monu2.js` passes it on).
- In the square of ch12b a wall of the next house pokes through the red-trimmed house, a thin vertical line about x = 2, z = 13. It is the layout of the district, not touched.
- How to make the maps again: `llavise/tools/materiales/LEEME.md`.
