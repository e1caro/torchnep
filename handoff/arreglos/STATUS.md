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

