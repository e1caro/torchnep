# Triana (chapter 7) and Castillo de San Jorge (chapter 8) on the real street plan

## The request
The player: "quiero que partas de un plano real de sevilla, aunque me gusta la ambientación". So: the real streets underneath, same look and
mood on top. Full brief: `tools/BRIEF_districts.md` (stealth distances, dark stretches, every point name the chapters use, about 350k triangles,
window up to about 200 x 200 m, test player `done:true` with 0 warps). Later change from the coordinator: hand over now because the project moves
to the player's PCs; each district must be converted and starting, or as it was before.

## State: both converted and running
- **Triana: converted and running.** Test player over the whole of chapter 7: `done:true`, 0 warps, no page errors (game time 160 s at speed 8, q=low).
- **Castillo: converted and running, whole chapter not run.** Test player from beat `bajada` to the end (`bajada`, `postigo`, `rio`: everything whose
  ground moved): `done:true`, 0 warps, no page errors. The beats before `bajada` were NOT replayed on the new file. Their coordinates did not
  change and the headless check gives the same reachability as the old build, but run `?bot=ch08` once from the start.
- The first run from `bajada` had 1 warp, and it was a real fault: the wheel that lifts the river gate had its point on the far side of the shut gate, so
  a player could not have opened it. Fixed and run again. Cause: `h.anchor()` already gives world coordinates, so it needs `W.point`, not the framed `w.point`.
- All game modules parse (`chk.sh`). The test player walks point to point: it does not judge whether the stealth is fair or whether a camera looks at a wall.

## Files
In the game: `js/districts/triana.js`, `triana_plan.js` (generated), `castillo.js`, `castillo_plan.js` (generated),
`callejon.js` (new, shared by both), and coordinate edits in `js/chapters/ch07.js` and `ch08.js`.
The plan data is in `*_plan.js` because `assets/map/` and `tools/map/places.py` belonged to another helper: **`assets/map/triana.json` and
`castillo.json` are a different framing and these districts do not use them.** `world.handles.map` holds the plan (js/plano.js reads that name).

Going back: `before/` has the four original files. Put back the two district files whole, but NOT the chapter files: since then other helpers
changed music calls (and maybe more) in them. Undo only the coordinate edits, listed in `ch07_before_to_now.diff` / `ch08_before_to_now.diff`
(those diffs also contain the other helpers' lines). In ch08 my only edit is `g.door('callejon').open();` in the setup of beat `bajada`.

## Which real place each story place is, and why
One real frame for both: anchor 37.3852, -6.0033. Triana is turned 33.5 degrees, Castillo 213.5 (the same plan turned half round).
castle (x, z) = (-42.1 - X, -64.2 - Z) from Triana (X, Z). Half round because the castle's interior already had its river side at +z; so its
interior coordinates did not move at all. x east, z south BEFORE that turning.

Triana:
- Bridge of boats: on the line of the Puente de Isabel II, landing where the real one lands. The river is 42 m wide, the real one about 150 m:
  the one thing deliberately not to scale (a 150 m walk, and the window limit).
- Checkpoint of the Office: the Triana landing, against the castle's bridge side.
- Plaza del Altozano, with the Capilla del Carmen by the bridge and the garden (hedges, trees) on the river side. Calle Betis starts from it, walkable for a stretch.
- Castle: its walls follow the real outline of the Triana market, which stands on its ruins.
- Zahra's yard: first door of Calle San Jorge, south side, next to the Altozano. The cart rolls along Calle San Jorge, the real pottery street.
- Lucio's yard: south side of San Jorge. Corral: the block of the Corral de San Jorge. Kilns: the corner of Calle Antillano Campos,
  where the Santa Ana pottery works / Centro Ceramica Triana are.
- Way out by Antillano Campos, then north to Calle Castilla (the Nino's shrine), then the mouth of the Callejon de la Inquisicion, against the
  castle: the postigo. The rest of the Callejon is behind tape.
Castillo:
- Yard, cells, tribunal, Registro: unmoved. Real depth from the front on San Jorge to the water is 89-90 m, and the interior is 89 m (-48 to 41): it fits.
- `callejon.js` builds the postigo and the mouth of the Callejon in both districts, so the two chapters cannot disagree.
- Beat `bajada`: a passage through the wall now leads out by that same postigo (castle (29, -2.6)) into the Callejon and Calle Castilla (taped off
  at z -30), and down the Callejon's own flight of steps to the drowned postern and the river. The old build had an indoor stair here.

## How it is built (what is not obvious in the code)
- `FRAMES(w)` = pieces moved whole with `framed()`. In `build(W)`, `w` is reassigned to a frame before each section and all small helpers follow it.
  The chapters use `at(g, 'B|A|Z|Q|C', x, y, z)` for coordinates written in a piece's old metres.
- One objective text in ch07 changed: "por la puerta de la derecha" is now "de la izquierda", because of how the corral lies now.
- The clay jar with two ears (j4/j5) was swapped so the clue "al fondo, a poniente" stays true.
- Real houses on the castle's own ground must be filtered out (`PLAN.buildings.filter` in castillo.js): `buildReal` draws every building in the
  plan WITHOUT colliders, so a house standing inside a room does not show in the headless nav test. I caught it by polygon overlap, not by eye.
- Doors onto a real street: a real front standing across the opening shuts it. Zahra's yard was cut off this way; see the `skip` in `buildReal`.
- `build.py` needs the `play` rectangles to touch each other.

## Numbers
World totals (headless): Triana 635k triangles (the old one 451k), Castillo 223k (old 180k). Triana is over the 350k of ENGINE.md, as the old
one was. 194k of it is `U2.potShelf` (20 shelves, nearly 10k each), then houses 101k: a cheaper shelf in props is the best saving.
Per frame, shadows included, q=low: 310k (Betis) to 917k (Altozano). Measured before `world.js` began sharing corners and shadows, so measure again.
Since then meshes share one index: count triangles with `geometry.drawRange` and skip meshes named `shadow`, or you get 26 million.

## Left, in order
1. Run chapter 8 from its start with the test player.
2. Look at every beat on a real GPU at q=high: never done. For Castillo only six small test-player frames (passage, sluice, culvert) were looked at: Calle Castilla and the steps, never.
3. Compare with the old build at the same beats: never done (the old one is git b0aed01 or `before/`).
4. The Altozano and the walk under the castle look bare next to San Jorge: add cheap clutter. Four of the nine light shafts fall inside the castle and are wasted.
5. Triangles in Triana (above).
6. `guardia` (Calle San Jorge, behind the cordon) is on a closed strip by design: check that enemy still stands and looks right.
7. Optional codex entry for Capilla del Carmen or Centro Ceramica. None written.

## Tools (`tools/`; written for Linux)
Replace `/tmp/claude-0/s/125024575263/scratchpad` and `/home/user/torchnep/llavise` with your paths.
- `edit7.py`, `edit8.py`: made triana.js / castillo.js from `before/`. History only: edit the district files by hand from now on. `edit_ch07.py` is already applied, do not rerun.
- `gen.py <name> <outdir>` + `cfg_<name>.py`, then `mkplan.py <name>`: real map to `*_plan.js`, through `llavise/tools/map/build.py` and its downloaded data (`fetch.py`). Needs shapely.
- `legs7.sh [district] [startpoint]`: headless build and what can be walked to, in seconds, no browser (`hook.mjs`, `sim.mjs`; LEAK=1 lists open edges of
  the floor, TRIS=1 counts by prop). Lines ending `<<<` were not reached. In castillo the ones by the cells, interrogation room, `loli`, `rey` and `libroMira` are
  the same in the old build. In triana `lookCastillo`, `guardia` and `mostrador` are expected (`dentroC` came and went between runs).
  `plotd.py` draws the result (`frames/plan_nav2.jpg`, `plan_navc.jpg`; both older than the last edits).
- `tour.mjs <port> <ch> <beat> <outdir> name:x,z,yaw | name=from>to`: screenshots by Playwright. `run.mjs` with `?bot=ch07&speed=8&q=low`: the test player.
Nothing external to fetch beyond what `llavise/tools/map/fetch.py` gets (see `llavise/assets/map/LICENSE.md`).
