# Hands

One good hand, worn by everybody in the shape of whoever they are. The old hands of a body are taken out when a person is dressed and the new ones go in, inside the same mesh: no more draws than before.

## Where it is
- `llavise/js/manos.js`: loads the files, puts the hands in a body (`splice`), and gives them their skin (`skinned`). `js/people.js` calls `MANOS.load` in `loadPeople` and `MANOS.wear` in `makePerson`; nothing else.
- `llavise/assets/people/manos.bin`, `mano_c.webp` (colour), `mano_n.webp` (relief, young), `mano_v.webp` (relief, old); the light ones for phones in `movil/`.
- `llavise/tools/manos/`: how they are made. The big files stay out of the repository, in `Apps/llavise-taller/manos`.

If a file does not come, everybody keeps the old hands and the console says so.

## Who wears what
`WHO` in `js/manos.js`, by the head: `[shape, grease, veins, years]`. From 0.55 years on, the old skin. Whoever is not there has the hands of any woman or any man (`ANY`).
The colour: nobody writes it down. When the picture of a head is decoded, just before its owner is seen, `tone()` looks at that face from the front, takes the skin of it (no eyes, lips, brows or shade) and gives it to the hands and the bare forearms. A new or retouched head needs nothing. If no skin is found (`hands: no skin found on ...` in the console) the "skin" of `rigs.json` is used. To see them side by side: `node tools/manos/hoja.mjs out "name=kind&seed=1" ...`, then `python tools/manos/hoja.py out sheet.jpg 4 name ...`. The three factors at the end of `tone()` come from that sheet: with them the numbers are close to 1 for everybody.
The old table `TONE` was measured on pictures that had gone through the film curve of the camera, which darkens dark skin: m4 and the beggar of the scarf had hands a third too dark.
Shapes: `espe mujer fina vieja` (skeleton f), `hombre fuerte viejo fino gordo nino` (skeleton m).
`GLOVES`: bodies with gloves and the colour of the leather. `ARMS`: bodies whose forearm shows and the colour of its skin above the wrist (`brazos.py`); the hand grows out of the arm there. A new body with bare arms, or with gloves, needs a line.

## Rules for others
- Hand points are those from `geo.userData.manos` on, and they are the only ones with u below 0. The shader knows them by that.
- Under a sleeve the skin goes 4 cm up the forearm, and keeps 2.5 mm inside whatever sleeve the body itself has. Garments of `js/ropa.js` have to cover that much.
- `js/manos.js` looks for the last line of the `body` code of `js/piel.js` (`TAIL`). If that line changes, the console says "hands: js/piel.js has changed" and the hands come out with the wrong skin.
- The rings of eight old bodies were a coarse band sewn to the old finger. They are taken out.

## Fingers at rest (for whoever changes the movement)
Every clip of today except nod and shake moves all the fingers, so nothing was added to the pose. If a clip comes without fingers, add this to the rest pose, turning each joint about its own z, + is closing (radians, joint 1, 2, 3):
thumb 0.05 0.12 0.15 · index 0.16 0.26 0.14 · middle 0.22 0.32 0.17 · ring 0.28 0.38 0.20 · little 0.32 0.42 0.22
These are proposed numbers: they have not been seen in the game.

## The knuckles of a closed hand
Four domes (`RISE`: how many millimetres for each shape) that stand up over the knuckles as each finger closes, in the shader; at rest there is nothing. Narrower strips of bone shares were tried first: they made flat facets.

## A book on the palm
`carry: 'book'` (La Seño): palm up, thumb on the cover, fingers under it; the forearm takes six tenths of the turn, or the sleeve tears at the wrist. What is held goes at `[-0.02, 0.028, 0.06]` from `K.held()`.

## Carrying with both arms
`player.hug = true` puts the hands of Espe on the upper rope of something about 45 cm wide in front of her (`CARRY.brazos` in `js/people.js`): the small bells of chapter 9. She walks as before.

## How it is made
The base is the left hand of MHR (Momentum Human Rig, Meta, Apache 2.0, release 1.2.2; text in `llavise/vendor/licencias`), changed: fitted to the joints of our skeletons, cut, carved again (pads, mounds, knuckles, nails, veins) and painted.
1. `saca_mhr.py`: the left arm end out of the big files.
2. `uno.py`, then `uv_blender.py` in Blender: fits it to skeleton f, cuts it 4 cm above the wrist and lays out the picture in 12 pieces.
3. `dos.py`: divides and carves, and makes the levels of 2600, 700 and 150 triangles (`tools/cuerpos/reduce.mjs`).
4. `tres.py n`, `tres.py v`: the pictures, in numpy (`talla.py` says what is carved). Red and green are the relief, blue how round the surface is, alpha the dirt. In the colour one, alpha is the nail (1) or veins and spots (below 0.6).
5. `cuatro.py`: every shape on the same points, and the files of the game. A new shape is a line in `KINDS`.
`foto.mjs`: pictures of `tests/people.html`, one page at a time.

## Reach tables and gloves

- `geometry.userData.antes` is the body before its hands. `envelope()` in js/people.js works out its reach (assets/alcance.bin) from that one, so the tables made beforehand still fit; a body whose hands change needs no new table.
- Gloved people (`GLOVES`): from the wrist to 8 cm down the hand the new glove stays within the old one, because the coat's cuff was cut around that (ortiz: it comes 6 cm down over the hand). Nobody else is held to the old shape there.
