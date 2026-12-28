# Districts on the real plan: Arenal (chapter 11) and Baños (chapter 5)

The player's words: "quiero que partas de un plano real de sevilla, aunque me gusta la ambientación." Real geometry underneath,
the same mood on top. Coordinator's brief: keep every name the chapter uses, keep hand-built set pieces, change coordinates in the
chapter script only by exact edits, prove it with the test player. For the Baños: "its water halls are set pieces to keep and only
their arrangement follows the real streets".

(The outcome for each district is in "State of the tree" at the end.)

## Arenal: what was chosen and why
Plan file `llavise/assets/map/arenal.json`, laid with `framed(w, -67, 31, -88.5)` (`PLAN` in the file). That turn puts the real river
edge on x at z = 0 to within 0.1 m; water is -z, upstream +x, sea -x, city +z.

| Story place | Real spot | Level (x, z) |
|---|---|---|
| Quay and cargo yard | Paseo Alcalde Marqués del Contadero, 25 m deep, opening to 57 m west of the block | z 0..25 |
| Torre del Oro | its real place, turned as it stands, 37 m from today's water; the part is 3/4 size | (-71.2, 37.1) |
| The chain | from the tower over the quay to a pier at the edge (-47.6, -0.45), then over the water to the capstan as before | |
| Atarazanas nave + storeroom | the long block between the quay and Paseo de Colón, just upstream of the tower; the nave fits its real front (z 24..27.6) and back (z 44..48) | x -26..18 |
| Way in, Paqui | foot of Calle Postigo del Carbón, through the wall of Paseo de Colón | (-34, 56) |
| Maese Pérez's pipes | in the wall of Paseo de Colón, facing the tower | (-59, 56) |
| New alley behind the nave | pavement of Paseo de Colón; joins the Postigo square by a 2.3 m passage at x 19.8 | z 46..57 |

NOT real, on purpose: the Postigo del Aceite square (brought about 300 m downstream), the mole, jetty and capstan house, and the far bank
(46 m away; the real river is about twice that). The level stops at x -101 (dark wall).
Everything of the nave moved +5.6 in z (`NZ`), so the chapter's nave coordinates did too; way in = old coordinates +6, +15.5; pipes are
in frame `O` and the chapter reads their place from `H.pipes[i].at`. River, mole, yard and square kept their coordinates.

## Baños: what was chosen and why
Plan file `banos.json`; level z = map z - 2.9. OpenStreetMap/Overture places "Baños de la Reina Mora" at map (-0.7, 53.5), which is
level (-0.7, 50.6): the old street door of the chapter was at (0, 49.65). So the halls stay where they were and are signed with the
street they lie under:

| Story place | Real spot |
|---|---|
| New start: a real street, z 50..85, paved at y 2.52 | Calle Baños at the corner of Calle Jesús de la Vera-Cruz and Calle Teodosio, with the round end of Calle Juan Carrero Rodríguez |
| Door and front | the Baños de la Reina Mora |
| Sala primera, rotonda | Calle Baños between Miguel Cid (z 26) and San Vicente (z -30) |
| Galería de los cántaros | Calle García Ramos (real street is about 6 degrees and 2 m off; not corrected) |
| Covachas | the crossing of Baños and San Vicente |
| Sala larga | Calle San Vicente, east |
| Giganta's stair | comes up at Calle Miguel Cid |
| Aljibe, levante, last hall | under the blocks between: no real street there |

The street is laid by `street()` with `raised()` (buildReal has no height option) and `clip()` (buildReal always paves the whole
`map.floor`, which here would cut through the halls at y 2.52). The story still calls them Baños de Doña María (Alcázar); the sign outside says
Reina Mora. No codex entry was added for the Reina Mora. The chapter gains one short walk and one new line, 'Baja a los Baños'.

## State of the tree: BOTH districts are converted
Files changed: `llavise/js/districts/arenal.js`, `llavise/js/districts/banos.js`, and exact edits in `llavise/js/chapters/ch11.js` and
`ch05.js` (other people's music and lock edits are in those two files as well: never put an old copy back whole).

### Checked (28 Dec, software renderer, `q=low`, speed 8)
- `chk.sh`: "modules checked", nothing broken.
- Chapter 11, test player from the start: `done:true`, warps 0, no errors, empty bot log, all beats.
- Chapter 5, test player from the start: every beat reached, warps 0, no errors. The word `done` was NOT printed: the last status line is in
  beat `giganta` at 313 s, then the runner stopped by itself with the closing fade on screen. It only stops early when
  the chapter is done or on an exception, and no exception was logged, so it is read as finished. Run it once more to be sure.
- Frames: `frames/arenal_new_*` beside `arenal_old_*` (old = before), `frames/arenal_plan_top.png` (solids from above; taken before the last
  trims), `frames/banos_new_*`, `frames/bot_runs.jpg`. The `arenal_new_*` frames are also from before the trims (a fourth quay and garden trees
  were taken out, cargo was added by the tower).

### Not checked
- No `q=med` or `q=high` frame of either district, no real GPU, no human play.
- Loading a save in the middle of chapter 5 or 11, and the test player from the last beat.
- Chapter 11's other endings: the storeroom choice (`almacen`, whose coordinates I moved; the test player picks the boat, `bote`), and the Giganta
  and Mateo debts. Try `eng.game.botPick = 'almacen'`.
- The Baños have no "before" frames (the halls did not change), and the new wall signs inside the halls were not looked at.
- Not walked: the alley behind the nave, the passage to the Postigo square, the new pickups, the lost azulejo now at (-80.4, 40.6).

## Left, in order
1. The unchecked list above, first the `almacen` ending and mid-chapter loads.
2. Triangles. ENGINE.md says about 350k. Opening view of the Arenal: 468k before, 674k in the first version, not measured from the same camera after
   the trims; the run showed 370k to 820k, and 963k at the final fade with the whole crowd. There is no "before" run to compare that with.
   Baños: 295k to 640k. I never saw counts in the millions here (reported elsewhere, from a shared file).
3. Optional: turn the galería de los cántaros by 6 degrees to follow García Ramos; a codex entry for the Reina Mora baths and the Torre del Oro;
   the player's position on the city plan (`js/plano.js` only does it for Santa Cruz; the Arenal exposes `w.handles.map` and `w.handles.plan`,
   the Baños `w.handles.map` with z shifted -2.9).
4. The wide ground west of the nave and the dark wall at x -101 are plain.

## Pitfalls
- `buildReal` always draws the whole `map.floor` at y 0.004 and has no height: pass your own floor, or wrap the builder.
- `framed()` does not turn `sign`: signs in world coordinates. Its `ground` works at any angle, `water` and `zone` only at right angles.
- In the Arenal plan the river edge comes as "yard" walls: they are filtered out, or a garden wall would stand along the quay.
- `w.dyn` and `pickup` with y null look for the ground from above; under a roof give the height (see `w.pendingY` at the end of arenal.js).

## Tools (`tools/`)
- `view.mjs <port> <chapter> <beat> <outdir> <tag> <quality> name:x,y,z:tx,ty,tz[:fov] ... [top]`: free-camera frames; `top` writes the solids as
  JSON, `top.py <json> <png> x0 z0 x1 z1 <px per metre>` draws them (needs Pillow). Needs Node with Playwright on NODE_PATH and the game
  served over HTTP. On a real GPU remove the `--use-angle=swiftshader` and `--enable-unsafe-swiftshader` flags.
- `count.js`: expression for `probe.mjs` meant to count triangles per part; never ran to the end.
- `edit_arenal.py`, `edit_banos.py`: how the files were made from `before/`. Already applied, Linux paths inside: for reading only.
- `chapter05.py apply|undo <ch05.js>`: my edits in chapter 5 alone. Its undo was written but not run.
- `before/`: the two districts, their chapters and codex files as I found them.

Nothing external to fetch: the map files are in the repository (`assets/map/LICENSE.md`, OpenStreetMap / Overture, ODbL).
