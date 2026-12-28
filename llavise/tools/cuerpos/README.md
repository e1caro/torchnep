# Bodies: flat shoes, and the dense set for the PC

| File | What it does |
| --- | --- |
| `malla.py` | arrays of a part, the skeleton at rest, a rasteriser of the picture and the baker of normal maps in the very frame three.js uses |
| `zapatos.py` | shoes on a last: work boots, lace-ups, felt slippers, plain shoes. Sole on y = 0 with the foot bones at rest, height of the ankle untouched |
| `calza.py <arrays> <out> [names]` | takes the high heels off the women who work on their feet and puts the flat shoes on, in no more triangles, painted on the free part of the same picture |
| `empaca.mjs <arrays> <people folder> names` | packs GLB (meshopt, WebP). Needs the node modules of the work folder: copy it next to them |

### The dense set, `assets/people/hi`

For computers. The Android app takes only the heads of the cast and Espe's jacket from it, on phones with more than 4 GB (`FINE` in `js/main.js`, `DENSE` in `android-llavise/build.py`: a new head goes in both); the web on a phone takes only Espe's head and jacket. `?hi=0` in the address turns it off. Each file of `hi/` holds **only what the light file lacks**: where every new point lies on the old triangles, its relief, normals, three levels of detail, a finer relief picture and the colour of the hands. `js/densa.js` puts it together from both files. So **the order of the points of a light GLB must not change** without rebuilding its dense one; to change only its pictures use `foto.py`.

| File | What it does |
| --- | --- |
| `hacer.py <arrays> <dense arrays> names` | the dense part: curved triangles (`denso.py`), relief out of the normal map, hands (`manos.py`), folds (`pliegues.py`), clean faces (`caras.py`), levels of detail, baked pictures |
| `pliegues.py` | folds that come from tension: elbow, armpit, waistband, knee, cuff. Who has them is in `WORN` |
| `donde.py <arrays> <dense arrays> <light arrays> names` | finds the place of each dense point on the triangles of the light file as it is shipped |
| `empaca.mjs <dense arrays> <hi folder> name quality <light arrays> <arrays>` | packs the difference |
| `lista.mjs <hi folder>` | writes `hi/lista.json`: which parts exist, and which share a file |
| `foto.py file.glb body_c=new.png@82` | changes pictures inside a GLB and nothing else |
| `ropa_espe.py <arrays> <out>` | paints the clothes of Espe in space: cotton, jersey, canvas, ribbed wool |
| `pelo_fino.py` | fine locks for those who carry the story |

Order for one part: `saca.mjs` of the light file, `hacer.py`, `donde.py`, `empaca.mjs`, `lista.mjs`. A head sculpted anew goes first through `tools/esculpir`: `base.py` (only if it starts from a head of the street), `caras.py`, `mete.mjs`.

Arrays come from `tools/esculpir/saca.mjs`. The place of the shoes on the picture goes in the extras of the material, and `js/people.js` reads it there to tell leather and rubber from cloth.
