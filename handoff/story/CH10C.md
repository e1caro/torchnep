# ch10c · Plaza de Armas · «Vuelva usté cuando quiera»

For whoever builds the chapter. Ink: `llavise/story/ch10c.ink` (compiled). Codex: `llavise/js/codex/ch10c.js`, which
**`js/codex.js` has to import**. `js/chapters/index.js` needs the entry between ch10b and ch11. Brief: STATUS 6.5.

**Seam.** From the boat of ch10b to the platforms; out along the rails to the quay (ch11 opens with sand in her socks and
reads `tren`: «Con Dios, andén. Y a tu hora.»). No key: `keys` stays at 12.

**Flag.** `tren`, set in `correo`:
- `"carta"`: the crocodile's letter to the Sultan (one word: «No»). Read by ch12 `v_lagarto`.
- `"aviso"`: word to Madeja's mother, «Ya avisé. Puerta Real». Read by ch12 `oficio`: she is there at dawn.
- `"carmen"`: **new value, not in the bible.** Carmen takes the ticket. The outline had an empty third choice, which left the
  player with nothing. ch11 reads it in `bote_suelto` («los segundos que salen de Sevilla»), and elsewhere takes it as "the
  chapter was played".
Reads, all optional: `mercy_ortiz`, `wish`, `lucero_offer`.

**The idea in one line.** Everything is cancelled until tomorrow and only the Office's train has an hour. One ticket goes
out; what she puts on it is hers to say.

## Beats

| # | Beat | Knots, in order | What happens |
|---|---|---|---|
| 1 | `anden0` | `llegada` | The great iron nave. People sitting on their cases, as they have been for ever |
| 2 | `tablon` | `tablon` | Split-flap board. All still; then only the last row turns |
| 3 | `ventanillas` | `ventanilla1`, `ventanilla2`, `ventanilla3` | Three windows in a row. **It is one clerk**: when his shutter falls he must be seen, or heard, running behind the wall to the next. `larra` waits at the third |
| 4 | `cerrado` | `cerrado`, lock, `cerrado_abre` | A fourth, shut. `g.lockpick` (old shutter, 4 pins). Then she is inside and the camera is on her side of the counter for the first time. `give:billete` |
| 5 | `cantina` | `becquer1`, `golondrinas`, `figaro1`, `jorgito`, `carmen1` | Free order. **Only `becquer1` then `golondrinas`, and `carmen1`, are needed** before `correo` makes full sense; Fígaro and Borrow can be passed by. Borrow is on the platform, not in the cantina |
| 6 | `vapor` | `vapor` (aside), `vapor_visto` | See Light |
| 7 | `enclavamiento` | `enclavamiento`, puzzle, `encl_mal`, `encl_bien` | The signal box, above the platforms, all glass. See below |
| 8 | `correo` | `correo` (choice of 3), `sale` | The mail leaves, for the first time |
| 9 | `archivo` | `archivo`, `ortiz_anden` | Far platform. The black engine. Ortiz on the crate B |
| 10 | `medianoche` | `medianoche`, `via` (aside on the rails) | Loudspeaker; Bécquer walks out by ear; the rails end in sand |

Codex tags already in the ink: `estacion`, `larra`, `becquer`, `figaro`, `borrow`, `carmen`. Tiles to place:
`tile_anden` (platform edge) and `tile_golondrina` (cantina wall, behind Bécquer, where he cannot see it).

**The lever frame.** Twelve levers, five that matter. A lever moves only if the ones it depends on are already set. Suggested:
4 → 7 → 2 → 9 → 11 (11 is the starting signal). Each right one lights a lamp on the track diagram and turns a real point
outside the glass, so that the answer can be read by looking at the tracks. `encl_mal` names lever four as the first. It
could reuse the lever lock of `js/lock.js` if its owner agrees; otherwise twelve things with E.

## Actors (speaker label → actor id)

| Id | Label | Look | Cannot help |
|---|---|---|---|
| `taquillero` | Taquillero | visor, sleeve guards, a stamp in each hand, out of breath | stamping |
| `larra` | Larra | dandy of 1833: tail coat, yellow gloves, small beard, very upright | queueing |
| `becquer` | Bécquer | the portrait: cloak, moustache and goatee, soft hair; carpet bag between his feet | covering his ears |
| `viajante` | Viajante | commercial traveller, brown suit, glass in hand | reciting |
| `figaro` | Fígaro | striped waistcoat, sash, razor and towel; everything on him a little too bright, like a costume | singing his name |
| `borrow` | Borrow | nearly two metres, white hair, black coat, satchel of books | offering his wrists |
| `carmen` | Carmen | no flower, no fan; dark dress, a shawl, a straight look | asking |
| `merimee` | Mérimée | grey frock coat, well combed | explaining |
| `jefe` | Jefe | red cap, flag, a cloth in the back pocket | calling «¡Viajeros al tren!» |
| `ortiz` | Ortiz | on a crate, one shoe off | |
| `f1`… | Familiar | lanterns on the platforms and loading crates | |
| none | Megafonía | loudspeaker, printed Castilian | |

Care: Carmen is grave and is never a joke; the jokes are on the two authors. Nothing about how Larra died.

## Places and points the ink names

`camTablon` + `tablon`, `camSenal` + `senal` (the signal at the end of the rails), `correo` (the mail van; also the place
people look at), `camAnden` (the whole platform seen from the van), `camUnica` + `archivo` (the black train). Also useful:
`v1`–`v4` (windows), `cantina`, `garita`, `via1`–`via4`, `letraB`, `railes`, `finRailes`.

Things: benches, cases, mail van with one empty space, black engine without a number, crates ARCHIVO, FAROLES, CINTA,
SELLOS, CÉDULAS EN BLANCO, one small crate «LETRA B. PENDIENTE DE FIRMA», the great clock at a quarter to twelve.
**The clock does not move in this chapter**: the first clock to move is the one in ch12, with the Mass.

## Light, sound, music

- Light: tall, cold and dusty, with gas globes; steam lit from inside. **Lanterns cannot see through steam.** Three engines
  vent in turn (about 4 s each, 3 s between): the cloud covers one platform at a time. Outside it, ordinary stealth.
- Sound: `rush` for the steam, `pin_tick` for the board (many, fast), `whistle` for the departure, a loudspeaker hum.
- Music: `titulo` low in the hall, `sigilo` for the steam, `adios` from «¿Y tú?» to the end of `sale`, `organo` from
  «¿Eso es él?» (tag in the ink).
- Objectives: «Pregunta si sale algún tren», «En la otra ventanilla», «Abre la que está cerrada», «Entra en la cantina»,
  «Cruza cuando sople la máquina», «Pon verde el correo», «Mira qué se lleva el Oficio», «Sigue los raíles».

## Facts

Checked by search: the station (1901, closed to trains in 1990, Neo-Mudéjar, later a shopping centre, MZA, a provisional one
in 1859); Borrow, «don Jorgito el inglés», arrested in Madrid in 1838 and later in Seville; the Bécquer monument and its
three loves (two dates are given, so the codex gives none). Not confirmed: that Bécquer's remains arrived at this station, so
nobody says so. General knowledge: Larra's article (1833), the premieres of the two Fígaros, *Carmen* (1845, 1875) and where
each version kills her. «Seiscientas ochenta mil» blank papers is the size of Seville's register, rounded.
