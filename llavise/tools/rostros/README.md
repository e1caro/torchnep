# Heads: from the statistics of real faces to a person of the game

Every head is a mixture of the 100 identities of ICT-FaceKit (MIT), fitted to the head that person had before, then worked by hand. Nobody in it is a real person. Places are millimetres from the point between the eyes: x to the person's left, y up, z out of the face.

| Step | File | What it does |
| --- | --- | --- |
| who | `gente.py` | one entry per person: sex, age, build, pushes, wrinkles, skin, brows, beard, hair |
| | `calle.py` | the thirty of the street, drawn by lot, each far from all the others; none is anybody |
| 1 shape | `forma.py name,...` | fit (`ajusta.py`), bend to the old head (`amolda.py`), pushes, crooked halves, lids, lips and teeth. CPU, a minute each |
| 2 paint | `pintura.py` | colour without light, relief, roughness, on the common picture (2048) |
| 3 relief | `relieve.py`, `ao_bake.py` | normal map and shade, on the card |
| 4 numbers | `vuelca.py` | points, lashes, eyes, change from the old skull, mean skin |
| hair | `pelucas.py` | who has `peluca=True`: the haircut of an old head (`hoy`) on the new skull |
| 5 pack | `empaca.mjs` | puts the head in `h_<name>.glb` and `hi/h_<name>.glb`, and the eyes in `rigs.json`. `empaca.mjs comun` makes `cara.bin` |
| hairline | `raya.py map.png out.png` | painted hair without a cap of its own begins hair by hair, not at a coast |
| hair and skin | `tono.py assets/people [name,...]` | after every new haircut or hair picture (`haz.sh` runs it at its end): the tone of the hair and how far brow and temples lie from the edge one sees, kept in the hair material (`tono`, `raiz`). `js/rostro.js` grows the roots from it |
| list | `../cuerpos/lista.mjs assets/people/hi`, `../reparto.mjs` | from the llavise folder, after every new head: without the first computers draw the phone's file, without the second it is in no chapter's download |
| photograph | `parpados.py photographed.png painted.png out.png` | only when a skin made from pictures goes over the painted map: takes the open eye off the lids, the grey off the sides of the nose and the dark patches off the brow. The painted map is `piel/<name>/color.png`. Then `../molde/mete.py in.glb out.glb map=out.png q=90` |

`haz.sh name,... [pinta | relieve | vuelca | empaca]` does 2 to 5 from the step named. `TURNO=<script>` makes each program wait for free memory, `A=1` one head at a time.

- Look at a shape before painting it: `gris.py` renders clay from several sides.
- A new look for one person: change `gente.py`, then `forma.py`, then `haz.sh name`. Only colours: `haz.sh name`. Only lashes or eyes: `haz.sh name vuelca`.
- Keys that are easy to forget: `hoy` (start from another's old head), `solo_pintado` (the old hair goes), `pelo=None` (has a piece of js/pelos.js), `cejas.canas` and `cejas.fino` (grey hairs in the brow, thin outer end), `lids` (how much of the iris each lid covers), `barba_de` (whose piece of js/pelos.js they wear as moustache or beard: it is moved from that person's old head to this one), `vello` (the colour it takes), `barba.bigote` (a small painted moustache), `barba.filo` (a beard along the jaw only), `azar` (seed and spread of the lot).
- The street needs two things more in the workshop: `telas/b_f0 ... b_m15` (points and triangles of the bodies, light by `telas.mjs` and dense, as the game shows them, by `telas_densas.mjs`, so that no neck comes through a collar) and `id/viejo_<name>.npy` (made on the way).
- Hair of the street: `pelucas.py name,...` after `forma.py`, half a minute each; `empaca.mjs` takes what it leaves. It cuts the shell of hair out of the old head by its colour, lays shell and strips on the new skull, brings the edge over the brow down to the painted hairline and dyes all to the colour in `calle.py`.
- `sexo.npz`: the way from the middle man to the middle woman, measured on the street heads of before.

What the shader finds where: `handoff/personajes/CABEZAS.md`.

In the game:

- Roots: heads with a cap get them from `raiz`, painted hair from the edge of the painted scalp (both `CABELLOS` in `js/rostro.js`), those with a piece of `js/pelos.js` from its mask (`RAICES` there; Espe's stay as they are). Under a wig, a hood or a turban there are none (`sinRaices`).
- The number that tells the roots how near the hair is stands in `_rasgo.w`, which round mouth and eyes tells the wet rims. Whoever reads it must know which is which (`userData.raiz` lists the points of the roots): `js/pocos.js` keeps the rims whole.
- Phones draw fewer triangles of a head (`js/pocos.js`). They are chosen looking at the face at rest and at two pulled as far as they go (`MUECAS` in `js/rostro.js`). After a change there, or in `cara.bin`, `assets/pocos.bin` has to be made again.
- A change in a shader that heads share: look at one of each kind (cap, painted hair, bald, hood, hat, piece of `pelos.js`), on high and on low. A uniform that was missing once turned every head without a cap black.
