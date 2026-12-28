# Brief: put a district of the city Below on Seville's real street plan

**Llavisé** is a browser game (three.js, plain ES modules, no build step) in `/home/user/torchnep/llavise`: a locksmith falls from Seville into the city under it (the mood of Gaiman's Neverwhere, in Seville). Its districts Below were laid out by hand on a grid. The player now asks (verbatim): "quiero que partas de un plano real de sevilla, aunque me gusta la ambientación." So: the real geometry underneath, the same look and mood on top.

## What exists
- `ENGINE.md`: how districts and chapters are written, the test player, the rules that keep a level working. Read it fully first, then the outline in `STORY.md`.
- Real data, already built from OpenStreetMap / Overture: `assets/map/<district>.json` for every district (local metres, x east, z south, origin at the district's real anchor, turned by `rot`): `floor`, `cells`, `fronts` (a façade for every stretch of real wall), `signs` and `streets` (real names), `blocks`, `buildings`, `open` (squares, gardens), `water`, `points`. `tools/map/build.py` and `tools/map/places.py` show how each was made and framed.
- `js/districts/real.js` (owned by another helper, do not edit it): `loadMap(id)`, `buildReal(w, map, opts)` builds paving, façades, signs and closed edges from a map file; `framed(w, ox, oz, rotDeg)` gives the usual builder in another frame, so a set piece laid out round (0, 0) can stand wherever it must; `closeStreet(...)`. Read its header and how `js/districts/santacruz.js` uses it (Santa Cruz is being converted right now by that helper: it is the pattern, and it may still change under you).
- A pristine copy of the game as last committed is served at `http://localhost:8805/` for "before" frames; the working tree is at `http://localhost:8801/`.

## The job, per district
1. Read the district file, its chapter script (`js/chapters/chNN.js`) and its ink (`story/chNN.ink`), and list every point, zone, door, interact, pickup, lamp route and set piece the chapter relies on.
2. Re-lay the district so that its streets Below are the real streets above it: the same shapes, widths, corners and names (ceramic signs with the real names), real squares as its open chambers, the river where the river is. Choose the real spot for each story place so it means something (the real Cerrajería for a locksmith's scene, the real Callejón de la Inquisición for the Office, and so on) and say which you chose. Keep what makes it Below: `w.mood`, the `vault` or a built ceiling, roots, wet stone, warm faroles and cold lanterns, stalls and clutter, and every hand-built set piece and interior (move them with `framed`).
3. Keep every name the chapter uses. Keep the chapter playable as designed: distances for stealth, dark stretches between lamps, patrol routes on walkable ground, doors on walls, the triangle budget in ENGINE.md, a playable window of at most about 200 x 200 m with cheap backdrop beyond. Change coordinates in the chapter script only by exact targeted edits (other helpers are editing string literals and lock calls in the same files).
4. Prove it: `chk.sh` prints "modules checked"; the test player finishes the chapter (`done:true`, warps 0, no errors); two or three frames at meaningful beats beside the same beats on port 8805, to check it still looks like the game.

Finish and test one district before starting the next. If a district cannot be finished inside your budget, leave it untouched (restore your copy) rather than half-converted.

## Rules
- Yours: only your districts' files in `js/districts/`, targeted coordinate edits in their chapter scripts, and their codex file if a real place earns an entry. Not yours: `js/districts/real.js`, `lib.js`, `santacruz*.js`, `js/ui.js`, `css/`, `js/lock.js`, `js/audio.js`, `js/people.js`, `js/actors.js`, `js/chars.js`, `js/props.js`, the ink files, anything of another district. If the builder lacks something, work round it inside your own file and tell me.
- Before changing a file, copy it to `/tmp/claude-0/s/125024575263/scratchpad/map/before/`. Never use git checkout, stash or reset; do not commit.
- The machine has 4 slow cores shared by about ten helpers and renders by software. Do the reading and rewriting first. Run every browser command through the slot wrapper so only two render at once: `/tmp/claude-0/s/125024575263/scratchpad/tools/slot.sh node run.mjs ...`. Use `q=low`; one or two `q=high` frames at the very end.

## Tools (in `/tmp/claude-0/s/125024575263/scratchpad/tools/`, first `export NODE_PATH=$(npm root -g)`)
- `chk.sh`: parses every module.
- `run.mjs "<url>" <outPrefix> 960 540 <totalMs> <everyMs> 1`: the test player, e.g. `"http://localhost:8801/?bot=ch10&speed=8&q=low"`; prints status lines (beat, warps, log) and writes screenshots.
- `probe.mjs <url> <waitMs> "<js expr>" [out.png] [w] [h]`; `p_view.js` is a probe body that waits for the level and returns counts (placeholders `__WAIT__`, `__EXTRA__`). URL flags: `?ch=ch10&beat=<id>&fast=1&q=low|high`.
- Scratch files and frames: `/tmp/claude-0/s/125024575263/scratchpad/map/<district>/`.

## Report (short)
Per district: which real streets it follows now and where each story place went; test player result; frame paths (before and after); what is weak or unchecked; anything you needed from the builder. About 110 tool calls in all.
