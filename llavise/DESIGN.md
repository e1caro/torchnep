# Llavisé — design notes

A third-person story game in the browser. A hidden Seville lies under the real one, and a night locksmith
falls into it. The shape of the story follows Neil Gaiman's *Neverwhere* (an ordinary person does a kindness
to a wounded stranger from the city below, stops existing above, and has to cross the under-city with her),
but every character, place and line here is our own and comes from Seville's legends and street names.

Engine: three.js r180, **Jolt Physics** (character controller, rigid bodies, ray casts), **Recast Navigation**
(nav mesh, crowds, pursuers), **Effekseer** (effects). No build step: ES modules and an import map.

## The world

**Sevilla de Abajo** is where everything goes that Seville forgets: the city gates torn down in the 1860s, the
arm of the river buried under the Alameda, people nobody looks at any more. Down there **names are literal**.
Calle Sierpes is a serpent. The Thursday market is not held on Thursday, it *is* Thursday. The Head of King
Don Pedro is a stone head that gives justice. You say "lagarto, lagarto" to keep bad luck away, and a Lizard
answers.

The sky of Below is the underside of the streets Above: a dark vault where the roots of forty thousand orange
trees hang down, and the stars are drain grates and NO8DO manhole covers. Each drops a shaft of cold blue light.
Everything else is lit by warm lanterns (faroles) and oil lamps (candiles).

**La Llavisé** is the office this story is named for: the keeper of the keys of the thirteen lost gates. When
the river rose, the Llavisé shut the gates and cried the warning ("¡ya avisé!"). Llave, and aviso.

## Cast

| Id | Who | Look |
| --- | --- | --- |
| `espe` | Esperanza "Espe" Bravo, 29, night emergency locksmith from Above. The player. | 1.68 m. Work jacket in albero yellow with reflective strips, dark trousers, boots, tool roll at the hip, short dark hair. |
| `madeja` | Madeja, about 20, the last Llavisé. Named after the skein in NO8DO. | 1.62 m. Long indigo coat too big for her, a ring of big iron keys at the belt, a red thread wound round one wrist, loose black hair. |
| `lagarto` | El Lagarto, the cathedral's crocodile, "ambassador of the Sultan of Egypt". Trades in favours. | 1.95 m, thin. Crocodile head with a long snout, moth-eaten emerald embassy coat with gold frogging, a tail under the coat, a cane. |
| `giganta` | La Giganta, the Giraldillo come down from the tower. A bodyguard who turns with the wind. | 2.6 m bronze woman with verdigris, helmet with plume, round shield, palm frond, classical drapery. Her torso swivels on her hips like a weather vane. |
| `amolao` | Don Amolao, knife grinder, killer. | 1.95 m, thin, black, wide flat hat, a great whetstone wheel on his back like a halo. |
| `chiflo` | El Chiflo, knife grinder, killer. Plays the grinder's pan flute. | 1.5 m, round, bandolier of knives, pan flute at the mouth. |
| `vieja` | La Vieja del Candil, the old woman who sees every crime from her window. | 1.35 m, bent, black shawl, an oil lamp that glows. |
| `mateo` | The Man of Stone (calle Hombre de Piedra). | Weathered grey stone torso and head, no arms below the elbow, standing in a niche. |
| `cabeza` | The Head of King Don Pedro, "el Justiciero". The villain, and revered. | Stone bust with a crown in a wall niche, 1.2 m tall. Eyes glow when it speaks. |
| `susona` | Susona, a skull on a tile over a door on Calle de la Muerte. | Ceramic plaque 0.5 m with a skull in relief. Sockets glow when she speaks. |
| `folk` | People of Below and of Above. | Variations by seed: sombrero cordobés, shawl with fringe, apron, cap, long skirt. |
| `sierpe` | La Sierpe, the buried arm of the river, a serpent about 26 m long. | Scales like azulejo tiles in cobalt and green, dark water between them, glowing eyes. |

## Palette

| Use | Colour |
| --- | --- |
| Night vault, fog | `#0b1030`, `#141a3a` |
| Lime wash (cal) | `#efe7d6` |
| Albero ochre | `#d9a23f` |
| Almagra red | `#8c2f22` |
| Azulejo cobalt, green | `#1f4fa3`, `#1f7a5a` |
| Orange fruit, leaf | `#f08a1c`, `#1f4d2b` |
| Bronze, verdigris | `#8a6a3a`, `#4f8f7a` |
| Iron | `#1a1a1e` |
| Terracotta | `#b5553a` |
| Lantern light | `#ffb45e` |
| Grate light | `#9db8ff` |
| Sierpe glow | `#3fd6c2` |

## Conventions for every module

- ES modules, `import * as THREE from 'three'` (import map). No other dependency.
- Y is up, units are metres, a model's origin is on the ground at its centre, and it faces **+Z**.
- **UVs are in metres** (1 UV unit = 1 m) on architecture and props. Materials set `texture.repeat` so that
  their pattern has the right size.
- Use the shared materials in `M` (from `js/mats.js`) by name and never clone them: the level builder merges all
  static meshes that share a material into one draw call.
- A builder returns a `THREE.Group`. In `group.userData`:
  - `colliders`: `[{ type: 'box', size: [sx, sy, sz], pos: [x, y, z], rotY: 0 }]` in the group's local space.
    Keep them few and simple. Something to walk through (an arch, an open door) has colliders only for its solid parts.
  - `lights`: `[{ pos: [x, y, z], color: 0xffb45e, intensity: 1, range: 9 }]` for every lamp.
  - `anchors`: `{ name: [x, y, z] }` for points the game needs (a door's hinge, a tree's fruit, a seat).
  - `body`: `{ shape: 'box' | 'sphere' | 'cyl', size: [...], mass }` on things physics should move.
- A child mesh that moves (a door leaf, a flame) has `userData.dynamic = true` and a `name`; everything else is merged.
- Budgets: phones run this. A house front at most 1500 triangles, a prop at most 400, a main character at most
  3000, a crowd figure at most 700 in at most 5 meshes.
- Each module also exports `demo(THREE, M, view, query)` that returns an Object3D for `tests/preview.html`
  (`object.userData.tick(dt, t)` is called every frame if present).

## Looking at your work

A static server runs on port 8801 with this folder as root. To take a picture:

    cd /tmp/claude-0/s/125024575263/scratchpad/tools
    NODE_PATH=$(npm root -g) node shot.mjs "http://localhost:8801/tests/preview.html?m=props&v=naranjo&az=35&el=15&dist=7&ty=1.5" /tmp/claude-0/s/125024575263/scratchpad/shots/naranjo.png 1100 800 400

Query: `m` module name in `js/`, `v` view passed to `demo`, `az` `el` `dist` camera orbit, `tx` `ty` `tz` target,
`light=night|day|cistern`, `t` fixed time in seconds for a moving thing. Console errors print in the terminal.
