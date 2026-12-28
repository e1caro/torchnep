# lock3d: the lock-picking picture as a real 3D object

## The request
Player, verbatim: "haz los menús y las cerrajerías más realistas". The menus and the ceramic/brass chrome (`css/lock.css`) belong to another stream. This stream is
everything INSIDE the lock picture: replace the flat 2D drawing with a lit, physically shaded 3D cutaway lock that looks photographed.
Coordinator's brief, the parts that bind:
- One view per family in `js/lock3d.js` + `js/lock3d/`; the rules, timings, state and input of `js/lock.js` are NOT to change (`node tests/lock_solve.mjs` must print "all locks open"). Edits to `js/lock.js` small and exact. 2D stays as the fallback.
- A locksmith's cutaway at a three-quarter angle, on a door or a felt bench, one warm lamp, soft shadow, a little depth of field. No flat fills, outlines or icons. What the player must read is carried by the object (a pin that binds, a wrench that bends), engraved brass gauges only where it cannot be. Readable at phone size.
- One WebGL context in the game (reuse `gfx.renderer`); own renderer only in `tests/lock.html`. Free everything on close. Low quality: under 150 k triangles, 16 MB of textures, 30 fps on a mid-range phone.
- Everything moves like a mass on a spring. Order: pasadores first (show the player its frames, desktop 1280x720 and phone portrait, early), then guardas, candao, palancas, then oido, cadena, trece. A family left in 2D is acceptable; a half-finished 3D one is not.
- Handover order: "leave `js/lock.js` drawing exactly as it did (2D) unless a 3D family is complete and switchable". None is, so the hook is OUT.

## Where things are
| file | state |
|---|---|
| `llavise/js/lock3d.js`, `llavise/js/lock3d/{lib,pines,guardas,candao,palancas}.js` | in the tree, parse, **called by nobody** |
| `handoff/lock3d/hook.mjs` | `node handoff/lock3d/hook.mjs on` / `off`, from the repo root: puts the five edits into `js/lock.js` or removes them |
| `handoff/lock3d/snap.mjs`, `jobs.json` | takes posed frames of any lock (see its first lines) |
| `handoff/lock3d/frames/` | see below |

Nothing external to fetch: every texture is painted in code, no downloads, no licences. Playwright is only for the frames.

## DONE, and how far it was checked
- `lib.js` (stage, materials, geometry, tools) and **pines**: ONE frame rendered and looked at, `frames/pines_first_frame.jpg` (giralda/reja, high, desktop). It already reads as an object: brass block, bores, coils, spool and serrated drivers, pick, wrench, set-line glint. After it I changed, WITHOUT seeing the result: finer brushing (it looked like wood grain), whiter lamp, paler brass, darker bronze body, less film grain, brighter backdrop.
- Frames kept: only `frames/pines_first_frame.jpg` (the helper was cut off by the usage limit before a second batch was rendered or looked at).
- NEVER verified: phone portrait; `low` quality; the opening animation; any motion live; the in-game path (sharing `gfx.renderer`, the held world frame, the rotated blit); dispose/leaks; frame rate; `reverse` locks (ch12/cerrar, ch12b/casa); triangle count (first frame's counter was accumulating: fixed since, `view.tris` now counts one frame INCLUDING the shadow pass); textures were 14 MB at high (2.8 MB per painted set with colour at 512, a quarter of that at low).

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

## LEFT, in order
1. Hook on, serve the page, run `jobs.json`, look at every frame; tune pines (contrast of key pins against bores, the lamp on the pin in hand, phone size at `q=low&touch`), then check it live and in the game. Consider a taller picture in portrait: `cv` is 640:300 in `css/lock.css`, `paint()` uses `cw*H/W`, and `RANGE()` (drag distance) follows its height, so that one changes the feel: ask first.
2. guardas, candao, palancas: written in full, tune the same way. Ideas behind them:
   guardas = the hollow half barrel of an iron case; the key's bit really turns from the bottom past the back to the top (`phi`), ward plates across the barrel's wall. candao = body on its side in a cradle; the shackle's upper leg is the locking bar and its thickness IS the tolerance `s.w`; force on an engraved brass slot with a pointer and a rider at the last blow; mallet at the right. palancas = levers side by side, gates in their front edge, the stump a bar across them that sinks into -z.
3. oido (not written): tin and wood pipes at the columns (tops at y 124 + 26*i/(n-1), slide between y 210 and top+14), a brass knob in a slot as the "pitón"; two stretched wires across y 67 as the two waves (formulas in `DRAW.oido`), merging and catching the light when near; a bead on a rail for `s.clean`; leather bellows at x 95 whose height is `s.air`; dust from the mouths. Painters `tin`, `leather`, `wood` are ready in lib.
4. cadena (not written): wet iron links at the columns, bronze bolts rising with `q`, link opens when set; a water surface (sum of sines, dark, clearcoat) rising with `swell`; the capstan wheel at (78,112), angle formula in `DRAW.cadena`; a float on a brass tide rail for the countdown.
5. trece (not written): bone keys with engraved numbers that dip, turned brass (soft) and red enamel (loud) knobs sliding down grooves to a brass line at y 214, long ones with a tail; a brass wind gauge at (95,132) with thirteen studs and the crack of light that opens with `e`. Painter `bone` is ready.
6. Then: triangles and MB at `low`, leaks after 20 opens (`renderer.info.memory`), `node tests/lock_solve.mjs`, ENGINE.md paragraph.
Until a family is good, take it out of `VIEWS` in `js/lock3d.js`: `makeView` returns null and that family keeps its drawing. That is the switch.

## Running
Serve `llavise/` on port 8801 (any static server, e.g. `npx http-server llavise -p 8801 -c-1`), open `tests/lock.html?id=giralda/reja&nocard&q=high` (`&touch`, `q=low`, `&skill=2`). The console has `ui._lp.sim` and `ui._lp.view`. `chk.sh` did not cover `js/lock3d/*.js`: check those too with `node --input-type=module --check < file`.
