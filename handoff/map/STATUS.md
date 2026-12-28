# Map stream: Llavisé on the real plan of Seville

## The request
The player: "quiero que partas de un plano real de sevilla, aunque me gusta la ambientación." So: real geometry underneath, the same look and mood on top.
Later, from the coordinator: the ten districts Below went to five other helpers (their own folders here); this stream kept the map tools,
`real.js`, Santa Cruz and the plan screen. The player also asked for more real places, "como Hércules en la alameda de Hércules", with a longer
story: `assets/map/alameda.json` exists for that, no level yet.

## State: Santa Cruz is fully on the real plan, in all three variants
Nothing is half converted. The committed originals are in `before/` (`santacruz.js`, `santacruz_morning.js`, `ch01.js`, `ch02.js`, `ch12b.js`;
the other files there are the other helpers' copies). To go back you need all five together, but the chapters have had other people's text
edits since, so change coordinates back, not files.

Test player at 8x, `q=low`, software rendering, 28 December. "Before" and "after" are the last changes to the district (corner walls, real wall in
Alianza, Espe's door moved 1.3 m).

| chapter | variant | before | after |
|---|---|---|---|
| ch01 | night | done, warps 0, no errors | reached the last beat (`gate`), warps 0, no errors; the run then ended by itself, which it does on done, but no `done` line was printed |
| ch01 from `beat=gate` | night | - | done, warps 0, no errors |
| ch02 | morning | done, warps 0, no errors | done, warps 0, no errors |
| ch02 from `beat=bajada` | morning | - | done, warps 0, no errors |
| ch12b | day | done, warps 0, no errors | done, warps 0, no errors |

Headless build (`tools/map/sim.mjs`): 329,318 triangles by night and day, 351,586 in the morning; every named point is reached from the square
except `pool` (water) and, in the morning, the points behind the wall (as it should be).
Triangle counters: since `world.js` was changed on 28 December a cell's materials share one buffer with a draw range. Counting
`geometry.index.count` gives 8.3 million; that is the counter, not the level.

Frames: `frames/santacruz_day_final.jpg` is the current state. `santacruz_night.jpg` and `santacruz_day.jpg` are from BEFORE the corner fix (white
panels in doors and windows, plain wall in Alianza): kept to recognise the fault. `bot_frames_ch02_ch12b.jpg`, `plan_screen.jpg`.

### Where the story stands (level metres; `toReal` gives lat, lon)
Anchor 37.3848, -5.9905; rot 150; the Alcázar wall along Callejón del Agua lies on x, the gardens at -z.
- Moto (-73, 20) Plaza de los Venerables. Corral de vecinos (-75.5, 1.7), off it: invented, gate shut by night and in ch12b.
- Fountain and orange trees: Plaza de Doña Elvira, fountain at its real spot (-5.3, 32). Encarna (-16, 36), Remedios (4.9, 27.6).
- Espe's door (-16.2, -36.2), Calle Susona at Pasaje del Agua.
- The postigo (-45, -55): end of Calle Pimienta, on Callejón del Agua. The courtyard behind is on no map, as the story says.
- El Tieso and the Puerta del Perdón (11..14, 116..121): end of Plaza de la Alianza. LIBERTY: the real door is some 200 m away.
- Giralda (31, 147), 62 m high: nearer and smaller than the real one.
- "Calle Gloria" is not in the data (it calls that street Jamerdana); the game keeps Gloria.
Old scenes run on `framed()` frames, exported as `FRAMES` in `santacruz.js`.

## The map files
`llavise/tools/map/` is complete: `fetch.py`, `build.py`, `places.py` (hand choices per place), `draw.py`, and the checks `sim.mjs` (+ `hook.mjs`),
`views.mjs`, `plano.mjs`. `llavise/tools/map/README.md` has the Windows steps from nothing (`pip install shapely pyarrow matplotlib`), how to add a
place, every field of the map files.
Verified on Linux: fetching `water` and `infrastructure` again from release 2026-12-16.0 gives the same bytes; building all 13 files from the raw
data gives the same bytes as the repository. NOT verified: the steps on Windows itself; the other five types fetched again (same code).
**Overture keeps two releases online. 2026-12-16.0 will disappear: fetch it early and keep the `raw` folder.**
After the move the first thing to run is `build.py` for all, then `git diff --stat llavise/assets/map`: it should be empty.

## real.js
The interface is in the comments of `llavise/js/districts/real.js`: `buildReal` with every option and default, `framed`, `closeStreet`; `loadMap`,
`toReal`, `fromReal` are in `js/mapa.js` (no three.js, so the plan can use them) and passed on. In short:

    const map = await loadMap('alameda');                                // build() of the district must be async
    const { fronts } = buildReal(w, map, { lit: 0.3, hero: [[0, -20, 25]], doors: [[x, z], [x2, z2, false]], skip: f => f.kind === 'end' && f.z > 25 });
    const A = framed(w, ox, oz, 90);                                     // an old scene, its own numbers
    closeStreet(w, x, z, width, yaw);                                    // a shut gate

Pitfalls met:
- `skip` and `void` leave no collider: close what you open, then run `sim.mjs`.
- A door of the story must be where `doors` asks for one, or the façade shows a window behind it.
- `framed` rectangles (`ground`, `folk`, `zone`, `water`) only turn by quarter turns. `handles` are not turned: chapters need `f.at(x, z)`.
- A house wider than its real depth is made shallow (`depth` 0.5 to 5): roof rooms are dropped under 3 m.
- `corner`/`tuckSide`: where two façades meet at an outward corner, the first one's end wall used to fill the other's doors and windows with white.
  It is set back now. It recognises the wall by a material whose name starts with `cal`: a new wall material needs adding there.
- Triangles: about 240 fronts are 330,000 in all. The Alameda has 324 fronts and ten times the floor: narrow `play` first, then lower `detail`.
- Kiosks in the middle of the Alameda come out as tiny houses: take them out with `cut`. Its columns are not in the data: put them on the axis,
  the Roman pair at z = 0, the lions at about z = -400 (my estimate).

## The plan screen (`js/plano.js`, `css/plano.css`)
DONE: `openPlano(eng)` returns a promise that ends when it is closed; `planoOpen()`. Real blocks, streets with names, river, gardens, landmarks; a
layer Above and one Below; the places of the story appear as their chapters are reached; where the player stands; wheel, drag, pinch, list of
places, Escape. Checked by itself (`tools/map/plano.mjs`) at 1280 x 720 and 390 x 800, twice: no errors, closes. Looks: `frames/plan_screen.jpg`.
NOT DONE:
1. **Nothing opens it.** Wire a key and a button in `js/ui.js` or `js/game.js`. `ui.js` listens for keys on the window first, so it must ignore them
   while `planoOpen()` is true. The plan does not pause the game: the caller must.
2. It was styled before the player asked for azulejos and eight-pointed stars; it takes the variables of `ui.css`, but check it against the new menus.
3. Never opened inside the running game, never on a real phone, never with a gamepad.
4. The Alameda is in `sevilla.json` but has no line in `LUGARES` (plano.js): it is left out until it has a chapter.
5. The last label fix (pin labels hidden when they would sit under "Estás aquí") was not looked at in a picture.

## Left, in order
1. Fetch the raw data while the release is online (above).
2. Wire the plan (1 above) and look at it in the game.
3. Credits in the game: `CREDITS` in `js/ui.js` needs "© OpenStreetMap contributors, Overture Maps Foundation · ODbL". The licence asks for it. It is in
   ch12b's closing credits and in the README already.
4. Play Santa Cruz by hand on a real GPU at `q=high`: nobody has. Look at: the camera in the narrow streets (one test frame had it pressed against a wall
   at 8x), the title view in Calle Susona, the corral's shut gate, the plain end of the Plaza de la Alianza by night after the last change.
5. A level for the Alameda when the story has its chapter.

## Data and licence
Overture Maps Foundation, public S3 bucket `overturemaps-us-west-2` (region us-west-2, anonymous), release 2026-12-16.0; it carries OpenStreetMap. ODbL 1.0:
`llavise/assets/map/LICENSE.md`.
