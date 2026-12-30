# Moldes: people and things with Pixal3D

From our own model to better colour and relief on the same mesh, so that skeleton, expressions and sewn clothes stay as they are.

`gente.py` writes the list of people (cloths and colours only: words about length or place draw another figure). `cadena.py gente.json [only]` does everything below for each one and leaves before and after in `sale/par_<who>.jpg` and the finished files in `sale/listo`.

1. `fotos4.mjs`: four pictures of a person or thing (front, left, back, right; 20 degrees lens) and the same with only light (`_luz_`), with the place of the box in the `.json`. The figure must fill the picture: with much empty ground around it another figure is drawn.
2. `gris.mjs`: the same on a grey ground.
3. `pix.py` (`do: edit`): each picture made real by FLUX.2 klein 4B, one by one, never four in one sheet. `hold: 0.95` starts from our own picture, so pose and outline stay. `cadena.py` measures how like ours the result is (`like`: good ones 0.48 to 0.85, another figure under 0.42) and tries again when it is not.
4. `alinea.py`: moves the new pictures until they lie on ours.
5. `pix.py` (`do: model`): Pixal3D makes the shape from the four aligned pictures (1024: a minute and a half).
6. `pinta.mjs`: what the pictures show, laid on each piece by its uv, with place and normal of every point.
7. `tela.py`: colour of a garment (light taken out, each cloth apart; what no picture sees is made up from the same cloth). `rel=1` writes it relative to the cloth's own colour, so that a garment worn by several people keeps the colour of each (`extras.matiz`, read by `js/ropa.js`). `cara.py`: skin.
8. `molde.py` and `relieve.py`: the made shape as normal map of our piece, only where the pictures see it.
9. `mete.py`: puts the pictures into the `.glb`; `lado=1024` for `movil/`.
10. `retrato.mjs`, `parejas.mjs`: before and after.

Made with: ComfyUI (GPL-3), Pixal3D (MIT, Built with DINOv3), NAF (Apache 2.0), BiRefNet (MIT), FLUX.2 klein 4B (Apache 2.0). None of them goes into the game, only the pictures they make.

## What we learned with the first twenty people

- Only the whole figure, never a crop: with a torso floating in grey the picture model draws somebody else. Heads one picture at a time, never four on a sheet. `held()` measures how much the new picture is like ours (correlation of the fine light and dark) and tries again, held closer, under 0.45.
- The prompt names cloths and colours, and nothing else. Lengths and places move the clothes; "freckles" or "uneven tone" puts spots on everybody; to name the make-up gives a clown. Our own paint of lips, lids and cheeks is kept in `cara.py`.
- Whoever wears a hood is photographed without it: `"hide": "^(props|mantle)?$"` in the list, and `HIDE` in `fotos4.mjs`. If the hood is part of the body (the old woman, the doorman) only the front is used: `"vistas": ["front"]`.
- Relief from the made shape is used only where it covers more than a third of what is seen; on satin and silk never. The fine relief (stitches, seams, small folds) comes from the picture itself (`foto` in `relieve.py`).
- A head can be done alone, `"solo": true`: that is how the street heads are made (`calle.mjs` names them, `quien.mjs` finds which seed wears which head, `gente3.json` is the list).
- The new colour and relief go into the garment already sewn (`mete.py`): bones, mesh, uv and zones are not touched.

## Creatures

Those who are not people (`js/chars.js`: the Lizard, the Giantess, the Roman, the King's head, the serpent, the tile with the skull) had meshes built by code. They get a whole new mesh, not only new pictures, on the bones they had. The steps are in `criaturas/`, run from a work folder with `fotos/`, `gris/`, `sale/`, `claras/`, `hecho/`.

1. In `js/chars.js`, `R.own(tag, fn)` says what the made mesh does not replace: `tag` stays ours and is not photographed (what is held, birds), `+tag` stays ours and is photographed (eyes that shine), `-tag` is photographed and does not stay (hands and feet done apart). A made part with the name of a tag takes its place.
2. `fotos.mjs` (with `poses.mjs`): four sides, arms away from the body, jaw a little open. `PART`, `CUBE`, `CAPA`, `HIDE`: a head or a hand alone. It also keeps our mesh in that pose and every bone. `FINO=1` photographs a finer mesh without stains (Mateo): what is coarse in the photograph comes back as facets and holes.
3. `tanda.py` (prompts in `tareas.py`): the four pictures, one by one; `alinea.py` lays them on ours. `FLUJO=0` moves each as a whole, for bronze and stone: moved bit by bit, straight folds become waves. `tanda.py` stops at the pictures; the model is Pixal3D's `model` over them.
4. Colour. `pule.py`: the drawing and colour of the pictures on the model, with repairs for each creature. `materia.py`: bronze or stone painted from the shape itself (hollows, edges, where rain runs); better than the pictures when all is one stuff, because the four pictures never agree. `nuestras.py` (with `desplega.py`): a small part that is better as we made it (fingers, shoes, shield), rounder and painted. Small parts made by hand go through `escribe.py`: `pechera.py` (the Giantess's plate), `forro.py` (a dark lining, so that nobody looks through her), `rollo.py` (the rolled neckline over the join of Mateo's head and body).
5. `ata.py`: bones for every corner, from the nearest places of our own mesh in the same pose, and back to the pose of birth. Trousers that came out as one are cut and closed. Case by case in `CASES`: `parts` (what is kept of each model), `rigid`, `twin` (a bad patch takes the skin of the other side), `eyes` (our eyeball behind the made lids, and the lids on their bones), `moves` (bones of what stays ours that stand elsewhere in the made one: the embers deeper in the sockets).
6. `fono.py`: the phone's copy, made lighter first and laid out flat again, with one picture for all. `telas.py` keeps a sleeve from being tied to the coat it lay on. It paints the fine relief as light, less on a face.
7. `empaca.mjs`: packs both into `assets/criaturas/`. Then the name goes into `CRIATURAS` in `js/criaturas.js`, and `node tools/reparto.mjs` writes which chapters bring it.
8. Look: `regla.py` (a part with a ruler, colour and clay), `ojos.py`, `ficha.sh` (before and after, distances), `bots.sh` (the automatic player, one page at a time), `mueve.mjs` (alone, walking, running, talking; `1`, `fono` or `0`), `escena.mjs` (in its chapter, from all round), `hoja.py`. `?criaturas=0` draws the old ones.

Head and body come from two models: they meet under a collar. Few triangles over the maker's own layout scramble the picture, which is cut in a thousand pieces: hence `fono.py`, and hence `whole` in `js/pocos.js`.

## Small repairs by hand

`hojas.py` puts all new skins on one sheet: faults show at once. `sombra.py` takes shade out, `lava.py` washes a garment, `limpia.py` and `tono.py` cure a spot in a box (coordinates of 2048; `tono.py h_x` alone draws a grid), `espejo.py` copies the good cheek onto the bad one. `cuello.py` (`LLAVISE` = folder of the game with the old heads): the throat always keeps our own skin, because from the front only the shade of the chin falls there, and a goatee that was painted twice. `cara.py` does so by itself now.

`aplica.py` writes only what is new: heads for the phone are packed again only if the head changed.

## What no picture saw

Four pictures leave a good part of a cloak or a skirt unseen, and a flat patch beside real weave looks like a stain. `rellena.py pinta/<who> <garment>` goes on with the cloth that was seen: weave and fine relief are laid from pieces of itself (only where all is seen and nothing folded), the painted folds are halved (`pliegue=0.5`) and there is no edge between both. Where too little is seen to copy from it stays plain, with the tone of what lies nearest. Garments with a dye of their own (stripes, prints) are left alone. `cadena.py` calls it by itself; `rellena_todas.py` does those made before into `sale/relleno`, to be looked at first with `compara.py out.jpg [garments]` (the pictures) and `viste.mjs <kind>+<kind> <out> sale/relleno/ropa 0,180` (people of the game wearing them, before and after, without touching the tree).

`suave.py <game> h_x [k=0.6]`: a new face that came out too old or too marked: k of the new skin over the one the game has now. Once, and before `aplica.py`.

- `ligera.py in.glb out.glb [m=78] [n=70]` packs the big pictures of a garment again (colour `m`, relief `n`) and leaves the rest. Use it after `rellena.py`: with weave everywhere the file weighs three times more, and this brings it nearly back. The phone copies are not filled.
- `dif.py` tells which garments of `sale/listo` are no longer the picture that came out of the chain (washed by hand), so that nobody writes over them.
- `remienda.py <garment> <old .glb> <clean box> <box> …` takes away what the photograph invented on a cloth (a belt, stitches, a ripple): those boxes get the weave of the clean box and the relief the garment had before.
- A new head in `assets/people/hi/` is not drawn until it is in `lista.json`: `node tools/cuerpos/lista.mjs assets/people/hi`.

## Lids and foreheads

The photograph of a head has the eyes open, so the open eye was printed on the lids and showed at each blink; and where the hair hid the forehead the picture left holes with an outline.

- `cara.py` cleans the lids of every new head by itself (`tools/rostros/parpados.py`, with its map `parpados.png`; copy both beside `cara.py`).
- `parpa.py <painted folder> name …` does the same for heads made before that.
- Foreheads are done head by head, by eye: `parpados.py photo painted out ROW` makes the brow above ROW (0..1 of the height) anew from the photographed skin below it. 0.088 does for most, 0.098 where the outline comes lower.

## Looking at people as a phone draws them

`tests/people.html?q=low` does not use the phone's simplifying (`js/pocos.js`, called from `js/turnos.js`). Judge clothes for the phone in the game itself, on `q=low`.
