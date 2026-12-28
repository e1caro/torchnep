# Surfaces, leaves, rooms and street things, made in Blender

Everything is drawn or modelled by these scripts: no photographs, no bought or downloaded files. Blender 5.3.1 (Cycles, OPTIX), Python with numpy, scipy and Pillow, node with the tools of `llavise-tools`.

| What | Run | Leaves |
| --- | --- | --- |
| Walls, floors, wood, iron, marble, doors | `todo.sh` (relief in `superficies.py` and `tejas.py`, sky light in `luz.py`, `empaqueta.py` writes WebP) | `assets/mat/NAME.webp`, `NAME_n.webp`, `NAME_r.webp` |
| The same, small, for q=low | `python chicas.py assets/mat` | `assets/mat/s/` |
| Leaves and flowers | `hojas.sh` | `assets/props/hojas*.webp` |
| Rooms behind the windows | `ventanas.sh` | `assets/props/ventanas.webp` |
| Lantern, bracket, lamp post, barrel, chair, pot, jars, basket, crate, table, fountain | `enseres.sh work out`, then `node enseres.mjs out/enseres.json assets/props/enseres.glb` | `assets/props/enseres*` |
| Things held or seen from half a metre: crates, barrel, lamp, candles, oranges, jugs, pots, lost tiles | `bash enseres2.sh WORK` (two minutes) | `assets/props/enseres2*`, for phones `assets/props/s/enseres2*` |
| What lies on the stalls: plates, bowls, books, rugs (in modules that `alfombra` of `js/objetos.js` sews), keys, clocks, gramophone, cage, trunk, suitcase, bear, shoes, umbrellas, knives | `bash enseres3.sh WORK` (three minutes) | `assets/props/enseres3*`, for phones `assets/props/s/enseres3*` (meshes gzipped: `_l.glbz`) |
| Chairs, the scooter, the grinder's bicycle, bell and frame, grindstone, manhole cover, drain, washing on the line, ten sepia portraits of nobody (`retratos.py`: faces made of formulas) | `bash enseres4.sh WORK` (six minutes) | `assets/props/enseres4*`, for phones `assets/props/s/enseres4*` |

## How it reads
- `_n` is an OpenGL normal map. `_r` of a surface: R height (or where it flakes), G roughness, B sky light. `_r` of `puertas` and `enseres`: R light, G roughness, B metal.
- `enseres.py` draws each thing twice from the same lines, fine (up to 280,000 faces) and light (84 to 2,876 triangles), and bakes the first on the second. To add one: write its function, name it in `PIEZAS` with its share of the sheet, run, and use `M.piezas.NAME` with the material `M.enseres`. `NAME_l` is a third of the triangles.
- `enseres2.py` works in another way (kit: `taller.py`, stuffs: `estofas.py`). A thing is a set of patches, each a formula of (s, t): the same formula gives the meshes of every level (u high and ultra, f medium, m from afar, l phones) and is worked out again for each pixel of the sheet, so colour, relief and roughness are as sharp as the sheet allows. Blender only gives the shade in the corners (`taller_sombra.py`). `python enseres2.py WORK name,name --rapido` tries a few at half size. In the game: `js/objetos.js`.
- Where a piece has `_TINTA` (the painted wood of the chair) the game puts the colour (`tintPiece` in `js/mats.js`).
- If a file is missing the game warns and goes back to what it painted or built before.
- Almagra and wet stone borrow the maps of albero and stone: after `todo.sh`, delete `almagra_n/_r` and `piedraHumeda_n/_r`.
