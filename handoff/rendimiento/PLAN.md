# Good looks for little processor, on phone and PC (28 December, night)

The player, translated: "I also want you to find out how modern games get good rendering for mobile games and computer without spending much processor, and apply it".

## Measured today (desktop PC, `perfil.mjs` in llavise-tools: ch, beat, quality; CPU=5 slows the processor five times, about a middling phone)
| Where | draws | triangles | our JavaScript per frame |
|---|---|---|---|
| ch03 calle, high, 1920x1080 | 212 | 1.48 M | 2.9 ms |
| ch03 calle, low, phone graphics | 245 | 0.57 M | 2.2 ms |
| ch03 paqui, med, phone graphics, CPU=5 | 765 | 2.62 M | the worst place: far beyond a frame (the profiler and late shaders weigh on this number, measure it again) |
| ch10 deseo, low, phone graphics, CPU=5 | 343 | 1.07 M | 17 ms |
Two thirds of it is three.js sending draws (renderBufferDirect, setProgram, uniforms); then world matrices (0.3-0.5 ms, mostly bones), people 0.25-0.3, physics 0.17-0.37, crowd paths 0.1. There is **no limit on frames**: on a 120 Hz phone or a 144 Hz screen the whole game is computed twice as often as needed.

## What current games do, and what we take
1. **Do not compute what nobody sees.** Frames at an even pace (60; 30 to save battery), hidden things not drawn. Wuthering Waves bakes offline which things are visible from each place (PVS) and prepares its shaders beforehand (developer.android.com/stories/games/kuro-powerprofiler). Seville's narrow streets are ideal for PVS.
2. **Few draws.** Everything of one material in one call (multi-draw: BatchedMesh in three.js, with our own list of visible blocks; its per-object culling and sorting are known to be slow, so off).
3. **Shadows kept.** Walls do not move: their shadow is drawn once and kept; only people are drawn again on top.
4. **People by distance.** Far people move their bones at 30, 15 or 8 Hz, those out of sight not at all; very far ones are pictures (impostors) or share one mesh with animation in a texture.
5. **Phones: few passes and little memory traffic** (Arm, Qualcomm: tile memory is on the chip, main memory is slow and hot). One final pass for glow, grade and sharp upscale; depth thrown away when done; opaque things from near to far; half precision; textures compressed on the card (KTX2: ASTC/ETC2/BC7), a quarter to an eighth of the memory.
6. **Fewer pixels, well upscaled.** FSR 1 is in. Temporal ones (Arm ASR, MIT, from FSR 2) only if they pay in WebGL2.
7. **Heat.** The Android app can ask the phone how hot it is (getThermalHeadroom) and lower the load before the phone does.

## Who
- **ligero** (branch llavise-ligero): 1 to 4, the final pass of 5, 7.
- **mallas** (llavise-mallas): loading, shader programs, KTX2 and memory of 5.
- Everyone: no new draw without looking at the count. New props share the sheet of materials; new people stay inside PLAN_REAL.md.

## Goals
Phone low, worst place of every chapter: at most 180 draws, JavaScript under 8 ms with CPU=5. Phone med: 260 draws, 12 ms. PC high: under 2 ms of JavaScript, 60 frames at 1920x1080 on an RTX 4060 with time to spare. The picture must stay the same: before and after of the same views, side by side.
