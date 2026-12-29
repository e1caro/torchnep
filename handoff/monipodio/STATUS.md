# Chapter `ch10b`, «El patio de Monipodio»: status (2026-12-29)

Branch `llavise-monipodio`, based on `llavise-junta`. Sheet: `handoff/story/CH10B.md`. No line of the ink was changed.

## Where things are
- `llavise/js/chapters/ch10b.js`: the beats (calle, santo_sena, patio, examen1, examen3, pregunta, memoria, rincon_c, ortiz_cobra, ortiz_dentro, redada, tejados, cabildo, postigo_m, barca). `monipodio_util.js`: shots tied to words of the text (`tell`), hands, blankets, props.
- `llavise/js/districts/monipodio.js` (street, house, courtyard, roofs, well, council chamber, river), `monipodio_suelo.js` (the wet floor), `monipodio_cosas.js` (props).
- `llavise/tools/monipodio/`: how the floor, papers, book, blankets and furniture were made.
- `llavise/assets/`: `monipodio/`, `map/monipodio.json`, `placas/ch10b*.webp`, and the baked `solid/`, `luz/`, `llano/` of `monipodio_below`.

## After moving or building anything in the district
`node tools/solid.mjs ch10b --high`, `--low`, then `tools/luz.mjs ch10b`, then `tools/llano.mjs ch10b` (3 min in all). A change of the chapter script alone needs no bake, unless a camera stands where nobody can walk: then add it to `tools/llano/ojos/monipodio_below.json` (the boat's are there).

## Checked (desktop, real card, nothing visible)
- Test player at speed 8: low with touch, and high: to the end, 0 warps, 0 errors.
- `recorre_story.mjs ch10b`: nothing to report. ch10 goes on into ch10b, and ch10b into ch11.
- vacios 0 holes; suelos 1 fault of 0.6 m2, on the millstone in the well, off every path; aguas 2 % of the river's edge, at its far corners; laminas: 4 kinds of sheet with a free edge, none looked wrong enough to change.
- Pictures of the scenes on high and on low. At a person's pace: the opening lock scene, the blanket (hold), the vote, the boat.

## Not checked
- A real phone; med and ultra; speed on a card with nothing else running (23 fps on high and 43 on low were read while other jobs held it).
- The whole chapter played by hand from start to end; being caught on the roofs by a person; picking up the tile in the council chamber.
- The music: the chapter asks for `monipodio`; the file is installed by the coordinator.

## Known leftovers
- Monipodio wears simple clothes until his own are sewn.
- On low, some hands are stiff and the bowl of «Sufragio» is coarse. On high, the wall by Benítez's lantern is a little too bright.
- The real plan of calle Troya does not match the brief's coordinates; the plan was followed. Its buildings of today by the water are left out (they stood in the river).
- Emblem slot 16 is taken by this chapter. Who adds 17 to 19 must fire the atlas again with all of them.
