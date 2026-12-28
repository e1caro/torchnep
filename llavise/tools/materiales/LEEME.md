# Surfaces, leaves, rooms and street things, made in Blender

Everything is drawn or modelled by these scripts: no photographs, no bought or downloaded files. Blender 5.3.1 (Cycles, OPTIX), Python with numpy, scipy and Pillow, node with the tools of `llavise-tools`.

| What | Run | Leaves |
| --- | --- | --- |
| Walls, floors, wood, iron, marble, doors | `todo.sh` (relief in `superficies.py` and `tejas.py`, sky light in `luz.py`, `empaqueta.py` writes WebP) | `assets/mat/NAME.webp`, `NAME_n.webp`, `NAME_r.webp` |
| The same, small, for q=low | `python chicas.py assets/mat` | `assets/mat/s/` |
| Leaves and flowers | `hojas.sh` | `assets/props/hojas*.webp` |
| Rooms behind the windows | `ventanas.sh` | `assets/props/ventanas.webp` |
| Lantern, bracket, lamp post, barrel, chair, pot, jars, basket, crate, table, fountain | `enseres.sh work out`, then `node enseres.mjs out/enseres.json assets/props/enseres.glb` | `assets/props/enseres*` |

## How it reads
- `_n` is an OpenGL normal map. `_r` of a surface: R height (or where it flakes), G roughness, B sky light. `_r` of `puertas` and `enseres`: R light, G roughness, B metal.
- `enseres.py` draws each thing twice from the same lines, fine (up to 280,000 faces) and light (84 to 2,876 triangles), and bakes the first on the second. To add one: write its function, name it in `PIEZAS` with its share of the sheet, run, and use `M.piezas.NAME` with the material `M.enseres`. `NAME_l` is a third of the triangles.
- Where a piece has `_TINTA` (the painted wood of the chair) the game puts the colour (`tintPiece` in `js/mats.js`).
- If a file is missing the game warns and goes back to what it painted or built before.
- Almagra and wet stone borrow the maps of albero and stone: after `todo.sh`, delete `almagra_n/_r` and `piedraHumeda_n/_r`.
