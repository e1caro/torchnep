# Sealfall on the PC

A small Windows program that opens the card game in its own window, laid out for a monitor instead of a phone.

    pythonw Sealfall.pyw

Needs Python with PySide6 (`pip install PySide6`). The window has no Windows title bar: the page draws the
minimise, maximise and close buttons itself, the top strip moves the window, a double click on it maximises.

## Download for others

`python build_windows.py` makes `dist/Sealfall/Sealfall.exe` (runs without Python) and `dist/Sealfall-PC.zip`.
The zip is published as the release `sealfall-pc-1`:
https://github.com/e1caro/torchnep/releases/download/sealfall-pc-1/Sealfall-PC.zip

The program only loads the public game page, so it needs a new build only when `window.py` changes:
`gh release upload sealfall-pc-1 dist/Sealfall-PC.zip --clobber`. It is not signed, so Windows asks once
(More info, Run anyway).

## What is different from the phone

- **Wide playmat.** Each player has one row: seals, Champion, five places for allies, aether and deck.
  The turn band runs across the middle, the hand along the bottom, the rival's hand as card backs at the top.
  Cards are sized from the window, so a bigger window means bigger cards.
- **Pointing at a card** shows it large next to it, with its text and its moving picture. A click opens the
  reader as on the phone.
- **Keys.** `1`-`9` open a card in hand, `Space` plays it, ends the turn or confirms, `Esc` goes back,
  `F11` switches full screen, a right click opens a card. The same list is in the Menu.
- **Start screen in two halves** with larger Champions, and wide backdrops painted for a monitor
  (`sealfall/ui/title_wide.jpg`, `table_wide.jpg`).
- A window that is taller than wide (narrower than 1.3 to 1) falls back to the phone layout.

## How it works

`window.py` is a Qt WebEngine window (PySide6) that loads the public game page and adds `SealfallPC/1` to its
browser name; the page (`sealfall/index.html`) switches to the PC layout when it sees that name. Opening the
page with `?pc` in any desktop browser shows the same layout. Qt's browser plays neither H.264 nor AAC, so the
page uses the `.ogg` music and `.webm` card clips there. The program keeps its own storage, so a collection
made in a browser is not shared with it; signing in to the online account brings the friends list along.

    pythonw Sealfall.pyw --url http://localhost:8795/     a local copy of the game, for tests

The icon `sealfall_v1.ico` is drawn by `sealfall/tools/make_icon.py`.
