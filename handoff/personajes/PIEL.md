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
