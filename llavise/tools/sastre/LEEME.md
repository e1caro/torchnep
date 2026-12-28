# The tailor's shop: from a sewing pattern to a garment of the game

A garment is a pattern file plus three commands. The pattern is cut in flat pieces with real sizes, sewn, and let fall on the body by a cloth solver on the graphics card. The light mesh the game loads is cut from the same pattern, and the folds of the fine cloth go into its normal picture. What the file must hold is in `handoff/personajes/ROPA.md`; the fabrics are in `assets/ropa/telas/LEEME.md`.

| file | what it does |
|---|---|
| `prendas/<file>.py` | patterns: one function per garment. Copy from `ejemplo.py` (skirt), `ortiz.py` (cassock with sleeves and collar, capes, sash) |
| `patron.py` | pieces, seams, where they wait round the body, how they are cut into triangles |
| `cose.py` | the cloth solver and the table of cloths `TELAS` |
| `drapea.py` | sews and drapes: 22, 11, then 7 mm between points |
| `hace.py` | light meshes at three levels, picture of normals and shade, weights, vertex colours |
| `mira.py`, `foto.sh` | the numbers of a drape, and its clay picture |

Only the shop's owner (sastre) changes the files in this folder; patterns go in `prendas/`, one file per tailor or per person.

## Commands

In WSL, from this folder (`/mnt/c/Users/javic/github/<copy>/llavise/tools/sastre`):

```
bash taller.sh instala                     # once per PC (already done on both): Python 3.12, Warp 1.20.1, NumPy, SciPy, Pillow in ~/llavise-taller/tela/.venv
bash taller.sh drapea f ejemplo.falda      # f: a woman's body, m: a man's. Last number: mm between points; 7 is final, 11 is enough while the pattern is not right
bash taller.sh mira ejemplo_falda          # numbers
bash taller.sh hace f ejemplo.falda        # light mesh and pictures
```

In Git Bash, the picture (Blender, no window; `f,s,b,d,q,r,t`: front, left, back, right, three quarters; then the heights it shows):

```
bash foto.sh ejemplo f,s,b,q 0,1.75 f ejemplo_falda
```

Then the file of the game, in Git Bash from `C:\Users\javic\Apps\llavise-tools` (its `node_modules`), and how three.js shows it:

```
R=C:/Users/javic/github/<copy>/llavise; node $R/tools/sastre/mete.mjs jobs/<name of the copy>/sale $R/assets/ropa ejemplo_falda
BASE=http://127.0.0.1:<your port> node ropa_foto.mjs out/<name>/falda.png "p=ejemplo_falda&cuerpo=f"      # &nivel=1  &malla  &que=suelto  &dobla=L_Thigh:-32,L_Calf:20
```

Drapes go to `C:\Users\javic\Apps\llavise-tools\jobs\<name of the copy>\sale` (`SALE=` for another place). Several garments in one picture: list them all.

**One body per sex** serves everybody: garments are made in the unscaled space of the skeleton at rest and the game scales the person. The files are in `jobs\sastre\cuerpos` (`m` = Ortiz, `f` = Espe; only the head and shoes are theirs). Arms at rest hang about 45 degrees out, feet 24 cm apart. Drape there, but cut the width for arms down.

On the desktop: copy `tools\sastre` there with `pc_copy`, run with `pc_run` (shell `wsl`), and bring `sale` back. `drapea` and `hace` wait for their turn, so only one of them uses each card at a time.

## Times and memory

| | desktop (5060 Ti) | laptop (4060) |
|---|---|---|
| cassock, 66,900 points at 7 mm | 40 s | 54 s |
| skirt of the example, about 26,000 points | - | 23 s |
| `hace`, picture of 2048 | 50 s | 55 s |
| card memory while the cassock drapes (the whole card, over what was in use before) | 1.6 GB | 2.7 GB |

Limits: 3 minutes per drape, and 6 GB of the desktop's card for all tailors together. A drape that needs more has too many points: use 9 mm.

## How a pattern is written

`G = Prenda('person_garment')`, then pieces, seams and `G.meta`. Metres. In a piece **x runs across the cloth and grows towards the person's left, y runs along the thread and is the height on the body** (a sleeve: y = 0 at the armhole's lower end, negative down the arm).

- **Piece**: `G.pieza(name, edges, place, cloth)`. Edges are named and go round in order, each starting where the last one ended: two points make a straight line, three or more a smooth curve. `espejo(edges)` gives the other side.
- **Place** (where it waits before it is sewn). Trunk and skirts: `Ronda`, given the pieces in order from the front centre to the person's left and round; it lays each on a ring as long as all of them together. Limbs: `tubo(axis points, radius, side that x = 0 looks to, ancho=width at each height)`. Anything else: your own function from (n, 2) to (n, 3).
- **The start must be as long as the cloth.** Pieces that wait squeezed or stretched crumple, and no amount of time undoes it. `Ronda` and `tubo` with `ancho` take care of that.
- **Seam**: `G.cose('piece.edge', 'piece.edge')`. Both sides get the same number of points and are welded, so a longer edge sewn to a shorter one comes out gathered. Check lengths with `largo(piece.borde(edge))`: more than 3 or 4 % of difference shows, so it must be on purpose.
- **Set-in sleeve**: `copa(front armhole, back armhole, width, facil=1.03)` finds the cap that fits.
- **Edges that stay open** (hem, cuff, front of a cape): list them in `dobladillo`; they are turned in 1 cm and get a stitched line.

`G.meta`, only what is needed:

| key | meaning |
|---|---|
| `capas` | garments already draped that it is worn over, from the inside out: `['ortiz_sotana']`. Drape them first |
| `sujeto` | what holds it: functions `f(G, M, X, C)` that give points, places and strength (waist, nape, shoulders). A garment that hangs from its own shoulders needs none |
| `goma` | elastic: for each triangle, how much shorter the cloth wants to be, across and along: `f(G, M)` |
| `muelles` | stitches that hold two points at a distance (flat folds of a sash) |
| `quita` | limbs it must not catch on, such as `('Forearm', 'Hand', 'Finger')` for a cape that falls behind the arms |
| `bultos` | extra things it rests on: functions of the body that give points and triangles (knot of a sash, `axila` in `ortiz.py`: what a cape rests on between arm and chest) |
| `dens` | where the light mesh needs more triangles: `lambda piece: lambda P: factor` (.55 = half the spacing). Shoulders, elbows, collars |
| `niveles` | spacing of the three levels, across and along: `[(.018, .042), (.038, .085), (.075, .17)]` |
| `rigor` | how much stiffer the cloth is in the first, coarse fall (25): folds form wide before they break up. 1 = off |
| `propio0=True, tope0=.009, cae=200` | contact with itself from the first moment and a slower fall. For deep pleats and wide skirts; without it folds go through each other |
| `sobre` | gap over the garment below, metres (.0025) |
| `clase`, `orden`, `telas`, `suelto`, `pesos` | for the game, see `ROPA.md`. `suelto(B, C)`: 0 where it is held to 1 where it swings. `pesos_falda(y1, y0)` for skirts: body weights above y1, skirt weights below y0. Without `pesos` the garment follows the body |

## Cut that falls well

- **Folds need cloth and a place that holds it.** A smooth cone means too little cloth. Gathers: 1.5 times the waist for wool, 2 for linen or silk. Pleats: widen the seam from where the pleat opens (`ortiz.py`, back of the cassock).
- **Share the flare among many seams.** With two panels it all goes to the sides, as two wings. Six gores or more for a round skirt.
- Close to the body, leave 4 to 8 cm of ease at the chest and 2 to 4 at the waist.
- Capes: fit them over the shoulder blades and flare from there; a plain ring of cloth sits like a tent.

## Cloths (`TELAS` in `cose.py`)

Weight kg/m2; bending in millionths of N m, across and along the thread: the lower, the smaller and more numerous the folds.

| name | for | weight | bending |
|---|---|---|---|
| `pano` | cassock, long cape, heavy coat | .42 | 45 / 60 |
| `muceta` | wool lined with silk | .46 | 60 / 80 |
| `lana` | fine wool: skirts, frock coats | .27 | 18 / 24 |
| `lino` | linen: habits, aprons, headcloths | .18 | 30 / 40 |
| `camisa` | shirts | .13 | 16 / 22 |
| `seda` | sashes, ribbons, linings | .11 | 4 / 6 |
| `terciopelo` | velvet | .36 | 40 / 50 |
| `vaquero` | denim | .40 | 60 / 110 |
| `sarga` | cotton twill: work trousers | .29 | 30 / 50 |
| `lona` | coated canvas: work jackets | .30 | 200 / 240 |
| `punto` | jersey, stretches | .17 | 7 / 9 |
| `canale` | rib of cuffs, waistbands, socks, stretches a lot | .34 | 40 / 90 |
| `cuello` | collars with interlining | .55 | 1600 / 1600 |
| `cuero` | leather | .75 | 600 / 600 |

A piece may also be given its own values as a dictionary with the same keys. These are values that look right against measured cloth of each kind, not measurements of one cloth.

## How to know that a drape failed

`mira` says it in words. Then **always look at the picture**: the numbers do not see an ugly fold.

| what you see | why | what to do |
|---|---|---|
| fullest 4 cm cell over 12 times the middle one, a ball of cloth | it is caught on something, often a hand or an armpit | `quita`, or a `bulto` that fills the gap |
| length kept: middle value not between .97 and 1.03 | the start was not as long as the cloth, or it is too tight | widths of the pattern, `ancho` of the tube |
| 99 % over 1.15 | too narrow there, or caught | widen that piece |
| dents and pockets in a skirt, layers that cross | folds went through each other at the coarse step | `propio0=True, tope0=.009, cae=200` |
| mean speed at the end over 1 cm/s | it had not settled | `cae` higher |
| wrinkles from the armpit to the neck | armhole too low, or front and back caps not balanced | raise the armhole; use `copa` |
| the leg comes through when the thigh bends (`&dobla=`) | skirt weights start too low | `pesos_falda` with both heights further up |
| body showing in small spots where it is tight | up to 1 mm of body between points at 7 mm | nothing: `hace.py` lifts it 3 mm |

Sleeves with the arm bent, trousers, hoods and buttoned openings have not been made yet with this shop. The first to need something the tools lack: say so, and it goes in here.
