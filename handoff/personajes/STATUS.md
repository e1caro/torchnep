# The fifteen named heads: how they are made and how to change one

The player: "centrate primero en esculpir los modelos de los personajes principales y, luego, de los secundarios" (28 December).

## The chain (all in `llavise/tools/esculpir/`)
1. `saca.mjs` unpacks `assets/people/h_*.glb` of before the sculpting into folders of arrays and pictures. Done once; the originals are kept outside the repository, and in git before this change.
2. `caras.py <originals> <out> name,name` : one function per person, bones, flesh, creases, skin, hairs, eyes. The tools it uses are in `talla.py` (class `Head`). Measures are millimetres from the point between the eyes, x to the image's right, y up, z forward.
3. `pelo.py <out> name,name` : hair in locks (ribbons with a picture of strands) along combing lines, for those who have a function there. Others keep the hair they had.
4. `mete.mjs <out> <assets/people> h_name,h_name` : packs the GLB (meshopt, WebP) and moves the eye bones of `rigs.json`. Needs the node modules of the work folder: copy it next to them.
5. `retrato.py` : portraits in Blender (Cycles). `tests/people.html?v=<kind>&face&az=<degrees>&tex=2048` : the same person in the game's own light.

## Rules that must hold
- Topology, UV layout and the 15 morphs of a head stay as they are: the skin and eye shader in `js/people.js` finds eyes, mouth and lips by UV.
- `CARVED` in `js/people.js` lists the sculpted heads: they bring their own iris colour; the crowd keeps the brown tint.
- The game half shuts the eyes of whoever is `blind` (0.42) and narrows those of whoever is `stern`: do not shut them again in the sculpt.
- Creases with `bulge` need the blended side and place along the line (see `Head.line`), or the fold cuts the skin like a scratch.
- Red on cheeks and noses: under 0.8 in `rubor`, or they look like clowns.
- `pelo.py` lies on the OLD hair (originals, `hair_*`): put it back in the folder before combing Espe or Madeja again.
- Hair in locks is lit with the `LOCKS` define of `js/people.js` (how bright the brightest strands of the picture are): the picture is painted light and
  the shader darkens it, so that the shine can follow the strands. Too light and it turns grey under the violet light of Below: check in ch03.
- Eyes shut over the ball only if the ball leaves room: `h.ballS` (Paqui .925). Check with every change of `eyeS`.

## Checked on 28 December
All fifteen in the game's own light, front, three quarters and by a lamp; mouth open, oh, ee, smile, shut eyes and frown on all fifteen (`window.__people.draw()` in
`tests/people.html` draws again after morphs are set by hand); chapters 1, 2, 3, 4, 6, 10 played by the test player on high with them. Not seen on a real phone.
