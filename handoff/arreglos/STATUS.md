# Llavisé: faults, cameras, dead ends and frame cost (stream "arreglos")

Branch `llavise-arreglos`, on top of `claude/focused-clarke-xgt3h2` (merged in locally). Tools and pictures are in
`C:/Users/javic/Apps/llavise-tools/` (`arreglos_*.mjs`, `jobs/arreglos/`, `out/arreglos/`). Everything was run on the laptop's card.

## Merge this first
`js/game.js build()`: since commit 66c74ca a comment had swallowed the line that takes the old level away. Every change of chapter, every
retry and every return to the title piled a new level (pictures, solid boxes, memory) on the old one. **Any release made after that commit has it.**

## What was wrong and is mended
| Where | Fault | Now |
|---|---|---|
| all | the old level stayed (above) | taken away |
| ch09 `andamio` | Madeja and Hamete blocked the store's aisle; the bell stage had ropes with no body and she fell off its side | companions step aside (`makeWay` in player.js), Hamete moved, the ropes hold |
| ch10 `compuertas` | the wheel of the second sluice could be turned from under the gate: it came down with her on the wrong side and no way out. The first one had the same fault | the wheel only works from the side with a way out (`when`, `from` in `g.use`); Madeja comes through with her |
| ch10 | "the long arm" and "the eye" went on by themselves after 55 s wherever she was | the first waits for her; the second counts only the time she is in the doorway |
| ch11 | Publio stood inside a stack of crates | beside it |
| ch12b, ch02 | the epilogue was dark and blue, lamps lit by day | August morning light (`MOODS.day`, `MORNING`), lamps out and leaves lit by day (`world.daylight()`) |
| ch03 | the arch reached from the square never went on | either way in counts |
| ch03 stall | gloves hung in front of the lens | hung 27 cm higher (`props.js`, three numbers) |
| ch05, ch09, ch11 | `firmada`, `torre_abierta`, `espeque` had no `# auto` and waited for a key while she walked | tags added, no words changed |
| talks | pursuers could catch her while a scene had the controls, or stood on the respawn point | nobody is caught during a talk, nor for 2.5 s after it, nor for 4 s after a start or retry; if a pursuer is within 4 m just then, up to 6 s more (`guard()` in game.js) |
| side doors | locked again after a retry and paid duende again | stay unlocked, pay once |
| pickups | came back after every retry, so duende could be farmed | taken for good (oranges grow back). Saves from before give each one once more |
| chapter list | took the live save without asking and could lower the keys | asks first (`main.js`); keys only go up |

Decided to be a mercy and left: ch07's four long waits (15 to 25 minutes). After them the scene goes on as if she had found it; in `carro` the cart is
now put in its place too, so that it does not stay in the way.

## Cameras
- **Talks** (`StoryBook.frame`, `clutter`): a dozen places round whoever speaks, first by rays, then the best few by a 48x27 depth picture of
  what each would really see (`gfx.peek`). It costs a few small draws at each change of speaker, nothing while one person goes on.
  Espe turns to whoever she answers. No line is left without a frame (before: 64 in the thirteen chapters).
- **Following** (`CameraRig`): swings to the side with room, towards the way behind her while she runs; changes shoulder beside a wall; lets posts and
  door jambs pass; starts to come in before a corner does; no leaps. It leaves the player's own hand alone for 0.6 s after the last touch.
- **Scene shots** moved: ch05 pool and jar gallery, ch06 bellows, ch09 giralda figure, ch11 gangway. A point `<name>Cam` is used instead of `<name>` by an
  ink `# shot:` tag when it exists, so a shot can be mended without touching the ink.

## What is seen and what is solid (second task)
Three checks, each about a minute per district: `node tools/<name>.mjs ch07 ...` with `BASE`, `OUT`, `N` (lines), `Q` (low, med, high) and, for the
last two, `FOTO` (pictures of the first ones). They open the page with `rays=1` (shapes and the source line of each maker stay in memory) and `lote=0`
(without it a page only holds what the camera sees).

| Check | Asks |
|---|---|
| `suelos.mjs` | does she stand on what is seen: on air, over water, or with her feet in the floor |
| `bultos.mjs` | from 0.3 to 1.6 m over the paths: solid boxes with nothing drawn (AIR, in metres) and drawn things one walks through (HOLLOW, in m2) |
| `laminas.mjs` | thin sheets whose edge ends in the air, and pools of light over an edge |
| `llega.mjs` | named places, things to use and things to pick up that the map of the ways on foot does not join to the start. A gate of the story, a cell or the next floor is right; a flight of stairs is not |

How to build so that they stay quiet:
- `linde(w, points, { kind: 'estaca' | 'cadena' | 'hierro', y })` in `districts/lib.js`: where one cannot go on, stakes and rope, posts and chain, or an iron
  rail, with the solid that goes with it. `cancela(w, x, z, W, H, rot, { y, tall })`: a grille across a dark way. Never a bare `w.blocker` in the open.
- `tabla(w, h, d)`: a painted board with thickness, for signs. A plane is for paper stuck to a wall.
- `b.round(x, y, z, r, h)` in `monu.js` and `monu2.js`: an octagon of boxes for wells, cups, plinths. A square box round a round thing is an invisible corner.
- `userData.moves = true` on a part that will move: the baker leaves it alone; give it `phys.addKinematic` and take that away when it goes.
- A collider with `only: 'nav'` is walked round but not bumped into.
- A pole, a gate or a wash of lime that goes away during the chapter: `phys.addKinematic` while it stands, `removeKinematic` when it goes (ch08 `barrier`, ch05 `unveil`,
  ch11 racks). The baker sees that body and adds no box of its own there.
- Outlines of blocks in the real plans can have needles (a yard cut out of a block leaves a sliver without width). `blunt()` in `real.js` takes them off; one of them stood
  as a wall across the gate of Zahra's yard in ch07.
- Stairs: `K.stairs` lays one slope over the noses with `only: 'nav'`. Step by step the flight joined up or not depending on where the map's grid fell; in ch03 both flights of the church
  terrace were cut and nobody could follow her up. Any other maker of steps between 15 and 25 cm needs the same slope.
- The map of the ways on foot is made of surfaces: `nav.js` fills every thick solid with shelves, or its inside is a room with a floor where a companion that catches up can land.
- Pools of light: `world.js` puts them on the floor round a doorstep or a base, not on top of it; lamps that people carry take their floor from `actor.floor()`.
- After building or moving anything: `node tools/solid.mjs ch07` (`PAGES=1`: one page at a time).

Left as they are, on purpose: walls of serpent scale lean out over the street, so what is solid at head height stands before what is drawn at the foot;
the rails of the bridge of boats go on over the missing stretch, which nobody can reach until it is there again; the ring of solids round the ice of the hoard is
where the serpent lies, and the hoard is shut until it does.
