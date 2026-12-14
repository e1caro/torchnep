# Sealfall

An original card duel for the phone, in one page (`index.html`, no build step, no server). Two crews face each other:
each has a **Champion** protected by five **seals**. You begin with 2 **aether** and gain 1 more every turn, spend
it to play **allies** and **rites**, and attack the rival Champion to break seals. A broken seal turns into 1 aether
for its owner, so the player who is being hit can play bigger cards, and some cards trigger a **Seal Burst** when
they are broken. Every attack after your first in a turn has +1 power (**Momentum**). You may attack any rival ally, but a ready
ally with more power than the attack **strikes back** and defeats the attacking ally (an attack stopped only by
Cover or a Counter rite just fails; each target shows a warning before you choose). To defend, tilt your own ready allies
for their **Cover** bonus, block with a Guardian or pay for a Counter rite. Break the rival's last seal and you win.

- **Against the computer**, or **two players on the same device** (pass and play: hands are hidden at each handoff).
- Four crews with a 30-card starter deck each: Cinder Vanguard (fast, fire removal), Verdant Circle (guardians and
  giants), Glass Tide (card draw and bouncing allies back to hand) and Umbral Court (Stalkers, allies that come back
  from the discard pile, making the rival discard). 60 different cards, 15 per crew.
- **Deck builder** (title screen): build your own 30-card crew, up to 4 copies of a card and up to 6 guest cards from
  other crews; decks are saved on the device and chosen under your Champion before a duel.
- Keywords: *Guardian* (can take a hit aimed at something else), *Dash* (attacks the turn it lands), *Cleave* (breaks
  two seals), *Stalker* (Guardians cannot block it), *Last Breath* (does something when defeated), *Cover* (tilt the ready ally to add its bonus to a defence), *Counter* rites, *Awakened* Champions at two seals or fewer.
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
ready prompt for each of the 60 cards are in [`ART_PROMPTS.md`](ART_PROMPTS.md).

## Checks

`window.__sim(n, 'cinder', 'grove')` in the browser console plays `n` duels computer against computer without
drawing and returns the wins, turns and any error. The four starter decks win between 49 % and 52 % of 3,600 such
duels. The icon (a round seal broken in two with a gold spark, three solid colours, nothing behind it) is drawn at
every size by `python tools/make_icon.py`, which also writes `icons/icon.svg` and the Android launcher files.

The look: night lacquer, ivory paper, vermilion seals and gold lines; titles in Shippori Mincho B1, labels and
numbers in Barlow Condensed (both under the SIL Open Font License; the Latin part of each weight used is in `fonts/`
with the licence texts, so the app needs no connection). The backdrops in `ui/` (title screen, duel table, one per crew) are paintings made with
Kinema from `tools/ui-art-prompts.md`; `tools/pick-ui-art.py` copies the chosen try of each one.

The illustrations in `art/` were made on a PC with Kinema's own video model drawing single frames
(`~/Kinema/scripts/stills.py ART_PROMPTS.md OUT`), then `tools/pick-art.py` copies the chosen try of each card here
as a JPG.

Motion, sound and first steps: cards glide between board states (played, drawn, defeated, seals turning into
aether), attacks wind up and land with a hit sound, and one battle music loop plays in the background (`audio/theme.m4a`,
53 s of taiko, strings, brass and koto made by `~/MusicGen/battle_theme.py`; sound effects are synthesised in the page). Both can be switched off
under Sound. The first duel asks how much to explain: a guided start with five short tips, a 20-second summary for
card game players, or no help.
