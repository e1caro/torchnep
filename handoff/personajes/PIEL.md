# Light on people (stream "piel")

- `js/piel.js`: `surface(material, kind)`, all shader code for people. Computers from med up get the whole of it (`RICO`), low and touch a short version. `?rico=0|1` forces it, `?ve=ao|bent|color|n|curva|dif|esp|dir|ind` shows one part alone.
- `material.userData.tela` = vec4 (sheen, how rough the sheen, satin 0..1, how far light creeps round); presets by name in `TELAS`.
- `js/sombra.js`: attribute `sombra` (xyz mean open direction, w openness), worked out on the graphics card when somebody is dressed. `pide()` returns the key that `suelta()` wants back. A mesh without it counts as quite open. Things on bones marked `held` count as open and shade nothing.
- State: M1 done (skin, cloth, first hair, shade). Next: eyes, kinds `rostro` and `pestana`, bends of elbow and knee, the scanned fabrics as one array texture, light in talks.

## Light in talks (js/habla.js)
- `habla(gfx, dt, focus)` once a picture. Three lights that are always in the scene, dark while nobody speaks, so no material is compiled again: `pKey`, `pRim`, and `hero` as the fill.
- Key: the side and colour of the strongest lamp near the speaker, 35 to 70 degrees off the lens; the moon where there is none. Rim: the other side, from behind. Fill: a fifth of the key, always 2.4 m away.
- By day only a faint rim: more light than the sun flattened faces (measured with piel_luces.mjs, one light at a time).
- The lights fall on everybody near, not only on who speaks, and cast no shadow.

## Lashes (kind `pestana` in js/piel.js)
- uv.x 0..1 lashes (whole part of uv.y: row 0, 1 above, 2 below; the rest root to tip), 1..2 wet line, 2..3 shade of the lids. `uPest`: length above, 0 woman .. 1 man, thickness.
- A hair darkens a pixel by as much of it as it covers, so the row melts into a line far away.

## Sewn cloth from two metres away (js/ropa.js, GESTO in js/piel.js)

At talking distance a pixel is about 1 mm, so the scanned weave is smaller than a pixel and all fabrics looked the same. What tells them apart there is now in layer 0 of the array texture of js/ropa.js (fabric `i` of `telas.json` lies in layer `i + 1`, and the texture is as high as that list asks): creases (R, G normal; B height) and uneven yarn (A), one tile of 46 cm drawn from numbers by `tools/piel/arruga.py`.
`GESTO` gives each fabric four numbers: how much it creases, how uneven its yarn is, how pale its ridges are worn, how much of the plain shine it keeps (`brilloK` in the lamp code; below zero means "as before", for everything that is not sewn). A new fabric needs a line in `TELAS` (or `FIBRA` of js/ropa.js) and one in `GESTO`.
Too much of it looks worse than none: creases above 1.3 look like a brain, wear above 0.2 like veins.
Look at all of them at once: `bash piel_telas.sh <name>` in llavise-tools (night and day, before and after). Cost with cloth on the whole screen at 1920x1080: high within the noise, low +0.04 ms, no new shader program.

## Folds at the joints (`pliega` in js/piel.js)

`vDobla` (vertex shader) says how much the joints bend at a point: two bones blended with weights a and b, turned by an angle t, give a matrix whose squared size is smaller by 4/3 a b (1 - cos t). It is 1/3 in the middle of a right angle, 0 where one bone rules, and needs nothing in the files. Knots of hanging cloth (bones from 80 on) do not count.
`pliega( normal, k, faceDirection )` draws folds across the limb where that is above zero, on the inner side (in front for elbow, hip and waist, behind for the knee) and fading towards the outer one. k: how readily the cloth folds; sewn cloth takes it from `GESTO`. Phones get only the shade. To see the bend: `?ve=dobla` (red: outer side, yellow: inner side).

## Skin that looks down, by day

The ground colour of the sky light, the bounce of the sun (`SUELO`) and the picture of the surroundings are all ochre from below. On lids, under the brow and under the nose that read as orange paint. `suelo()` in js/piel.js takes up to 60 % of the colour (not the brightness) out of what comes from below, on skin only, and the red of deep hollows is milder (exponent 0.92, was 0.78) since js/rostro.js counts the baked shade more strongly.
