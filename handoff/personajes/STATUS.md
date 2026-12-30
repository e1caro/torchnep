# The cast: heads, hands, bodies and clothes

State on the branch `llavise-cuerpos`, all handed over for merging. How to work the tools: `llavise/tools/esculpir/README.md` (heads) and `llavise/tools/cuerpos/README.md` (dense set).

## What there is
- **New heads** (branch `llavise-caras`, 29 December): one common mesh for everybody, fitted from ICT-FaceKit (MIT) and worked by hand; replaces the 24 below one by one under the same file names. How they are made: `llavise/tools/rostros/README.md`; what the shader finds where: `CABEZAS.md`. Baked and in the game: all the named cast, the thirty of the street (`tools/rostros/calle.py`), and since 30 December Murillo and Irving, the last two of the old kind.
  - Paused 29 December, with the thirty people of the street (f0 ... f13, m0 ... m15) and the older Encarna finished: seen by day, by night and with the phone's set; bots of ch03, ch05b and ch12b pass. Phone 173 to 259 KB a head.
  - After merging: `node tools/alcance.mjs` and the phone's list of ready pictures have to be made again, every street head has changed.
  - Next: look at the street dressed, with hats, in ch03 (beat `paqui`); smooth the step beside the straps of b_f6 (`escote()` in js/rostro.js); chest of b_f5 still a little orange (tone in js/manos.js). Remedios, Maese Pérez, Candao, Tieso and La Seño are still over 300 KB on the phone (327 to 732): the pictures of their old hair. The old beard of Maese Pérez (262 KB) is never drawn, he wears `maese.pelo`: it can go.
  - **Thirteen people of the two chapters of books have a head of their own** (30 December): Cervantes, Rinconete, Cortadillo, Tagarete, Pipota, Chiquiznaque, Maniferro (ch10b); Carmen, Bécquer, Larra, Mérimée, the clerk, the stationmaster (ch10c). Each is a kind of its own in `CAST` with the name of the actor, so the chapters did not change: the clothes still go by the seed of before. `pelo`: a moustache or beard of js/pelos.js made for somebody else (`barba_de` in gente.py says whose, `vello` the colour it takes, `tinte()` in js/rostro.js); `tocado`: which `HEAD` they wear (12 none, 13 Carmen's carnation). `guarda: 'folk'`: they take the sewn dresses of the street; who gets a list of their own in assets/ropa/lista.json takes it out (`guarda: undefined`). Phone 148 to 268 KB. Faces invented, from the traits everybody knows; no portrait copied.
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

# Clothes in motion (`js/tela.js`, `js/ropa.js`): stopped on 29 December, usage limit
**Done**: 4e4d05f6, Madeja's wide sleeves, leg sticks and standing hand (filmed on the test page, joined with costura's b0be2e6f; not seen in the game yet).
**Wrists, done**: how far a wrist goes into the sleeve is a value per garment (`muneca` in assets/ropa/lista.json, metres, 0.06 when nothing is written). The cassocks of the Inquisitor, Ortiz and the Oficial have 0.02; everybody else looks right with 0.06.
**Then**:
1. costura puts in `uCerca` (js/ropa.js) `cinta` [0.16, 9] and `tunica` [0.06, 1.0], and trims the short end of the sash; see her in the game after that.
2. Madeja costs 0.3 to 0.55 ms on the busy laptop, limit 0.3: measure on the desktop.
3. The phone's cloth, 2.0 to 1.5 ms a frame at CPU=5: `cuerpos/seis.sh`.
4. Who speaks on a phone, old against new in the game (`_hab.sh ch03 paqui 55`), first dressing measured on a quiet PC, cloth cost on a phone page again (it was about 1.5 ms a frame), bots.
5. Capes with board shoulders: the guess was wrong. The Sereno's cape was left to settle with the arms down (`jobs/cuerpos/baja.sh hombre sereno.esclavina`, picture `out/cuerpos/envio/capa_prueba.png`): it opens like a tent, 87 cm wide at 1.30 m where the game shows 72. So draping with the arms out is not the cause; the cut or the stiffness of the cloth may be, not tested.

# People on the lowest setting (`js/pocos.js`, `js/turnos.js`, `js/people.js`), 29 December
The player's phone could not play version 1.6. Only for `Q.level === 'low'`, unless it says otherwise; `?pocos=0` turns it off, to compare.
- **No simulated cloth**: garments follow the bones in their draped shape.
- **Fewer triangles**: each piece has lists of triangles from 0.6 mm to 13 cm of error, and each person takes the finest that fits its sum: Espe 8000, nearer than 3.5 m 5000, nearer than 8 m 3000, farther 1200, beyond 20 m 400. Nobody nearer than 8 m goes coarser than 1.8 cm of error, so who wears most has up to 4400 there (Ortiz). What is left of a sum goes to some pieces one step finer. Faces keep more than clothes. The corners stay the same, so nothing is loaded twice.
- **Small loose parts** (buttons, buckles, medals, keys, sunglasses, coins): each keeps a shape that reads or is left out whole, never a sliver. What touches is one thing (a medal and its face). Earrings of whoever is looked at keep to 0.7 mm: Espe's cost her about 450 triangles, 8,484 in all. Too many of them (a fringe): whole kinds go, what costs most for its size first. All in `ladder()`.
- **Edges**: where two fabrics meet the line stays; lips and lids keep their corners near by (heads with `_rasgo`).
- **Figures of one piece** (js/chars.js: La Giganta, the Lagarto, San Mateo): what is above the neck and flat round things get a third of the step, and thin things (a palm, a stick) keep their ends. La Giganta has 1.6 times the sum of a person (`MORE`).
- **Per garment**, in assets/ropa/lista.json: `fino` (this garment gets so many times finer lists: a short cape close on the sleeves) `encima` (this lies over the cloth it is pinned on), `sobre` (which fabrics of a garment lie on its others: the tape on Espe's jacket) and `bajo` (from which height up, and which, lie under: her trousers under her jersey). The last three only change which one is seen in front, and cost nothing.
- **Skirts and coats of who sits or walks** (`js/vuelo.js`): they hang from eight places round the hips, each with a joint at the knee and one at the hem, and fall straight unless a leg is in the way; how thick the legs under them are is measured from the trousers.
- **The lists come ready made** in `assets/pocos.bin` (2.6 MB), from `tools/pocos.mjs` (`tools/hornea.sh` runs it, some minutes: it plays every chapter). After changing a body, a head, hair, a garment or what the street carries, run it again. A piece that is not in the file is worked out in a worker, as before; `cuenta.missed` of `js/pocos.js` names them.
- **Ten people drawn at most** (`choose()` in `js/turnos.js`, `?gente=N` for another number). Always kept: who talks, whom the shot is about, who hunts or follows the player, and the giants.
- **Poses**: every picture nearer than 5 m, 15 a second to 10 m, 8 a second to 20 m; beyond that only who walks, 4 a second.
- **At rest**: whoever has not moved since the last picture keeps the matrices of their clothes (`place()` in `js/huesos.js`), and Espe takes 12 poses a second while the shot does not show her or she is farther than 10 m (`aparte`).
- **What it costs** (chapter 3, beat `calle`, processor slowed six times, desktop, the best of eight windows of 3 s): 4.7 ms a picture for all that has to do with people, with their physics, paths and the camera; poses and bones alone about 2.4. With `?pocos=0`: 23.
- **On every setting**: bones no longer work out their three angles (`rotation`), which nobody read. Same motion to the last digit, about half the cost. So `bone.rotation` of a person must not be read: use `quaternion`.
- **Measured again** with all of the above, same beat, other jobs running on that PC: `calle` 4.3 ms in the best window (5.3 in the middle one), `paqui` 8.2 (it was 7.3); with `?pocos=0` 14.5 and 12.9. Triangles in the whole picture: 81,000 and 103,000.
- **Look at the pictures of the test player, not only at its errors**: with no errors at all, every body without a dye of its own was black (`uTinte` in js/piel.js began as (0, 0, 0, 1)).
- To see it: `?q=low` on a computer, or a phone.

# Eight more people with the new heads, 29 December
La abuela (ch12), Facundo, Bernardo, Purificación, Eusebio and the Acomodador (ch08b), Blanco White (ch05b, ch12), Monipodio (in no chapter yet). Made as `CABEZAS.md` says; what they wear is in `js/nuevos.js` and `assets/ropa/lista.json`.
- **Triangles near, on high**: abuela 32,000, Monipodio 23,000, the Brothers 18,800, Acomodador 17,500, Purificación 13,800, Blanco White 11,600, Eusebio 8,700. On low 2100 to 2900 each (counted on five of them).
- **Heads on a phone**: 168 to 259 kB. Older ones still over 300: maese, tieso, seno, remedios, candao.
- **To be sewn**; until then they wear other people's garments, dyed: the Brothers' habit and long black cloak; a flannel nightdress for Purificación; a short usher's jacket of the 1960s; pyjamas and a good jacket for Eusebio; a clerical frock coat for Blanco White; for Monipodio an open shirt, wide linen breeches to the ankle, a baize cloak nearly to the feet and very big shoes.
- **New in the shared files**: cells `lunares`, `turno`, `vello` and `gafas` in the atlas (`CELLS` in `js/piel.js`, painters in `js/people.js`); dye mode 1.25 (the shoes too take the second colour); spectacles are a card on low.
- **On low**, lips and rims of the lids keep their corners near by (`rim` in `js/pocos.js`). `assets/pocos.bin` has to be made again for the new heads that were already in it.
- **Not seen yet**: a real phone.

# Thirty-two people of the other chapters with a head of their own, 30 December
They wore the face of the crowd. Entries in `tools/rostros/gente.py` (after "people of the other chapters who speak"), kinds in `CAST` of `js/people.js` (`vecino(...)`): the actor's id picks the kind, seed and clothes stay as they were. Invented faces from what the chapters say of them, none from a portrait.
- ch03 Rocío, Quinto, Custodio; ch05 María de Padilla, Itimad; ch05b Tía Tomasa, the neighbour of San Gil; ch06 the demandadera, the novice; ch07 Zahra, the Lañas, the cabin boy, Rodrigo de Triana, Lucio, Justa and Rufina; ch08 Olavide (under the chapter's wig), Gaspar, Rosario; ch09 Cide Hamete, Colón, Hernando Colón; ch10 Conde, Cosme; ch10c Fígaro, Borrow; ch11 Colás, Publio, the Yoni, Elcano, Bonifaz, Al-Mutamid.
- `rufina` with seed 15 and `rosario` with seed 17 are shopkeepers of js/tiendas with the same id: they keep the face of the crowd.
- **Still with a face of the crowd**: Doña María Coronel (a black veil down to the chin), the marquis (no line), Vibio, Ildefonso, Josele, Baltasar, the traveller who recites, Anselmo; el del canario wears the beggar's own head.
- **Hair**: dark hair no longer turns grey under blue lamps (`moreno` in `js/piel.js`); short hairs grow in the skin where a wig begins (`raices` in `js/rostro.js`). `mechas` in a kind: the colour of the long locks of the band of the seventies.
- **Moustaches**: `corte` in a kind trims the borrowed piece (`poda` in `js/rostro.js`): height, width, tips, with or without the tuft under the lip.
- **Mouth**: the upper teeth come down as it opens (`asoman`); before, only the two at the corners were seen.
- **Photographed skins**: `tools/rostros/parpados.py <photographed> <painted> <out>` before packing, or the open eye of the picture stays printed on the lid.
- `node tools/cuerpos/lista.mjs assets/people/hi` after every new head, or computers draw the phone's file.
