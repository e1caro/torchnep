# Bodies: flat shoes, and the dense set for the PC

| File | What it does |
| --- | --- |
| `malla.py` | arrays of a part, the skeleton at rest, a rasteriser of the picture and the baker of normal maps in the very frame three.js uses |
| `zapatos.py` | shoes on a last: work boots, lace-ups, felt slippers, plain shoes. Sole on y = 0 with the foot bones at rest, height of the ankle untouched |
| `calza.py <arrays> <out> [names]` | takes the high heels off the women who work on their feet and puts the flat shoes on, in no more triangles, painted on the free part of the same picture |
| `empaca.mjs <arrays> <people folder> names` | packs GLB (meshopt, WebP). Needs the node modules of the work folder: copy it next to them |

Arrays come from `tools/esculpir/saca.mjs`. The place of the shoes on the picture goes in the extras of the material, and `js/people.js` reads it there to tell leather and rubber from cloth.
