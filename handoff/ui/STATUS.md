# Interface (menus, plaques, lock panels): state at handover

Paths are relative to the repository. The game is `llavise/`; nothing in this folder is loaded by it.

## What the player asked, in their words
1. "las pantallas de entrada y de capitulos son muy simplonas, y la fuente no es muy buena. mejora todo esto y más que se te ocurra"
2. "haz que el estilo y los menús, asi como los juegos como la cerrajería, tengan un estilo andaluz con estrellas de ocho puntas, azulejos y demas, para el título y palabras importantes usa azulejos como estan escritos los nombres de las calles de Sevilla, en esa fuente"
3. "haz los menús y las cerrajerías más realistas" (after seeing the lettering sheet and the restyled lock)

The coordinator's brief for 3: the vocabulary stays (tile plaques in Vidaloka, eight-pointed stars, Triana palette, the key); the RENDERING changes, from flat
vector to objects that look photographed in the game's world. "Ceramic that is ceramic" (bevels, tiles slightly out of true, gloss that slides with pointer or phone,
crackle, pinholes, chips to red clay, hand-painted cobalt, dirty lime grout, whitewashed wall, lantern light from one side, the plaque's shadow). Key and buttons in forged
iron or worn brass; codex an actual notebook; settings an engraved brass plate with real sliders and switches (or tiles); chapter list a real tiled wall, emblems in
cobalt, locked ones unpainted biscuit. "In the world, not over it": the title plaque hangs on a wall of the title's 3D scene, lit by it, with the menu as physical objects
(try two: a locksmith's key board with tags, or a column of small house-plaque tiles; keep the better); the chapter plate a real plaque the camera pushes in on.
"Legibility first where people read". It must be the game's own renderer, never a second WebGL context while the game runs (`tests/ui.html` may use a fallback one).
Interface bitmaps under about 24 MB decoded on quality low, freed when not shown.
`handoff/ui/realista/` holds the first, unfinished version of the kiln: history, do not copy it back.

## DONE: passes 1 and 2 (in `llavise/`, this is what the game shows)
- `js/azulejo.js`: `rotulo` (one capital per tile), `losa` (one slab), `logoSVG`, `paintLetter` (canvas). Outlines in `js/letras.js`, generated from Vidaloka by `handoff/ui/tools/mkletras.py`.
  `rotuloSVG` / `losaSVG` also return `W, H, rects` (each tile's place in drawing units), added for pass 3 and unused by the game so far.
- `css/ui.css` (its header lists the reusable pieces), `js/ui.js`, `js/emblems.js`, `index.html` (static copy of the logo: run `node tools/build_logo.mjs` after changing logo or letters), fonts in `fonts/`.
- Locks: `css/lock.css`; in `js/lock.js` only looks: import of azulejo, plaque title and card heading, `kit()` functions `plate`, `star` (new), `dial`, `point`, and the canvas ground made partly clear.
- Why these letters: Sevillana's capitals are swashes, unreadable one to a tile and unlike the upright roman of the street plaques. Vidaloka is condensed, high contrast, small serifs, brushy ends.
  Text face Ibarra Real Nova: revives Spanish type of the 1770s-80s, calmer than Texturina. Comparison: `frames/comparativa_letras.jpg`.

Verified, all in headless Chromium with software rendering: `chk.sh` "modules checked"; `node tests/lock_solve.mjs` "all locks open"; real game title (PC, phone portrait and landscape), chapter 3 plate,
dialogue, pause; about 20 screens in `tests/ui.html`; lock panels in `tests/lock.html` (pasadores, palancas, guardas, candao, de oido, la trece); keyboard navigation with reduced motion.
(Passes 1 and 2 are history: pass 3 below replaced their looks.)

Left over from pass 1, in files of other streams (fonts Texturina and Grenze Gotisch are no longer shipped):
- `js/chapters/ch12b.js` line ~89, credits: use `['Ibarra Real Nova', 'José María Ribagorda · SIL OFL'], ['Vidaloka, en los azulejos', 'Cyreal · SIL OFL']`.
- `js/districts/jueves.js` line ~268, sign: `"Ibarra Real Nova", Georgia, serif` (until then it falls back to Georgia).
- `js/props.js` `P.placa` (~549-566): draw its letters with `paintLetter` from `js/azulejo.js` instead of bold Times, one per 0.14 m tile, ochre band and star corners as in `rotuloSVG`.
- `p/` and `desktop-llavise/frontend/` hold copies of the older interface: sync them.

## DONE: pass 3, photographed (this is what the game shows)
Every surface of the interface is a still picture rendered in Blender/Cycles, light from the upper left, warm. Nothing is fired at run time.
**How the pictures are made** (all under `llavise/tools/`):
1. `horno_export.html/.mjs` runs the kiln (`js/horno.js`) in a headless browser and writes height, colour and glaze maps of the tiles, letters and engravings. 2. `horno_blender.py` builds the objects and renders them (orthographic,
1 css px = 0.01 unit; pieces by name: muro, muro_v, cal, nogal, laton, papel, boton*, llaves, visor, tramos, ganzua...). 3. `horno_pack.py` cleans alpha and shadows and writes WebP into `llavise/assets/ui/` (48 files, 1.74 MB).
`js/horno.js` and `tests/horno.html` are still needed: `tools/pared/export.html` uses the kiln too. `tools/horno.html/.mjs` were removed.
**How they are used**: `css/ui.css` is edited by hand. `.panel` is a fixed frame (nine-slice on `::before`), `.p-b` inside it scrolls, `.p-foot` holds the buttons. `js/azulejo.js` composes `rotulo()` and `losa()` on a small canvas from the photographed
letters (atlas, losa, tinta). Title screen: the plaque, a key and the options on one lime wall (`muro`, `muro_v` upright). Pause: labelled keys on an iron bar; **a new entry needs only `this._btn('mbtn', 'Plano', ...)`**, the key and tag come by themselves.
Settings: engraved brass. Chapters: tiles on lime, biscuit when locked. Codex and journal: a notebook. Shop: papers pinned on walnut. Memory: at most about 10 MB decoded per background, one or two on screen, freed when hidden.
The boot screen now uses `assets/ui/muro*.webp`, so `assets/placas/titulo*.webp` are not used by it any more. The title's 3D scene is fully hidden by the wall: `js/main.js` skips its rendering while `ui.covered` (one line), and the scene itself could be dropped to load faster.

**Checked** (headless Chromium with the laptop's card, port 8813): every main screen at 1280x720, 1920x1080, 412x915 and 915x412 with the final pictures; contrast measured on pixels, 601 words in the menus and 239 in the locks:
4.5:1 or more, except words that are dimmed or covered by an open screen, the gauge of "la trece" while it is switched off (2.5 to 4.4), and "La puerta" in the chapter list held sideways, a hair under 4.5 until the list is scrolled; no touch target under 44 px; keyboard through all menus; no running animation with reduced motion; in the real game: boot, title, chapter 3 card, HUD, pause and back (PC and phone upright).
**Not checked**: a physical phone, a gamepad, the epilogue plate. Credits, ending, caught, letter, narration and barks were looked at with draft pictures only.
**Not done**: sliding gloss with pointer or tilt; a plate the camera pushes in on for each chapter.

## Tools (`handoff/ui/tools/`)
Need Node with playwright and the game served at http://localhost:8801 (`python -m http.server 8801` inside `llavise/`). On Windows replace the Chromium flag `--use-angle=swiftshader` (software) by `--use-angle=d3d11`. Create the output folders first.
- `multi.mjs name:dev ...` screens of `tests/ui.html` into `h/`; dev d, p, l (PC, phone portrait, landscape); names menu, allch, plate, load, pause, settings, line, choice, hud, codex, shop, letter, journal, caught, credits.
- `real.mjs title|ch d|p|l` the real game into `final2/`. `locks.mjs "ch01/postigo:d:x:Title"` lock panels into `final2/` (third field `card` shows the how-to card). `nav.mjs` keyboard test (writes to `final/`).
- `page.mjs url out w h scale`, `snap.mjs` one page. `grid.py out.png height files...` contact sheet (Pillow). `sheet2.html` the lettering comparison: it expects `./js` and `./fonts` beside it, plus the rival fonts below.
- `mkletras.py` needs fontTools and Vidaloka.
Fonts, all SIL OFL, from the npm registry: `@fontsource/vidaloka`, `@fontsource-variable/ibarra-real-nova`; rivals `@fontsource/sevillana`, `playfair-display`, `bodoni-moda`, `old-standard-tt`.
Poly Haven and ambientCG (CC0 scans of plaster, walnut, brass, paper) were blocked by the container's network. On the player's PC they may open: real scans would improve the fixed materials of step 4.
