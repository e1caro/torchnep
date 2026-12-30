# Meshes, and what a phone draws of the world (stream `mallas`): where it stands

**On high and ultra.** Buildings, mouldings, arches, railings and stones are rounder (js/kit.js, fino.js, monu*.js, cantos.js, forja.js). Views measured on high gain 3 to 38 % of triangles with about the same draws. A part has a fine and a plain version (`twofold`, js/fino.js); the densest step is for ultra only.

**Bunches** (js/world.js `corros`, js/lote.js `bunches`; high, ultra and medium): inside each cell of 36 m the pieces go in bunches of 3 m, and each bunch is drawn fine or plain by its own distance, not by that of the cell. Busy street of ch03: 4.4 -> 1.9 M triangles in view with the same picture. No time was won or lost by it on the laptop (two pages by turns, 11 views). All the materials of a bunch, and both pools of corners, share one distance: otherwise the iron key goes fine and its painted copy plain, or neither is there. `?corros=0` turns it off.

**Hats and small things of people** (js/tocados.js; high and ultra): dense shapes for the hats and what is carried. A hat that sits on the hair must set `K.cinta` (where the hat ends in the list of triangles) in both versions, or the hair is not pressed under it.

**Shade of people** (js/sombra.js): worked out in bites, at most one turn or 1.4 M triangles in a picture. Its shaders are asked for in the constructor of js/gfx.js.

**On the lowest setting.** The still world is drawn from a list worked out beforehand (`assets/llano/<place>.bin`, js/llano.js; how it is made: `tools/llano.mjs`, llavise/ENGINE.md; a new place: handoff/rendimiento/LISTAS.md). All the places have one, ch10b and ch10c too, but puertareal (ch12), where rays are cast on what is drawn.
Never more than 34 draws of the still world (the goal was 45). The 80 thousand triangles that were the goal are passed in the worst corners of ch03, ch03b, ch06, ch07, ch10, ch10c and ch11 (up to 105 thousand); the middle of all places is 9 to 44 thousand.

**Memory.** Pictures and the relief that a canvas paints are squeezed in the card (js/prensa.js), pictures from files are ASTC (js/astc.js), and pieces that nobody can reach are not built (js/alcance.js).

## What to know
- A thing that moves as one body (a boat with its lamp and oars) needs `userData.rigido = true` on its group: then it takes one of the 127 places for moving things (js/mueve.js), not one for each of its parts. When they run out, each part is a draw of its own, and nobody says so: `node mallas_porfuera.mjs <ch> <beat>`.
- On low, js/ligera.js turns additive blending into a blending of its own (`m._suma`). Whoever asks `m.blending === THREE.AdditiveBlending` must ask for `m._suma` too.
- A see-through material with two sides is drawn twice by three.js unless it has `forceSinglePass: true`. Light (additive) never needs the second time.
- `oneSided(m)` (js/juntos.js), not `m.side`: a one-sided material says DoubleSide, so that both kinds share a shader.
- tictac.mjs runs eight steps of the physics for each picture; `&speed=1` is what the game does.
- Who stands in for a person in a talk (the Cuélebre in ch10) must give a new vector each time its `head` is asked for: whoever looks at it works on that vector. With one of its own, the camera went under the street.
- A list that is out of date draws only the pieces it knows, and the others the old way (js/llano.js, `odd`). Until 446e4d90 it painted walls with another's picture instead.
- "Target crashed" in a test is nearly always Windows out of commit memory, with free memory left. `mallas_turno.sh` in llavise-tools waits for it.
- renderer.info of the first picture after a load holds all that was drawn behind the curtain (66 M triangles in ch03:encargo): it is not a peak of the game.
- js/lote.js puts its own function on `gl.drawElements`: a test that hooks it must do so on the prototype before the game starts, or the whole place vanishes and the times look wonderful.
- Tried and left out: depth first (street 1.7 ms slower, emptier views 1.2 to 2 ms faster; the patch is not kept in the tree), sending only the bones that moved (all move), 2 samples, less anisotropy, no relief on the setts (no gain that could be told from the noise). Also a texture hook of its own for each picture (120 fewer calls of 830 in ch10, no time gained).

## Left to do
- js/chars.js, the cracks of the ice (`hielo:grietas`): add `forceSinglePass: true`. The lantern of each guard and the glow of each thing to pick up have a material each, so a draw each.
- js/gfx.js: the camera cuts at 0.1 m; when it grazes a wall on low there are strips of sky, because the bake looked from 0.05. With 0.05 on low they go. Not changed: it is not of this stream.
- ch10 at its start draws 119 orders on low.
- The number of pictures in the card grows when many chapters are played one after another without closing (103 to some 440).
- Not tested: a real phone, ultra, and 60 pictures a second at 1920x1080 with the laptop cool and nothing else running: every time so far was taken at half clock (handoff/rendimiento/PLAN.md, at the top).
