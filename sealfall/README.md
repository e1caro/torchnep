# Sealfall

An original card duel for the phone, in one page (`index.html`, no build step, no server). Two crews face each other:
each has a **Champion** protected by four **seals**. You gain **aether** every turn, spend it to play **allies** and
**rites** or to **imbue** an attacker with extra power, and attack the rival Champion to break seals. A broken seal
goes to its owner's hand, and some cards trigger a **Seal Burst** when they are broken. With no seals left, the next
hit on the Champion ends the duel.

- **Against the computer**, or **two players on the same device** (pass and play: hands are hidden at each handoff).
- Three crews of 30 cards: Cinder Vanguard (fast, fire removal), Verdant Circle (guardians and giants) and Glass Tide
  (card draw and bouncing allies back to hand). 36 different cards.
- Keywords: *Guardian* (can take a hit aimed at something else), *Dash* (attacks the turn it lands), *Cleave* (breaks
  two seals), *Deflect* (discard from hand to defend), *Counter* rites, *Awakened* Champions at two seals or fewer.
- The duel in play is saved on the device and continues when you come back.
- Rules and the card gallery are on the title screen and in the menu during a duel.

## Run it

- **On a PC:** open `sealfall/index.html` in a browser (double click). For the phone layout press F12 and switch to
  the device toolbar, or just make the window narrow.
- **On a phone, as a web page:** after this folder reaches `master`, GitHub Pages serves it at
  `https://e1caro.github.io/torchnep/sealfall/` (it can be added to the home screen).
- **As an Android app:** see `../android-sealfall` (the APK is built by `.github/workflows/android-sealfall.yml`).

## Card art

Every card is drawn by code (`art` in `index.html`), which is a placeholder quality. Real illustrations replace the
drawings one by one: put `art/<card id>.png` (or `.jpg`, `.webp`) in this folder. The ids, the framing rules and a
ready prompt for each of the 36 cards are in [`ART_PROMPTS.md`](ART_PROMPTS.md).

## Checks

`window.__sim(n, 'cinder', 'grove')` in the browser console plays `n` duels computer against computer without
drawing and returns the wins, turns and any error. Icons are drawn from `icons/icon.svg` by
`node tools/make-icons.js` (needs Playwright).
