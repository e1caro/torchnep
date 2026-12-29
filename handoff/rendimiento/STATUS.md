# Rendering for little processor: where it stands (29 December, stopped half way: the usage limit was reached)

Branch llavise-ligero.

## Ready to merge: b786624a (llavise-junta 5de974e0 is in it)
- The fault of the batches that missed a frame is mended; js/cuadrilla.js, js/gentio.js, js/asoma.js (begun by "mallas"), js/mueve.js, js/soplo.js, js/pases.js, js/zancada.js are in.
- The test player: all 15 chapters done on low and on high, 0 errors, 0 warps. Medium: not run on this commit.
- Pictures with the batches and without: ch03, ch04, ch10, ch12b on low, medium and high at 87b02104: scattered points at edges, no holes (worst ch12b gateLock, 603 points of 2 million). js/cuadrilla.js: 0 of 72 views differ.
  What came after (materials that differ only in their warmth in one order; corners of the far people only in the card) was compared in ch10 (low, medium) and with the far people in ch12 and ch03 (low), not in the rest.
- Giants, big heads and the Lagarto were drawn in wrong colours from far away: they are no longer cooked (js/gentio.js). This repair has not been looked at in a picture yet.

## Nearly ready: f00db534 (f7db1075 with llavise-junta b9659fb7, version 1.6, merged in)
- Test player: low 16 of 16 chapters, medium 15 of 15 (ch12b stopped before its turn), 0 errors, 0 warps. High: not run on this commit.
- Batches on and off in ch02, ch05, ch07, ch10, ch11, ch12: 12 of 36 views differ on low (75 points at most), 13 of 36 on medium (66 at most).
- Far people of ch11 and ch12, medium and high, measured: the giants, big heads and the Lagarto are now left out of the cooking. Nobody has looked at the pictures (out/ligero/v1 on the desktop).

## Half done: aec56b1b (on top of it), do not merge yet
- 2387fc82, js/gentio.js: the shadows of people near by go in the crowd's one order. ch11, ch03, ch12 low, ch11, ch10 medium, ch03 high: 0 points differ; up to 27 draws fewer.
- aec56b1b, js/asoma.js and one line and a half in js/gfx.js: the mirror of the water draws only what can be reflected in it. ch11 medium, heavy places: 0 points differ, 40 to 88 draws fewer (401 to 328, 340 to 255, with nobody settled yet). 0 of 48 views by chance differ (ch11, ch04). `?ventana=0` puts it off.
- No test player on it, and the mirror not compared in ch03b, ch05, ch07, ch08, nor on high.

## Next step
1. On aec56b1b (copy ligero_w is on both PCs): the six jobs "ligero-w" that were stopped: mirror and near shadows on and off (medium, high), and `ligero_meta.mjs` medium (260) and low (180) in all chapters. Then the test player on low, medium and high.
2. ch11 medium again with `ligero_meta.mjs`: it was 308 before the mirror's cut. ch10 medium: 280 at one place (portales, paquiF) before the near shadows, 239 or less at the rest.
3. ch11 low was 192 and 183 (goal 180) before the near shadows: measure again.

## Known limits
- 8 ms of JavaScript on low with the processor five times slower is not reached: 33 ms ch03, 40 ch12, 35 ch10 (they were 55, 60, 39), measured with others at work. High (2 ms) not timed. No real phone.
- What is seen from where (step D) would save nothing worth having: -15 to +4 draws. Dropped.
