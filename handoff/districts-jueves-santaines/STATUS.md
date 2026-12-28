# El Jueves (ch. 3) and Santa Inés (ch. 6) on Seville's real plan: STATUS

**Both districts are converted and stay converted.** The test player finished both chapters, `done:true`, warps 0, no errors (logs in `tools/`).

## The request
Player: "quiero que partas de un plano real de sevilla, aunque me gusta la ambientación." So: real geometry underneath, same look and mood on top.
Coordinator, later: replace the invented name «Al callejón de los relojes» with the real street it falls on; do not edit the ink, report lines instead.
Data: `llavise/assets/map/{jueves,santaines}.json` (OpenStreetMap / Overture, ODbL). Builder: `llavise/js/districts/real.js` (another helper's; not edited).

## El Jueves: `js/districts/jueves.js`, `js/chapters/ch03.js`
| Story place | Real spot, and why |
| --- | --- |
| Market street | Calle Feria, x about 2, z 32 to -12, where the real Thursday market is held; 10.4 m wide, leans 1.6 degrees |
| Stair from the grate | middle of Calle Feria farther south, z 58 to 32 (the stair is on no plan) |
| The square, fountain, Paqui | crossing of Feria and Peris Mencheta; Paqui is in the west arm of Peris Mencheta |
| Las Gradas, El Lagarto | forecourt of the church of Omnium Sanctorum (fenced Above, open here), terrace along its real front line; the parish door is behind the Lagarto. The facade itself (brick, round windows, tower) is my simplified invention, not a copy |
| Checkpoint | Calle Feria leaving the crossing northwards, z -44 |
| Corral del Candao | inside the block between Feria and Guadiana (interior not on the plan) |
| The quiet way round | out of the corral's back door, north up Calle Guadiana, into Peris Mencheta |
| Condemned arch to Calle de la Muerte | the real blind pocket where Peris Mencheta widens, x -36, z -50 |
| Corral de los Relojes | inside the block between Feria and Palacios Malaver, by a passage off Calle Feria at z 10 (interior not on the plan) |

- `FRAMES` holds one `framed()` per scene, so set pieces keep the coordinates they were written in. `plan(map)` crops the map to `PLAY`, cuts ways into blocks and adds the corrals' fronts. The stall list `ST` must keep its order: chapter code uses indexes (`stalls[11]` is Paqui; keepers `k6 k12 k13 k18 k20`).
- `real` (an `Object.create(w)` with its own `K.house`) sets lantern and lit windows per front: `buildReal` gives every front a lantern, which would spoil the dark stretches.
- Chapter edits: coordinates only, plus `paquiBox()` (box and close-up in the stall's own axes) and two objective texts.
- **«callejón de los relojes»**: the place is a passage and corral off Calle Feria, not a street, so the objective now reads «¡Corre! Al corral de los relojes, en la calle Feria». I also changed «Vuelve a la plaza por el callejón» to «Vuelve a la plaza por la calle Guadiana», which was not asked for but is what the way now is. `story/ch03.ink` never names the callejón de los relojes: no ink change is needed. Ink lines with a plain "callejón" (Paqui, Tío del Candao, Madeja's «¡Pal callejón!») still fit the short passages.

## Santa Inés: `js/districts/santaines.js` (`ch06.js` not changed by me)
| Story place | Real spot, and why |
| --- | --- |
| Church, cloister, rooms, crypt | the convent's block, west of Calle Doña María Coronel. I took the large unnamed building there in the data to be the convent; the data does not name it: check |
| The square before the church | Calle Doña María Coronel itself, about 11 m wide there; there is no real square |
| Way in, door of the Baños | Calle San Felipe, 2.5 m wide, which meets the street straight across from the church door |
| Nuns' larder (optional lock) | the convent side of the street, west of the church |

- **The map is turned, not the church**: `at(x, z) = [-3.5 - z, x + 22.4]`. The hand-built set and nearly all chapter coordinates are therefore unchanged. The street runs along x.
- `stand(w, lx, lz, x, z, rot)` places a scene by one of its points.

## How it was checked
- Test player, speed 8, q=low, both chapters start to end, 28 Dec 09:13 to 09:24 UTC: after the last edit of both district files, of `real.js` (09:07) and of `ch06.js` (09:05). The views were taken before the last small edits.
- Node simulation without a browser (`tools/mysim.mjs`): named places and pickups reachable. Those it lists as unreachable are stall keepers behind counters, the stair top and roof (nav mesh does not climb the stair; same before), camera points, and Santa Inés places that were also off the mesh before.
- `tools/flood.mjs` looks for floor edges a player could walk off. Left: corner slivers near (23, 3.5) and (10.4, 7.6) in El Jueves, near (14.4, 16) in Santa Inés, and chapel cells the old level also shows. I judged them narrower than the player; nobody walked them.
- Static triangles when converted: Jueves 302k (old 324k), Santa Inés 251k (old 249k).
- **Triangle count since then**: the same simulation now gives 10.8 million and 13.1 million. My files changed only by a few boxes in between; the coordinator says a shared file causes this in every district. Not investigated.
- Views: `frames/*_views.jpg`, `frames/testplayer_ch03_ch06.jpg`; plans `frames/*_plan.jpg`; walkable ground `frames/*_nav.jpg`.

## Never verified
- No human play: stealth difficulty in `sombra` and `redada` is untested (the guard stands about 3 m from the Candao door; before, an alley lay between). The test player does not judge it.
- No before/after pair from port 8805: that run crashed for lack of memory. No q=high frame. No real frame rate.
- The larder door in Santa Inés had inner walls showing through its frame; I moved them in, and have not looked at it since.
- The opening shots of both chapters and the raid's stair shot were not looked at one by one.

## Left to do, in order
1. Find the shared-file triangle growth (`TRIS=1` on `mysim.mjs` prints triangles per kit part).
2. Play both chapters by hand; tune guards (`g.enemy` calls in ch03 `sombra`) and the route points in `jueves.js`.
3. Look at: larder door; opening shots; the orange trees, which block some views (Candao corral, checkpoint, west arm); the streaky wet-stone floor before the condemned arch (`poly(... 'piedraHumeda' ...)`); the bright blank end behind the checkpoint.
4. A codex entry for Omnium Sanctorum or Calle San Felipe was not written.

## Tools
`mysim.mjs`, `flood.mjs`, `myhook.mjs`: Node 22+, no browser. `GAME=<path to llavise>` picks the game folder (default is a Linux path in both `mysim.mjs` and `myhook.mjs`; on Windows the `file://` prefix needs `file:///C:/...`).
`node --import ./myhook.mjs mysim.mjs jueves x calle`; add `DUMP=out.json YS=0,1.5`, then `python nav.py out.json out.png -47,-69,43,60 13`. `LIB=1 FROM=calle,plaza node --import ./myhook.mjs flood.mjs jueves x`.
`tour.mjs <url> shots_<district>.json <prefix>`: many views in one page load (Playwright). `plot.py` draws a map file (hard-coded path). `before/` holds both districts and chapters as they were when I began; restore a district and its chapter together, and note that others have edited `ch03.js` and `ch06.js` since.
