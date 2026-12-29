# Rendering for little processor: where it stands (29 December, paused on the player's order until the phone update is out)

Branch llavise-ligero.

## Ready to merge: b786624a (llavise-junta 5de974e0 is in it)
- The fault of the batches that missed a frame is mended; js/cuadrilla.js, js/gentio.js, js/asoma.js (begun by "mallas"), js/mueve.js, js/soplo.js, js/pases.js, js/zancada.js are in.
- The test player: low, all 15 chapters done, 0 errors, 0 warps. High: 14 of 15 the same; ch12b was cut short by the pause (it passed on high at 87b02104). Medium: not run on this commit.
- Pictures with the batches and without: ch03, ch04, ch10, ch12b on low, medium and high at 87b02104: scattered points at edges, no holes (worst ch12b gateLock, 603 points of 2 million). js/cuadrilla.js: 0 of 72 views differ.
  What came after (materials that differ only in their warmth in one order; corners of the far people only in the card) was compared in ch10 (low, medium) and with the far people in ch12 and ch03 (low), not in the rest.
- Giants, big heads and the Lagarto were drawn in wrong colours from far away: they are no longer cooked (js/gentio.js). This repair has NOT been seen in a picture yet: the laptop had no memory for it.

## After it: f7db1075, half tested, do not merge yet
- js/cose.js (bare feet of Elcano's five in one mesh each), js/lumbres.js (halos of the arc lamps), pools of light in a batch. ch11 medium, worst place: 480 to about 310 draws.
- Compared in ch11 on medium only: 3 of 8 views differ, by 8 points at most. The same on low did not run. No test player yet.

## Next step
1. Bots of all chapters, low, medium and high, on f7db1075 with llavise-junta merged again; pictures (`ligero_igual.mjs lote`) in ch02, ch05, ch07, ch10, ch11, ch12, low and medium; far people of ch11 and ch12, medium and high (the Lagarto, and `custodio` in ch12 high, 1111 points over 24, not looked at yet).
2. `ligero_meta.mjs` (new): does the goal of draws hold at every beat of every chapter? Known so far: ch12b low 103; ch11 low 192 (goal 180); ch11 medium over 260. The other chapters were only measured at one place each.
3. In ch11 low 38 of the 183 draws are shadows of people near by, and 44 the people: that is what is left to join.

## Known limits
- 8 ms of JavaScript on low with the processor five times slower is not reached: 33 ms ch03, 40 ch12, 35 ch10 (they were 55, 60, 39), measured with others at work. High (2 ms) not timed. No real phone.
- What is seen from where (step D) would save nothing worth having: -15 to +4 draws. Dropped.
