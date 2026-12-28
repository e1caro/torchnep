# The real plan under the game

`fetch.py` reads the streets and buildings of Seville from Overture Maps (which carries OpenStreetMap); `build.py` turns them into
`assets/map/sevilla.json` (the plan screen) and `assets/map/<district>.json` (what `js/districts/real.js` builds a level from).
`places.py` holds the choices made by hand for each district. The data is under ODbL: `assets/map/LICENSE.md`.

## Rebuild from nothing

Windows, in the `llavise` folder (Python 3.11 or later; on Linux and Mac `python3` and `v/bin/python`):

    py -m venv %USERPROFILE%\llavise-map\v
    %USERPROFILE%\llavise-map\v\Scripts\pip install shapely pyarrow matplotlib
    set PY=%USERPROFILE%\llavise-map\v\Scripts\python
    %PY% tools/map/fetch.py                                              (lists the releases that are online)
    %PY% tools/map/fetch.py 2026-12-16.0 %USERPROFILE%\llavise-map\raw    (7 files, 15 MB, a few minutes)
    %PY% tools/map/build.py %USERPROFILE%\llavise-map\raw                (all the maps; or name the ones you want: ... raw alameda)

(`set` and `%NAME%` are for cmd; in PowerShell write `$env:USERPROFILE` and `& $PY`.) Keep the raw files and the venv outside the repository.

The maps in the repository come from release 2026-12-16.0, with shapely 2.2.0 and pyarrow 27.0.0: rebuilt from it they come out the same,
byte for byte. **Overture keeps only its last two releases online, so this one will go.** A newer release may move a wall by some centimetres or
change a name: then build only the place you need, or build all and go through the chapters again. Keep a copy of `raw` once you have it.

`build.py` with names writes only those, with none writes all, `sevilla` (the plan) included. Each prints one line: metres of façade, houses,
streets, size. The data covers lon -6.0120 to -5.9780, lat 37.3740 to 37.4060; for a place outside, change the box in `fetch.py` and fetch again.

## Add a place

1. In `places.py` add a key with at least `name`, `anchor` (lat, lon of the spot that becomes 0, 0), `r` (half the side of the square
   that is kept, metres) and `main` (a street as the map writes it):

       'sanlorenzo': dict(name='Plaza de San Lorenzo', anchor=(37.3978, -5.9973), r=100, main='Calle Santa Clara'),

2. Build it. Without `rot` the anchor moves to the nearest point of `main` (if within 150 m) and that street is laid along z; both are
   written in the file (`anchor`, `rot`). With `rot` (degrees, as the engine's rotDeg) nothing moves.
3. Look at it: `python tools/map/draw.py assets/map/sanlorenzo.json out.png` (needs matplotlib) draws the floor blue, façades green,
   garden walls orange, shut street ends red, city wall black, with the grid in the level's own metres.
4. Shape it with the optional keys, all in the level's metres, and build again:
   - `play`: rectangles `(x0, z0, x1, z1)` people walk in; a street that crosses their edge gets a shut gate. Default: everything within r - 12.
   - `at=(x, z)`: moves everything, so that a chapter keeps the numbers it was written with.
   - `win=(x0, z0, x1, z1)`: a window that is not square, in place of `r`. `street`: metres kept free each side of a street's line (7).
   - `cut`: rectangles taken out of the houses (façades look into them). `void`: rectangles the district fills itself (no façades, no houses).
   - `skip`: where the edge gets no façade. `wall`: where the edge is a city wall. `shut`: streets that stay outside. `floors`: `(x0, z0, x1, z1, n)`.
   - `seed`: real (lat, lon) spots that must be walkable, if the anchor is not.
5. For the plan screen add the place to `STORY` in `build.py` (id, name, lat and lon), build `sevilla`, and give it a line in `LUGARES` in
   `js/plano.js` (its chapters, `up: true` if it is Above, its name and note in andaluz).
6. In the district: `const map = await loadMap('sanlorenzo'); buildReal(w, map, { ... })`. The options are listed in `js/districts/real.js`.

## What is in a district's file

Metres, x and z of the level (z grows towards the south before `rot`), rounded to centimetres. Rings are `[[x, z], ...]`, not closed.

| field | |
|---|---|
| `id`, `name`, `credit`, `anchor`, `rot`, `at`, `r` | as in `places.py`; `toReal` and `fromReal` in `js/mapa.js` go between the level and lat, lon |
| `floor` | the free space: outline, then holes |
| `cells` | the same as rectangles `[x0, z0, x1, z1]`, for the physics and the nav mesh |
| `fronts` | `[kind, x, z, width, yaw, depth, floors, seed]`: a stretch of edge at most about 8 m wide, x and z its middle on the ground, yaw where it faces. kind: `house`, `yard` (garden wall), `end` (a street goes on there), `wall` (city wall) |
| `signs` | `[name, x, z, yaw]` |
| `streets` | `{ n: name, c: class, w: measured width, p: line }` |
| `buildings` | `{ f: floors, p: ring, n: name, k: 1 when the map knows the floors }` |
| `blocks`, `open`, `water` | the houses joined (outline, holes); named squares and gardens `{ n, c, p }`; water rings |
| `points` | `[kind, x, z, name]`: fountains, statues, benches, lamps as the map has them |

`sevilla.json` is another thing: whole metres from Plaza Nueva, north up, read only by `js/plano.js`.

## Checking a level

From the `llavise` folder. `sim.mjs` needs only node 22.15 or later; the other two need playwright and the game served.

    node --import ./tools/map/hook.mjs tools/map/sim.mjs santacruz night plazaB      builds it without a browser: triangles, and what cannot be reached
    node tools/map/views.mjs "http://localhost:8801/?ch=ch12b&beat=plaza&q=high" out alia:5,1.6,97:15,11,125:60     pictures from chosen spots
    node tools/map/plano.mjs http://localhost:8801 out                               the plan screen, desktop and phone
