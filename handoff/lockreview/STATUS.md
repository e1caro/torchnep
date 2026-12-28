# Lock-picking mini-game: second-pair-of-eyes review (stream `lockreview`)

Written 2026-12-28 for a successor who starts cold. Nothing here is committed by me; the coordinator commits.

## The request
The player found the previous lock game "muy simple". Another helper rewrote it today as `llavise/js/lock.js` (seven lock
families, table `BOOK`), and no human has played it. My brief from the coordinator: review it for real defects in
(1) correctness, (2) touch on an Android phone, (3) the difficulty curve, (4) text in written andaluz. Fix only logic and
input with small exact replacements, because another helper is restyling the same file (`css/lock.css`, markup and
drawing code in `js/lock.js`); leave everything visual and every text change as a list. No git commands.

Decisions since:
- Coordinator, mid-task: three text fixes went into `js/lock.js` from elsewhere («Mu fuerte», «Madeja lleva el aire.»,
  «pon el deo»): do not redo them.
- Coordinator, mid-task: the machine ran out of memory 08:40–08:57 UTC and killed browsers; my browser run hung there.
  I re-queued it and it never got a slot before the handover. **So almost nothing below was seen in a real browser.**
- Coordinator, handover: stop, write this file, hand back.

## DONE: 14 replacements in `llavise/js/lock.js` (logic and input only)
After them `node tests/lock_solve.mjs` prints "all locks open" and `chk.sh` prints "modules checked". The exact
old/new strings of the first 13 are in `tools/patch.mjs`; the 14th is the `sim.t > 40` one below.
None of them has been exercised in a browser. Each is one expression; revert any by its quote.

| # | Defect (how to trigger) | Fix (code now in the file) |
|---|---|---|
| 1 | **Success thrown away.** A lock that has just opened waits 1.15 s for its animation; Escape, «Dejarlo» or being caught in that window called `finish(false)` and the chapter got `false`. Worst after the chain or the trece. | `finish: ok => { ...; ok ||= sim.done; ...` |
| 2 | **Organ locks («de oído») cannot be opened with keyboard or gamepad.** Space raises the pipe at 0.17/s and never stops; the in-tune window is crossed in 0.4–0.5 s but 0.75 s clean is needed. Headless check (`tools/kb.mjs`): 0 pipes in 120 s on `ch06/secreto` and `ch06/voz_humana`, best clean 0.52 and 0.42. Both are on the critical path and cannot be failed, so a pad-only player was stuck in chapter 6. | Key ramp slows to a quarter while the note is clean: `(RATE[sim.family] ?? 1) * (sim.clean > 0 ? 0.25 : 1)` and, for lowering, `(key ? sim.clean > 0 ? 0.5 : 2 : 1)`. Same script then opens both in 15 s and 20 s. **Side effect to judge by playing: with keys it is now "hold Space and wait"; the mouse and finger are unchanged.** |
| 3 | **The chain (`ch11/4`) never got easier.** `Cadena` ignored `kind`/`ease`; it is the hardest lock, 96 s for the solver of 200 s. | `next()`: `* (1 + 0.05 * this.o.skill + 0.1 * (this.o.ease ?? 0))`; bolt speed `(0.3 + 0.05 * this.o.skill + 0.04 * (this.o.ease ?? 0))`. After 3 failures the solver takes 30 s. |
| 4 | **Timers never eased.** Guardas under a clock (`ch11/3`: 47 s for the solver of 119 s) do not get faster when the slot widens. | `makeLock`: `sim.time = (o.time ?? 0) * (b.timeK ?? 1) * (1 + 0.2 * Math.min(3, fails))` |
| 5 | **Locks that cannot be lost never eased** (palancas, oído, candao, guardas without a clock: picks do not break in practice, so `fails` stayed 0 for ever; `triana/postigo`, 5 levers, is the likely wall). | Leaving after 40 s of trying counts as a failure: `if (!ok && (sim.lost || left < 0 || sim.t > 40)) fails.set(` |
| 6 | **A BOOK line that never matched.** `'santacruz_morning/trastero'`: `santacruz_morning.js` is a helper of the district whose id is `santacruz`, so the door asked for `santacruz/trastero`, found nothing, and became a guardas lock (or an organ lock once `by_ear` is set) instead of the intended first serrated pin. | Key renamed to `'santacruz/trastero'`. Checked every other locked door of `js/districts/*.js` against BOOK: all match. |
| 7 | **Phone upright: the pick stroke was tiny.** The picture there is 336 x 158 px (Pixel 7), so a whole pin was 98 px of thumb and "past the click" 10–13 px. | `const RANGE = () => Math.max(250, cv.getBoundingClientRect().height) * (...)`: 155 px (237 px on organ locks). Desktop and sideways phone are unchanged (their picture is taller than 250). A tuning call: put back if it feels slow. |
| 8 | **Trece, touch: a second thumb was ignored** while the first was still down (`if (padId != null) return`), so alternating thumbs dropped notes. | `if (padId != null) { if (!sim.free) return; lift(); } padId = k;` |
| 9 | **Trece, keys: releasing the previous digit let go of the note just pressed** (any digit keyup called `lift()`), so a long note after a short one was lost when played legato. | keydown stores `L.dk = c`; keyup: `if (sim.free && c === L.dk) { L.dk = null; lift(); }` |
| 10 | **Enter on the how-to card reopened it** when «?» had been clicked with the mouse (focus stays on «?», Enter closes the card, then the browser clicks the focused button). | `if (c === 'Enter' || c === 'Space') { e.preventDefault(); closeCard(); }` |
| 11 | **Lesson lock, keyboard: the star sat under pin 1 but Space lifted pin 2** (x = 0.5 is the border between two pins; display and grip round differently), which skipped the "ese baila" step the lesson is built on. | `x = sim.grips ? (Math.floor((sim.n - 1) / 2) + 0.5) / sim.n : 0.5` |

## Found and NOT fixed (in order of weight)
1. **The lesson never says which keys or fingers.** `intro()` skips the card for `lesson` (and marks pasadores as seen,
   so the card never comes by itself later). The steps say «Dale tensión con la palanca», «empújalo», «súbelo», but not
   W/S, wheel, drag upwards, Space. `story/ch01.ink` (`neighbour`) does not either. On a PC and on a phone held
   sideways there is no pad label at all. Text/visual, so left: put the control in each step, or show the keys line of
   the card (`.lk-keys`) on the lesson.
2. **Pasadores with keys: 0.24 s to let go after the click** (`this.hold = 0.24`, then `want > need + slack`, and the
   key ramp 0.7/s has already eaten the slack; lesson 0.34 s). `tools/slow.mjs` with a hand 0.4 s late opens no
   pasadores lock at all, with 0.6 s not even the lesson. A person sees the pin reach the line so it is playable, and
   overshooting only costs a redo, but it is the tightest reflex in the game. Suggest `hold` 0.32 or a ramp of 0.5.
3. `ch11.js` line 41, toast after failing a chain lock: «Otra vez. Oye los pitones: cuando la nota queda limpia, ahí
   es.» It describes the old organ game; chapter 11 is now pasadores, candao, guardas and the chain.
4. `ch09.js` line 180: the reja shows `left * 1.7` seconds on its bar while the toast says «Te quedan unos N
   segundos» and the chapter fails at `left`. With pursuers about (not paused) only the first try exists.
5. Window listener: `addEventListener('mouseup', mup, true)` stays after close until the next mouseup anywhere (it
   removes itself then). Harmless; `bye()` in `finish` is where a `removeEventListener('mouseup', mup, true)` belongs.
   I did not add it because the restyler was editing that line.
6. `store` key `locks` (how-to cards already seen) is not cleared by a new game.
7. Keys: X / arrow down lowers a lever or a pipe; no card says so. Holding Space then pressing X does nothing
   (`L.low` is set only when X comes first).
8. Chain: the gauge calls 0.72–1 «Aguantar» but the big wave needs 0.86; only the message «¡Arriba del to!» says it.

Checked and sound: the promise always resolves (Escape, «Dejarlo», timer, picks, `G.caught` calls `_lp.finish(false)`,
a second `openLock` finishes the first); no timers outlive the panel; keys do not leak to the player's `Input`;
blur lifts both hands; `finish` pops whatever is above it; picks are per attempt and every story call site loops or
can be used again; `ch02/casa` refuses by design (solver 0/12 is expected); skill 4 opens everything.

## Touch
Seen in Chromium, Pixel 7 emulation upright (412 x 839), before the browser died (`tools/browser_partial_output.txt`):
panel 388 x 815, picture 336 x 158, lever 88 x 371 (track 72 x 324), pad 238 x 371 exactly under the pins, hint 238 x 70.
One finger held the lever at 0.53 while a second pushed a pin (two pointers at once work); the lever finger slid
180 px off the lever and the lever still followed (capture works); lifting the pad finger left the lever where it was.

By reading only:
- `touch-action: none` on `.lk-scr` and `.lk`, `user-select: none` and `overscroll-behavior: none` on the body,
  `contextmenu` prevented, viewport not scalable: scroll, pull to refresh, long press and double tap are covered.
- `pointercancel` and `lostpointercapture` go through `up()`; the capture hand-over is filtered correctly.
- Every family can be done with two thumbs; pasadores, palancas, oído and guardas even with one, since the lever stays.
- Under 44 px: «?» 42 x 42 and «Dejarlo» 85 x 42 upright; 36 px high sideways (`.lk .btn { min-height: 36px }`).
  Pins are 44 px apart with 5 and 37 px with the 6 bolts of the chain (a wrong bolt costs nothing).
- Sideways the pad is the picture itself: the thumb covers the pin it lifts.
- Sideways `.lk-scr { padding-top: 4px; padding-bottom: 4px }` drops the safe-area inset: use `calc(4px + var(--sab))`.
- **Not checked, and the one that could block:** on a short phone upright (360 x 560 visible) the lever row may be
  squeezed below `min-height: 120px` and clipped by `.lk { overflow: hidden }`. If the foot of the track is off screen,
  tension cannot reach 0, and guardas (below 0.12 to hop a tooth), palancas (below 0.1 for the chivato) and the
  chain could not be played. `tools/run1.js` has this check ("small phone").

## Difficulty, lock by lock where it matters
The solver's time is not a good ruler for three families: for guardas it reads the lock directly (lag does nothing),
for candao it knows the hidden force, and the chain is bound by the waves, not by the hand.
- `ch01/encarna` (lesson, 2 pins, 5 picks, no clock): the rules are teachable in four steps; the controls are not told (above).
- `ch01/postigo` (first spool, 90 s): solver 5 s, a person 20–40 s. Fine.
- `ch03/arco` (first guardas, 99 s, pursuers walking): solver 24 s, blind scraping like a person without sound: 50–70 s. Fine, little spare.
- `ch05/cadena`, `ch07/obras`, `ch08/mateo`, `ch11/2` (candao): `tools/candao.mjs` plays a person who finds each force
  by trial and lets go 50 ms off: median 5–12 s, nine in ten under 23 s, always inside the clock. Fine; each blow is 4–15 m of noise.
- `ch06/secreto`, `ch06/voz_humana` (oído, no clock): fine with mouse or finger; with keys only after fix 2.
- `triana/postigo` (palancas, 5 levers, d3, no clock): solver 50 s against 4–10 s for every other palancas lock. Only
  works near the top of «Firme» (0.75–0.84) where levers barely sag; at «Ligera» the two worst fall out in under a second.
  The likeliest place to stall; it now eases after a 40 s walk-away (fix 5).
- `giralda/reja` (4 pins, two spools and a serrated, 77 s, then caught): a person 25–45 s. One real try. Tight.
- `ch11/1` (90 s): fine. `ch11/3` (guardas d5, 5 plates, 119 s): solver 47 s, a person 70–120 s: **expect a failed first
  try**; the clock now grows 20 % per failure. `ch11/4` (chain, 200 s): about 20 waves whoever plays, 100–150 s with
  mistakes; now eases (fix 3).
- `ch12/3,4,5`, `ch12/cerrar` (trece): cannot be lost, eases itself after each bad phrase, window ±0.27 s. Fine.

## Text
All of it is andaluz except:
- «las notas **doradas**» (Trece.how): the game writes -á / -ás.
- «Quedan 1. Sin soltar…» (Candao.status, `Quedan ${this.n - this.got}.`): needs «Queda uno.».
- «palanca» means the tension lever in every hint, and «Palancas» is also a lock family; the lever itself is
  labelled «Tensión», «Giro», «Arco», «Fuelle», «Torno», «Aire», never «palanca».
- «Ya ha pasao. Afloja el torno.» (Cadena.status) shows whenever the lever is above 0.5, also before a wave.
- «pon el deo debajo de uno» for palancas («una»).
- Touch card of the trece says a thumb goes on the air lever also where the lever is automatic (`ch12/cerrar`).
- Longest how-to lines (131–140 characters): Oido.how[2], Pines.how[2], Candao.how[2]. Whether the card overflows
  upright or sideways was not measured (`.lk-card` scrolls, so nothing is lost).
- Longest hints are 62–66 characters; the hint box upright is 238 px wide, about 3 lines, which is its `min-height: 3.9em`.

## LEFT, in order
1. Run `tools/run1.js` (below) and read every line: it verifies fixes 1, 8, 9, 10, 11 in a real browser and measures
   the small-phone lever, the cards and the hints. Nothing in it has been seen to pass.
2. Play the lesson cold on a phone and on a PC; decide how the lesson tells the controls.
3. Play an organ lock with keys only and decide whether fix 2 is too easy.
4. The text list above and `ch11.js` line 41.
5. The 44 px buttons and the sideways safe area in `css/lock.css`.

## Tools (`handoff/lockreview/tools/`)
All were written for this container: replace `/home/user/torchnep/llavise` with the path of `llavise/` and
`/tmp/claude-0/s/125024575263/scratchpad/lockreview` with any folder.
- `run1.js`: Playwright (`npm i -g playwright`, `NODE_PATH=$(npm root -g)`), needs the game served at
  `http://localhost:8801` (`python -m http.server 8801` inside `llavise/`). Run `node run1.js`. Touch goes through
  CDP `Input.dispatchTouchEvent`, one point per call with its own id.
- `slow.mjs`: the solver with a slower hand: `LAG=24 node slow.mjs` (frames of delay, 12 is the stock 0.2 s),
  `FAILS=3`, `SKILL=4`. Made by `sed` from `tests/lock_solve.mjs`; regenerate if that file changes.
- `kb.mjs`: organ lock with keys only. `candao.mjs`: a person at the padlock. `words.mjs`: neutral-Spanish scan and
  longest strings of `lock.js`. `patch.mjs`: the 13 replacements, already applied (it refuses to run twice).
Nothing external to fetch.
