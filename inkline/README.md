# Inkline

Learn calligraphy on your phone, with your finger or a stylus held like a pen. A static web app: open it in Safari or
Chrome and add it to the Home Screen. It works offline and keeps everything on the phone.

## How it works

- **Zooming page.** While you write, the view is zoomed in on one line of guide lines (ascender, x-height, baseline,
  descender and slant lines). When a stroke ends near the right edge, the view slides along the line. After a pause it
  steps back to show the whole page; tap where you want to write next to zoom back in. Pinch to set your own zoom.
- **Pens.** Broad nib (thickness from the stroke direction against a fixed nib angle), pointed nib (heavy on the way
  down, hairline on the way up), brush pen (slow strokes swell, quick ones thin) and fineliner. With a stylus the real
  pressure is used, and fingers move the page instead of drawing.
- **Scripts.** Italic, Blackletter, Copperplate, Modern brush and Handwriting set the pen and the guide proportions.
- **Practice.** Drills to trace (downstrokes, ovals, arches, garlands, a word, blank lines) with feedback on each
  stroke: slant against the script's angle, whether it starts and ends on the lines, and how close it stays to the guide.
- **Style and share.** Strokes are stored as vectors, so ink color, paper, effect (gold foil, two-tone, glow, shadow,
  dry ink) and format (post 4:5, square, story 9:16) can be changed at any time. Share a PNG (transparent paper makes a
  sticker) or a write-on MP4 that replays the strokes, straight to the phone's share sheet (Instagram, Photos...).

## Get it on your phone

Open https://e1caro.github.io/torchnep/inkline/ on the phone.

- **iPhone:** in Safari tap Share, then **Add to Home Screen**, then **Add**. Inkline then opens full screen from its
  icon and works offline. The app shows these steps itself (Settings > Add to Home Screen, and once on the second
  visit).
- **Android:** Chrome offers **Install app**; the same button is in Settings.
- **To Instagram:** Style > Share. Pick Post, Square or Story, tap **Share to Instagram**, then pick Instagram in the
  phone's share sheet (Feed, Stories or Messages). **Save Image** in the same sheet puts it in Photos.

## Files

- `js/ink.js`: page geometry, guide lines, drills and the pen models.
- `js/export.js`: rendering at Instagram sizes, effects, image and video export, sharing.
- `js/app.js`: tabs, the zooming camera, pen input, practice feedback, style controls, saving.
- `sw.js`: offline cache. Bump `VERSION` after changing any file so installed copies update.
- `tools/make_icons.py`: redraws the icons.

## Run locally

```
python -m http.server 8811 --bind 127.0.0.1 -d inkline
```

The docs workflow publishes it at `/inkline/` on GitHub Pages when merged to master.
