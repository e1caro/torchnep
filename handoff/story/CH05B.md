# ch05b «Extramuros»: outline for whoever builds it

Ink: `llavise/story/ch05b.ink` (written, compiled, every path played in node; never staged). Codex: `llavise/js/codex/ch05b.js`,
**not yet imported in `js/codex.js`**. Still to make: `js/chapters/ch05b.js`, `js/districts/macarena.js`, the map, the line in
`js/chapters/index.js`, the emblem. The bible is STATUS.md section 6.2; what is below is what the ink takes for granted.

It comes after ch05 (whose last knot must be `canos`, see HOOKS_A.md) and before ch06, whose first lines work with or without it.
It gives **no key**: `keys` stays at 2. Sets `extramuros` ("torno" or "blanco"; read by ch12 and ch12b). Reads `trust_lucero` once.
15 to 20 minutes. Header proposed: `title: 'Extramuros', sub: 'La muralla de la Macarena · la víspera', district: 'macarena'`.

## The place, in the order it is walked

1. **Wall walk by the Puerta de Córdoba.** Narrow, battlements on the outside, the roofs of the city within. Outside, darkness, and at
   the foot of each gate a handful of small warm lights that hardly move: they are people. This is the image of the chapter: it must
   be seen before anybody says it. The walk ahead is closed (a tower walled up, or the Office's tape); a stair goes down inside.
2. **Under the Arco de la Macarena: the Aduana.** Three desks side by side, a barrier, an iron turnstile that turns one way (use the
   checkpoint of `props2`), a very clean notice. Behind the turnstile, a passage of planks that leads out.
3. **Stair up to the walk, on the other side of the arch.** Seven square towers, and the Torre Blanca, polygonal.
4. **The barbican**, down from the last tower: a corridor between the wall and the fence of doors, 4 m high, some 40 m long. It ends by
   the arch again: **the door with hinges and the turnstile must be about 10 m apart, both in sight**, or the choice does not work.
5. **Outside**, only seen through the hatch: a field with people lying on sheets in straight rows, and the front of the hospital
   behind. No basilica and no brotherhood anywhere, by the care rule.

## Cast

| actor id | speaker in the ink | look | where |
|---|---|---|---|
| `madeja` | Madeja | as always. She throws the skein and gets a thread back, so her belt needs the skein as a piece that can be hidden | with the player |
| `aduanero` | Aduanero | scarlet sotana of the Office, black ink sleeves, spectacles. One man for three desks | `mesa1`, `mesa2`, `mesa3` |
| `delcanario` | El del canario | `folk`, m, about fifty, cap, overcoat, cardboard case, a cage with a canary | `cola`, later `torno` |
| `tiatomasa` | Tía Tomasa | tiny old woman (about 1.3 m), headscarf, very big broom | `torre_blanca`, at the window |
| `blancowhite` | Blanco White | black frock coat gone green, white neckcloth, spectacles, **open umbrella** | `fuera1`, outside the hatch |
| `fisico` | Físico | long dark gown, black gloves, sponge, slate with chalk crosses | `fuera1` |
| `vecina` | Vecina | `folk`, f, about forty, a faded red thread in her hair | `fuera1` |
| — | Una difunta, Un difunto | five to eight lying `folk`, white sheets; two play cards. No actor is needed to speak | the field |
| `amolao`, `chiflo` | Amolao | as always, with a pair of big old scissors in Chiflo's hand | from the arch, `valla` |
| guards | — | four to six `familiar` with lanterns | towers, then the walk |

The ids are what the label becomes when it is normalised: with other ids the camera does not find the speaker.
La Giganta is not here: Madeja says she goes by the street. She is in ch06 waiting.

## Beats

| beat | knots | what the player does |
|---|---|---|
| 1 `llegada` | `adarve0` | walks 20 m, looks out, goes down |
| 2 `aduana` | `aduana`, `sellos` | a scene, then three stamps by sleight. The clerk recites at one desk, facing it; the form is stamped at another behind his back |
| | `sello1`, `sello2`, `sello3` | one for each stamp got, played free (`aside`) while he recites |
| | `sello_mal` | he turns and sees her: he shoos her off and that stamp starts again. No arrest here |
| | `pase` | hands in the form. Choice of colour, no flag |
| 3 `adarve` | `adarve` | stealth: lanterns in the towers, thirteen paces of dark between one light and the next. The only cover is inside the towers |
| | `torre1`, `torre2` | said while the lock of each tower is picked, with the lantern coming. `torre2` has a voice from outside |
| optional | `tomasa` | at the Torre Blanca: talks her way through and skips one lantern stretch |
| 4 `puertas` | `puertas` | first sight of the fence, wide shot |
| | `frio` | with the candil lit, on each wrong door that is looked at (three lines, shuffled) |
| | `bisagras` | the right one. It is the door of Madeja's own house. Music down to nothing |
| 5 `ventanillo` | `postigo_b` | said while the hatch is picked |
| | `blanco1`, `fisico`, `difuntos` | three short scenes at the hatch. Let the player move between them |
| 6 `hilo` | `hilo`, `vecina` | the skein goes over; the thread comes back; news of the mother |
| 7 `tijeras` | `tijeras` | the grinders; then haul the thread in while lanterns close |
| 8 `torno` | `torno` | Madeja at the turnstile; then the choice |
| 9 `vuelta` | `vuelta` | inside, in the dark, then fade to ch06 |

## Points the ink names

`mesa1`, `mesa2` (walks), `puertasA` (what Madeja greets), and the cameras `camAdarve0` → `lookFuera`, `camPuertas` → `lookPuertas`,
`camVentanillo` (on whoever is at the hatch, from inside, tight), `camCampo` → `lookCampo` (through the hatch), `camTorno`.
Others proposed: `start`, `bajada`, `mesa3`, `cola`, `torno`, `subida`, `t1` to `t7`, `torre_blanca`, `barbacana`, `puerta_casa`, `valla`,
`fuera1`, `fin`.

## Things and locks

- The form with three boxes, on the HUD or in the hand: ENTRADA, CONFORME, SALIDA.
- Two tower doors: warded family (`guardas`), 3 and 4, with a time limit.
- The hatch: 4 pins, wood or bronze. No time limit: this one is a visit.
- Marks of the candil: hinges that shine only under it. The lamp also shows her to the lanterns: that is the price.
- The turnstile: a prop that turns with one finger and, in "torno", sticks.
- The door of the house: worn knocker, **no number**, a dent low down at the height of a child of two.
- Hidden azulejo `tile_juramento`: at the foot of the arch, outside the barrier.

## Light, sound, music

- Inside the wall the light is the Office's, white and still. Outside it is small, warm and unsteady. Do not explain it.
- Sound outside: coughs, cards on cloth, a pot lid, nobody shouting. The canary sings while its owner is there; in "blanco" it is heard
  **from outside** after the clack of the turnstile. That sound is the price of the choice and must be clear.
- Music: `abajo` as the bed; `sigilo` on the walk; `silence` in `bisagras`; `hilo` in `hilo` and `vecina`; `afiladores` in `tijeras` (it is
  in the ink); nothing in `torno`; `organo` far off at the end of `vuelta` (in the ink).

## Not to change without asking

- Nobody is hurt, and the grinders touch nobody. Chiflo **does not cut**: whether he cannot or will not is not said.
- The mother is not seen or heard here. Her voice comes in ch06.
- Madeja does not say «abrir».
- The line about the pot («me dejé la olla puesta… en San Gil») is a promise of Espe's: somebody could keep it in the epilogue.

Suggested `caught`: `{ familiar: '«Sin pase no se está. Haga usté el favor de no estar.»' }`.
