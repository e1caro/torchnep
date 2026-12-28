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
Division of work: another helper owns the INSIDE of the lock picture (real 3D). This stream owns `css/lock.css` and the panel round it. Do not touch the drawing code in `js/lock.js`.

## DONE: passes 1 and 2 (in `llavise/`, this is what the game shows)
- `js/azulejo.js`: `rotulo` (one capital per tile), `losa` (one slab), `logoSVG`, `paintLetter` (canvas). Outlines in `js/letras.js`, generated from Vidaloka by `handoff/ui/tools/mkletras.py`.
  `rotuloSVG` / `losaSVG` also return `W, H, rects` (each tile's place in drawing units), added for pass 3 and unused by the game so far.
- `css/ui.css` (its header lists the reusable pieces), `js/ui.js`, `js/emblems.js`, `index.html` (static copy of the logo: run `node tools/build_logo.mjs` after changing logo or letters), fonts in `fonts/`.
- Locks: `css/lock.css`; in `js/lock.js` only looks: import of azulejo, plaque title and card heading, `kit()` functions `plate`, `star` (new), `dial`, `point`, and the canvas ground made partly clear.
- Why these letters: Sevillana's capitals are swashes, unreadable one to a tile and unlike the upright roman of the street plaques. Vidaloka is condensed, high contrast, small serifs, brushy ends.
  Text face Ibarra Real Nova: revives Spanish type of the 1770s-80s, calmer than Texturina. Comparison: `frames/comparativa_letras.jpg`.

Verified, all in headless Chromium with software rendering: `chk.sh` "modules checked"; `node tests/lock_solve.mjs` "all locks open"; real game title (PC, phone portrait and landscape), chapter 3 plate,
dialogue, pause; about 20 screens in `tests/ui.html`; lock panels in `tests/lock.html` (pasadores, palancas, guardas, candao, de oido, la trece); keyboard navigation with reduced motion.
NOT verified: a physical phone, a gamepad, the epilogue plate, plaques over a real daytime scene, the lock family "la cadena" after the restyle.

Known small defects: "Automatica" is tight in its button on phones (settings); in the journal on phones the heading touches the "Ahora" box (add a margin above `.j-obj`).

Left over from pass 1, in files of other streams (fonts Texturina and Grenze Gotisch are no longer shipped):
- `js/chapters/ch12b.js` line ~89, credits: use `['Ibarra Real Nova', 'José María Ribagorda · SIL OFL'], ['Vidaloka, en los azulejos', 'Cyreal · SIL OFL']`.
- `js/districts/jueves.js` line ~268, sign: `"Ibarra Real Nova", Georgia, serif` (until then it falls back to Georgia).
- `js/props.js` `P.placa` (~549-566): draw its letters with `paintLetter` from `js/azulejo.js` instead of bold Times, one per 0.14 m tile, ochre band and star corners as in `rotuloSVG`.
- `p/` and `desktop-llavise/frontend/` hold copies of the older interface: sync them.

## STARTED: pass 3, realistic (nothing of it is in the game yet)
Files in `handoff/ui/realista/`, same subfolders as `llavise/`; copy them back there to continue:
- `js/horno.js`, "the kiln". `tiles({svg, w, h, rects, W, pad, seed, mono, raw})` turns a drawing into maps (relief in pixels, colour, occlusion/roughness/metal, glaze); `photograph(renderer, sheet)` lights them
  once with MeshPhysicalMaterial + clearcoat into a render target and reads the picture back, saving and restoring the renderer's state; `drop()` adds the shadow on a clear ground; `maps()` gives textures for a
  mesh in the world; `cool()` frees the lights. `mono: 0.93` paints an emblem all in cobalt; `raw: true` gives biscuit with the drawing scratched in.
- `tests/horno.html`: plaques and emblems. `tools/horno.html` + `tools/horno.mjs`: fixed materials (lime wall, walnut, brass, paper, leather, glazed buttons, star boss, slider knob, switch on/off, slider slot, key,
  star-and-cross frame) written to `llavise/assets/ui/*.webp`. The first set came to about 640 KB; not kept, run the script.

State: ran once. `frames/realista_*_primera_coccion.jpg` show that FIRST firing: the ceramic and the key convince; the faults seen were light too sepia, no visible gloss, brass too dark, brush streaks too
regular and always horizontal, pixelated ink edges, the wall pattern repeating twice, the skull tile losing its cobalt ground. **All of these were then changed in the code, and that version has NEVER been run**: look at it first.
Unmeasured properly: time per plaque (0.05-0.4 s each on an overloaded machine, 2.7 s for the first, which includes compiling the shader).

### Design for the rest, in order
1. Run and judge the corrected kiln; tune `studio()` and the tone curve in `photograph`.
2. Bitmaps made at run time: a MutationObserver on `#ui` finds new `.rotulo` and `.tile` elements, fires them one per frame at their measured size (device ratio capped at 2, 1.5 on low), lays the canvas over the SVG
   (which stays for layout and label) and fades it in. Cache by text and width; free unused ones above 24 MB (12 MB on low). `.rotulo` then drops its CSS shadow. Renderer: `eng.gfx.renderer`, or a lazily made one in `tests/ui.html`.
3. Sliding gloss: one cheap CSS layer, a radial gradient fixed to the viewport, blended, moved by `--gx/--gy` from pointer or device tilt. Off with reduced motion.
4. Fixed materials through `css/ui.css`: pause and shop on walnut with the star frame (`marco.webp`, 288 px, slice 96, `round`); settings on brass with dark engraved text, `carril`, `perilla`, `palanca_on/off`; codex on
   paper with a leather border and ribbon, dark ink; chapter list on the lime wall; dialogue on a paper strip with a brass edge, dark ink; HUD keeps its dark ground with a brass edge. Buttons: border image, slice 36 fill
   (240 x 144 with 12 px of shadow margin). Menu entries become small `losa` plaques, the brass star marking the chosen one. A white glazed button is still to be painted for the selected segment.
5. `css/lock.css` in the same materials: gauge zones as glazed tiles, brass knob, how-to card on paper.
6. Loading: a baked logo in two pictures, biscuit and glazed, the second uncovered tile by tile.
7. Title in the world, new `js/fachada.js`: a wall slab standing in the title scene of Santa Cruz (`titleCam` -1.25, 1.5, 10.6 looking at -1.6, 3.6, -14, fov 40), about 2 m from the camera, over the left half (most of the width on a phone
   held upright), with the plaque as a mesh using `maps()`, a key mesh, and the options as small plaque meshes. The DOM buttons stay on top, invisible, placed by projecting the meshes each frame, so keyboard, touch and labels
   keep working. Never change the NUMBER of lights (every material would recompile): add a lamp to the district's list, or drive the idle `gfx.pKey`. Free its textures on leaving. Build the key-board variant too and compare.
8. Chapter plate: the same plaque mesh, the camera pushing in.
9. Before/after pairs: title (PC, phone portrait), chapter list, plate, pause, settings, codex, lock panel. "Before" is in `frames/`; more can be retaken with the tools below. Show the title pair to the player first.

## Tools (`handoff/ui/tools/`)
Need Node with playwright and the game served at http://localhost:8801 (`python -m http.server 8801` inside `llavise/`). On Windows replace the Chromium flag `--use-angle=swiftshader` (software) by `--use-angle=d3d11`. Create the output folders first.
- `multi.mjs name:dev ...` screens of `tests/ui.html` into `h/`; dev d, p, l (PC, phone portrait, landscape); names menu, allch, plate, load, pause, settings, line, choice, hud, codex, shop, letter, journal, caught, credits.
- `real.mjs title|ch d|p|l` the real game into `final2/`. `locks.mjs "ch01/postigo:d:x:Title"` lock panels into `final2/` (third field `card` shows the how-to card). `nav.mjs` keyboard test (writes to `final/`).
- `page.mjs url out w h scale`, `snap.mjs` one page. `grid.py out.png height files...` contact sheet (Pillow). `sheet2.html` the lettering comparison: it expects `./js` and `./fonts` beside it, plus the rival fonts below.
- `mkletras.py` needs fontTools and Vidaloka.
Fonts, all SIL OFL, from the npm registry: `@fontsource/vidaloka`, `@fontsource-variable/ibarra-real-nova`; rivals `@fontsource/sevillana`, `playfair-display`, `bodoni-moda`, `old-standard-tt`.
Poly Haven and ambientCG (CC0 scans of plaster, walnut, brass, paper) were blocked by the container's network. On the player's PC they may open: real scans would improve the fixed materials of step 4.
