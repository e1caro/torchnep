# Llavisé: handover from the cloud session to sessions on the player's PCs

Written on 28 December 2026, about 10:15 Seville time, by the cloud session that built the game so far.
You are a new Claude Code session on one of the player's two Windows PCs. You know nothing of the previous
work except what is in this repository. Read this file, then `llavise/ENGINE.md` and `llavise/STORY.md`,
then the `STATUS.md` of the stream you take (`handoff/<stream>/STATUS.md`).

Why the move: the cloud container had 4 CPU cores, 16 GB and no graphics card. The game was drawn by
software at about 10 frames a second, every test took ten minutes, and fifteen helpers starved each other.
The player's PCs have real graphics cards. Use them: play the game, look at it, measure on real hardware.

## 1. What this is

**Llavisé** is a story game set in Seville: Espe, a locksmith, goes down into the city under the city.
It is a browser game (three.js r180, plain ES modules, no build step, Jolt Physics, Recast Navigation and
Effekseer in WebAssembly, ink dialogue through inkjs) in `llavise/`, also packaged as one Windows .exe
(`desktop-llavise/`, Go + WebView2, built by `.github/workflows/desktop-llavise.yml` on every push; the
artifact of the run is called `Llavise-windows`).

- Repository `e1caro/torchnep`, branch **`claude/focused-clarke-xgt3h2`**. All work goes on that branch.
  Do not open a pull request unless the player asks for one.
- The game is also hosted as a private claude.ai artifact, "Llavisé", slug
  `41a0b6fb-2cc0-4757-9d27-f5290d7e0e94`, https://claude.ai/artifact/972rZWJGGKVZFs6U5PNuym (private to its
  owner; say "updated the artifact", never "published"). How it is updated is in section 7.
- The player writes in Spanish, follows from an Android phone as well as the PCs, and also plays on the
  phone. Everything the game shows is in Spanish; dialogue is in written andaluz (sevillano), and only
  sevillanos speak it (a tourist does not).
- Models: the player asked for the strongest model for judgment and writing and "opus for 3d models" for
  level and model building. Keep to that where you can choose.

## 2. Everything the player has asked for, in their words

Earlier (all delivered unless a later line changes it):
1. A reel on making AAA games with Claude: "use the tips for using claude to make aaa games and make one inspired in sevilla, make it a cool story"
2. "i want the story to be similsr as the plot and world of neverwhere of neil gaiman and the game to be called llavisé" (**reversed by 61 below**)
3. "use this": Jolt Physics, Terrain3D, Effekseer, Voxel Tools, Recast Navigation (Terrain3D and Voxel Tools are Godot-only: not usable; say so honestly)
4. "use fable5.2 and opus 5.6 where each us better, for example opus for 3d models"
5. "add also other repositories of github that are good for making an aaa game, i want it to look profesional and fun"
6. "and i want it to be downloadable in pc, not just on browser"
7. "i want the game to be long, like other aaa games, not just some minigame"
8. "i want the game to be realistic and profesional, not just rendered rectangles and spheres"
9. "the characters should look real too. and add maese perez el organista as a main character, and the inquisition as the main enemy. they should be like the authority, and the serpent in calle sierpes to be a cuelebre from asturias that got there, and can concede wishes. the beggara from above are like the gatekeepers of the city below"
10. "quiero el juego en español. los personajes tienen que ser realistas, todo realista, como si fuera el gta 6"
11. "haz que el texto y el habla esté en andaluz" · 12. "haz los personajes más estrafalarios" · 13. "que tengan más personalidad" · 14. "y que parezcan sevillanos" · 15. "mezcla estilos de varias epocas, no que sean todos estereotípicos"
16. "y quiero que la inquisición Sea como la policía" · 20. "no hagas a la inquisición con atuendos de policia, hazlos con sus trajes clásicos rojos, pero que tengan el papel de la policía. y que porten espadas roperas y demás en lugar de pistolaa" · 21. "…laa ropas clásicas de la inquisicion, que eran rojas, pero parecían sotanas y demás"
18. "hazlo con más brillo, no veo nada" · 22–25. more realistic characters, higher resolution of characters, clothes, details, streets and everything else.

After playing it (28 December):
41. "en general está bien, pero hacen falta cambios: si hay un turista, no puede hablar en andaluz, busca otras cosas como esa que no tengan sentido y cambialas. la forma de abrir cerraduras es muy simple, al menos las primeras veces qye he probado. quiero que partas de un plano real de sevilla, aunque me gusta la ambientación. las pantallas de entrada y de capitulos son muy simplonas, y la fuente no es muy buena. mejora todo esto y más que se te ocurra"
42. "y la musica tampoco me gusta, hazla mas fluida y mas chula, como la de mil hogares" · 47. "mil hogares es un juego, la música es tranquila y fluida" · 48. "mil hogares es un juego que he hecho en otra sesión de claude, buscalo y mira la musics" · 49. "pásame las pistas cuando estén, pero haz pistas más largas para que no suene el juego muy repetitivo"
43. "usa esto para animar todo mejor" (Gait Motion, Scenario for Blender, Motion Lab, Conceptual Smooth Rigging) · 45. "descarga y usa blender para el juego"
44. "e instalame el juego en el pc de sobremesa para que lo vaya probando mientras"
51. "haz que el estilo y los menús, asi como los juegos como la cerrajería, tengan un estilo andaluz con estrellas de ocho puntas, azulejos y demas, para el título y palabras importantes usa azulejos como estan escritos los nombres de las calles de Sevilla, en esa fuente"
52. "usa tokens más rapido…" (work in parallel)
53. "change the style of the music, base it on carlos viola music of blasphemous"
54. "ajusta la musica a lo que pida cada escena"
55. "haz los menús y las cerrajerías más realistas"
61. "la historia: en general mola, pero es demasiado parecida a neverwhere, haz que no sea un plagio"
62. "el cocodrilo y demás también me han gustado mucho" (the Lagarto of the Cathedral and the other figures from Seville's own legends)
63. "añade más cosas así, como Hércules en la alameda de Hércules y haz la historia más larga"
64. "el lore es que todas las ciudades tienen su ciudad de abajo, y los habitantes, que se creen muertos en las ciudades de arriba, viajan de una a otra. por eso, puedes añadir personajes históricos o recientes de la historia de sevilla o de otras partes"
65. "usa el portátil además del pc" · 66. "entonces traslada todo a una sesión local para usar mis dos pc"

Decisions that follow and stand:
- Lore (64) is canon and replaces the borrowed premise: every city has its Below; its people are those the
  city above takes for dead; they travel between cities. Keep Espe the locksmith, Maese Pérez, the Office
  (the Inquisition as police, red sotanas, roperas), the cuélebre under Sierpes who grants wishes, the
  beggars as gatekeepers, the thirteen gates and keys, the Lagarto and every legend figure. Remove whatever
  a reader of Gaiman's novel would recognise as his (see `handoff/story/STATUS.md`).
- Real people in the story: nobody living, ever. The long dead: freely, true to the public record. The
  recently dead (about the last seventy years): only brief, affectionate cameos consistent with their public
  image, nothing demeaning, no invented private matters, never villains; no private individuals.
- Music: recorded instruments only (the player rejected synthesis in another project: "it sounds like make
  with a computer"), original compositions in the idiom of that reference (dark flamenco guitar over church
  and Holy Week atmosphere), never its melodies; pieces of 3 to 5 minutes; the score follows each scene.
- Interface: Andalusian vocabulary (tile plaques in street-sign lettering, eight-pointed stars, Triana
  palette), rendered as real objects (glazed ceramic, brass, iron, paper, real light), text always legible.
- The player was asked whether the ancients of Below and the Lagarto should speak sevillano (they do, by
  design) and has not answered. It is their call; do not change it unasked.

## 3. Rules to keep

- Branch as above; small commits; no pull request unless asked; follow your own session's rules for commit
  attribution. Two sessions will push to the same branch: `git pull --rebase` before every push, and keep to
  your stream's files (section 6).
- The player's e-mail and personal details are private: never put them in requests to outside services.
- Report honestly. If a test was not run, say so. Things to be honest about at the end of the project: the
  real length (about 4 to 5 hours before the expansion, never timed by a person); which model did what;
  there is no voice acting; the ceiling of realism in a browser; difficulty is untested by a person; phone
  memory; Terrain3D and Voxel Tools could not be used; Scenario and Motion Lab could not be used.
- People: the cast is built from Microsoft Rocketbox avatars (MIT) through `llavise/js/people.js`. In the
  cloud session a bulk download and conversion of more Rocketbox animation clips was refused by the
  permission system, so none were added. Do not treat that as settled either way: if more are wanted, ask
  the player.
- Licences in use: three.js, Jolt, Recast, Effekseer, inkjs, Tone.js, yuka, tween, n8ao, postprocessing,
  nipplejs (all vendored with their licence files); Rocketbox (MIT); fonts under SIL OFL; map data from
  OpenStreetMap through Overture Maps (ODbL: "© OpenStreetMap contributors, Overture Maps Foundation",
  already in the credits and `assets/map/LICENSE.md`); sample libraries FreePats Spanish Classical Guitar,
  VCSL and VSCO 2 CE (CC0); Gait Motion (MIT). The credits live in `llavise/js/chapters/ch12b.js`: add
  whatever a stream starts using.
- The game must stay playable on an Android phone: one WebGL context, modest memory (section 5, perf).

## 4. What is released

Commit `6a1f584` (built as a Windows .exe by CI, the last build known good):
seven kinds of lock with a tension lever and a pick (`js/lock.js`, 45 locks in the table `BOOK`,
`node tests/lock_solve.mjs` opens all of them), the first redesign of title, loading, chapter list and
chapter card (one text family, Texturina), and two sense passes on the script. Verified by the automatic
test player on chapters 1 and 2 only.

Commit `66c74ca`: fixes from an independent review of dead ends (section 5, "dead ends"). The test player
finished chapters 1 and 6 on it (`done:true`, no warps, empty log), and chapters 3 and 6 on the working
tree, which carries the same fixes. No person has walked the cases the fixes are for. The artifact
was updated to this commit (version `1798451040-bac3`): that is what the player has on the phone.

Commit `b14a690` and whatever follows it: the work in progress of every stream below, as the helpers left it.
The Windows .exe that CI builds from the head of the branch is therefore the work in progress, not a release.
The last build known good is the one of `6a1f584`.

## 5. The streams: state and where to read more

Each folder under `handoff/` has a `STATUS.md` written by the helper who did the work. Read it before you
touch that area. Short version:

| Stream | Folder | State when handed over |
|---|---|---|
| Story rework: own spine, the player's lore, more legends, longer | `handoff/story/` | Audit against the novel and the plan for the new spine are written there; the ink is still mostly the old story. This is the largest job left and it drives new chapters, cast, levels and music. Show the player the plan before rewriting at scale. |
| Music | `handoff/music/` | Renderer and note data in `llavise/tools/music/`, cue sheet `tools/music/CUES.md`, scene player in `js/audio.js`, calls in all 13 chapter scripts, and a file for every cue in `assets/music/` (23 pieces, 3 layers, 8 stingers, 56 MB). The player listened to the 34 files on 28 December and approved them («estan bbien»). Not yet judged by ear inside the game: fades, silences, layers. |
| Interface | `handoff/ui/` | In the game: the tile pass (lettering after the street plaques in Vidaloka, `js/azulejo.js`, Ibarra Real Nova for text). The realistic pass ("the kiln", `handoff/ui/realista/`) is begun and outside the game; its latest version has never been run. |
| Lock look in 3D | `handoff/lock3d/` | `js/lock3d.js` and four families are written and called by nobody; one frame was ever rendered. `handoff/lock3d/hook.mjs on` wires it into `js/lock.js`. The lock picture in the game is 2D. |
| Lock review | `handoff/lockreview/` | Fourteen logic and input fixes are in `js/lock.js` (the solver still opens every lock); almost none was seen working in a browser. Open: the lesson never says which keys or fingers; two likely walls (`triana/postigo`, `ch11/3`); small touch targets. |
| Real street plan | `handoff/map/` | `tools/map/` builds `assets/map/<district>.json` from Overture data; `js/districts/real.js` builds a district from a map file. Santa Cruz is on the real plan in its three variants (chapters 2 and 12b finished with the test player; chapter 1 reached its last beat without errors). The raw data is kept in `handoff/map/raw/` because its release will go offline. `assets/map/alameda.json` exists for the first new chapter; no level yet. The plan screen `js/plano.js` works alone and nothing opens it yet. |
| Districts Below on the real plan | `handoff/districts-*/` (five folders) | All ten were converted. Tested with the test player on low quality: chapters 3 and 6 finished clean; chapter 12 (`end=open`) clean, `end=shut` never run; chapter 10 through every beat with 2 warps in `compuertas`, one fix not re-run; chapter 4 clean; chapter 7 clean; chapter 8 clean from beat `bajada` on (earlier beats not replayed); chapter 9 finishes with 2 warps in `andamio` (not known whether the released game warps there too); chapter 11 clean; chapter 5 through every beat without errors, no `done` line printed (run it once more). Several districts are over the 350k triangle budget of `ENGINE.md`. One warp was seen in chapter 12b `casa` (Santa Cruz). Nobody has played any of them by hand or at high quality. The brief they worked from is `handoff/tools/BRIEF_districts.md`. |
| Animation | `handoff/anim/` | In the game: 37 and 40 clips (`assets/people/moves_*.glb`), gaits blended by phase and speed, feet locked to the ground. Blender pipeline in `llavise/tools/anim/` (Gait Motion for locomotion). Only chapter 1 was run with it. Do not run `weights.mjs` again on the shipped bodies. |
| Phone memory and frame cost | `handoff/perf/` | In the game: static geometry pooled per 36 m cell (`world.js`), canvases released after upload, smaller atlases on low. Target of 900 MB not reached. Never run on medium, high or a phone. All figures were taken with software rendering: take them again. |

**A pitfall that cost three helpers an hour.** Since `world.js` pools geometry, every material of a cell shares
one index buffer and draws its own range of it. A counter that reads `geometry.index.count` per mesh reports
millions of triangles. Count `min(index.count - drawRange.start, drawRange.count) / 3`, skip materials named
`shadowOnly`, or trust `renderer.info.render`. The real figures did not change.

**Dead ends for a human player.** A reading review found defects the test player cannot see, because in
fast mode every spoken line ends in 12 ms. Fixed in the tree: one conversation at a time in
`js/story.js` (a scene starting while an aside was still speaking used to lose the scene or hang the game:
chapter 3 at the checkpoint, chapter 12b, chapter 5); the crypt stairs in chapter 6 (a wait had fallen
into a comment); safe mode leaking from chapter 9 into 10 and 11; the lesson lock of chapter 1 and the
tower door of chapter 9 reopening at once when left; chapter 8's queue flags reset on every retry; four
waits in chapter 11 that completed themselves after a few minutes. `handoff/tools/overlap.mjs` is the dry
run that shows the dialogue defect and its fix. **Still open:** starting a chapter from the list overwrites
the live save and can lower the key count (confirm first, only ever raise `keys`); optional doors paid with
duende relock and pay again after a retry (`open_<district>_<door>` is written and never read); chapter 5's
aside `firmada` has no `# auto` tags; suspected and not run: chapter 3 `arco` reached from the plaza side,
respawn points that are a patrol's first waypoint (chapter 8 `pieEsc`, chapter 1 `inside`), chapter 3
`sombra` starting a forced talk with five pursuers live. Chapters 7 and 10 also have long timed waits that
finish by themselves (15 to 25 minutes, and 55 seconds): decide whether they are a mercy or a bug.

**Not started:** the new chapters and districts of the longer story (the Alameda de Hércules first), the
optional encounters with legend figures in existing districts, special cast for them, a plan screen
(`js/plano.js`) wired into pause and journal, a second look at conversation close-ups at high quality.

## 6. How to split the work between the two PCs

Two sessions pushing to one branch must not edit the same files. Suggested split:

- **The PC with the better graphics card: the world.** Districts on the real plan and the new districts
  (`js/districts/`, `assets/map/`, coordinates in `js/chapters/`), the 3D lock view (`js/lock3d*`), the
  realistic interface (`css/`, `js/ui.js`, `js/azulejo.js`, `js/emblems.js`), animation (`js/people.js`,
  `js/actors.js`, `js/chars.js`, `assets/people/`, `tools/anim/`), memory and frame cost (`js/core.js`,
  `js/gfx.js`, `js/mats.js`, `js/props.js`, `js/world.js`).
- **The other PC: the words and the sound.** The story rework (`STORY.md`, `story/*.ink`, `js/codex/`,
  player-facing strings), the music (`tools/music/`, `assets/music/`, `js/audio.js`, music calls in the
  chapter scripts), the open dead ends, and playing the game through like a person.

Chapter scripts (`js/chapters/chNN.js`) are shared by both: make small exact edits there, pull first.
New chapters need both: the words session writes the ink and a beat outline with the points and actors it
expects; the world session builds the level and the chapter script from it.

## 7. Running, testing, releasing

- **Run:** serve `llavise/` with any static server (`python -m http.server 8801` inside `llavise/`) and
  open `http://localhost:8801/`. Useful URLs: `?ch=ch03&beat=<id>&fast=1&q=low|med|high` jumps to a beat;
  `?bot=ch03&speed=8&q=low` lets the test player play a chapter (`window.__llavise` is the engine; a run
  is good when its status shows `done:true`, `warps:0` and an empty `log`). On a real GPU use `q=high` and
  normal speed, and play it yourself as well: the test player takes the intended route in milliseconds per
  line and misses everything a person would do.
- **Checks:** `node tools/build_story.mjs` (compiles the ink, prints the line count); every module parses
  (`handoff/tools/chk.sh` shows how); `node tests/lock_solve.mjs` prints "all locks open";
  `tests/lock.html`, `tests/ui.html`, `tests/people.html` open parts of the game without the 3D world.
- **Tools from the cloud session** are in `handoff/tools/` (Playwright scripts `run.mjs`, `probe.mjs`,
  probe bodies `p_*.js`, `mem.sh`, `phone.mjs`). They were written for Linux with software rendering and
  have absolute paths under `/tmp/claude-0/…`: adapt before use. With a real GPU launch Chromium with the
  GPU on (headed, or the flags for hardware WebGL) so frames look like what the player sees.
- **Windows .exe:** pushed commits are built by CI; locally `python desktop-llavise/build.py` (needs Go).
- **Artifact:** the host refuses `.glb .bin .efkefc .efkmodel .efkmat .dat`, so a packed copy is made with
  `node tools/pack.mjs <empty folder outside llavise>` run from `llavise/` (binary files become base64
  text that `js/packed.js` reads back) and only changed files are sent with the artifact tool's file
  publish (slug above, `base_version` = the live version, paths relative to the game's root; files that no
  longer exist go in `remove`). New binary types (`.mp3` for the music) must be checked in `pack.mjs`
  before the first update that contains them. Update the artifact only from a tree that runs.
  Since 28 December 2026 the artifact holds a sample of the first five chapters: `node tools/pack.mjs <folder> 5`
  (all open, "Elegir capítulo" first, a card at the end). Limits of the host: 512 files in a version, 256 paths
  (sent and removed together) and 64 MiB in one call, no `.glb .bin .efkefc .dat`; that is why small files travel
  in `paquetes/`. The dense people (`assets/people/hi`) are left out unless `--hi` is given.
- **The phone:** the player plays on Android. Quality levels are in `js/core.js`; a phone browser kills a
  tab that grows too large. Check there, not only on the PC.

The prompts the player was given to start each local session are in `handoff/PROMPT_LOCAL.md`.

## 8. First things to do

1. `git pull`, read the three documents and your stream's status, start a static server, and play chapter
   1 on high quality for ten minutes. Tell the player what you see: it is the first time anyone has seen
   this game on a real graphics card at full speed.
2. Run the test player on all thirteen chapters at normal machine speed and fix what breaks: in the cloud
   only chapters 1 and 2 of the released commit were run after the last changes.
3. Ask the player to listen to the music and to react to the story plan before large rewrites: both are
   waiting on their ear and their taste.
