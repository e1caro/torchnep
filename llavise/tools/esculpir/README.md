# Heads: how each face is sculpted

All in millimetres from the point between the eyes: x to the person's left, y up, z out of the face. A man is scaled by 0.92 first, so one set of numbers fits every head.

| File | What it does |
| --- | --- |
| `saca.mjs <out> <people folder> names` | unpacks GLB (meshopt, WebP) into arrays (`.bin`) and pictures (`.png`) |
| `base.py <unpacked street heads> <out> new:old,…` | a head of its own for somebody who wore one of the street's: copies it with four times the triangles and gives it a place in `rigs.json` |
| `caras.py <unpacked> <out> names` | who each one is: a function per person. Bones, flesh, lines, skin, hairs, eyes |
| `talla.py` | the chisel that `caras.py` uses (class `Head`) |
| `pelo.py <out> names` | the first hair in locks: Madeja, Seño and Tieso. Espe's hair, and every beard and moustache, come from `tools/pelos` |
| `mete.mjs <out> <people folder> names` | packs the GLB and moves the bones of the eyes in `rigs.json`. `RELIEF=1024 QUALITY=80` in the environment gives smaller pictures, for those met on the way |
| `retrato.py` | portraits in Blender (Cycles) |

The `.mjs` need the node modules of the work folder: copy them next to it.

After `mete.mjs` the light head is ready, for phones and `?hi=0`. Its dense part is made anew with `tools/cuerpos` (`hacer.py`, `donde.py`, `empaca.mjs`, `lista.mjs`): **a head sculpted again with its old dense part comes out torn.**

See a person in the light of the game: `tests/people.html?v=<kind>&face&az=<degrees>`, and `&hi=0` for the light set.
