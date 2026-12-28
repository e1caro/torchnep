# Llavisé: memory and frame cost for Android — status at handover

**Every figure below was taken in headless Chromium with software rendering (SwiftShader), 960×540, on a 4-core machine shared
with about ten other jobs. Take them all again on a real GPU and on the phone before deciding anything from them.** In software
rendering the GPU process also holds every compiled shader as machine code, which a real driver does not.

## The request
"Cut the memory and frame cost of Llavisé so it runs on an Android phone" (a phone browser kills a tab that grows too large).
Goals in order: (1) low level at or under about 900 MB RSS at the title and in play (`?ch=ch03&fast=1&q=low`,
`?ch=ch10&beat=respira&fast=1&q=low`); (2) medium about 1.2 GB; (3) fewer draw calls and a cheaper shadow pass in ch10 `respira`,
ch03, ch11, ch12; (4) check which level a mid-range Android starts on. High on a desktop must look the same as before.
My files: `js/core.js`, `js/gfx.js`, `js/mats.js`, `js/props.js`, `js/world.js`, `js/main.js` (quality parts). Not mine:
`js/people.js`, `actors.js`, `chars.js`, `ui.js`, `css/`, `lock.js`, `audio.js`, `districts/`, `chapters/`.
Coordinator's notes since: runs between 08:40 and 08:57 UTC were killed or distorted by an out-of-memory machine ("take it again");
then the handover ("keep only changes that are complete and that you have seen working").

## What holds the memory (low level, title screen, before my changes; run at 08:59, outside the bad window)
Sum of RSS of all browser processes after a forced GC: about 1370 MB (1462 with the 92 MB tracing process the dump itself adds).

| Process | RSS | What Chrome's own memory dump says is inside |
|---|---|---|
| Renderer (the page) | 572 | partition_alloc 250 (typed arrays live here), malloc 124, **2D canvases 69**, V8 heap 40, webgl 29, shared memory 28, transfer buffers 17, blink_gc 12, strings 10, script cache 8 |
| GPU process | 360 | malloc 531 allocated (textures, vertex buffers, render targets and, with software rendering, compiled shaders), shared images 13, transfer 17 |
| Browser | 159 | malloc 66, **blob storage 54** (blobs made by the page: the cast's GLB images and the music file; `people.js` / `audio.js`, not mine) |
| Network service | 122 | malloc 53 |
| Audio service, 2 zygotes | 63 + 83 | fixed |

- **WebAssembly: not a lever.** Reserved against touched (pages with anything in them): Jolt 128 MB / 1.3 MB; Recast 64 / 10.9
  (15.2 in ch10); Effekseer 32 / 3.6; meshopt decoder 2.2 / 2.1. Untouched pages cost no memory, so lowering the initial sizes
  would change the reservation only. (Recast and Effekseer keep theirs in the wasm binary / `Module.INITIAL_MEMORY`; Jolt's is compiled in.)
- **`performance.memory` misleads here**: it said 159 MB, but that includes typed arrays; the V8 heap proper is about 40 MB.
- **Textures reachable from the scene, mips included: 147 MB.** Materials of `mats.js` on low (31 at 512², 30 at 256², 18 at 128²):
  about 55 MB. Leaf atlas 2048²: 21. Goods atlas 2048²: 21. Ten street signs at 1050×450 plus their 525×225 bump maps: 31.
  Manhole cover (`tapa`) 2×1024²: 11. The rest is small.
- **2D canvases alive: 37, 69 MB** (two 2048², ten signs, two 1024²): kept only because their textures pointed at them.
- **Static world geometry in memory: 31 MB at the title, 55 MB in ch10**, on top of the copy on the graphics card. Cast geometry: 48 MB (left alone, as told).
- In play, low, before: ch10 `respira` 1477 MB after GC (renderer 598, GPU 452; 85 canvases, 64 MB; textures 156 MB).
  ch03 was only measured inside the bad window (1236 MB, suspect).

## What I changed (all four files parse; `git diff` on them shows only this)
1. `js/props.js` — **seen working at the title and in ch10 on low.**
   - Every canvas texture lets its canvas go once uploaded (`tex()`), and the leaf atlas lets go of its 16 MB pixel copy. All levels.
   - On low the leaf and goods atlases are painted at half size (`atlasK()`, a scale on the 2D context: painters unchanged).
   - Street signs: 640 px/m on low, 1000 on med, 1500 from high up (`SIGN_PX`).
   - `P.release()` disposes the street-sign pictures; `World.dispose()` calls it, so signs no longer pile up from chapter to chapter.
   - Pitfall: a texture made by `tex()` can no longer be uploaded a second time (its image is gone). Nothing in the game disposes
     and reuses one, and a lost WebGL context was never handled anyway (`mats.js` already did the same).
2. `js/world.js` — **seen working at the title and in ch10 on low** (the ch10 frame matches the "before" frame by eye, shadows included). Not run on med or high.
   - Parts keep their indices (they were all un-indexed before merging).
   - `buildPool()`: the static parts of one 36 m cell share ONE vertex pool; each material is a mesh drawing its own index range,
     with its own bounds. Normals, uvs and colours are dropped from memory once uploaded; positions stay (ch12 casts a ray at the world).
   - The solid, one-sided, opaque materials of a cell cast their shadow through one stand-in mesh (`shadowOnly`, shares the pool's
     buffers, draws nothing in the picture). The depth it writes is the same triangles with the same side, so the shadow should be identical.
   - Odd parts (interleaved or non-float attributes) fall back to the old path.
3. `js/mats.js` — med is `[1024, 512, 512]` instead of `[1024, 1024, 512]` (about 100 MB less texture by arithmetic). **Never run on med.**
4. `js/core.js` — a touch device starts on med only with 8 cores, 8 GB and an upper-range chip (regex on the GPU name); else low.
   Tested on a list of chip names in node; the page loads with it. **Never run on a phone.**

## Before and after (low)
| | Before | After |
|---|---|---|
| Title, RSS after GC (with tracing process) | 1462 | 1414 |
| Title, renderer / GPU process | 572 / 360 | 522 / 361 |
| Title, canvases | 37, 69 MB | 11, 4.9 MB |
| Title, textures reachable | 146.5 MB | 90 MB |
| Title, static geometry in memory | 30.8 MB | 9.9 MB |
| ch10 `respira`, draw calls / triangles | 663 / 536k | 567 / 558k |
| ch10 `respira`, meshes casting a shadow | 678 | 122 (28 stand-ins) |
| ch10 `respira`, RSS after GC | 1477 | 1361 (1454 with the tracing process) |
| ch10 `respira`, renderer / GPU process | 598 / 452 | 521 / 401 |
| ch10 `respira`, picture | `frames/before_low_ch10.jpg` | `frames/after_low_ch10.jpg`: no difference by eye, shadows included |

The title "after" was taken with a step I then removed (drawing every static mesh once at load, to upload everything early): it made
the GPU process compile every shader and take every texture of the district at once, which is why the GPU process did not fall
although 56 MB of textures were gone. Without it the title should be lower: **not measured again**.
The target of 900 MB was **not reached**: about 420 MB of the sum is browser, network, audio and zygote processes that the game does
not control, and the GPU process is dominated by things I could not see into.
Medium, high, ch03, ch11, ch12, two chapters in a row (leak check), the test player (`?bot=ch01&speed=8&q=low`) and the
high-against-last-commit comparison were **not run** after the changes.

## Levers not pulled, by expected gain
1. **Find what the GPU process holds** (531 MB allocated against roughly 300 MB of textures, buffers and targets I can account for).
   On a real GPU use `chrome://tracing` with `memory-infra`, or `bd.mjs` with `MI=1`. If compiled shaders are a large part even there,
   cut the number of programs (`enrich()` in `mats.js` makes a variant per material).
2. **Renderer partition_alloc (215 to 250 MB)**: the cast's 48 MB geometry copy is known; the rest is not. The detailed dump has
   `partition_alloc/partitions/array_buffer`: print one level deeper in `bd.mjs`.
3. **Blob storage, 54 MB in the browser process** (`people.js` image blobs, `audio.js` fetches the whole mp3 into a Blob): stream the
   music from its URL, revoke image blobs after decoding.
4. Other canvases: `monu2.js` (`canvas()` at line 276), the districts' own (`sierpes.js` letreros, `jueves.js`, `santaines.js`),
   `ch03.js printed()`. Same one-line release as `tex()` in `props.js`. ch10 had 85 canvases, 64 MB.
5. `mats.js` low `[512, 256, 256]`: about 25 MB of texture; brick, setts and wood fall to 160 to 400 px/m.
6. `gfx.js applyMood`: `this.pmrem.fromScene(s, 0.04, 0.1, 100, { size })` with 64 on low and 128 on med: about 11 MB.
7. `tapa` at 512 on low (8 MB); shadow map 1536 on med (14 MB).
8. Frame cost: ch10 has 289 moving meshes (coil 102, the folding screens `fold*` 90, door leaves 28): instance the coils, give small
   moving things no shadow on low. Shadow map every other frame was considered and rejected (the runner's shadow would trail by up to half a metre).
9. `gfx.js`: `camera.far` is set once from `Q.far` and does not follow a later `setQuality`.

## Tools (in `handoff/perf/tools/`, written for Linux paths under the scratchpad: change the paths at the top of each)
- `bd.mjs <label> "?query" <waitMs> [png]`: starts its own Chromium (Playwright), sums the RSS of its own processes, lists wasm
  memories (reserved and touched), canvases, textures, geometry bytes, calls and triangles. Env: `MI=1` Chrome's memory dump per
  process; `HEAP=1` sampling heap profile; `EXPR=PH` mesh census (`ph.js`); `BEFORE=1` serves the saved "before" copies of my files
  (`handoff/perf/before/`) so before and after come from the same tree; `BASE=http://localhost:8805/` another server.
  Pitfall: the census counts the whole shared index for each pooled mesh, so its triangle and "vbMB" totals are wrong after the change; trust `calls` and `drawn`.
- `batch.sh`, `waitmem.sh`, `b2.txt`: run several in a row. `wasmmem2.mjs`: reads the memory section of an embedded wasm.
- `handoff/perf/before/`: `core.js`, `mats.js`, `props.js`, `world.js` as they were. `handoff/perf/logs/`: raw output.
