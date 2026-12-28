# The new heads: what the shader finds where (agreed by "caras", 28 December, first version)

One common mesh for everybody (ICT-FaceKit, MIT, statistics of real scans), so **every place below is the same on all heads**. Old heads stay as they are until each is replaced. A new head is told apart by `material.userData.rostro === 1` (glTF extras of the material).
Asked of js/piel.js: a kind `'rostro'` for `surface(m, 'rostro')` and a kind `'pestana'`. Until they exist js/rostro.js brings simple ones of its own.

## Mesh `head` (one draw, opaque)
Attributes: position, normal, uv, skinIndex, skinWeight, and **`_rasgo`** (vec4, 0..1, by vertex):
| | |
|---|---|
| r | thin: how much light comes through (rims of the ears 1, wings of the nose .5, lids .3) |
| g | curvature: `g * 0.5` per mm (a ball of radius 2 mm = 1; tip of the nose about .2). Of the broad shape, without wrinkles |
| b | lips: 1 on the red, 0 on the skin, soft at the border |
| a | wet rim: 1 on the edge of the lids and the inner line of the lips |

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

Pictures (WebP, PC 2048, phone 512 to 1024):
| | |
|---|---|
| map | colour of the skin alone, sRGB. **No light or shade in it.** Freckles, veins, redness, stubble, brows are in it |
| normalMap | folds, wrinkles, creases of the lips, larger pores, down to about .4 mm. The finest grain is the shader's (tiled, by uv) |
| roughnessMap | **r = AO** of the head by itself (nostrils, ears, lids, neck under the chin), **g = roughness**, **b = cavity** (1 open, 0 at the bottom of a wrinkle or pore: for the shine) |

`material.userData`: `iris: [r, g, b]` linear colour, `edad: 0..1`, `barba: [r, g, b, k]` colour of shaven hair and how thick.

## Mesh `pestana` (one draw, see-through, no shadow, computers only)
Three things told apart by u: lashes 0..1 (v = 0 root, 1 tip), wet line of the lid 1..2, shadow of the lids on the ball 2..3 (v = 0 at the upper lid, 1 at the lower). They follow the lids by the same morphs. Lashes: alpha from a small shared picture or drawn in the shader. Wet line: almost clear, roughness .05. Shadow: black, alpha about .35 falling from the upper lid.

## Levels
One set of points, several lists of triangles, as today (`geometry.userData.lods`): PC about 15,000 / 4,000 / 1,000 triangles, phone 3,000 / 700.

## Morphs
The fifteen of today with the same names: blinkL blinkR jaw aa ee oh uu pp smileL smileR frownL frownR browL browR browUp.
More on a computer (a head without them ignores them, `setMorph` skips unknown names): squintL squintR wideL wideR cheekL cheekR sneerL sneerR outerUpL outerUpR lookUp lookDown lookL lookR (the lids go with the ball) mouthL mouthR press puff.
