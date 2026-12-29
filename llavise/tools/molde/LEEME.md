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
