# Moldes: people and things with Pixal3D

From our own model to better colour and relief on the same mesh, so that skeleton, expressions and sewn clothes stay as they are.

1. `fotos4.mjs`: four pictures of a person or thing (front, left, back, right; 20 degrees lens) and the same with only light (`_luz_`), with the place of the box in the `.json`.
2. `gris.mjs`: the same on a grey ground.
3. `pix.py` (`do: edit`): each picture made real by FLUX.2 klein 4B, one by one. `hold: 0.95` starts from our own picture, so pose and outline stay; without it, sides turn into fronts.
4. `alinea.py`: moves the new pictures until they lie on ours.
5. `pix.py` (`do: model`): Pixal3D makes the shape from the four aligned pictures (1024: two or three minutes).
6. `pinta.mjs`: what the pictures show, laid on each piece by its uv, with place and normal of every point.
7. `tela.py`: colour of a garment (light taken out, our own hue, each cloth apart; what no picture sees is made up from the same cloth). `cara.py`: skin.
8. `molde.py` and `relieve.py`: the made shape as normal map of our piece.
9. `mete.py`: puts the pictures into the `.glb`; `lado=1024` for `movil/`.
10. `retrato.mjs`, `parejas.mjs`: before and after.

Made with: ComfyUI (GPL-3), Pixal3D (MIT, Built with DINOv3), NAF (Apache 2.0), BiRefNet (MIT), FLUX.2 klein 4B (Apache 2.0). None of them goes into the game, only the pictures they make.
