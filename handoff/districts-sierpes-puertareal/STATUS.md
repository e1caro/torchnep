# Districts on the real plan: Sierpes (chapter 10) and Puerta Real (chapter 12)

Player's words: "quiero que partas de un plano real de sevilla, aunque me gusta la ambientación." So the real geometry goes
underneath, and the look and mood stay. Coordinator's brief: Sierpes' real course and cross streets are the point; keep every
name the chapter uses; keep chapters playable; test ch12 with `?bot=ch12&end=open` and `&end=shut`. Then the handover to the
player's PCs stopped the work.

## Decision
Both districts STAY CONVERTED; `chk.sh` says "modules checked" after the last edit. No partial versions. `before/` holds both district files, both chapter scripts and both map files as they were at 08:3x UTC on
28 Dec. **Do not copy the `before/ch10.js` / `before/ch12.js` back whole**: other helpers have changed strings, music and lock
calls in those scripts since. To undo, reverse only the coordinate edits (`scripts/ch.py` and the end of
`scripts/puertareal_conv.py` list every one as old/new pairs), and put back the district file and the map JSON with them.

## Files changed
- `llavise/js/districts/sierpes.js`, `llavise/js/districts/puertareal.js`
- coordinate edits in `llavise/js/chapters/ch10.js`, `llavise/js/chapters/ch12.js`
- `llavise/assets/map/sierpes.json`, `puertareal.json`, rebuilt for the play area only
- `llavise/tools/map/places.py`: entries `sierpes` and `puertareal` (how those two JSON files are made)

## Sierpes: CONVERTED, stays converted
File axes: Sierpes runs along z, north is -z. Everything the chapter reckons with is in `w.handles` (`S` = frame of the street
from the prison to Sagasta, with `at(x, z, y)` and `inv(p)`; `run`, `folds[].ux/uz/fx/fz`, `inCrack`, `crackStop`, `s5`, `lure`).

| Story place | Real place | Why |
|---|---|---|
| start, Paqui, sedan chair, Vibio | Calle Entre Cárceles and the foot of Sierpes (z 124..155) | the Royal Prison (Cervantes was held there) stood here; the real monument to Cervantes is a few metres off |
| the Office's tape | across Sierpes, z 124.6 | just past the real mouth of Almirante Bonifaz |
| printer, video shop, café, the breathing pinch | Sierpes z 76..115; the café is in the real recess at z 87..101 | the recess gives the only room for tables; the chapter's old coordinates fall on the real street almost unchanged (frame `S`) |
| the chase | Jovellanos west, then Tetuán north, six folding fronts | the real way round, with real corners |
| the crack | Pasaje del Ateneo, 2.5 m wide, Tetuán to Sierpes | a real passage where the beast does not fit |
| doorways d1, d2, d3 and the hatter | Sierpes z -13..49 | back in its own street; Moreno López is a side pocket |
| the drain and the sewer | hole in the east wall at z 41, sewer under the block between Sierpes and Cuna | on no plan; the old sewer fits that block with its old coordinates |
| way up, ring of coils | Cerrajería (z -42), Sierpes, Rivero (z -78), Callejón Almirante Torralva (x 36) | Cerrajería for the locksmith who hangs her lamp. The burrow from Torralva to Cerrajería (x 33..39, z -68..-42) is invented, it closes the ring |
| cross of the locksmiths | corner of Cerrajería and Sierpes | the Cruz de la Cerrajería stood there (from memory, not looked up; it is in Plaza de Santa Cruz today). It has no codex entry yet |
| the hoard | round chamber at (-29, -66), through the west wall of Sierpes | inside the block of Sierpes, Rioja and Tetuán; on no plan |

La Campana and the Plaza de San Francisco themselves are outside the level: the whole street is 360 m and the level already runs
about 245 m along it, over the brief's 200 m.

### Checked
- `?bot=ch10&speed=8&q=low`, whole chapter: every beat up to the last (`deseo`). The runner then
  quit early by itself, which it does when the game sets `__done`, and its last frame is the fade to black with the last objective;
  no line says `done` in so many words (`scripts/sierpes_bot_run.log`). No error or timeout logged,
  **2 warps**, both in beat `compuertas`:
  1. (26.5, 0, 29) -> (36.4, -3, 29): my corridor wall stood across the top of the ramp to the sewer. A player would have been
     stopped there. **Fixed afterwards (wall shortened to z 30.4..43.2 at x 27.1); parses, NOT re-run.**
  2. (53.7, -2.7, -1.6) -> (53.4, -3, -25): the test player shut the second sluice (z -2) from its south side and was left behind
     it. That part of the sewer and its script were not changed by me. I did not run the old version, so I do not know if it
     warped too. Decide whether a real player can shut himself out there.
- Every pair of named places joined by a nav path (ramp->rampB failed, that is warp 1).
- 16 views: `frames/sierpes_tour_after.jpg`; the tape: `frames/sierpes_tape_after.jpg`; plan: `frames/sierpes_plan.jpg`
  (first draft of the play area, before I trimmed it).
- NOT checked: start from a late beat, `q=high`, side by side with the old version, playing by hand (is the 6 m street fair in
  `portales` and `candil`?), the serpent's body cutting corners in the ring.

### Left
1. Re-run `?bot=ch10` and see warp 1 gone; settle warp 2.
2. Look: there are far fewer coils than before, the ring reads as an ordinary street. In `sierpes.js` raise `metres < 120` and
   lower `since > 17` in the loop over `fronts`, within the triangle budget.
3. The block of ice in the hoard looks as if it floats above the floor (`hoard` frame). Compare with the old version first.
4. Triangles: 220k to 530k drawn per view at `q=low` in the tour, 300k to 830k in the bot run; the scene holds 16.3 million in all.
   The coordinator says a jump to millions comes from a shared file, not from the districts. I did not trace mine: measure again
   once that is fixed.
5. Codex entry for the Cruz de la Cerrajería, after checking the facts.

## Puerta Real: CONVERTED, stays converted
The map is moved (`at=(2.2, -46)` in places.py) so that the real place of the gate falls on the old coordinates; most of chapter 12
keeps its numbers. The gate looks south; the river side is north (-z).

| Story place | Real place | Why |
|---|---|---|
| processional way, people, checkpoint, files of the Office | Calle Alfonso XII, z 42..-21, at its real width of about 8.5 m | it was the street of the gate. People, lanterns, banners moved in to fit (`CROWD`, `ranks`, blanca, gines in ch12.js) |
| side mouths | Redes, Bailén, Gravina | real |
| steps and esplanade (y 1.2) | Plaza de la Puerta Real, with Goles and Antonio Salado going off east at that height | the real square |
| city wall, east length | north side of Calle Goles, turned 6 degrees | taken from the brief's plan and my memory that the wall followed Goles: check |
| the gate | z -48, where Alfonso XII ends | the gate stood here; the old code already said pulled down in 1862 |
| organ terrace | block of San Laureano, west of the square | on no plan; the college of San Laureano was beside the gate (from memory) |
| yard of the three lanterns | the block between Gravina and Bailén, fallen down | on no plan; way in by Bailén or Gravina |
| "tonight" behind the gate | Calle San Laureano on its real line (12.6 degrees off) | `H.far(x, z, y)` takes the old numbers and turns them; in ch12.js `far(g, x, z, y)` and `TH`. The Giralda at its end is story, not geography |

The Hercules columns moved from the way (too narrow now) to the top of the steps (z -29.2).

### Checked
- `?bot=ch12&end=open&speed=8&q=low`: all of chapter 12 with the open ending, on into the epilogue; 0 warps in ch12, no error, no
  timeout. I stopped the run in the epilogue (ch12b, beat `moto`). That is district `santacruz`, not mine; it logged one warp there,
  beat `casa`: (-15.5, 0, -36.2) -> (-73.4, 0, 19.7). For whoever has Santa Cruz. Log `scripts/puertareal_bot_open.log`, frames `frames/puertareal_bot_open.jpg`, `frames/puertareal_start_after.jpg`,
  plan `frames/puertareal_plan.jpg`.
- Nav paths between all named places, except the far end of Redes, which Paqui's stall blocked. I then moved her stall (5.8, 35.4)
  and the fruit stall; the bot run came after that, but the end of Redes (a duende at (18.4, 28.2)) was not tested again.
- NOT checked: **`&end=shut`**, start from a late beat, `q=high`, side by side with the old version, playing by hand.

### Left
1. Run `?bot=ch12&end=shut`; look at the card on the gate (`camCartel`) and the step scene (`camEscalon`).
2. Look by eye at the ending's shots beyond the gate (`calleCam`, `cintaCam`, scooter, couple): the bot passed, I saw no frame of them.
3. Stealth in the yard: in `faroles` the test player was being noticed ("Te notan") but not caught. Play it by hand.
4. Triangles: 440k to 1.13 million drawn per view at `q=low`; 225k in the whole district at 08:54, before the jump the coordinator
   blames on a shared file. Measure again after that is fixed.

## Pitfalls
- `buildReal` puts everything at y 0. For the raised square I pass it a proxy builder (`raised(w, dy)` in puertareal.js) and a map
  clipped at z -24.8. It has no "no lamps, no lit windows" option either: `low.K` / `top.K` override `K.house`.
- A shop or doorway four metres deep needs the real façade cut open: `carve(x, z, width)` in sierpes.js; it warns in the console
  ("no room for") when the wall is too short. Buildings behind the façades are left out in both districts.
- Rebuilding a map JSON after changing `at` or `play` moves façades: named places near walls must be checked again.

## Tools (in `scripts/`)
They carry Linux paths under `/tmp/claude-0/s/125024575263/scratchpad/` and Chromium flags for software rendering (`swiftshader`):
replace both on a PC with a graphics card. They need Node with `playwright` and a static server on the `llavise` folder.
- `shots.mjs <query> <outPrefix> <views.json>`: loads a level once, checks nav paths between named places (`chain`), takes stills.
  `sierpes_views.json`, `puertareal_views.json` are the lists. `retry.sh` only repeats it.
- `plot.py <map.json> <out.png> x0 z0 x1 z1 [grid]` draws a map file; `facts.py` prints it.
- `conv.py`, `ch.py`, `puertareal_conv.py`: the one-off conversions, already applied. Do not run them again; they document the edits.
- `places_last_try.py` is superseded by `llavise/tools/map/places.py`.
- Rebuilding maps: `python llavise/tools/map/build.py <folder with the .jsonl extract> sierpes puertareal`, needs Python with
  `shapely` 2 (plus `matplotlib`, `numpy` for the plots). The extract comes from `llavise/tools/map/fetch.py` (Overture Maps /
  OpenStreetMap, ODbL 1.0, credit in the JSON files).
