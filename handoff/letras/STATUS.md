# Lettering: how the words of the game are painted

The player: the words on most signs and on Espe's stickers "parecen hechas con arial 12 ... dandole una tipografia mas personalizada y que no quede como impuesto ahi por un ordenador" (28 December).

## How it works
- `js/trazos.js` holds the alphabets: each letter is the path of the hand (points in a box 100 high), not an outline. No font file is used for anything painted on the world.
- `js/rotulo.js` moves a tool along those paths and fills what it leaves. Ten hands: `romana` (sign painter's capitals), `bodega` (heavy tavern capitals), `brocha` (loose brush), `palo` (plain enamel), `ligada` (joined brush script), `pluma` (joined pen), `bastarda` (broad nib), `gotica` (bookhand, red initials with `mayus`), `tiza` (chalk), `plantilla` (stencil).
- Every letter has three versions chosen by a seed made from the text, so a word is the same each time but two equal letters are not. Letters are spaced by their shapes.
- `escribe(ctx, text, x, y, size, o)` one line. `o`: `mano, col, al ('izq'|'der'), max (width to fit), esp (spacing), gasto (wear: madera cal papel tiza chapa oro tela sello), k (how much wear), sombra {x,y,col}, oro (gilt), tallado (cut in stone), canto, giro, arco (radius of a curved line), mayus, semilla`.
- `rotula(ctx, x, y, w, h, lines, o)` lines fitted in a box. `letrerillo(...)` the same from a text with `\n`. `marco(...)` a frame painted by hand. `numerosDeCasa()` the house numbers 1 to 48.
- `lienzo(w, h, paint)` makes the canvas: as asked on low and med, doubled on high and ultra. Paint in the asked size; the scale is already set.
- `js/pegatinas.js`: `pegatina(ctx, 'placa'|'aro'|'alas'|'taller', o)` in a square of 256, and `marca(...)`, the BRAVO logo with the key.

## What changed for the others
- `sign`, `letrero`, `label`, `rotulo` of the districts and shops take `mano` where they took `font` and `weight`.
- New material `M.numeros` (`js/kit.js`): house numbers are one quad with a cell of a sheet, no longer little bars.
- In `js/people.js` only the cells with words and two imports.
- A character with no letter prints a warning `rotulo: no letter for`. Add it to `trazos.js`.
- Still set in a font, on purpose: the interface, `js/lock.js`, `js/plano.js` (the map).

## Look at it
Serve the folder, then `tools/rotulos/muestra.html` (hands), `pegas.html` (stickers), `letreros.html` (what the kits paint), `tiempo.html` (milliseconds a sign). `?q=low|high`, `?s=2`, `?m=ligada`.

## Checked on 28 December (desktop PC)
- The 14 chapters by the test player on low, speed 8: all done, no warps, no errors. After the last change of the script hand: 2, 3, 6, 7, 8, 10, 12, 12b again.
- Pictures on high in chapters 2, 3, 3b, 4, 5, 6, 7, 8, 10, 11, 12.
- Low, against the version before (7c8cd0a): 0.2 megapixels more of canvas a level (the sheet of numbers), the other sizes the same. A sign takes 2 to 13 ms.

## Not checked
- A real phone. Medium and ultra by eye. The insides of the lock of chapter 12 and the pedestals of the Alameda close up.
- The café sign of Sierpes is still dim at night: it has no lamp of its own.
