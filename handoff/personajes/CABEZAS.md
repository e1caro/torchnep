# The new heads: what the shader finds where (agreed by "caras"; second version, 29 December)

One common mesh for everybody (ICT-FaceKit, MIT, statistics of real scans), so **every place below is the same on all heads**. Old heads stay as they are until each is replaced. A new head is told apart by `material.userData.rostro === 1` (glTF extras of the material).
js/rostro.js puts a head together and hands its materials to `surface(m, 'rostro', more)` and `surface(m, 'pestana')` of js/piel.js.

**What is common travels once.** Uv, triangles, bones, `_rasgo` and expressions are in `assets/people/hi/cara.bin` (computers) or `cara.bin` (phones). `h_<name>.glb` brings only form, normals, curvature and pictures. js/rostro.js joins them on arrival, so whoever reads a GLB by hand does not find uv or index in it.

**Upper teeth**: they hang too high in the common mesh, so on arrival `asoman` (js/rostro.js) adds to `jaw`, `aa`, `ee` and `oh` that the upper row comes down some millimetres. The files are as they were.

## Mesh `head` (one draw, opaque)
Attributes: position, normal, uv, skinIndex, skinWeight, and **`_rasgo`** (vec4, 0..1, by vertex):
| | |
|---|---|
| r | thin: how much light comes through (rims of the ears 1, wings of the nose .5, lids .3) |
| g | curvature: `g * 0.5` per mm (a ball of radius 2 mm = 1; tip of the nose about .2). Of the broad shape, without wrinkles |
| b | lips: 1 on the red, 0 on the skin, soft at the border |
| a | wet rim: 1 on the edge of the lids and the inner line of the lips |
| a, on brow and temples | how near the head of hair is: 1 touching, 0 at 25 mm (not in the file: `raices` in js/rostro.js fills it on arrival; those places have v < .19 or lie outside .2 < u < .525). The shader grows short hairs there in the colour of the painted crown, so a wig does not begin at a torn edge |

Places on the picture (`vMapUv`, v grows down, square of 1):
| what | where |
|---|---|
| skin of face, front of neck, ears | u < .72 and v < .72. About 5.2 pixels to a mm at 2048 (one unit = 400 mm near the middle of the face) |
| skin of nape, crown, shoulders; the hollows behind lids and lips | u > .725 and v < .275. About 1.4 pixels to a mm |
| **eyes** | circle of centre (.8125, .3725), radius .0875. `r = length(uv - c) / .0875`. Iris: r < .5 (6 mm), pupil r < about .17, white beyond: r = .5 .. 1 is 6 .. 26 mm along the ball. Both eyes share it, mirrored: +u is always away from the nose |
| gums and tongue | u > .725 and .47 < v < .745 |
| teeth | u > .725 and v > .75 |
| free for now | u < .72 and v > .725 (wrinkles of the moving face later on) |

Quick tests: `eyeK = step(.725, u) * step(.28, v) * step(v, .465)`, `gumK = step(.725, u) * step(.467, v) * step(v, .7475)`, `toothK = step(.725, u) * step(.7475, v)`.

The ball is modelled with the bulge of the cornea in it (smooth normals): the outer surface is cornea and white. The iris lies some 2.5 mm under it: refraction or parallax are the shader's.
- **At rest both balls look exactly along +z** of the head and hang with weight 1 from `Bip01 LEye` / `REye`.
- The rest of the square round the circle has the colour of the white, and every region is spread at least 16 px beyond its edge (at 2048), for the smaller mip levels.

Landmarks on the skin: every head shares the mesh, so the shader may name a place by its uv. Ask for the uv of a place with `tools/rostros/pintura.py`: `Cuadro().M` holds the place in mm of every point of the middle face (x to the person's left, y up, from the point between the eyes: nose wing ±17, -40; mouth corner ±24, -65; chin 0, -108).

Pictures (WebP, PC 2048, phone 512 to 1024):
| | |
|---|---|
| map | colour of the skin alone, sRGB. **No light or shade in it.** Freckles, veins, redness, stubble, brows are in it |
| normalMap | folds, wrinkles, creases of the lips, larger pores, down to about .4 mm. The finest grain is the shader's (tiled, by uv) |
| roughnessMap | **r = AO** of the head by itself (nostrils, ears, lids, neck under the chin), never in the colour. js/rostro.js takes the darker of it to the power 1.9 and the shade of the whole body (`sombra`, by vertex); on the ball of the eye the result counts 0.6. **g = roughness**, **b = cavity** (1 open, 0 at the bottom of a wrinkle or pore: for the shine) |

`material.userData`: `iris: [r, g, b]` linear colour, `edad: 0..1`, `barba: [r, g, b, k]` colour of shaven hair and how thick.

## Mesh `pestana` (one draw, see-through, no shadow, computers only)
Three things told apart by u, drawn in this order without writing depth: shadow of the lids on the ball 2..3 (v = 0 at the upper lid, 1 at the lower), wet line of the lid 1..2, lashes 0..1 (v = 0 root, 1 tip). They follow the lids by the same morphs and are gone beyond some 5 m. `userData.pest`: how strong upper, lower and length are.

The rule for lashes (rows in `ROWS` and `hang` of `tools/rostros/vuelca.py`; a new number there means `vuelca` and `empaca` again for everybody):
- lower lid: **one** row, 3.5 mm in the outer third to 1.5 mm near the nose, some 35 degrees down, thin, about 35 hairs in groups with gaps, brown, alpha .45;
- upper lid: two rows, 7 to 4 mm, curved upwards;
- men: the lower ones alpha .2, the upper 5 mm and thin.

## Levels
One set of points, several lists of triangles, as today (`geometry.userData.lods`): PC 14,817 / 4,168 / 953 triangles, phone 3,124 / 683.

## Morphs
The fifteen of today with the same names: blinkL blinkR jaw aa ee oh uu pp smileL smileR frownL frownR browL browR browUp.
More on a computer (a head without them ignores them, `setMorph` skips unknown names): squintL squintR wideL wideR cheekL cheekR sneerL sneerR outerUpL outerUpR lookUp lookDown lookL lookR (the lids go with the ball) mouthL mouthR press puff.

They are not morph attributes of the geometry: all lie in one picture (`uGestos`) and the vertex shader adds those at work. `morphTargetDictionary` and `morphTargetInfluences` work as always. The lids are kept off the ball in the shader too. On a phone only the fifteen exist.

## Hair
- **Whoever wears a piece of js/pelos.js made on the new skull has nothing painted** (`pelo=None` in `gente.py`): the piece paints its own scalp and hairline. Two paints give two hairlines. The old `hair` mesh leaves the file with it.
- Everybody else has the hair painted, short, with its hairline: brow, temple, sideburn, behind the ear, nape. Nothing on the ear, on the jaw or on the side of the neck. For women the sideburn ends level with the middle of the ear.
- `solo_pintado=True`: the old `hair` mesh goes and the painted hair is all there is (under hoods and hats, or shaven).
- Hair, beards and moustaches made on an **old** head are moved to the new skull by `move()` with `userData.rostro.cambio`: some points of the old head and how far each went. It is good to a millimetre or two, enough for a moustache and too little for curls that stand off the skull (Murillo, Irving).
- **The people of the street** (f0 ... f13, m0 ... m15) have short hair painted, and over it their haircut of before, put on the new skull beforehand by `tools/rostros/pelucas.py`: a mesh `hair` with `puesto` in its extras (js/rostro.js leaves it where it is), `_HDIR` (which way the hair runs) at each point and `brillo` (how bright its lightest strands are) in the material. Two levels, one picture of 1024 x 2048 (512 x 1024 on the phone). m6, m9, m10 and m14 have little hair left: only painted.
- `castaK` in js/piel.js (1 on these haircuts, `velloK` on painted hair and brows) takes the blue of sky and moon out of the light as `templa` does for skin, and `SECO` holds how much such hair shines (.22, curls .12). Hair whose `_HDIR` turns round between two neighbours leaves a bright seam: `along()` in pelucas.py gives all of it one sense.
- Their necks end where the old ones did, held inside every collar (`dressed()` in vuelca.py). A body bare to the shoulders has to bring the skin up to there: `escote()` in js/rostro.js adds that strip to b_f6. In rigs.json the fourth number of a body's `skin` says what of it takes the tone of the face: 0 hands, 1 arms too, 2 whatever is skin.

## Colour for hands and neck
`rigs.json`, `skin['h_<name>']`: linear colour of the skin, mean of both cheeks and the forehead, without light. js/people.js (`handed`) takes the hands to it.

## The neck
The lowest ring is the same 61 points on every head. With clothes cut for the old bodies it draws in under the collar (`tuck` in js/rostro.js). The people of the street are different: any head goes on any of the sixteen bodies, some with wide necklines. Their necks are laid on the skin that all the old heads had in common and kept under every collar (`dressed` in `vuelca.py`; `escote` in the extras tells js/rostro.js to leave them alone).

## In js/rostro.js besides
`PUPILA` how wide the pupils stand (1 in the sun, 1.35 by lamplight); `vCer`: how shut an eye is, so that between shut lids there is a dark line and no white.
