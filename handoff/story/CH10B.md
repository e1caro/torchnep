# ch10b · El patio de Monipodio · «¿Y usté a quién le abre?»

For whoever builds the chapter. Ink: `llavise/story/ch10b.ink` (compiled). Codex: `llavise/js/codex/ch10b.js`, which
**`js/codex.js` has to import**. `js/chapters/index.js` needs the entry between ch10 and ch10c. Brief: STATUS 6.4.

**Seam.** ch10 ends by a shelf that gives on the river. ch10b opens out of a manhole in an alley of Triana. It ends with a
boat, belonging to a cousin of Monipodio, that crosses to the railway (ch10c). No key: `keys` stays at 12.

**Flags.** Sets `examen` ("paga" | "favor" | "fuera", in `pregunta`) and `cabildo` ("todos" | "justos", in `votar`).
`cabildo` is "todos" when `examen` is not "paga" and both tolls (`tieso_toll`, `nino_toll`) were paid. It never fails. ch11
reads it (`llegada`, `porteros`). Reads, all optional: `fe_vida`, `albaran` (the slip given to the voice in the prison
window of ch10), `mercy_ortiz`.

**The idea in one line.** The great gates have a key, the small ones have somebody sitting. She does not ask the poor to
fight for her; she asks them to do tonight what they always do, and not move along when they are told to.

## Beats

| # | Beat | Knots, in order | What happens |
|---|---|---|---|
| 1 | `calle` | `llegada` | Alley, night, smell of bleach. One lit doorway with a wet step |
| 2 | `santo_sena` | `santo_sena` (choice, the third is the countersign and is always there) | A peephole with an eye in it. The tag `door:monipodio:open` opens the door |
| 3 | `patio` | `patio` | The floor is wet. A path of newspaper runs round the edge: **walking on the wet brick makes Monipodio shout** (a two-second bark, no failure). Everybody in the house walks on the paper, always |
| 4 | `examen1`–`examen3` | `examen_ini`, lock, `examen_1`, lock, `examen_2`, lock, `examen_fin`; `examen_mal` on a failed pin | Three `g.lockpick` of three kinds (padlock, `bronce`, by ear). `examen_1` and `examen_2` are asides over play. No clock on the screen: the joke is that hers also shut |
| 5 | `pregunta` | `pregunta` (choice of 3, all pass) | Nobody moves. After the third answer the drip goes on and Monipodio does not go to wipe it |
| 6 | `memoria` | `memoria` | The book on the three-legged bench. Monipodio looks at it upside down: it must be visible |
| 7 | `rincon_c` | `cervantes` | The corner. May be before or after beat 6: they do not depend on each other |
| 8 | `ortiz_cobra` | `ortiz_cobra` (aside), then a timed action, then `ortiz_dentro` | She has about 12 s to sit on the bench and hold E (blanket over the head, hand out). If she is late, Pipota sits her down: no failure. The candil must be covered |
| 9 | `redada` | `redada`, `tejados` (aside, repeat), `tejados_visto`, `pozo` | Benítez comes in, on the paper. Up the stair, over three roofs, down into the well. Lanterns in the street below look up. Third tile from the left on the second roof makes a noise (`tejados` says so) |
| 10 | `cabildo` | `votar` (one knot, runs on into the count) | Round dry chamber at the bottom of the well. Folding chairs. Each bean is one `pin_tick` |
| 11 | `postigo_m` | `postigo_m`, `via` (aside in the boat) | Back through the patio by the edge, out to the water |

Codex tags already in the ink: `casa_porteros`, `monipodio`, `cervantes`. Tiles to place: `tile_troya` (street corner, by
the door) and `tile_tagarete` (inside the well).

## Actors (speaker label → actor id)

| Id | Label | Look | Cannot help |
|---|---|---|---|
| `tagarete` | Tagarete | a boy sentinel, wet to the knees, blue-green light on him; the eye in the peephole first | waiting to be greeted |
| `monipodio` | Monipodio | very tall, joined brows, open shirt with a forest of chest hair, cloak, shoes like two boats, esparto mop | mopping |
| `rinconete` | Rinconete | about 16, ragged Castilian, account book, pack of cards at the belt | correcting him |
| `cortadillo` | Cortadillo | about 15, same, scissors | stealing and giving it back |
| `pipota` | Pipota | about 80, black, a basket, a taper always lit | asking for coins for a candle |
| `chiquiznaque` | Chiquiznaque | big hat, bigger moustache, a sword as long as he is | expecting the worst |
| `maniferro` | Maniferro | the other bravo, an iron right hand | shaking hands |
| `cervantes` | Cervantes | worn black doublet, soft ruff, papers on his knees, left hand quite still | writing down what is said |
| `ortiz`, `benitez` | as always | | |
| `tieso` | Tieso | only in beat 10, in the chair | |

In the well: every beggar kit there is, twenty or so, plus El Niño, La Remedios and La Seño, who do not speak here.
The outline proposed the ids `centinela`, `rincon` and `cortado`; the labels in the ink give the ids of this table.

## Places and points the ink names

`camBanco` + `banco` (the bench, seen from the door), `camCabildo` + `cantaro` (the broken jar in the middle of the
chamber), door `monipodio`. Also useful: `puerta_m`, `mirilla`, `orilla` (the paper path), `mesaExamen`, `estampa`,
`rincon_c`, `escaleraM`, `tejado1`–`tejado3`, `pozo`, `postigo_m`, `barca`.

Things from the text of the *novela*: scrubbed brick floor, three-legged bench, jar with a broken lip on another jar, rush
mat, pot of basil, print of Our Lady with a small basket for alms and a white basin. Added: the newspapers, the mop.

## Light, sound, music

- Light: one oil lamp and the taper of Pipota; the wet floor must reflect both. It is the only shining floor in the game.
  In the well, one candle in the mouth of the broken jar, from below.
- Sound: a drip, always; `steel` for the iron hand; `pin_tick` for the beans; Benítez slipping.
- Music: `mendigos` for the patio, `sigilo` for beats 8 and 9, silence from «¿Usté a quién le abre?» until the approval,
  `hilo` for the vote.
- Objectives: «Di el santo y seña», «Entra por la orilla», «Abre tres. Y ciérralas», «Contesta», «Mira el libro»,
  «Siéntate en el banco», «Por los tejados», «Baja al pozo».

## Facts

From the text of *Rinconete y Cortadillo* (1613): the clean brick floor «que parecía verter carmín de lo más fino», the
bench, the jar, the basil, the print, Monipodio's looks, that he cannot read, his three wrong words (naufragio, estupendo,
adversario) and «popa y soledad», the sentinel called Tagarete, Pipota, Chiquiznaque, Maniferro, the book of commissions,
the understanding with the constable. These are quoted from memory: the searches found where the text is, not the lines.
Checked by search earlier: the tile at calle Troya and calle Betis. General knowledge: Cervantes's five years in Algiers and
his imprisonment in Seville in 1597. Invented: that Monipodio mops, that the grinders were novices here, the vote.
