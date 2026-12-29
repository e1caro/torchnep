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

**One body per sex** serves everybody: garments are made in the unscaled space of the skeleton at rest and the game scales the person. The files are in `jobs\sastre\cuerpos` (`m` = Ortiz, `f` = Espe; only the head and shoes are theirs). Arms at rest hang about 45 degrees out, feet 24 cm apart. Drape there, but cut the width for arms down. For another build give, instead of `m` or `f`, a name (`jobs\sastre\cuerpos\c_<name>.npz`) or the path of a body file.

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
| `niveles` | spacing of the three levels, across and along: `[(.018, .042), (.038, .085), (.075, .17)]`. A level may be given per piece: `{'*': (.012, .012), 'banda': (.024, .0066)}` |
| `rigor` | how much stiffer the cloth is in the first, coarse fall (25): folds form wide before they break up. 1 = off |
| `propio0=True, tope0=.009, cae=200` | contact with itself from the first moment and a slower fall. For deep pleats and wide skirts; without it folds go through each other |
| `sobre` | gap over the garment below, metres (.0025) |
| `extras(G, F, i, M, X)`, `adornos(G, F, i)` | small meshes laid on the finished cloth at level i, see below. Either name works |
| `encima` | `f(piece, places)`: how far a piece that lies on another of the same garment (pocket, lapel) is lifted, metres; the lighter levels lift it 1.8 and 3.5 times as much |
| `alza` | lift of the three levels for each garment worn below: `(.0015, .0045, .014)` |
| `vuelca` | `[(piece, [its sewn edges in order])]`: a wide collar or lapel that starts standing and is turned down over its seam during the drape. For a small collar use `solapa` instead |
| `clava` | True: what is held goes to its place at once, not little by little |
| `clase`, `orden`, `telas`, `suelto`, `pesos` | for the game, see `ROPA.md`. `suelto(B, C)`: 0 where it is held to 1 where it swings. `pesos_falda(y1, y0)` for skirts: body weights above y1, skirt weights below y0. Without `pesos` the garment follows the body |

In `sujeto`, `C.puesto['ortiz_sotana']` is the drape of a garment worn below (by name) and `C.debajo` all their points together.

**What is laid on top**, from `hace.py`, returned in a list by `extras`; `zona` is the place in `telas`:

- `botones(F, piece, places, r=, alto=, zona=, lados=)`: domed buttons at places of the pattern.
- `solapa(F, G, M, ['front_l.neck', 'back_l.neck', ...], ancho, niv=i)`: a small turned-down collar that follows the finished cloth. A narrow collar that is draped springs up again on one side or the other, whatever holds it.
- `asoma(...)`: a strip of what is worn below, showing at a cuff or a collar. `fleco(F, G, 'piece.edge', threads)`: fringe.
- Your own: a dictionary with `X, N, V, T, p, zona` (V: the place of the pattern that carries each point; p: its piece). It is pushed 3 mm outside the body and what is worn below; `fuera=False` turns that off.

## What is held must be as long as the cloth

The neck of a cape is held on a ring, its shoulder on a line. If the ring is longer than the pattern's edge the cloth is pulled there and creases run from it, and if the line zigzags the edge crumples. Both look like a fault of the cloth and are not. Compare the two lengths edge by edge: within 3 % is good. `cuello_de` and `hombros` in `ortiz.py` give a ring round the collar of the garment below and an even line over the shoulder. Look also at where the held points are: a nape held at a point inside the throat passed all the numbers.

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
| `seda` | ribbons, linings | .11 | 4 / 6 |
| `raso` | silk satin, double: sashes | .26 | 50 / 70 |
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

| the garment below comes through when an arm moves | the two follow the arm by different amounts | the same weights where they overlap (`pesos_capa` serves short and long capes) |
| one side of a sleeve is torn off | a function made in a loop took the last value of the loop | bind it: `lambda P, fin=fin: ...` |

## What Espe's work clothes taught (`prendas/espe.py`)

- **A sharp fold needs a seam line.** The light meshes only keep the edge of a fold if they have points all along it; if not, it shows saw teeth. Cut the piece at the fold, sew it again and put that edge in `sin_costura`, so that no stitches are drawn. Her hood is cut twice: where it rolls over at the neck, and at the bottom of the bag.
- **What lies on another garment must begin above it**, by the height at which the cloth below really stands, not by its height over the body. If it dips in, it comes out again in teeth.
- **Held points take their place from the pattern**, `G.p[piece].pone(M['V'][points])`, never from `X`: that comes from the coarser step, and each step slips a few millimetres. Her sock had slid down a centimetre.
- **Bands sewn on top**: on a light mesh the cloth below comes through them. `remata_` lets the points of that cloth down 1, 6 and 8 mm by level, only where the band covers them.
- **Wear**: `G.meta['gasto'](piece, points)` gives a factor for the shade: 1 for clean cloth, .8 on a seam, .64 at the darkest of her cuffs, uneven along them so that it does not look like a painted line.
- **A garment that goes from below the knee to the neck** (socks, trousers and top in one file) must not be of class `fija`: `js/ropa.js` takes it for a whole dress with stockings and clears the old body from its lowest edge up, boots included. Hers is `cuerpo`.
- **`Calf` in `tapa` of `lista.json`** clears everything above 13.5 cm: not for whoever wears tall boots.
- **Look at each garment standing, running, sitting, kneeling and with the phone files** (`&tex=512`). The torn boot and the bits missing in the bands only showed there.

## The ZOZO solver: closed for now

We tried the contact solver of ZOZO (`zozo.py` writes its input) on two capes. Ortiz's took 112-187 s and the Inquisitor's 92-117 s, with at most 592 MB of the card. The cloth never went through itself, but the capes flared while standing and had torn edges, so both stay with `cose.py`. Try it again for a garment with many layers in contact that `cose.py` cannot keep apart.
