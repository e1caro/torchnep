# Light on people (stream "piel")

- `js/piel.js`: `surface(material, kind)`, all shader code for people. Computers from med up get the whole of it (`RICO`), low and touch a short version. `?rico=0|1` forces it, `?ve=ao|bent|color|n|curva|dif|esp|dir|ind` shows one part alone.
- `material.userData.tela` = vec4 (sheen, how rough the sheen, satin 0..1, how far light creeps round); presets by name in `TELAS`.
- `js/sombra.js`: attribute `sombra` (xyz mean open direction, w openness), worked out on the graphics card when somebody is dressed. `pide()` returns the key that `suelta()` wants back. A mesh without it counts as quite open. Things on bones marked `held` count as open and shade nothing.
- State: M1 done (skin, cloth, first hair, shade). Next: eyes, kinds `rostro` and `pestana`, bends of elbow and knee, the scanned fabrics as one array texture, light in talks.
