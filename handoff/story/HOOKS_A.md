# Hooks for the optional encounters of chapters 4 to 7

The ink is written and compiled; nothing calls these knots yet. Each needs an actor (or a thing), a place and a label in the
chapter script. The pattern, in `setup(g)` or in the beat named below:

```js
const a = g.spawn('viajero', 'folk', 'sefardi', { seed: 74, sex: 'm', name: 'El viajero', fixed: true });
g.thing('sefardi', '@viajero', 'Hablar', () => g.say('sefardi'), { r: 2.2, once: true });
```

The **speaker** of the ink is the actor's id: with another id the camera does not find who is talking. Coordinates are level
metres read off the district files; **nobody has stood there**: check the floor, the light and the walk of the patrols.
All are optional (`once: true`) except `canos`. Seeds and looks are proposals. In the ink of ch04 to ch07 a `# codex:` tag gives the entry, so
the script gives none.

## Chapter 4, `muerte`

| knot | when | place | who | label | needs |
|---|---|---|---|---|---|
| `marmoles` | from the start | north side of Plaza de la Alianza, about (97, -90), west of the fountain (100.9, -89.2). The real calle Mármoles is 300 m north | no actor: a thing. Speaker `Columnas` | «Mirar las columnas» | three Roman columns (`U.column`) in a shallow pit with a rail. Reads `columnas` ("paz", "guerra", "tablas"; anything else has its branch) |
| `sefardi` | from beat `calle2`, no patrol in sight | a small shut door off Plaza de Doña Elvira, about (98.6, -16), or in Calle Judería | `viajero`: `folk`, m, old, long travelling coat | «Hablar» | **Madeja present** (`pose:madeja:hold` in the ink); a door prop with a keyhole. Low voice, no music |
| `vida` | from beat `calle2` | a street tile at the mouth of Calle Susona, by `bocaB` (97.2, 2) | no actor: a thing | «Leer el azulejo» | a tile `w.sign('Calle Vida', …)` on the wall |

## Chapter 5, `banos`

| knot | when | place | who | label | needs |
|---|---|---|---|---|---|
| `padilla` | after `orden`, when the grinders have gone on to the aljibe | the pool of the rotonda, in the water by its east steps, about (3.4, -6.9), feet on the pool floor | `padilla`: `folk`, f, with a white toque; only head and shoulders show | «Pedir perdón y mirar» | the water reflection must be on. She does not walk |
| `itimad` | when the store is open | the locked store of the levante gallery (`almacen`, 4 pins, optional), about (33, -8.5) | `itimad`: `folk`, f, bright silk, bare feet | «Acercarse» | a low tub or a brown patch of floor for the mud. It is the reward of that lock. Sets flag `barro` (true) |
| **`canos`** | **required**: last thing of the chapter, after `despues` and before the fade-out | top landing, from `eIn` to `eEnd` (57.2, 22.6, y 4.32); he stands at the mouth of the conduit, about (58.6, 24) | `canero` (speaker `Cañero`): `folk`, m, about sixty, oilskin cape, high boots | none: it plays when the player gets there | an arch with a lead pipe. It is the link to ch05b. `despues` decides the way, so it must come first |

STATUS.md calls the mud encounter `barro`; the **knot is `itimad`** because ink does not allow a knot and a variable with one name.

## Chapter 6, `santaines`

| knot | when | place | who | label | needs |
|---|---|---|---|---|---|
| `demandadera` | from beat `llegada`, once `plaza` has been said | the atrium, left of the church door, about (-4.6, 17.4), facing the square. Leave free the walk to `gig1` (-3.4, 22.6) | `demandadera`: `folk`, f, old, shawl, covered basket (or `mendigo` seed 3) | «Escuchar» | two or three extras towards the door help: a red cape, a man covered in crosses, a woman in a coat |
| `hija` | from beat `nasardos` | the upper passage by the bellows, about (9.9, -11), y `WIND_Y` | `novicia`: `folk`, f, young, plain dark habit | «Hablar bajito» | an iron grille between her and the bellows. No music: only `organ_wind` |
| `coronel` | from beat `cripta`, with the patrol gone | the north-east corner of the cloister, by `cNE` (-12.65, -24.3), sitting by a small shut door | `coronel`: `folk`, f, tall, black veil down to the chin | «Acercarse» | a small walnut door with **no keyhole**. She is treated with respect: no comic pose, no music sting |

## Chapter 7, `triana`

| knot | when | place | who | label | needs |
|---|---|---|---|---|---|
| `rodrigo` | after `control`, before Zahra | Calle Betis, on the river wall, about (69, -83) in level metres, looking at the Seville side | `rodrigo`: `folk`, m, about thirty-five, shirt, bare feet | «Preguntarle qué ve» | a bollard and a card round his neck: SE ME DEBE. Sets flag `maravedis` (true), which ch09 `colon` reads |
| `justa_rufina` | after `cuatro`, before `nino` | Calle Castilla, on the pavement opposite the shrine, 4 or 5 m before `ninoIn`. In frame N of `triana.js`, about (-15.5, -50.6) | `justa` and `rufina`: two `folk`, f, twenties, aprons, clay to the elbow | «Echar una mano» | a handcart or crates with botijos. Leave free the walk `ninoIn` → `nino`. ch09 has them again holding the tower: use the same seeds |
