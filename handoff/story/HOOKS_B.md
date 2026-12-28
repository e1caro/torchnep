# Hooks for the short encounters of chapters 8 to 12

The knots are written and compiled at the end of each ink file. **Nothing calls them yet**: each needs a figure (or a
thing) and one prompt in the chapter script. They have been read through by a crawler that plays every branch; none has
been seen in the game. All are optional, none sets a flag that anything needs, and each should run once.

The pattern is the one already in `js/chapters/ch09.js` for Hamete:

```js
g.spawn('estatua', 'folk', [-21.6, -4, 28.4], { seed: 5, sex: 'm', name: 'Estatua', fixed: true });
const it = g.thing('estatua', '@estatua', 'Hablar', async () => { it.enabled = false; await g.cine(() => g.say('estatua')); });
```

The first argument is the **actor id, and it must be the one in the table**: `js/story.js` finds the speaker from the label.
Codex entries are given by tags inside the ink. Coordinates are read from the running game (`world.points`) and are where the
figure would stand, to be moved to the nearest wall by whoever builds it. People are `folk` unless said otherwise.

## ch08 · El Castillo

| Knot | Actor id | Look | Where | Prompt |
|---|---|---|---|---|
| `estatua` | `estatua` | A friar of straw: habit (`b_habit`), feet and hem burnt black, straw at cuffs and neck, no real face | Decomisos, lower floor, by point `decomisos` (−20.4, −4, 27), sitting on a chest. Beat of the picklocks: **before** she takes them or just after | «Hablar con el de paja» |
| `olavide` | `olavide` | Gentleman of 1771: coat, wig, stockings, shackles; a piece of chalk | Lower corridor, pacing between `pas2` (−24, −4, 35.8) and `pas3` (−11, −4, 35.8). Chalk marks on the floor every seven steps. Lanterns walk here: the talk should hold them, or he stands at `trasDecomisos` (−17, −4, 35.4) | «Hablar con el que mide» |

## ch09 · La Giralda

| Knot | Actor id | Look | Where | Prompt |
|---|---|---|---|---|
| `colon` | `colon` | Traveller of 1492 on a suitcase, cloak with five luggage labels. Four bronze heralds beside him, rubbing their shoulders, with a lead box on the ground (silent; they may be statues) | Patio de los Naranjos, between `start` (−22.4, 45, 75.4) and `fuente` (−21.8, 45, 66.4), on the side away from Paqui | «Abrir la caja» |
| `hernando` | `hernando` | Spectacles, black gown, a pen over each ear | East arcade of the patio, about (−6, 45, 62), before a shelf that does not end. The real Biblioteca Colombina is on that side | «Hablar con el de los libros» |
| `colgaos` | labels `Colmillo`, `Bocado`, `Vara`: no actors needed | Three things hung on chains from the ceiling: a tusk, a horse's bit far too big, a rod. **An empty pair of chains, four metres long, between the first two** | Ceiling of the Nave del Lagarto, about (−6, 48.5, 14). They swing a little and stop at «Me ha dao una carta» | «Mirar pal techo» |
| `justa_rufina` | labels `Justa`, `Rufina` | Two potters, aprons, holding the tower with their hands | **An aside, not a talk**: `g.say('justa_rufina', { free: true })` once, a few seconds after the third bell (`suena3`). If the figures exist they stand below the terrace at `vista` (12, −21.8, 12) with their backs to us; heard and not seen also works. Main-session knot of the same name in ch07 introduces them | none |

## ch10 · Sierpes

| Knot | Actor id | Look | Where | Prompt |
|---|---|---|---|---|
| `carcel` | label `Voz`: nobody is seen, only a right hand | A grating at floor level, an inkpot in front of it | The little square of the Royal Prison, beside the stone that is already there (2.6, 0, 151.4). Sets `albaran` | «Agacharse a la reja» |
| `tertulia` | labels `Señor del puro`, `Señor del bastón`, `Señor de los lentes`; a fourth who says nothing | Straw hats, summer suits of 1910, mourning bands on the sleeve, one coffee | The café, next table to Cosme (−19, 0, 96.9): about (−17.6, 0, 98.6) | «Preguntar quién es el muerto» |
| `cerrajeria` | `conde` | Three masters in leather aprons behind a bench of padlocks, no key anywhere | Calle Cerrajería, where she comes up from the sluices and before the sleeping serpent: by `ringIn` (37.5, 0, −38.2). The iron cross is already built at the other end (7.9, 0, −46.4), and the line points at it | «Hablar con los maestros» |

## ch11 · El Arenal

| Knot | Actor id | Look | Where | Prompt |
|---|---|---|---|---|
| `elcano` | `elcano` | Weathered, white shirt, barefoot, a candle. Behind him as many as can be afforded of seventeen more, in a line, each with a candle: **the only warm lights on the quay** | Before the chain, between `muelle` (22.5, 0, 5.4) and `cantil` (9.5, 0, 2.6). Not after the lamps go out in `jueves_fin` unless the candles are meant to be the exception (they can be: it looks right) | «Hablar con los de las velas» |
| `bonifaz` | `bonifaz` | Mail and surcoat; on the breast a ship, a tower and a broken chain, polished with the sleeve | By the windlass, near `rueda` (26, 0, −16.6), before the first of the four locks. His hint is true: the chain gives at the end where it winds | «Preguntar por la cadena» |
| `mutamid` | `mutamid` | A king without a crown, turban undone, a thread of shackle at the ankle, in a small boat | **Only when the river runs** (after `lluvia`), off `noray` (−13.4, 0, 2.6). He comes upstream, the boat passes, he goes on: about 40 s. Reads `barro` (from ch05) | «Acercarse a la barca» |

## ch12 · La Puerta Real

| Knot | Actor id | Look | Where | Prompt |
|---|---|---|---|---|
| `goles` | `hercules` | Hércules, stone, as big as a wardrobe, lion skin, a pigeon that has not noticed | Beat `espera`, among those who wait: about (−10, 0, 12). Reads `columnas`; there is a branch when it is not set. **ch05b has his model** | «Hablar con el de piedra» |
| `duenas` | label `Señor`: id `senor` | An old gentleman, coat buttoned wrong, ash on the lapel, one hand in the pocket | On a stone at the back, about (8, 0, 26). Hold the last `wait` | «Sentarse un momento» |

**`duenas` waits for the player's yes.** The bible marks it so: it is a figure of the twentieth century, never named. If the
answer is no, do not hook it; nothing else mentions it.

## People the endings speak of and nobody has staged

Written so that they work heard and not seen, but they deserve bodies.

| Where | Who | Note |
|---|---|---|
| Shut ending, `oficio` | The grandmother (`abuela`, short, convent paper bag), in front of Espe from «Niña. ¿Tú has comío?» | The most important of the list. She stops at arm's length and looks up |
| same | Madeja's mother (`madre`), only if `tren == "aviso"`: about 45, blue hem with keys like her daughter's, very straight | Walks in alone from the left; stops at «No me he movío, mamá» |
| same | The great-grandmother carried in a chair, giving orders; two aunts, one on each side of the road, not looking at each other | Shot `camFila` |
| same | Blanco White (`blancowhite`), only if `extramuros == "blanco"`: he goes in, out and in, three times | ch05b has his model |
| Both endings, after `cae` | **`maese` has to be gone** from the bench when `sigue` opens: the text says there is nobody at the keys. The keys should go on moving | The shot `camTubos` hides it today; any other angle would show him |
| Open ending, `lejos` | A window with a light, for the neighbour who shouts at the whistle | Voice only is enough |

## One more thing for the builder of ch11

`caught` of the grinders now says «¡Parte cursao, señora! ¡Con dos testigos y un chiflo!». Nobody is cut or wounded by them in
any line of these chapters; if an animation still raises a blade at Espe, it no longer agrees with the story.
