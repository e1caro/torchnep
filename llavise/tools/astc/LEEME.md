# Textures as a phone's graphics card reads them (ASTC)

A phone keeps each point of a texture in 4 bytes unless it is given in a form that its card reads packed. ASTC is that form on every phone of the last ten years:
16 bytes for 4 x 4 points (a quarter of the memory) or for 6 x 6 (a ninth). There is nothing to decode at the start, and the smaller sizes come already made.

| File | What it does |
|---|---|
| `astc.py` | the encoder, ours, from the Khronos Data Format specification (PyTorch, on the graphics card) |
| `hornea.py` | the list of textures, their sizes on low and medium, and which block each has; writes `assets/astc/*.astc` and `js/astc_lista.js` |
| `pintado.mjs` | opens the game and saves what it paints by itself at every start (tiles, clay, metals, cloth, the sheet of trinkets, the goods of the market) |
| `prueba.py` | encodes a few pictures and prints the error |

4 x 4 for normals, tiles and lettering, 5 x 5 for leaves; 6 x 6 for the rest. Where a bigger block keeps the whole picture, and its worst corner of 32 points, above the figures in `ENOUGH`, that one is used.
`THRIFT` says how much error a saved bit is worth: the encoder then prefers blocks that zip well, and the app gets about a third smaller for 1 to 2 dB. Raise `WAY` when either changes, so that all are made again.

## After a picture or a painter changes
A baked picture carries a key: of its WebP file, or of the code that paints it. If the painter's code changes, the game paints it by itself, as before, and says so in the console.
If a WebP changes, the game cannot know: run `hornea.py --mira`, which says what is out of date.

    bash tools/hornea.sh

It runs `pintado.mjs` (needs playwright), `tools/alcance.mjs` and `hornea.py --pintado DIR` (PyTorch, `~/torchenv` in WSL). Only what has changed is made again.
Without `--pintado` the painted ones stay as they were. `?astc=0` in the address makes a phone read the WebP pictures.
A computer reads the WebP pictures always: its card has no ASTC, and it wants bigger ones.
