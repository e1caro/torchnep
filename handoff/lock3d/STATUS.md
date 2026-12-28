# lock3d: the lock-picking picture as a real 3D object

## The request
Player, verbatim: "haz los menús y las cerrajerías más realistas". The menus and the ceramic/brass chrome (`css/lock.css`) belong to another stream. This stream is
everything INSIDE the lock picture: replace the flat 2D drawing with a lit, physically shaded 3D cutaway lock that looks photographed.
Coordinator's brief, the parts that bind:
- One view per family in `js/lock3d.js` + `js/lock3d/`; the rules, timings, state and input of `js/lock.js` are NOT to change (`node tests/lock_solve.mjs` must print "all locks open"). Edits to `js/lock.js` small and exact. 2D stays as the fallback.
- A locksmith's cutaway at a three-quarter angle, on a door or a felt bench, one warm lamp, soft shadow, a little depth of field. No flat fills, outlines or icons. What the player must read is carried by the object (a pin that binds, a wrench that bends), engraved brass gauges only where it cannot be. Readable at phone size.
- One WebGL context in the game (reuse `gfx.renderer`); own renderer only in `tests/lock.html`. Free everything on close. Low quality: under 150 k triangles, 16 MB of textures, 30 fps on a mid-range phone.
- Everything moves like a mass on a spring. Order: pasadores first (show the player its frames, desktop 1280x720 and phone portrait, early), then guardas, candao, palancas, then oido, cadena, trece. A family left in 2D is acceptable; a half-finished 3D one is not.
## State: all seven families are 3D and in the game
`js/lock3d.js` has the table VIEWS (pines, guardas, candao, palancas, oido, cadena, trece). The hook is IN `js/lock.js`; `hook.mjs` is history, do not run it. A family taken out of VIEWS, or a view that throws, falls back to its 2D drawing.
| view | what it is | notes |
|---|---|---|
| pines | brass cylinder cut open | as before |
| guardas | iron case with its half barrel, steel wards, brass key bush | the door's planks were covering the barrel, which is why it did not read as a lock: they are now cut round the case |
| candao | padlock in its cradle | leaked its reflection map on every opening (`this.pm` was overwritten): mended |
| palancas | levers pierced with an eight-point star | the yellow posts were the near side of the case: it is sawn off now |
| oido | a little organ: bellows, tin pipes with a brass stop, two wires | the wires are the two waves; the bead on the rail is `s.clean` |
| cadena | wet links with a hanging lock each, capstan, water | float on the brass rail = time to the next wave, bell = it is here |
| trece | ebony board, bone keys, stars coming down the grooves | brass star soft, red star loud; door with thirteen studs at the left |

"sierpes/armario failed to render" was not a fault of the lock: a pose with `s.done = true` closes the panel after 1.15 s, before the picture was taken. To pose a finished lock set `ui._lp.finish = () => {}` first.
Test page: `tests/lock.html?id=ch11/4&nocard&q=low|high` (`&touch`). It now honours `q`; before, it always ran at medium.

**Checked**: `node tests/lock_solve.mjs` "all locks open"; all seven seen at 1280x720, 412x915 and 915x412; opening animation of pines, oido, cadena, trece; keys W, D, Space on those four; no geometry or texture left after eight openings of oido, cadena, trece, guardas, palancas and three of candao, pines;
in the real game guardas, palancas, oido (PC) and guardas, cadena (phone size) share the one WebGL context; after closing, the geometry count goes back to 712 on PC, and went 571 to 572 at phone size (the odd one not traced). Low (without pines): 13-44 k triangles, 3.5-4.5 MB of textures. High: 14-76 k, 14-18 MB. 60 frames a second on the laptop's card.
**Not checked**: frame rate on a real phone; a lock played from start to end by hand in the new three views; `reverse` locks (ch12/cerrar was only posed); guardas or cadena with a pursuer (`pause: false`).

## How `js/lock.js` draws (all in the object `DRAW`, one function per family, called by `paint()` inside `openLock`)
`DRAW[family](s, k, e)`: s = the running simulation, k = 2D helpers, e = 0..1 opening animation (eased, 0.7 s after `s.done`). Picture is 640 x 300, `W,H`; hand columns are `colX(i,n) = 190 + (i+.5)*420/n`. **Input reads that same x** (`toX`), so in pines, palancas, oido, cadena and trece part i must be SEEN at colX(i,n), and in guardas depth d at x = 206 + d*388. candao does not use x: free layout. Common state: `s.t` time, `s.T` tension 0..1, `s.cur` part in hand, `s.down` pushing, `s.want` push, `s.stress` 0..1 (pick about to break), `s.gap` >0 just after a break, `s.got`, `s.done`, `s.lost`, `s.d` difficulty, `s.o` options (`lesson`, `reverse`, `refuse`), `s.o.skill`; parts `s.P[i]` have `flash` and `bad` (1 -> 0, good/bad blink).
- **pines** P: `type` n/s/r (plain, spool, serrated), `need` lift at the shear line, `y` lift, `set`, `over`, `stuck` (spool false set), `felt` 1 loose / 2 binding (only known once touched: show nothing before), `cut`; `s.bind` (only show it in the lesson, when `s.fresh`), `s.turn` plug angle. Harder locks veil the pins not in hand.
- **guardas** `s.a` turn (plate i is touched at i+0.97), `s.dep` depth, `s.pass` plates passed, `s.hit` plate being scraped or -1, `s.pocket`, `s.soot` [{i,d}] scrapes, `s.w` slot width, G: `g` slot, `gx(i)` slot now (it drifts when `drift`), `seen`, `blind`/`seenB` blind pocket, `teeth`, `G['t'+tooth]` found. **Never show a slot, pocket or tooth before its flag.**
- **palancas** P: `y`, `g` gate height, `known` (gate may be shown; also if d<=1), `rank` spring stiffness, `s.ok(p)` in place, `s.w`, `s.bolt` 0..0.3, `s.jam` tell-tale fired.
- **candao** P: `y`, `need`, `v`, `fly`, `set`; `s.w` tolerance, `s.pow` force now, `s.last` last force, `s.hitT` 1 -> 0 after a blow, `s.pull`.
- **oido** P: `y`, `s` wanted note, `set`; `s.air`, `s.tone(p) - p.s` how far out of tune, `s.tol`, `s.beat` beat phase, `s.clean` 0..0.75 held, pipes alive when 0.2 < air < 0.8.
- **cadena** P: `q` 0..1 (rests at 0.5), `set`; `s.bind` trembles, `s.swell` 0..1 coming, 1..2 on it, `s.big`, `s.ph`/`s.slack` countdown, `s.pull`, `s.jolt`.
- **trece** `s.N` notes {k, at, dur, loud, st}, `s.b` beat now, `s.mode` oye/toca, `s.wind`, `s.stage/stages`, P: `y`, `held`; note y = 214 - (at - b)*46.

## The hook and the renderer (one context)
`hook.mjs` adds: a dynamic `import('./lock3d.js')` only when there is a `document` (**`lock_solve.mjs` runs `lock.js` in node with no import map: never import three statically there**); a `view` per open lock (`undefined` loading: black; `null`: 2D); `view.paint(ctx, pw, ph, e, shake)` in place of `DRAW`, any exception drops back to 2D; dispose both in `finish` and in `L.res` (`ui.closeAll` calls only `res`).
`Stage.paint`: draws the lock scene into its own half-float target (MSAA 4, mipmaps for bloom, depth texture for the lens blur above `low`), develops it (blur, bloom, vignette, film curve, grain, sRGB) into a corner of the game's canvas, and in the same task `drawImage`s that corner into the panel's 2D canvas; the world is drawn after it in the same frame and covers it. If the picture is wider than the game's canvas (phone portrait) it is drawn transposed. `keep()` saves and restores renderer state (the game's renderer has no depth buffer and `info.autoReset=false`). `hold()` shadows `gfx.render` while `ui.paused`: the last world frame is kept in a FramebufferTexture and shown, so the city is not redrawn behind a paused lock; with a pursuer (`pause:false`) the world runs as before. Check it on resize and on fades.
`stage.px(x, y, z)` gives the world point seen at a picture pixel, `stage.cols(n)` the world x of the columns. Pose code runs in `pose(dt, e)` from the simulation's state only.

## LEFT
A taller picture on phones held upright would show the locks bigger: `cv` is 640:300 in `css/lock.css`, `paint()` uses `cw*H/W`, and `RANGE()` (drag distance) follows its height, so it changes the feel: ask the player first.

## Running
Serve `llavise/` on port 8801 (any static server, e.g. `npx http-server llavise -p 8801 -c-1`), open `tests/lock.html?id=giralda/reja&nocard&q=high` (`&touch`, `q=low`, `&skill=2`). The console has `ui._lp.sim` and `ui._lp.view`. `chk.sh` did not cover `js/lock3d/*.js`: check those too with `node --input-type=module --check < file`.
