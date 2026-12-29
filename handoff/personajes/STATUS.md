# The cast: heads, hands, bodies and clothes

State on the branch `llavise-cuerpos`, all handed over for merging. How to work the tools: `llavise/tools/esculpir/README.md` (heads) and `llavise/tools/cuerpos/README.md` (dense set).

## What there is
- **New heads** (branch `llavise-caras`, 29 December): one common mesh for everybody, fitted from ICT-FaceKit (MIT) and worked by hand; replaces the 24 below one by one under the same file names. How they are made: `llavise/tools/rostros/README.md`; what the shader finds where: `CABEZAS.md`. Baked and in the game: all the named cast except Murillo and Irving, who wait for new hair (their old curls float off the new skull). Next: the thirty of the street (`tools/rostros/calle.py`).
  - Paused 29 December, with the thirty people of the street (f0 ... f13, m0 ... m15) and the older Encarna finished: seen by day, by night and with the phone's set; bots of ch03, ch05b and ch12b pass. Phone 173 to 259 KB a head.
  - After merging: `node tools/alcance.mjs` and the phone's list of ready pictures have to be made again, every street head has changed.
  - Next: look at the street dressed, with hats, in ch03 (beat `paqui`); smooth the step beside the straps of b_f6 (`escote()` in js/rostro.js); chest of b_f5 still a little orange (tone in js/manos.js). Then new heads without painted hair (`pelo=None`) for Murillo, Irving, Remedios, Maese Pérez and Candao when their hair pieces are ready: with Tieso and La Seño they are the ones still over 300 KB on the phone (327 to 732).
  - Not tested: expressions of `of3`, `setGlow` on the new heads, time per frame of a crowd with the new hair, a real phone.
- **24 heads sculpted one by one** (before): the fifteen below and nine of those met on the way (Irving, Don Juan, Murillo, Valdés Leal, the water-seller, Mañara, the three weavers).
- **A dense set** (`assets/people/hi`): real added shape, three levels of detail, finer relief. All on a computer; on a phone the lists of `tools/cuerpos/README.md`.
- **Hands** with knuckles, tendons, creases and nails, and the skin and age of their owner. **Eyes** with a smaller iris and a glint. **Necks and collars** that rest on the shoulders.
- **Clothes** are cut in code (`Kit` in `js/people.js`), denser when the dense set is on.
- **The people of the street** (`DRESS.below`): folds, belts, scarves and sashes laid on what is worn. The folds are only theirs (`K.street`): on the named cast they broke what lies on their clothes.

## Rules of the Kit
- Put a belt on before the sleeves, or it sticks out at the side.
- What is put on last (scarf, sash, cord, trinket) goes with `K.zTop(x, y, off)`: the front of all that is worn, as seen from ahead. It is wrong beyond the side of the body.
- `Kit.wind()` turns every triangle to the side of its normals: without it sleeves are lit from the wrong side.
- `envelope()` and `detailTex()` were made faster with the same result to the last number. A baked file was no gain: light and dense need one each, over half a megabyte apiece.

## Known faults, none of them big
- Light set: small dark gap under Murillo's lace from the side. Valdés Leal: thin black sliver on his plate while he talks.
- Dark specks of hair on Madeja's shirt, and beside Espe's zip.
- A friar's suitcase of the street swings across the front of the habit when walking; the Visigoth cape opens a little at the shoulder.
- No modelled eyelashes, lips not reworked, and the jumps between levels of detail not looked at one by one.
- Not seen on a real phone.

# The first fifteen heads: how they were made and how to change one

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

# Clothes in motion (`js/tela.js`, `js/ropa.js`): paused on 29 December, 12:00, until the phone update is out
**In the game**: up to b7780f87 (skirts hang with weight, whoever speaks comes first on a phone, faster dressing). Bots on it: 12 of 12 ended, no errors.
**In the commit after it, HALF DONE, do not merge yet**:
- Seen right in the test film, only on Madeja: skirt folds do not turn inside out (`keeps`, `A.turn`), the legs under a robe are as thick as its `choques` say (Thigh, Calf), ends are thrown less (`go` .55). Not looked at yet on other coats, from behind, in the game, or on a phone page.
- Not right: wide sleeves. They left the knots and hang from the arm as one (`bells`, `hang`, `bell`, `bend` in tela.js; `sleeve`, `ring` in ropa.js), but near the hand the sleeve still turns inside out and the red lining shows. As cut, arms out, it is right, so the fault is in how it is moved.
**Next step**: print where the six frames take a few points of the sleeve against where the body takes them (`_bel.sh` in llavise-tools, written, never run), mend the sleeve, look with `cuerpos/caras.sh madeja madeja_tunica <name>` (outside blue, inside red). If it takes long, put the sleeves back as in b7780f87 and hand over the skirt part alone.
**Then**:
1. Take Madeja from `llavise-costura` (choques .110 and .094 are in her file). A joint that is not found must warn and leave that stick out, not throw ("no bone ..."): today the person falls back to the old figure.
2. After the joiner has both branches, in `uCerca` of ropa.js: `cinta` [0.1, 9] instead of [0.07, 9], and [0.06, 1.0] for a `falda` whose part is `tunica`. Only the test folder `llavise-tools/cuerpos/junto` has them.
3. Films before and after: Madeja, watchman, Irving, amolao, Ortiz, Remedios, friars and nuns, people sitting; side, front, back; walk and run; phone page.
4. Who speaks on a phone, old against new in the game (`_hab.sh ch03 paqui 55`), first dressing measured on a quiet PC, cloth cost on a phone page again (it was about 1.5 ms a frame), bots.
5. Capes with board shoulders: `jobs/cuerpos/baja.sh hombre sereno.esclavina` is written and not run. The cause is still a guess.
