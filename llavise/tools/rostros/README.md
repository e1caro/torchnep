# Heads: from the statistics of real faces to a person of the game

Every head is a mixture of the 100 identities of ICT-FaceKit (MIT), fitted to the head that person had before, then worked by hand. Nobody in it is a real person. Places are millimetres from the point between the eyes: x to the person's left, y up, z out of the face.

| Step | File | What it does |
| --- | --- | --- |
| who | `gente.py` | one entry per person: sex, age, build, pushes, wrinkles, skin, brows, beard, hair |
| | `calle.py` | the thirty of the street, drawn by lot, each far from all the others |
| 1 shape | `forma.py name,...` | fit (`ajusta.py`), bend to the old head (`amolda.py`), pushes, crooked halves, lids, lips and teeth. CPU, a minute each |
| 2 paint | `pintura.py` | colour without light, relief, roughness, on the common picture (2048) |
| 3 relief | `relieve.py`, `ao_bake.py` | normal map and shade, on the card |
| 4 numbers | `vuelca.py` | points, lashes, eyes, change from the old skull, mean skin |
| 5 pack | `empaca.mjs` | puts the head in `h_<name>.glb` and `hi/h_<name>.glb`, and the eyes in `rigs.json`. `empaca.mjs comun` makes `cara.bin` |

`haz.sh name,... [pinta | relieve | vuelca | empaca]` does 2 to 5 from the step named. `TURNO=<script>` makes each program wait for free memory, `A=1` one head at a time.

- Look at a shape before painting it: `gris.py` renders clay from several sides.
- A new look for one person: change `gente.py`, then `forma.py`, then `haz.sh name`. Only colours: `haz.sh name`. Only lashes or eyes: `haz.sh name vuelca`.
- Keys that are easy to forget: `hoy` (start from another's old head), `solo_pintado` (the old hair goes), `pelo=None` (has a piece of js/pelos.js), `cejas.canas` and `cejas.fino` (grey hairs in the brow, thin outer end), `lids` (how much of the iris each lid covers).
- `sexo.npz`: the way from the middle man to the middle woman, measured on the street heads of before.

What the shader finds where: `handoff/personajes/CABEZAS.md`.
