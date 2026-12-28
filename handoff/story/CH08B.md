# ch08b · La Caridad · «El peor hombre del mundo»

For whoever builds the chapter. The ink is `llavise/story/ch08b.ink` (182 lines, compiled), the codex is
`llavise/js/codex/ch08b.js`. **`js/codex.js` has to import that file** and `js/chapters/index.js` needs the entry
(`{ id: 'ch08b', title: 'La Caridad', … }` between ch08 and ch09; ch08's `next` becomes `ch08b`).
The brief for places and figures is STATUS 6.3; this sheet only says what the written scenes need.

**Seam.** ch08 ends in the river («Río abajo», fade to black). ch08b opens on black, a bell, and a ceiling that moves.
It ends in a dry culvert; ch09 opens in the cathedral fountain and quotes «Por la cañería llegan ustedes antes»
(it reads `fe_vida`, so nothing to do there). No key is given: `keys` stays at 9.

**Flag.** `fe_vida` = true, set in knot `fe`. Read by ch09 (`llegada`), ch12 (`razones`) and ch12b (`manolo`).
Read here, all optional: `registro`, `mercy_ortiz`.

**The idea in one line.** The Office keeps the book of those who are to be taken for dead; the Caridad keeps the book of
those who arrived. Espe is in the first and not in the second. The Office is in neither: it was given its bowl of soup in
1834 and said it was only passing through.

## Beats

| # | Beat | Knots, in order | What happens |
|---|---|---|---|
| 1 | `andas` | `andas` | Cinematic. Espe on her back on a bier. First shot straight up (ceiling, four candles at the edges), then `camCortejo` on Madeja, first of the mourners, dripping, with a candle taller than she is |
| 2 | `bajarse` | `bajarse` (aside), `bajarse_visto` (each time she is seen), `bajarse_fin` | Stealth among people who mean well. The procession walks a loop of the outer patio. Every 9 s or so Bernardo rings (`bell_small`) and all of them stop, shut their eyes and pray for about 4 s: she moves then. Seen = no alarm and no caught screen: fade, she is back on the bier with the blanket on, `bajarse_visto` plays. Goal: the door of the ward. `bajarse_fin` shows the procession turning the corner with an empty bier |
| 3 | `sopa` | `sopa` (choice of 3, all go on) | The ward. Beds on both sides, people in nightshirts with bowls. Madeja drinks two |
| 4 | `losa` | `manara1`, `manara2` | Mañara sweeping his own slab at the church door. Espe has to step on the slab to go in (a footfall on it: `stone_move`, very soft). In `manara2`: three knocks at the street door, Ortiz outside. Benítez goes into the church «a rezar» |
| 5 | `ictu` | `ictu`, `ictu_ronda` (aside, every 15 s or so), `ictu_visto` (caught line) | Timed cover, see Light. Two familiares search the pews with folded hands while reciting. From the door to the opposite end |
| 6 | `pintores` | `pintores` | Murillo and Valdés Leal before «Finis gloriae mundi», backs to us, heads tilted alike |
| 7 | `balanza` | `balanza_mas`, `balanza_menos` (asides), `balanza_bien` | Puzzle, see below |
| 8 | `arca3` | `arca`, then lock, `arca_1`, lock, `arca_2`, lock, `arca_3` | Three `g.lockpick` in a row, three kinds (`hierro`, `bronce`, by ear/`notes: true`), 3, 4 and 4 pins. `arca_1` and `arca_2` are asides. Ortiz's second knock is in `arca_1` |
| 9 | `libro_c` | `libro` | The book. Close shots of the page; hold on the empty gap in the S before «Por eso quiere la puerta» |
| 10 | `fe` | `fe` (choice of 2) | Mañara writes. The witness draws: a small angel (Murillo) or a small skull with a ribbon (Valdés). A paper prop with either drawing would be good; not needed |
| 11 | `rosales` | `ortiz_llama`, `rosales`, `caneria` (aside in the culvert) | Third knock. Ortiz sits down to soup. Rose garden, slab lifted with the broom handle, down |

Codex tags already in the ink: `caridad`, `manara`, `ictu`, `pintores`, `fe_vida`. Tiles to place in the level:
`tile_ataud` (in the first patio, over the well: the real street sign of calle del Ataúd is kept there) and
`tile_rosales` (rose garden).

## Actors (speaker label → actor id)

| Id | Label | Look | Cannot help |
|---|---|---|---|
| `facundo` | Facundo | Brother: long black cloak, soup ladle at the belt, round and soft | tucking in blankets, any blanket |
| `bernardo` | Bernardo | Brother: same cloak, handbell, thin, very upright | ringing |
| `purificacion` | Purificación | about 80, long flannel nightdress, handbag | asking what the food has in it |
| `acomodador` | Acomodador | summer-cinema usher of the 1960s: short jacket, small torch (lit) | showing people to their seat |
| `eusebio` | Eusebio | about 75, his good jacket over pyjamas, a folded number from a queue | saying «estoy aquí» |
| `manara` | Mañara | very thin, black, red cross of Calatrava on the breast, broom | sweeping the slab; offended if you walk round it |
| `murillo` | Murillo | round, smock covered in paint over a doublet, brush behind the ear | giving everything a little cloud |
| `valdesleal` | Valdés Leal | black, a rag held to his nose, the good brushes in the rag | looking at the worm |
| `ortiz`, `benitez` | as always | seeds 11 and 4, rank `alguacil` for Ortiz | |
| `f1` | Familiar | one more familiar in the church | |

Four or five more silent people in the beds (`folk`, nightshirts if the wardrobe has them; otherwise shawls and
blankets). Two more Brothers under the bier, silent.

## Places and points the ink names

`andas`, `camCortejo`, `cortejo` (where the procession turns the corner), `losa`, `camIglesia` + `puertaIglesia` (the
church door seen from the slab), `camIctu` + `ictu` (the painting over the door), `camRosal` + `rosal`. Also useful:
`sala`, `coro`, `finis`, `balanza`, `arca`, `mesaFe`, `losaCano`, `canoFin`.

Plan: street door → double patio with a well and the Ataúd sign → ward on one side, church on the other → sacristy
behind the altar → rose garden → culvert. The church is one nave, high, gilded altarpiece with the Burial of Christ.
Murillo's four stolen canvases are four empty frames.

## Things

Bier with blanket · four candles that travel with it · bowls, a soup pot always steaming, one bowl alone on a shelf with
a cloth over it (the Office's, since 1834: the player will look for it after beat 9, so it should be there from beat 3) ·
the slab, letters worn · «In ictu oculi» with a flame that really lights the church · «Finis gloriae mundi» with a
**working pair of scales** standing in front of it · three-lock iron chest · the Libro de Entradas on a lectern ·
broom · rose bushes, all open.

**The scales.** Two pans, NI MÁS and NI MENOS, one already loaded with a stone hand. Weights to carry from the pews:
loaf (2), missal (3), slipper (1), plaster skull (4), bishop's mitre (4), candlestick (5). The balance is 6: the line in
`balanza_bien` names **loaf, missal and slipper**, so that must be the only solution: do not let skull + loaf (6) or
candlestick + slipper (6) count, or change the weights (loaf 2, missal 4, slipper 1 = 7, skull 6, mitre 8, candlestick 9
has a single answer). Too heavy: `balanza_mas`. Too light: `balanza_menos`.

## Light, sound, music

- Light: the only warm chapter between the castle and the tower. Candle colour everywhere except the lanterns of the
  two familiares. In the church **every candle follows the painted one**: lit 5 s, out 4 s, with a soft `candil_off`
  each time. In the dark, familiares see nothing beyond their own lantern cone (short, 4 m). While it is lit, Espe is
  safe if she kneels at a pew (pose `kneel`): «el que reza no llama la atención».
- Sound: `bell_small` (procession), slow footsteps, spoons, river far away. Knocks are `crate`.
- Music: `mendigos` for the bier and the ward, `sigilo` in the church (very low), `hilo` from «De visita» to the end of
  `libro`, `st_reveal` on the empty S, `agosto` or `castillo` never here.
- Objectives, in the lighter voice: «Bájate sin que se enteren», «Entra en la sala», «Pisa la lápida», «Cruza la iglesia
  cuando se apaguen las velas», «Pon la balanza derecha», «Abre el arca», «Mira el libro», «Sal por los rosales».
- Caught (church only): familiar: «Detenía rezando. Agravante: con los ojos abiertos.»

## Facts

Checked by search: the brotherhood and Mañara's hospital; the slab with «el peor hombre»; both paintings by Valdés Leal,
c. 1670–72; Soult's four Murillos in 1810; the legend of the burial in the calle del Ataúd, that the alley opened on
calle Vida, and that its sign is in a patio of the Caridad. From general knowledge, not confirmed by the searches: the
words NI MÁS / NI MENOS on the scales, the rose bushes, where the four Murillos hang today, Murillo's remark (the codex
says «se cuenta»). Invented: the two books, the soup, the arca's three keyholders, every patient.
