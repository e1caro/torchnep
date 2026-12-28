# Districts on the real plan: Arenal (chapter 11) and Baños (chapter 5)

The player's words: "quiero que partas de un plano real de sevilla, aunque me gusta la ambientación." Real geometry underneath,
the same mood on top. Coordinator's brief: keep every name the chapter uses, keep hand-built set pieces, change coordinates in the
chapter script only by exact edits, prove it with the test player. For the Baños: "its water halls are set pieces to keep and only
their arrangement follows the real streets".

(The outcome for each district is in "State of the tree" at the end.)

## Arenal: what was chosen and why
Plan file `llavise/assets/map/arenal.json`, laid with `framed(w, -67, 31, -88.5)` (`PLAN` in the file). That turn puts the real river
edge on x at z = 0 to within 0.1 m; water is -z, upstream +x, sea -x, city +z.

| Story place | Real spot | Level (x, z) |
|---|---|---|
| Quay and cargo yard | Paseo Alcalde Marqués del Contadero, 25 m deep, opening to 57 m west of the block | z 0..25 |
| Torre del Oro | its real place, turned as it stands, 37 m from today's water; the part is 3/4 size | (-71.2, 37.1) |
| The chain | from the tower over the quay to a pier at the edge (-47.6, -0.45), then over the water to the capstan as before | |
| Atarazanas nave + storeroom | the long block between the quay and Paseo de Colón, just upstream of the tower; the nave fits its real front (z 24..27.6) and back (z 44..48) | x -26..18 |
| Way in, Paqui | foot of Calle Postigo del Carbón, through the wall of Paseo de Colón | (-34, 56) |
| Maese Pérez's pipes | in the wall of Paseo de Colón, facing the tower | (-59, 56) |
| New alley behind the nave | pavement of Paseo de Colón; joins the Postigo square by a 2.3 m passage at x 19.8 | z 46..57 |

NOT real, on purpose: the Postigo del Aceite square (brought about 300 m downstream), the mole, jetty and capstan house, and the far bank
(46 m away; the real river is about twice that). The level stops at x -101 (dark wall).
Everything of the nave moved +5.6 in z (`NZ`), so the chapter's nave coordinates did too; way in = old coordinates +6, +15.5; pipes are
in frame `O` and the chapter reads their place from `H.pipes[i].at`. River, mole, yard and square kept their coordinates.

## Baños: what was chosen and why
Plan file `banos.json`; level z = map z - 2.9. OpenStreetMap/Overture places "Baños de la Reina Mora" at map (-0.7, 53.5), which is
level (-0.7, 50.6): the old street door of the chapter was at (0, 49.65). So the halls stay where they were and are signed with the
street they lie under:

| Story place | Real spot |
|---|---|
| New start: a real street, z 50..85, paved at y 2.52 | Calle Baños at the corner of Calle Jesús de la Vera-Cruz and Calle Teodosio, with the round end of Calle Juan Carrero Rodríguez |
| Door and front | the Baños de la Reina Mora |
| Sala primera, rotonda | Calle Baños between Miguel Cid (z 26) and San Vicente (z -30) |
| Galería de los cántaros | Calle García Ramos (real street is about 6 degrees and 2 m off; not corrected) |
| Covachas | the crossing of Baños and San Vicente |
| Sala larga | Calle San Vicente, east |
| Giganta's stair | comes up at Calle Miguel Cid |
| Aljibe, levante, last hall | under the blocks between: no real street there |

The street is laid by `street()` with `raised()` (buildReal has no height option) and `clip()` (buildReal always paves the whole
`map.floor`, which here would cut through the halls at y 2.52). The story still calls them Baños de Doña María (Alcázar); the sign outside says
Reina Mora. No codex entry was added for the Reina Mora. The chapter gains one short walk and one new line, 'Baja a los Baños'.
