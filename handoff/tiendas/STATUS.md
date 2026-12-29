# Shops, food, things and the perra: state at handover (29 December)

The player: "alade tambien tiendas y demas donde puedas comprar objetos, y que tengan inspiracion sevillana", with a first list (the tavern with steps, solomillo al whisky, spinach with
chickpeas, montaíto de pringá, mantecaíto, incense nazarenos) and later "otros lugares típicos" and "para eso hay que meter moneda". Names are close to the real ones, never the same.

## What there is
| Chapter | Place (`js/tiendas/lugares.js`) | Kind |
|---|---|---|
| 3 El Jueves | Calentitos La Rueda | kiosk, eat standing |
| 3b Alameda | El aguaducho de Salud | stand, eat standing |
| 4 Calle de la Muerte | El carrillo de Frasquito | cart |
| 7 Triana | La Granada | pottery |
| 10 Sierpes | Patio San Eligio, La Campanilla, Cerrito Blanco, two peñas, Cera y Penitencia, Doña Brisa | tavern to sit in, cake shop with terrace, fried fish, clubs with table football, Holy Week shop, fans |
| 12b Santa Cruz | El torno de las Calladas | convent turntable |

## Where things are
- `js/tiendas.js` the class (`eng.tiendas`), its hooks into the game and the effects. `atiende()` serves one order at a time.
- `js/tiendas/`: `lugares.js` where each shop stands and what it sells, `catalogo.js` prices and effects, `sitios/` one builder each, `kit.js` parts, `modelos.js` dishes and things
  (`assets/tiendas/*.glb`), `comer.js` eating and drinking, `talega.js` the bag, `juegos.js` table football, `perras.js` the money, `recados.js` the errands.
- Words: `story/tiendas.ink`, compiled by `node tools/tiendas/tinta.mjs` (from `llavise/`). Codex: `js/codex/tiendas.js`. Looks: `css/tiendas.css`.
- Models are made by `tools/tiendas/*.py` in Blender and packed by `pack.mjs`.
- `js/districts/bordes.js` closes the ends of the streets (the holes seen from inside). Its walls take `{ nav: false }`.

## The perra
- `state.inv.perras`; an old save starts at 0. Fifth counter, own tile, a row in the journal.
- Found: `MONTONES` in `perras.js` (x, z, how many, height allowed, lift). Side doors pay the first time, by their pins and metal. Three errands and the two table-football games pay once.
- Balance: 32 on the ground and 63 earned, 95 in all, against 143 for one of each of the 37 things. 16 by the end of chapter 3. Nothing sold is needed to finish.

## A new shop
Add it to `lugares.js` with a builder in `sitios/`, keeper lines in the ink, a codex entry, then bake the solids of that level again (`node tools/solid.mjs chXX`, and with `--high`).
The builder returns `barra`, `barman`, `asientos` (`pie: true` standing; `lado: 1` keeps the camera on one side when something tall stands on the other), `voz`, `publico`.

## Drinking
A cup needs `labio` (height of its rim) in the catalogue. The coffee discs in `cafe.glb` look down and the shade under the cup is black: `loza()` in `comer.js` puts discs over both. If the
model is baked again, turn those faces over and that function can go.

## Checked (desktop PC, hidden pages)
- Buying, paying and what arrives, with keys: rueda, aguaducho, carrillo, granada, torno, brisa, sanEligio, both peñas. Gamepad: campanilla, adobo, cofrade, the red peña. Touch: rueda, brisa, carrillo, campanilla, sanEligio, both peñas.
- Every effect once (`tools/efectos.mjs`, low): run 6.40 to 6.85 m/s, slow walk 1.90 to 2.20, price one less, light 0.85, guard's keenness 0.72, suspicion falls faster, smoke hides, lamp hangs, things shine.
- All 21 heaps can be reached and lie on the ground. Errands, side doors, save and reopen.
- The test player through all 15 chapters, high and low, with the coin: no warps, no errors. After the last change (cup, water stand) only 3b on low and 10 on high again.

## Not checked
- A real phone. How much further the orange flies with `hierro`, and how much longer a guard is dazed with `lena`: only that the code acts.
- Time per frame of the shops on medium and ultra.

## Left out
- The tavern as it is Above, by day: it would need its own street.

## Tools
`tools/` here: scripts for a page test. They need `playwright`, the game served with `serve.mjs`, and `PORT`/`BASE` as each says at its top. None locks the pointer.
