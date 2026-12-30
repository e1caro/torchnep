# Llavisé — how to write a district and a chapter

Read `STORY.md` first (the world, the cast and their voices, what happens in your chapter), then this, then
the worked example: `js/districts/santacruz.js`, `js/chapters/ch01.js`, `story/ch01.ink`.

A **district** is a level: geometry, lamps, doors, pickups, named places. A **chapter** is a script that plays
in one district: beats in order, each an async function. Its **dialogue** is an ink file.
You write three files per chapter: `js/districts/<name>.js`, `js/chapters/chNN.js`, `story/chNN.ink`.
All text the player reads is in **andaluz** (the spelling guide is the Language section of STORY.md). Code,
comments and ids are English.

## Running and testing

A static server serves the game folder: `http://localhost:8801/` (start `python3 -m http.server 8801` in
`llavise/` if it is down). While the characters are being remodelled use `http://localhost:8802/`, which
serves stand-in figures (`python3 <scratchpad>/tools/serve_stub.py /home/user/torchnep/llavise 8802`).

```
# compile the ink (must print ok for your file)
node tools/build_story.mjs
# the test player plays your chapter at 6x speed; a line of status and a screenshot every 25 s
cd /tmp/claude-0/s/125024575263/scratchpad && NODE_PATH=$(npm root -g) node tools/run.mjs \
  "http://localhost:8802/index.html?bot=ch04&q=low&speed=6" shots/ch04 640 360 280000 25000 1
# look at the level as a player sees it (no bot): start at a beat
NODE_PATH=$(npm root -g) node tools/run.mjs "http://localhost:8802/index.html?ch=ch04&beat=<id>&q=med" shots/ch04v 1280 720 20000 10000
```

The status line shows the beat, the player's position and the test player's log. Read it:
`BOT WARP a -> b` means the test player could not walk from a to b (a gap in the floor, a collider in the way,
a closed door): fix the level, do not ignore it. `BOT TIMEOUT in until(...)` means a condition never came true.
`ERROR ...` is an exception in your beat. A chapter is done when the run ends with `"chapter":"chNN"` in
`report`, no ERROR, no TIMEOUT, no WARP, and you have LOOKED at screenshots of every area with `?ch=` (from
the player's eye: is it lit, is anything floating, are there holes, does it look like a place?).
Also run it once from a late beat (`?bot=chNN&beat=<last beat id>`) to prove that loading a save mid-chapter
works.

## Coordinates

Metres. x east, z south, y up. A part placed with `rotDeg` 0 faces +Z (south); 90 faces +X; 180 faces -Z;
-90 faces -X. Keep a district inside about 160 × 160 m and under about 350k triangles. The player is a
capsule 0.6 m wide and 1.7 m tall, runs at 6.6 m/s, jumps about 0.9 m high, climbs steps up to 0.4 m.

## District: `export default { id, name, music, room, build(w, variant, game) }`

`music` is the default theme; `room` is reverb 0 (street) to 1 (cistern). `build` places things with the
world builder `w`; it may be async. `variant` is the chapter's `variant` string (time of day, state).
`w.K` (streets), `w.U` (monuments), `w.eng.U2` (second monument set, may be undefined until its file
lands: guard with `?.`), `w.P` (props), `w.M` (materials by name).

```js
w.mood('below' | 'night' | 'dawn' | 'day' | 'cistern', overrides?)   // sky, fog, light. Below = the under-city
w.surface = 'step_stone' | 'step_tile' | 'step_wood' | 'step_sand'   // footstep sound
const h = w.add(part, x, z, rotDeg = 0, y = 0)   // place a part from K, U, U2 or P. Static meshes are merged; colliders, lamps and
                                                 // anchors come with it. h.anchor('name') -> world Vector3 | null, h.dyn('name') -> moving child
w.box(mat, [sx, sy, sz], [cx, cy, cz], rotDeg = 0, { collide = true, nav = true, tilt })   // a textured box (mat is a name in M)
w.ground(mat, x0, z0, x1, z1, y = 0)             // paving with its top at y
w.ramp(mat, width, len, rise, x, z, rotDeg, y)   // a walkable slope starting at (x, z), rising `rise` over `len` towards the part's -Z
w.blocker([sx, sy, sz], [cx, cy, cz], rotDeg)    // an invisible wall
w.water(x0, z0, x1, z1, y, { reflect })          // water surface (wading slows the player; U.patio / cistern / fountain add theirs)
w.lamp([x, y, z], { color, intensity, range })   // a light with a glow and a pool on the ground. Lamps decide where it is dark (stealth)
w.shaft([x, y, z])                               // a shaft of cold light from a grate at that point down to the ground
w.point('name', x, z, y = null, yawDeg = 0)      // a named place (y found from the ground if null). Chapters refer to these
w.zone('name', x0, z0, x1, z1); w.inZone('name', pos)
w.folk(n, x0, z0, x1, z1, { above, speed })      // n people who wander that rectangle
w.dyn(part, x, z, rotDeg)                        // a loose thing physics can knock about (parts with a body: caja, barril, cesta, cantaro, orange)
w.door(id, part, x, z, rotDeg, { locked, pins, kind, title, script, inward, swing, open, lift, needs, needsText, duende })
                                                 // a door or gate with leaves named leaf / leafL+leafR / panel (K.door, U.gate, U2.sluice ...).
                                                 // locked: the player can pick it (pins 2-6, kind 'hierro' | 'bronce' | 'plata' | 'abajo').
                                                 // script: true = only the chapter opens it. duende: reward for an optional locked cache.
w.pickup('orange' | 'duende' | 'tile' | 'key', x, z, y = null, { codex, n, name })   // 'tile' is a lost azulejo: give it a codex id
w.interact(id, [x, y, z], { label, r })          // something a chapter will let the player use (g.use(id) / g.thing)
w.sign('Calle Sierpes', x, y, z, rotDeg)         // a ceramic street sign
```

Helpers in `js/districts/lib.js` (read the file, it is short): `plaza(w, cx, cz, hx, hz, { sides, trees,
fountain, seed, lit })` with sides `'houses' | 'wall' | 'open' | null | { mouth: c }`; `alleyFrom(w, plaza,
side, c, len, { seed, lit })` (an alley is 14 m wide over its houses and starts 3.2 m outside the square);
`alley(w, x, z, 'n'|'s'|'e'|'w', len)`; `houseRow(w, ax, az, bx, bz, facingDeg, { depth, floors, seed })`;
`wallRun(w, ax, az, bx, bz, { h, mat })`; `vault(w, x0, z0, x1, z1, { y, grates })` (the root-hung sky of
Below with its grates and edge walls: every Below district needs one, or a built ceiling);
`stall(w, kind, x, z, rotDeg)`; `clutter(w, x, z, { n, kinds })`.

Rules that keep a level working:
- **Every place the player can stand needs a floor collider** (`w.ground`, `w.box`, or a part that brings its
  own: K.alley, K.floor, U.patio, U.cistern, U2 interiors). Patio and cistern have sunk pools: put no ground
  plane through them.
- **Close the edges.** Nothing may lead off into the void: walls, house rows, `vault`, blockers.
- **Nav mesh**: people walk where a floor collider is; doors are not in the nav mesh, so open a door before
  sending someone through it.
- **Light is gameplay**: where familiares patrol, leave dark stretches between lamps (a lamp lights about its
  `range` × 0.85 around it) and give them the Office's cold lanterns (`w.lamp(..., { color: 0xfff1d0 })`).
- Below districts: `w.mood('below')`, a `vault`, warm faroles, shafts of blue light, wet stone
  (`piedraHumeda`), signs with the street's name. Make each district look like its real place.
- Leave collectibles: 1 or 2 lost azulejos (`tile`, each with a codex id you add to your `js/codex/chNN.js`
  with `tile: true`), 6 to 10 duende, oranges where there is stealth, one optional locked cache.

### Parts

Materials (`w.M.<name>`, or the name as a string for `w.box`): cal, albero, almagra, ladrillo, piedra,
piedraHumeda, adoquin, losa, barro, tierra, azulejoA, azulejoB, azulejoC, yeso, teja, madera, maderaClara,
hierro, bronce, oro, plata, marmol, toldo, tela, hoja, tronco, naranja, flor, vidrio, llama, cuerda,
ceramica, negro.

**K (streets)** — `house({ w, d, floors, seed, style: 'santacruz'|'triana'|'feria', lit })` origin at the
centre of its footprint, front at +d/2, anchor `door`; `alley({ len, width = 2.6, seed, lit })` runs from
z = 0 to -len, brings its floor, anchors `start end arch door0..`; `wall({ w, h, t, mat, zocalo, coping,
openings })`; `tapia({ w, h, seed })` garden wall with bougainvillea; `window`, `balcony`; `roof({ w, d,
kind })`; `floor({ w, d, mat, border })`; `stairs({ w, steps, rise, run, mat })` climbs towards -Z; its origin is the
MIDDLE of the flight (it spans ± steps × run / 2 in z; bottom at +z on y 0, top at -z on y steps × rise): place the
landing with `h.anchor('top')`; `arquillo({ span, h, depth })` an arch with a room over the street; `door({ w, h, kind:
'studded'|'plank'|'iron', arch })` child `leaf`, anchors `lock hinge threshold` (negative swing opens to +Z).

**U (monuments)** — `arch({ span, h, depth, kind: 'horseshoe'|'polylobed'|'round'|'pointed', mat })`;
`column({ h, kind: 'nasrid'|'roman'|'pier' })`; `arcade({ bays, span, h, kind, upper })`; `patio({ w = 22,
d = 34, gateGap })` a whole Alcázar court with its own floor and pool: anchors `gate entry pool tree0..7`,
pass `gateGap: 4.9` and put a `gate` at anchor `gate` to walk through; `cistern({ bays = 7, w = 9, bayLen =
5, h = 6.5, ends: 'both'|'front'|'back'|'none' })` flooded vaulted hall with walkways: anchors `shaft0..2
niche0..13 doorFront doorBack pool`; `gate({ kind: 'real'|'postigo' })` leaves `leafL` `leafR` (postigo:
`leafL`), anchors `lock niche`; `cityWall({ len, h, towers })`; `herculesColumns({ h, gap })`; `niche({ w,
h })` anchor `seat`; `fountain({ kind: 'patio'|'wall' })`; `well()`; `giralda({ h })` the tower as a
landmark; `rootsCeiling` (use `vault`).

**U2 (second set, `w.eng.U2`)** — read the header comments of `js/monu2.js` for exact options and view any
piece with `tests/preview.html?m=monu2&v=<name>`. Options; anchors; **moving children** (reach them with
`h.dyn('name')`, or put the part in `w.door(id, part, ...)` when it has leaves or a panel):
`organ({ w, h })` seat keys top stop0-3; **keys stop0-3** (the default does not fit the nave's loft: use
`{ w: 8.4, h: 7.6 }`) · `nave({ bays, w, bayLen, h })` chapel0-6 altar door loft stairFoot crypt choir;
**slab** · `pipeRoom({ w, d, h, kind })` lever door wheel task seal path0-2; **wheel lever bellows seal**
by kind · `castleHall({ w, d, h })` chair0-2 dock door side · `cellBlock({ cells })` cellN lockN in out;
**doorN** · `registro()` stamp book stand; **book** · `nicheKing()` head lock ask; **grille** ·
`kiln()` fire door top · `potShelf({ w, rows, seed })` jar0-5 · `torreOro()` door chain top ·
`chain({ len, sag })` a b mid · `capstan()` lock chain; **drum** · `quay({ len })` steps water cargo boat;
**boat** · `rampFlight({ w, len, rise })` in out window lamp · `rampLanding({ w })` in out door post ·
`belfry()` rope0-3 pivot hatch; **bell0-3** with wrappings **wrap0-3** nested inside them
(`bell.getObjectByName('wrap0')`) · `coilWall({ len, h, seed })`, `coilCorner({ r, h, seed })` a b ·
`hoard({ r, seed })` key top ask · `sluice({ w, h })` wheel stand; **panel crank** · `banner({ h })` top ·
`checkpoint()` desk clerk barrier post0-1; **barrier** · `litter()` head bearer0-3 ·
`churchDoor({ kind: 'perdon' | 'parroquia' })` beggar ask cover door lock; **leafL leafR lid**.
Ramps: a flight climbs towards -Z to (0, rise, -len). A landing's centre is the flight's `out` + (0, 0, -w/2);
the next flight starts at the landing's `out` (-w/2, 0, 0) turned +90°. The world swings by itself any moving
child whose name contains `bell` (so also `bellows`) and spins any named `wheel`. Cell doors, the grille and
the barrier carry their collider in `child.userData.collider`; the church door's leaves have none (put a
`w.blocker` there while it is shut, or use `w.door`).

**P (props)** — `naranjo({ h, seed })`, `orange()`, `palmera`, `maceta({ kind: 'floor'|'wall'|'row' })`,
`buganvilla({ w, h })` (origin at the wall top), `farol({ kind: 'post'|'post2'|'wall'|'hanging' })` (lights;
wall and hanging have their origin at the fixing point), `candil()`, `vela({ n })`, `puesto({ kind:
'llaves'|'ceramica'|'perdidos'|'telas'|'fruta'|'antiguedades'|'afilador' })` market stall with anchors
`keeper front counter`, `toldoCalle({ len, width, y })` street awnings along Z, `barril`, `caja`, `cesta`,
`cantaro({ kind: 'cantaro'|'botijo'|'lebrillo'|'tinaja' })`, `silla`, `mesa`, `tendedero({ len })`,
`placa({ text })`, `tapaNo8do()`, `rejilla()`, `cajetin()`, `moto()`, `llavero()`, `llaveGrande({ kind })`,
`campana()`, `piedraAfilar()`, `compuerta({ w, h })` child `panel`, `azulejoPerdido({ n })`.

Characters (`g.spawn(id, kind, at, { seed, name, sex })`): espe, madeja, maese, inquisidor (Fray Lucero),
familiar (`{ seed }`), amolao, chiflo, tieso, mendigo (`{ seed }`), vieja, folk (`{ seed, above, sex }`), and the
ones who are not people: lagarto, giganta, cabeza, susona, mateo (the last three do not walk). A named actor
is dressed by its **id** when the cast knows it, whatever the kind: use the ids `remedios`, `paqui`, `nino`
(el Niño de las Monedas), `seno` (la Seño), `encarna`, `ortiz`, `benitez`, `tiodelcandao`, `lucero`, with the
nearest kind as fallback (`g.spawn('ortiz', 'familiar', ...)`). Poses: `kneel pick throw sit hurt down hold
point`, and `play listen` (maese), `bless` (inquisidor). STORY.md's "Estrafalarios" table says what each
looks like and what each cannot help doing: stage it.

**The Holy Office has the role of the police of Below, in classic scarlet** (STORY.md has the whole
translation: ranks, dress, arms, procedure, vocabulary). Role, not costume: the classic red robes of the Inquisition (scarlet sotana to the feet, muceta, fajín,
hood or sombrero de teja, the green cross), the venera instead of a badge, a rapier worn over the sotana,
daggers and halberds, lanterns on poles; no modern police gear, no soldiers' or musketeers' dress, and no
firearms anywhere. The engine already does this for every enemy of kind `familiar`, so do not script
it again: they say police lines aloud as their state changes («¡Alto! ¡Santo Oficio!», «Documentación»,
«¡Las doce, y sin novedá!»; ids `ortiz` and `benitez` have their own), blow a whistle, draw steel and swing
the rattle that is their siren when they give chase, their lantern flashes red and white, and being caught by
one is an arrest («Detenía»). Give `g.enemy(..., { mute: true })` to one who must keep quiet in a scripted
scene. What is yours to stage: patrols **in pairs**, a checkpoint asking for the cédula (`U2.checkpoint`,
with halberdiers), a street closed off (SANTO OFICIO · NO PASAR), SE BUSCA edicts of Espe, a denunciation
letterbox at a corner, fines, the patrol sedan chair with its lantern. The second monument set has the pieces
(sizes in metres; anchors; moving children): `U2.cordon({ len })` posts and printed tape along X, origin mid
(a, b; the tape blocks walking) · `U2.wanted({ stage: 1..4, seed })` an SE BUSCA edict of Espe, 0.6 × 0.85,
back at the origin, faces +Z: lay it against a wall · `U2.patrolChair()` the patrol car, 0.95 × 2.6, poles
3.9 long (bearer0, bearer1, door, beacon, inside; child **beacon**: flash it with `.visible`) ·
`U2.furgon()` the prisoners' cart, 1.8 × 2.85 × 3.9 (in, lock, shaft, back; child **door**, +rotation.y
opens) · `U2.buzon()` the denunciation letterbox (slot, ask) · `U2.frontDesk({ w })` the station's desk
(clerk, queue0-3, number, board, bell) · `U2.badgeSign({ w })` the station's enamel sign with a lamp (child
**lamp**).

**Pieces a district puts down by hand**, light on phones by themselves: `cajon(M, w, h, d, seed)` a crate board by board and
`fardo(M, w, h, d, seed)` a pallet of tied files, `camastro(M, l, d, h)` a bed with its mattress, pillow and blanket (js/cantos.js; all with their collider) · `farolOficio(M, glass, h, s)` the
Office's lantern on its pole, without lamp or collider · `brasero(M, k)` a brazier whose child **llamas** can be hidden ·
`fuego(w, h)` a fire that moves and always faces the camera: hang it on any part, one draw · `espadas(M, w, n, m, [x, z], rnd)` swords leaning in rows and in a heap (js/forja.js). Do not make lanterns
and flames out of boxes any more.

## Chapter: `export default { title, sub, district, variant, music, start, caught, setup(g), beats: [...] }`

```js
{ id: 'raid', at: 'stallPaqui',          // at: the named place where the player starts if the game is loaded into this beat
  setup(g) { ... },                      // put the world as this beat needs it. See the rule below
  async run(g) { ... } }                 // the beat itself; when it returns, the next beat starts and the game saves
```

**The setup rule.** A player can die or quit and come back at the start of any beat. Then the district is
built fresh and the game calls the chapter's `setup(g)` and then every beat's `setup(g)` from the first up
to the one being loaded, and none of their `run`s. So each `setup` must put in place what earlier beats'
`run`s would have left: doors opened (`g.door(id).open()`), people in their new places (`g.spawn` again
with the new place), people gone (`g.despawn`), flags. `g.spawn` on someone who already exists leaves them
where they stand during normal play and moves them only when loading (`g.resuming`), so calling it in
`setup` never makes anyone jump. Things given with `g.give` and flags are in the save already.

**Never block forever.** Everything the player must do needs a way the test player can do it: `g.reach`,
`g.use`, `g.through` and `g.lockpick` are played automatically. For `g.until(fn, { bot })` give a `bot`
function that makes it true (move the hint, set the thing) or it will time out in testing.

### The script language `g`

Places (`at`) are: a district point name, a door id (its lock), `'@actorId'` or `'@player'`, `[x, y, z]`, or
a Vector3. `g.pt(at)` gives the Vector3.

```js
// telling the player
g.objective('Texto', at?)                 // the line at the top left, and a marker at a place (null clears)
await g.reach(at, { r = 2.4, marker })    // wait until the player gets there
await g.use(id, { at, label, r })         // wait until the player uses something (makes it at `at` if the district did not)
await g.through(doorId)                   // wait until the player has that door open (picking it if locked)
g.thing(id, at, 'Etiqueta', async g => {...}, { once })   // something optional the player may use while it exists
g.toast('Texto'); await g.title('Texto', 'subtítulo'); await g.letter('Título', 'cuerpo')
// talk (ink)
await g.say('knot')                       // play a knot of story/chNN.ink with automatic dialogue camera
g.say('knot', { free: true, cam: 'keep' })   // lines over play: the player keeps control (tag each line # auto:4)
await g.line('Espe', 'Texto.'); const i = await g.choice(['Uno', 'Dos']); g.bark('@ortiz', '¡Alto!')
// people
const a = g.spawn(id, kind, at, { pose, follow, seed, name, hidden })   // an Actor
a.walkTo(g.pt(at), { speed, wait })  -> Promise      a.follow(g.player, { dist, speed })     a.stop()
a.face(target | yaw)   a.setPose('sit' | null)   a.hide(true)   a.teleport(g.pt(at))   a.setTalk(true)   a.pos, a.head
g.despawn(id, ...)
const e = g.enemy(id, 'familiar', at, { route: ['p1', 'p2'], sight = 15, fov = 105, run = 5.4, wait, hear, keen, passive, sweep })
e.aware (0..1)   e.state ('patrol' | 'suspect' | 'chase' | 'search' | 'stunned' | 'lured' | 'still')   e.calm()   e.stun(sec)   e.setPassive(true)
g.calm(); g.noise(at, r)                 // settle every pursuer; make a sound they come to
g.safe(true)                             // pursuers cannot catch the player (scripted chases that must not fail)
const s = g.serpent({ length, speed })   // the Cuélebre: s.teleport(pos, dir) s.hunt(target, speed) s.charge(target) s.sleep() s.stun(sec) s.mood = 'grant'
// camera and staging
await g.cine(async () => { ... })        // a scene to watch: bars, no control, no HUD; all restored after
g.shot(from, to, { fov, move: [x, y, z] })   // hold a shot (inside a cine). g.release() gives the camera back
g.place(at); await g.walk(at, { run })   // put / walk the player somewhere (inside a cine or a fade)
await g.fadeOut(sec); await g.fadeIn(sec); g.shake(0.3); g.mood('below', overrides)
// things
g.give('orange' | 'duende' | 'key' | '<item name>', n, { name: 'Texto del aviso' }); g.has(kind, n); g.take(kind, n)
g.flag('name'); g.flag('name', value)    // read / write a saved flag (the ink VARs of the same name follow)
g.codex('id')                            // unlock a codex entry (add it to js/codex/chNN.js)
const ok = await g.lockpick({ pins: 4, kind: 'bronce', title: 'Texto', time: 40, reverse: false, id: 'ch03/arco' })   // the lock game; id is its line in BOOK (js/lock.js): type and difficulty
g.door(id).open() / .close() / .lock() / .unlock() / .isOpen
g.fx('seal' | 'hit' | 'impact' | 'light' | 'water' | 'arrow', at, { scale }); g.burst(at, { n, color, speed, life })
g.sfx(name, at?); g.music(theme); g.loop(name, on, at?)
await g.wait(sec); await g.until(() => cond, { bot, label }); await g.fail('Texto'); await g.shop()
g.player (pos, light 0..1, control, setPose, faceTo)   g.world   g.actors   g.state   g.bot   g.resuming
```

Stealth: a pursuer sees the player inside its cone, in line of sight, and from farther the more lit the
player is (`g.player.light`, from the district's lamps; the candil, once Espe has it and lights it with Q,
makes her lit). Running is heard; walking (C) is not. A thrown orange (F / right mouse) lands with a noise
that draws them, and stuns one it hits. Caught means the beat restarts: keep beats short enough (2 to 5
minutes) that this is fair, and set `caught: { familiar: 'Texto' }` for a line that fits your chapter.

Sounds (`g.sfx`): step_*, jump, land, pin_set, pin_fail, lock_open, lock_shut, door_creak, door_slam,
gate_slam, key_jingle, pick_orange, throw, splat, pot_smash, barrel, crate, coin, tile_get, bell,
bell_small, chiflo (the grinder's flute), grind, alert, lost, caught, hiss, roar, splash, rush, wind_gust,
heartbeat, quest, chapter, stone_move, spark, lagarto, organ_note, organ_chord, organ_wrong, bell_toll,
staff, wish, wings, edict. Loops: water, fountain, crowd, wind, grind, cicadas, drips, river, organ_wind.

Music. The sheet of who plays where, beat by beat, is `tools/music/CUES.md`; the pieces and the player are in
`tools/music/` and `js/audio.js`. The chapter's `music` is the **bed**: a playlist that goes on under everything.
A script only says where the drama leaves it:

```js
g.music('hilo')                       // a scene: takes over, and hands back to the bed when this beat ends
g.music('organo', { hold: true })     // ... or when another cue is asked for
g.music('bed')                        // hand back now
g.music('silence', { sec: 9 })        // nothing for nine seconds, then the bed; { sec: 0 } is until the beat ends
g.music('st_key')                     // a stinger over whatever plays
g.music('titulo', { now: true })      // do not wait for the phrase to end (also { fade: seconds }, { level: 0..1.2 })
```

- Places (they change the bed): menu, cuaderno, arriba_noche, nadie, jueves, abajo, muerte, banos, claustro, triana,
  castillo, giralda, sierpes, arenal, final, agosto.
- Scenes: titulo (the theme), hilo (Madeja, loss, the bond), organo (Maese Pérez), mendigos (the beggars' gate),
  piedra (a gate is shut), juicio and cabeza (Lucero, quiet), inquisicion (the march), cuelebre (it speaks), sigilo
  (hiding), adios (farewell), bulla (a comic rush). Urgent, they cut in: persecucion, afiladores, sierpe_furia.
- Stingers: st_reveal, st_key, st_shut, st_loss, st_end, st_joke, st_knock. st_seen plays by itself.
- By themselves: strings and a pulse come in with suspicion, nearness and pursuit; the music steps back while people
  talk; calm changes wait for the end of a phrase. `g.audio.cueLog` lists what played, when, and in which beat.

### Dialogue: `story/chNN.ink`

One knot per conversation, ended with `-> END`. A line is `Nombre: texto`; a line without a name is
narration. The name picks the actor who talks (their id, or the cast name: Espe, Madeja, Maese Pérez, Fray
Lucero, El Tieso, El Lagarto, La Giganta, La Vieja del Candil, Don Amolao, La Cabeza, Susona, Mateo, El
Cuélebre; any other name is shown as written and needs an actor with that id in lower case to be filmed).
Choices are ink choices (`* [Texto]`). Variables declared with `VAR` are saved as game flags of the same
name, and flags the game already has are copied in before a knot runs. Tags after `#` on a line direct it:

```
# sfx:coin   # music:organo   # pose:madeja:kneel   # pose:madeja   # face:madeja:espe   # look:lagarto:espe
# shot:camPoint:@madeja:40   # cam:auto   # wait:1.2   # shake:0.4   # fx:seal:gate   # auto:4
# flag:name:value   # codex:id   # give:duende:2   # walk:madeja:door   # hide:chiflo   # show:chiflo
# door:gate:open   # glow:cabeza:1   # fade:out:1
```

Writing: andaluz, STORY.md's voices and manías. Aim for 80 to 130 spoken lines a chapter. Give choices that show who Espe is;
a few should set flags that a later chapter reads (list the ones you add in your report).

### Who looks at whom, and from where (`js/encuadre.js`)
You do not have to place a camera for a talk. While a knot runs, the speaker and the one spoken to turn to each other,
and each line gets a shot that shows the speaker's face and, if there is room, both of them, always from the same side.
`# shot:` is for showing a thing or a place: it lasts one line and then the talk is framed again.

## Hard things written in Sculta (`tools/sculta`)

Chests, knives, locks, tools: each is one `.sculta` file there (Z up, metres, front to -Y; `LOD` is 0 near, 1 middle, 2 far). `node tools/sculta/hornea.mjs`
bakes them all into `assets/props/formas_f.glb` and `s/formas_l.glbz` (a second or two); `node tools/sculta/hornea.mjs NAME` only draws a preview. They wear the
materials of `js/mats.js` (the name in `mat("…")`), with uv in metres and the grain along each board. In a builder of `js/props.js`: `FM.put(b, 'NAME', x, y, z, …)`. In a district:
`P.forma('NAME', { s, as: { plata: 'hierro' }, solid: true })`; `solid: [w, h, d]` gives it a box of its own. A name in `mat()` must be one the loader knows (`js/objetos.js`).
Sculta 0.6 says a mesh is closed even when small balls joined to a thin ring have spoilt it: look at the preview, and keep such things as parts of their own.

Made in code, with any size: `P.estante` (shelves full of files or of books, `js/libros.js`), `P.escritorio`, `P.palet`, `P.mostrador`, `P.cajon`, `P.arca`, `P.banca`, `P.tablon`, `P.sillar`.
All of them are solid: before you put one down look that it does not stand in a doorway.

## Everything solid (`js/solido.js`, `tools/solid.mjs`)
Parts bring their own collision boxes. Whatever they do not cover and stands between 0.34 and 1.62 m above the ground
gets boxes worked out from what is drawn, kept in `assets/solid/<district>_<variant>.json` (low, med) and `.fino.json`
(high, ultra). **After building or moving anything run** `node tools/solid.mjs` (one minute; `--check` says what is out of date).
A box that would cut the way to a point, a door or a pickup is left out and printed as "taken out".
Add `&solid=live` to the address to work them out while the game loads, `&solid=0` to play without them.

## What a finished chapter has

1. A district that looks like its real place, lit, closed, with collectibles and at least one optional corner.
2. 5 to 9 beats with different kinds of play (walk and talk, stealth, a chase, a lock, a physics or
   timing puzzle, a choice), 15 to 25 minutes for a first-time player.
3. Dialogue in andaluz in the voices and with the manías of STORY.md, compiled without errors.
4. A clean run of the test player from the start and from the last beat, and screenshots you have looked at.
5. Codex entries for the real places and legends you used, in YOUR chapter's file `js/codex/chNN.js`
   (`{ id, kind: 'legend' | 'person' | 'place', title, text, real, tile? }`, Spanish; `real` says only what you
   are sure is true; prefix ids of lost azulejos with `tile_`).

## Shared files

Many authors work at once. You own your district file, your chapter file, your ink file and your codex file.
Everything else is shared: `js/*.js` at the top level, `js/districts/lib.js`, `ENGINE.md`, `STORY.md`,
`js/chapters/index.js`, `index.html`, `css/`. Do not restyle, reformat or rewrite a shared file. If a bug in
one blocks you, fix it with the smallest exact replacement you can (another author may be changing other
lines of the same file at that moment), keep every existing call working, and list the fix in your report.
If what you need is a feature and not a bug fix, build it in your own files.

Paqui's lost-property stall follows Espe ("it is wherever you last lost something"): from chapter 4 on, put a
`stall(w, 'perdidos', ...)` near the start of your district with Paqui (`g.spawn('paqui', 'folk', ..., {
seed: 7, name: 'Paqui' })`) and `g.thing('shop', '@paqui', 'Comprar', () => g.shop())` in the chapter `setup`,
so the player can spend duende in every chapter.

## Breath (js/aliento.js)
Running spends five tiles, one each 1.7 s (half as fast while someone hunts her), and they come back while she walks. With none left she goes at 2.6 m/s for 4 s. `player.breath.k` makes them last longer in a scene (chapter 10 uses 0.32), `player.breath.full()` gives them all back. Scripted walks and the test player do not spend it; `?bot=..&aliento=1` makes the test player pay too. A chase must slow down while `breath.tired > 0`, or nobody gets away.

## What comes ready made (`tools/hornea.sh`)
Some things that the game can work out by itself at every start come ready in files, because a phone needs seconds for them:

| File | What it is | Made from |
|---|---|---|
| `assets/astc/*.astc`, `js/astc_lista.js` | textures as a phone's card reads them, a quarter to a ninth of the memory (`js/astc.js`, `tools/astc/LEEME.md`) | the pictures of `assets/mat` and `assets/props`, and what `js/mats.js`, `piel.js`, `people.js` and `props.js` paint |
| `assets/alcance.bin` | how far each body and head reaches, which clothes are laid on (`js/alcance.js`) | the meshes of `assets/people` |
| `assets/pocos.bin` | fewer triangles for what people wear, for the lowest setting (`js/pocos.js`) | bodies, heads, hair, garments, and what the people of the street carry |

The first three go together: `assets/astc`, `assets/alcance.bin` and `js/astc_lista.js`. Each piece carries a number made from what it came from. If that has changed, the game works the piece out on the spot, as before, and says so in the console with a line that begins with `astc:` or `alcance:` (for `pocos.bin`, `cuenta.missed` of `js/pocos.js` has the list).
Nothing breaks, but it is slower: after changing a body, a head, a picture or a painter, run

    bash tools/hornea.sh

and commit what it leaves. It makes again only what has changed. A picture (WebP) is the exception: the game cannot see that it has changed, so do not forget it.
`?astc=0` in the address makes a phone read the WebP pictures. A computer always does: its card has no ASTC.

### What a phone draws of a place (`tools/llano.mjs`)
On the lowest setting the still world is not drawn as on the others (`js/lote.js`), but from a list worked out beforehand: `assets/llano/<place>.bin`, read by `js/llano.js`. For each spot of 4 m where the camera can be, it says which bunches of some 30 triangles are seen from there,
in one of four measures (within 4 m, 12 m, 28 m, and beyond: strayed at most 8, 18, 45 and 80 mm from the shape). A street of 1.3 million triangles is then 15 to 60 thousand in the picture, in as many orders as there are teams of materials (`js/llanas.js`).
It also says which boxes of air (3 m) are seen from each spot: `world.llano.sees(x, y, z, r)` is false when walls hide a point from the camera. Loose things that nobody can see are not drawn (`shows`, used in `js/lote.js`).
The file holds no shapes, only which corners and triangles of the pieces are used: the game builds the place as always. It knows each piece by a mark, made from its material, its counts and where three of its corners lie (to 2 cm). A piece that is new or was moved is drawn in the old way beside the list, and the console says so;
when more than one in twenty do not fit, the whole list is refused and the place is drawn in the old way: right, but five to ten times heavier. What was taken away may leave a hole where it hid something. So after touching a place (a new one: `handoff/rendimiento/LISTAS.md`):

    node tools/llano.mjs ch01 ch03      # the chapters that play there; BASE=address of the served game; 3 to 25 minutes each on a good card. --check says which files are out of date

It needs Python with numpy and the meshoptimizer library that comes in Blender (`BLENDER=` its folder). It plays nothing: cameras of the story that stand where nobody can walk are listed in `tools/llano/ojos/<place>.json` (`world.llano.lost` has those that a run found; `prueba.py` says how much of the picture is missing from places that were not looked from).
A bar or a slat never strays by so much that it is gone; in a very full spot (over 85 thousand triangles all round) the least seen of the small things are left out. What glows (a paper lantern, a flame) is kept however small it is.
Loose things (doors, lanterns, pots) have a plain shape too, from 8 m on: `js/aleja.js` makes it at the start. And on this setting no wall loads its relief or its shine (`flat` in `js/mats.js`), since `js/llanas.js` shows neither.
`?llano=0` puts it off. A place where rays are cast on what is drawn (`w.keepShapes`, ch12) does without it.

### What a phone squeezes by itself
**The press** (`js/prensa.js`). Signs, posters, dishes, cloth: pictures that a canvas paints or that have no file in `assets/astc`, and the relief and shine of the people. As soon as three.js has sent one, a shader makes the ASTC blocks on the card and the texture keeps a quarter of its memory. Nobody has to call it, and it does nothing on a card without ASTC.
- It tries each picture first. Lettering cut out in the air, with several colours and holes in one block, would come out frayed: if that happens in more than 5 % of the blocks where something is seen, the picture stays as it was. Signs on a ground of their own come out well. Normals and roughness have a stricter limit (1.5 %), and those that keep something in their alpha stay as they were.
- What is painted a third time (a clock, a screen) stays as it was too. Pictures under 256 points are left alone.
- At the start it squeezes a small picture and reads it back; if the card does it wrong, it turns itself off with a console line that begins with `prensa:`.
- In the console, `(await import('./js/prensa.js')).PRENSA` says how many it did (`n`), how many it left (`kept`) and the megabytes `before` and `after`.

**Half floats** (`js/medias.js`). The faces' expressions (morph targets) go to the card as half floats and the page lets go of its own copy of that table.

`?prensa=0` and `?medias=0` turn them off, for comparing.

## What each quality draws
low, and med on a phone: the light shapes (`Q.detail` 1). med on a computer: the fine shapes of js/fino.js near the camera and the plain ones beyond 16 m, dense people, dense street pieces. high and ultra: the same with bigger pictures and more sides.
What `w.box` puts down gets its edges worn when the place is finished (`gasta()` in js/cantos.js): within reach the
near drawing is cut stone by stone, wood follows the length of the piece, and a low slab that goes all round a taller shaft becomes its
moulded foot or impost. The far drawing and the shadow keep the plain box, and so does whatever nobody can come close to.
`{ rota: seed }` breaks a box like a fallen stone. A hole in the paving has to be given to `firme()` too, or the solid ground is drawn over it.
