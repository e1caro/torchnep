# Meshes, and what a phone draws of the world (stream `mallas`): where it stands

**On high and ultra.** Buildings, mouldings, arches, railings and stones are rounder (js/kit.js, fino.js, monu*.js, cantos.js, forja.js). Views measured on high gain 3 to 38 % of triangles with about the same draws. A part has a fine and a plain version (`twofold`, js/fino.js); the densest step is for ultra only.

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
- Tried and left out: a texture hook of its own for each picture (120 fewer calls of 830 in ch10, no time gained).

## Left to do
- js/chars.js, the cracks of the ice (`hielo:grietas`): add `forceSinglePass: true`. The lantern of each guard and the glow of each thing to pick up have a material each, so a draw each.
- js/gfx.js: the camera cuts at 0.1 m; when it grazes a wall on low there are strips of sky, because the bake looked from 0.05. With 0.05 on low they go. Not changed: it is not of this stream.
- ch10 at its start draws 119 orders on low.
- The number of pictures in the card grows when many chapters are played one after another without closing (103 to some 440).
- Not tested: a real phone, ultra, and 60 pictures a second at 1920x1080 on the laptop's card.
