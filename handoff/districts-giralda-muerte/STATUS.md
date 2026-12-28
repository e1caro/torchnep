# Districts `giralda` (chapter 9) and `muerte` (chapter 4) on Seville's real plan

## State (28 Dec 2026, 09:55 UTC): both districts are CONVERTED and are what `llavise/js/districts/` holds now
- `muerte`: converted. The test player finishes chapter 4: done:true, warps 0, no errors (software drawing, speed 8, q=low). After that run one guard's point
  (`aGuard`) was moved 0.8 m, to the spot the nav mesh already put him on; not run again in the browser.
- `giralda`: converted. The test player finishes chapter 9: done:true, no errors, but **2 warps**, both in the beat `andamio`: from (7.3, 17.3, -6.1) to `borde`, and
  from (-3.8, -25, 0.1), the bottom of the core, to (-3.4, 12, 0). So it does NOT meet the "warps 0" test. The tower's code there was not changed by the conversion,
  but the committed game was not run to see whether it warps too: do that first (`apply.py revert giralda`, `?bot=ch09&beat=andamio`).
To put either back as it was: `apply.py revert <district>`.

## The request
The player: "quiero que partas de un plano real de sevilla, aunque me gusta la ambientación." Brief from the coordinator: re-lay each
district so its streets Below are the real streets above (shapes, widths, corners, names), keep the mood, every set piece and every name
the chapter uses; prove it with the test player and before/after frames. Not to be edited: `js/districts/real.js`, `lib.js`,
`santacruz*.js`, the ink, shared `js/*.js`. If a district cannot be finished, put it back. Later message: hand over, and leave each district
either converted and starting, or exactly as it was.

## Putting them in and out
`python handoff/districts-giralda-muerte/apply.py apply muerte` (or `giralda`; `revert` undoes). It copies `converted/<d>.js` and makes the
chapter's coordinate edits by exact replacement, so other people's edits in `ch04.js` / `ch09.js` survive. `before/` = the committed files.
giralda.js also exports `ROT` (used by ch09.js) and others; they are unchanged in the converted file.

## What was verified, and how
Headless only (Node, no browser): both districts build and finalize; nav mesh walked from `start` to every point and pickup.
- giralda: every point of the patio, nave, tower door, Calle Alemanes reached. Points below the fallen ramp report as unreachable in the tool:
  expected (the scaffold is moved by the chapter); I did not compare that list with the old district's.
- muerte: every point reached except ones that are meant to be off the mesh or behind a counter/door (paqui, fuente, susona, dentro, madDentro,
  camR1, camCasa, giganta). A grid print of the mesh showed the streets closed at their ends. The tool ignores doors.
- triangles: muerte about 420k, giralda about 376k, against 237k and 215k before. ENGINE.md asks for under about 350k: OVER BUDGET. Most
  of it is house fronts (muerte 212 houses, 209k; `detail` does not go below about 1000 a house) and orange trees (about 2000 each).
Browser, by the test player only (see State). Its first run of muerte found two faults, now fixed: Susona's room had no floor, and a guard stood in the way in Calle Rodrigo Caro.
Seen: twelve of the test player's own frames (six are in `frames/*.jpg`): street, checkpoint, Judería, gate, patio and tower door are lit and look like the game.
The renderer reported 550k to 795k triangles in a frame in these runs (shadows and people included); the old districts were not measured the same way.
NEVER done: no before/after pairs against the committed game; the planned tour of views was not run, so Calle Alemanes, the Puerta del Perdón, the nave, the dark lane,
Calle Pimienta, the garden, the corral and the Apeadero have not been looked at; stealth not played by hand (the test player is seen by guards in Rodrigo Caro and
Calle Susona and goes on because it cannot be caught); no q=high frame; frame rate on a real card unknown.

## giralda: what stands where, and why
Frame: `turned(map, 10.4, 2.73, 165.954)`. In `assets/map/giralda.json` the tower is the 14 x 14 m corner of the cathedral outline
(18.85, 7.69)-(15.53, -5.62)-(5.34, 11.07); that puts it on (0, 0) with its sides on the axes, so the tower, its ramps, the core, the
terrace and belfry and nearly all chapter coordinates did not move. +z is the real west, -x the real north. All of the plan is at y 45 (`raised`).
- Patio de los Naranjos: real outline, x -45..1.4, z 23..101 (it was 34 x 32 m). Fountain where the map has it (-23.6, 63.5); Espe comes out of it, so
  `start`, `fuente`, `paqui` and the first shot keep their old offsets from it.
- Between patio and tower door: the Nave del Lagarto (z 8.3..23), a real covered walk there. `quinto`, `edicto`, `torre`, `torreFuera` unchanged. Two empty
  chains hang where the stuffed crocodile hangs Above: he is a character and is out. (I put the lock's cupboard door `capilla` at (0.9, 30.5).)
- North and east sides: horseshoe arcades. South: the real outline of the cathedral wall, great door at z 50. West: the Sagrario (invented front).
- Optional corner, not in the story: Puerta del Perdón (x -55, z 63, on the fountain's axis) opens on Calle Alemanes with the cathedral's steps, columns and
  chains, real fronts, mouths of Hernando Colón, Álvarez Quintero, Argote de Molina, Placentines. Cut at x = -40: the squares east of the cathedral are left
  out, so that landing 1's window (y 43, looks to -x) still sees the hollow. CHECK that view (`mirador1`): a street now hangs 30 m off at eye level.

## muerte: what stands where, and why
Frame: `turned(map, 101.27, -5.8, -37.16)`: the Patio de Banderas lies square and its head falls on the old gate, (47, -53.8), so the gate scene kept
its coordinates. Walk order (level x, z):
- `start`, market door: Plaza de la Alianza (100, -88), real fountain; the door shuts its north mouth (the Jueves is north).
- first guarded street: Calle Rodrigo Caro (91, -78 .. 98, -32). Real west wall is dark, lamps on the east: the ink says "pared de poniente" and "callejón
  de la izquierda, donde la cinta", so the invented dark lane (x 107, exits by `atajoA` in the real nook at (115.6, -33)) is on the left.
- `plazuela`, chapel, El Penas: Plaza de Doña Elvira (102, -12), real fountain. The chapel is invented, on its north side.
- checkpoint: Calle Susona (95, 5..48), about 3 m wide. Ways round: Callejón del Agua and the garden with the real pool (Benítez walks it), or Calle
  Pimienta (129, 8..48) roofed as the drain behind `atajoB`.
- Susona's house: (106, 55.8), the small square half way down Calle Susona. By latitude and longitude it is the SAME door as Espe's own home Above in
  santacruz.js (`D.point('home')` comes out at (105.4, 55.2) here). Worth a line in the ink. I did not confirm where the real skull tile hangs.
- hardest stretch: Pasaje del Agua, Callejón del Agua, Calle Judería (100, 61 .. 64, -14); Ortiz at (59.6, 43.4). Way round: a corral (invented) at
  (48, 57), `atajoC`, then the real Apeadero passage (33, 45 .. -18). `bolsa` is the real nook at (58, -1).
- Puerta de Carmona: head of the Patio de Banderas, where the real patio has its arch out to Plaza del Triunfo. The real gate was far from here.
- `banos`: door in the patio's east wall, old scene moved +8.75 in x.
Both files split façades for openings (`gap`), shorten houses that would stand in an invented lane (`VOID`), and silence house lamps (stealth is lit by hand).

## Left, in order
1. giralda: settle the two warps in `andamio` (see State).
2. Look at frames; the view lists I meant to use are in `tools/jobA.sh`. Compare with the committed game at the same beats.
3. Bring triangles under budget: fewer trees, fewer fronts, or a cheaper far house in real.js.
4. Play the stealth by hand: Calle Susona is narrow, men b1/b1b fill it; aGuard at (100.4, -51.1) blocks a 4 m street; the last square is 44 x 40 m, was 26 x 25.
5. `ortizS0` is now about 20 m from her door (was 13), so the hiding countdown is easier.
Pitfalls: another helper changed music calls in ch04.js, keep them. Folk areas and `w.water` need axis-aligned rectangles. `js/plano.js` shows the exact spot only for santacruz;
both files expose `handles.map` with working `rot`/`at`, so it could be extended.

## Tools (`tools/`, from this folder; Node 22+)
- `node --import ./hook.mjs sim.mjs muerte "" start`: headless build, counts, reach table (paths are relative now; tried on Linux only).
- `tri2.mjs <district> ""`: triangles by kind of part. `open_gm.mjs <district> "" x0,z0,x1,z1` with GRID=1: prints the walkable mesh.
- `views_gm.mjs`, `run.mjs`, `probe.mjs`, `sheet_gm.mjs`, `svg.mjs`: need Playwright with NODE_PATH set; the browser flags force software drawing
  (`--use-angle=swiftshader`): remove them on a PC with a graphics card.
- `plot_gm.py`, `turn_m.py`: draw a map file as SVG; they still hold `/home/user/...` and `/tmp/claude-0/...` paths to change.
- `frames/*.svg`: the plans with metre grids (level frame for muerte, file frame for giralda). `frames/*.jpg`: game frames from the test player's runs.
Nothing external to fetch: map data is in `llavise/assets/map` (OpenStreetMap / Overture, ODbL, see LICENSE.md there).
