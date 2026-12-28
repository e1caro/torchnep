# Animation of the cast: status at handover (2026-12-28, 09:10 UTC)

## The request
Player: "usa esto para animar todo mejor", with a screenshot listing four tools (Gait Motion, Scenario for Blender, Motion Lab (patch.gg), Conceptual Smooth Rigging), and "descarga y usa blender para el juego".

| Tool | What happened |
| --- | --- |
| Blender | Used, 5.3.1 through `pip install bpy` (`download.blender.org` was blocked in the cloud). It builds, measures and draws all new clips |
| Gait Motion | Used. https://github.com/na-bey/gait-motion, commit 2f1475b, MIT, approved by the player. Its cycles, varied per kind of walker, give hips, trunk and arms (55% in walks, all of it in jog and run). Feet and legs are ours. Its ground-contact CSV is read by `gm.py` but NOT used in the sliding check, which uses the contact windows of our own `gait.py` |
| Conceptual Smooth Rigging | Read only: https://github.com/gokayfem/conceptual-smooth-rigging, commit 82c346f, no licence shown. Taken as a method: check deformation through whole actions, planted feet, several angles. No file or code copied; keep it that way |
| Scenario for Blender | Not used. The coordinator did not find it on GitHub and told me to spend no time on it; it looks like a paid cloud service |
| Motion Lab (patch.gg) | Not used, same instruction: its host was unreachable from the cloud |

Coordinator's rules that shaped the work:
- "The earlier refusal still stands: no bulk download of extra Rocketbox clips." So every new clip is authored, not captured. That refusal was a permission denial; do not work around it, ask the player.
- Keep `makePerson` synchronous, callers unchanged, and the memory behaviour (images decoded when first worn, released after use).
- Order: inventory, pipeline, locomotion, acting, deformation, runtime, then the Cuélebre if budget remained.
- Licences: CC0, CC-BY, MIT/Apache/BSD only. No Mixamo, no Ready Player Me. Credits are in `llavise/assets/people/LICENSES.md` and `llavise/README.md`.
- Officers: classic red robes and rapiers, never modern police gear.

## Done
- `llavise/tools/anim/`: the whole pipeline; Windows steps in its README.
- Clips: `assets/people/moves_f.glb` (37), `moves_m.glb` (40), `moves.json`, about 1.05 MB. 14 gaits (amble, walk, brisk, jog, run, sprint, sneak, turn, old, march, quick, heavy, tired, strut) and the acts in `acts.py` (kneel, pick, hold, down, hurt, startle, shrug, bow, nod, shake, talking hands, waiting attitudes, stretch; men only: garde, lunge, alert).
- `anims_f.glb`, `anims_m.glb`: three unused clips removed.
- `js/people.js`: gaits mixed by phase and speed, the last step finished, turning in place, sneak, lean, feet locked to the ground and fitted to steps and slopes, whole-body acts with way in, loop and way out, gestures over any pose, talking hands and waiting per person, braids that settle. New: `person.act(name)`; optional update fields `dist`, `ground`, `stance`, `sneak`. Tables to edit: `WALKS`, `HANDS`, `WAITS`.
- `js/actors.js`: far people updated every 2nd (over 20 m) or 3rd frame (over 34 m); officers startle, stand alert, stand on guard and lunge. `js/player.js`: passes `sneak` and the ground.
- `js/chars.js`: the Cuélebre follows with its head, breathes with its front third, blinks.
- 20 bodies `b_*.glb`: softer weights at armpits, and in the skirts of gowns. Already applied: do NOT run `weights.mjs` on them again (originals are in commit 6a1f584).

## Verified
- `chk.sh`: "modules checked", again at handover.
- Test player finished `?bot=ch01&speed=8&q=low` twice with an empty error log, the second time (08:44 UTC) with the final `people.js`.
- `probe.mjs`, before and after (full tables in `before.txt`, `after.txt`). Slide is cm/s, median / 95%; knee is degrees per frame squared, 99% / max.

Before:
```
espe     2        slide   13.0 /  51.1  sink95   5  knee   5.5 /  9.2  jerk   344  0.038 ms
espe     4.3      slide  166.1 / 253.5  sink95  18  knee  31.7 / 39.4  jerk  1891  0.073 ms
espe     6.6      slide  272.2 / 398.4  sink95  18  knee  48.0 / 53.6  jerk  2834  0.066 ms
espe     go/stop  slide   22.7 / 193.2  sink95  21  knee   3.4 /  7.2  jerk   792  0.047 ms
familiar 1.3      slide    4.5 /   8.6  sink95   4  knee   5.7 /  7.7  jerk   288  0.051 ms
familiar 5.4      slide   75.0 / 157.3  sink95  18  knee  29.8 / 33.4  jerk  1786  0.091 ms
maese    0.7      slide    3.1 /  18.7  sink95  17  knee   2.9 /  3.9  jerk   365  0.039 ms
folk     1.3      slide    8.7 /  41.1  sink95   5  knee   3.7 /  6.0  jerk   224  0.064 ms
folk     5.4      slide  210.5 / 308.9  sink95  18  knee  39.8 / 46.9  jerk  2388  0.064 ms
folk     turning  slide    1.4 /  23.5  sink95  21  knee   0.1 /  0.1  jerk   599  0.037 ms
```
After:
```
espe     2        slide    0.0 /   2.5  sink95  14  knee   6.2 /  7.5  jerk   371  0.188 ms
espe     4.3      slide    0.0 /  26.0  sink95   9  knee  15.1 / 15.7  jerk   909  0.113 ms
espe     6.6      slide    0.0 /   1.7  sink95   4  knee  18.6 / 19.4  jerk  1118  0.090 ms
espe     go/stop  slide    0.0 /  70.5  sink95  20  knee   5.9 /  6.9  jerk   597  0.098 ms
familiar 1.3      slide    0.0 /   4.4  sink95   2  knee   4.8 /  6.0  jerk   288  0.098 ms
familiar 5.4      slide    0.0 / 107.9  sink95  18  knee  14.5 / 14.9  jerk   869  0.101 ms
maese    0.7      slide    0.0 /  76.1  sink95   1  knee   3.7 /  5.9  jerk   220  0.097 ms
folk     1.3      slide    0.0 /  65.4  sink95   5  knee   4.0 /  5.2  jerk   242  0.135 ms
folk     5.4      slide    0.0 /  21.3  sink95   5  knee  18.0 / 21.2  jerk  1078  0.060 ms
folk     turning  slide    0.1 /  46.9  sink95  17  knee   3.0 /  4.7  jerk   558  0.067 ms
```
- `deform.py`, largest stretch of one edge at the armpit when hands go behind the back: robe 6.4 to 4.5, jacket 4.7 to 2.3, ropilla 7.3 to 3.1. Measured on those and `b_hombreras` only; the other 16 bodies were changed the same way and not measured.
- Cuélebre: 14 simulated seconds through prowl, charge, sleep and grant, no invalid numbers. Never looked at on screen.
- Contact sheets looked at: `frames/`.

## Not verified
- **No good in-game frame at `q=high`.** The first pair (08:38) was out of focus and the street almost empty. Later tries were killed for lack of memory or never got a browser slot.
- Chapters 2 to 12 with the new motion.
- Feet on real stairs and slopes, officers' alert, guard and lunge inside a chase, sneak in ch09 (the only place that sets `player.slow`).
- Frame cost on a real GPU. In the probe it is about 0.04 to 0.2 ms per person, noisy because the machine was shared.
- The Windows steps themselves: `run.py` was tested on Linux with `bpy` only.

## Left, in order
1. In-game frames: serve `llavise/` on 8801, then `node shot2.mjs <outPrefix> candao high` from this folder with `PLAYWRIGHT` set. It adds nine walkers in ch03 (`street.js`), then a talk between Espe and Paqui (`conv.js`), and turns off depth of field. Look at feet, hands and faces.
2. Run the test player through chapters 2 to 12.
3. Watch a chase, stairs, and the Cuélebre.
4. Known weak points:
   - The 95% slide is still 60 to 90 cm/s at start and stop, 30 to 47 while turning, and 108 when an officer runs in a robe (its stride is shortened by `gown`). See `plant()` in `people.js`.
   - Turning in place: the feet now step instead of pivoting, so the median slide fell, but the 95% rose (folk 24 to 47, Espe 19 to 44).
   - Skirts of robes still stretch up to 5 times between the legs in a run and 6 in a lunge. Skirts are only skinned to the legs; a few skirt bones with springs would be the real cure.
   - No smoking act among the new clips (Remedios keeps her old one), no stairs gait, and sitting is still the captured clip.
   - A faint dotted pale line at the waist of the robes, seen in the sheets. Cause not found; no torn vertices there.
   - Two talkers get different gestures by person and chance; nothing stops them matching now and then.

## Pitfalls
- In the rig, thighs hang from `Spine` and clavicles from `Neck`: turning the spine moves the legs, so legs are solved again after every spine change.
- Do not draw the cast with a second WebGLRenderer: hats, capes and props vanish. `film.mjs` uses the page's own.
- `snake.mjs`, `j*.json` (jobs for `film.mjs`) and `street.js`/`conv.js` are test helpers, not game files. `report.json` holds the numbers of every clip.
