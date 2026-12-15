# Sealfall

An original card duel for the phone, in one page (`index.html`, no build step, no server). Two crews face each other:
each has a **Champion** protected by five **seals**. You begin with 2 **aether** and gain 1 more every turn, spend
it to play **allies** and **rites**, and attack the rival Champion to break seals. When a seal breaks, its owner draws
that card and gains 1 aether, so the player who is being hit has more to play. Each crew has a 0-cost **Ambush** ally that can also be played while the rival attacks, as a surprise
defender, each with its own trick when it arrives that way (Spark Imp burns a weak attacker, Thorn Sprout grows, Mist Fry sends the attacker back to hand, Shade Usher makes the rival discard, Gale Wren pins the attacker for a turn, Pebble Sprite takes the hit for the Champion). Every attack after your first in a turn has +1 power (**Momentum**). You may attack the rival Champion or a **tilted**
rival ally: a ready (upright) ally cannot be attacked, and attacking tilts your own card. To defend, tilt your own ready allies
for their **Cover** bonus, block with a Guardian or pay for a Counter rite. Breaking the last seal does not end the duel: the next hit on a Champion with no seals left wins.

- **Against the computer**, or **two players on the same device** (pass and play: hands are hidden at each handoff).
- **Online against a friend**: make an account (a name and a password, no e-mail), add friends by name, challenge
  one who is online. See *Online play* below.
- Six crews with a 30-card starter deck each (the last two, Storm Aerie with many quick Volt strikes and Stone Hold
  with Armored defenders and giants, join you with their full decks at level 3 and level 5; until then the first
  screen shows only the four starting crews). The four you begin with: Cinder Vanguard (fast, fire removal), Verdant Circle (guardians and
  giants), Glass Tide (card draw and bouncing allies back to hand) and Umbral Court (Stalkers, allies that come back
  from the discard pile, making the rival discard). 60 different cards, 15 per crew.
- **Deck builder** (title screen): build your own 30-card crew, up to 4 copies of a card and up to 6 guest cards from
  other crews, from the cards you own; decks are saved on the device and chosen under your Champion before a duel.
- **Best of 3** (switch on the title screen, for the computer, the same phone and online; the campaign stays one game):
  the first to win two games wins the match. Every deck has a **side deck** of up to 12 cards. After each game a
  screen shows the side deck and the deck: tap a card of one, then a card of the other, and they trade places, so
  the deck always keeps 30 cards. Whoever lost the last game goes first in the next. Copies in the deck and in the
  side deck count together (up to 4), the limit of 6 guest cards holds after every swap, and the deck goes back to
  its first list when the match ends. A match gives twice the experience of one duel. The computer swaps up to 4
  cards after a loss. Each crew's starter set holds 12 side cards (`SIDES`), which every player with that crew owns.
- **Collection** (title screen): you begin with the four starter decks and 3 boosters. A duel against the computer
  gives experience (60 for a win, 30 for a loss), each new level gives a booster, and a booster holds 5 cards: three
  mostly Common, one Uncommon or better, one Rare or better (rarity follows the cost). About one card in eight comes
  with **alternate art**, a second painting of the same card that you can switch on in the card reader; a fifth copy
  of a card becomes 5 experience. Everything is kept on the device (`sealfall.coll.v1`).
- **Crew skills**, one own keyword per crew: *Blaze* (Cinder Vanguard: once a turn, an ally that defeats an ally in
  battle stands ready again), *Growth* (Verdant Circle: +1 power at the start of each of your turns, up to +2),
  *Echo* (Glass Tide: +1 power this turn for every Rite you play), *Gravebound* (Umbral Court: +1 power while 3 or
  more allies lie in your discard pile), *Volt* (Storm Aerie: +1 power for each attack already made this turn, up
  to +3), *Armored* (Stone Hold: +1 power during the rival turn).
- **Campaign** (title screen): six chapters, one per crew, three duels each (the first against 4 seals, the last
  against 6). Every win gives boosters and cards of that crew; chapters 5 and 6 open when their crews do (levels
  3 and 5). Progress is kept in `sealfall.camp.v1`.
- **Rarity** follows card strength (cost, power, cover and abilities) and shows as a gem at the foot of every card:
  grey Common, green Uncommon, gold Rare, rainbow Legend.
- **Living cards**: the large card you read breathes (the painting drifts, light sweeps across it, embers, leaves,
  bubbles or motes move by crew), leans toward your finger and springs back; cards with alternate art shine in colours.
- Keywords: *Guardian* (can take a hit aimed at something else), *Dash* (attacks the turn it lands), *Cleave* (breaks
  two seals), *Stalker* (Guardians cannot block it), *Last Breath* (does something when defeated), *Cover* (tilt the ready ally to add its bonus to a defence), *Counter* rites, *Awakened* Champions at two seals or fewer.
- The duel in play is saved on the device and continues when you come back.
- Rules and the collection are on the title screen and in the menu during a duel.

## Online play

Both phones run the same duel from the same random seed and exchange only the choices the players make (keep or
redraw, play, infuse, attack, defend). `sealfall-server/sealfall_server.py` (Python standard library only) keeps the
accounts, the friends lists and each duel's list of moves and passes the moves on.

- A player who loses the connection or closes the app gets the move list again on return and is back in the duel.
  A player who stays away for more than two minutes loses it. Giving up (Menu) hands the win to the rival.
- Every move carries a fingerprint of the board. If the two phones ever disagree, or a move is not allowed by the
  rules, the duel is closed without a winner.
- Wins and losses are kept per account. Card collections stay on each phone: the server does not check that a
  player owns the cards of the deck used, only that the deck follows the deck rules.
- Limit to know: both phones hold the whole duel, so a player who changes the app's code could read the rival's
  hand. Fine among friends, not enough for ranked play (that needs the rules to run on the server).
- **Turn clock.** A turn has 2 minutes in total, a defence or a target choice 40 seconds, the opening hand 60.
  The countdown shows next to the turn line and turns red at 10 seconds. When it runs out the phone ends the turn,
  takes the hit, picks the first target or keeps the hand by itself. Both phones work out the same deadline from
  the times the server stamps on the moves, and report it; if no move comes after it (frozen app, changed app), the
  server passes for that player. Three run-outs in a row lose the duel.
- **Find a rival** (Online sheet) puts the player in a queue; the next player who also looks is paired with them,
  friend or not. Looking goes on with the sheet closed and stops on Cancel, on a challenge or on a duel start.
- Not built: ranking or pairing by level, password recovery (there is no e-mail).

The game talks to `https://sealfall.5-222-1-213.sslip.io`. `?server=http://localhost:PORT` points a local page at a
local server for tests (`&clock=0.05` then shortens the turn clock). First install on the Hetzner server:
`python sealfall-server/deploy/deploy.py` (`--check` only looks, `--status`, `--remove`). A new version of the
program: `deploy.py --update` (restarts only the Sealfall container, Caddy is not touched).

## On a phone

- **Android**: the APK of the latest release "Sealfall 1.N" (it updates its own web part afterwards).
- **iPhone**: open `https://e1caro.github.io/torchnep/sealfall/` in Safari, tap Share, then Add to Home Screen. It
  opens full screen, keeps its files for offline play (`sw.js`) and shows the install hint once.

## Run it

- **On a PC:** open `sealfall/index.html` in a browser (double click). For the phone layout press F12 and switch to
  the device toolbar, or just make the window narrow.
- **On a phone, as a web page:** after this folder reaches `master`, GitHub Pages serves it at
  `https://e1caro.github.io/torchnep/sealfall/` (it can be added to the home screen).
- **As an Android app:** see `../android-sealfall` (the APK is built by `.github/workflows/android-sealfall.yml`).

## Download page

`get.html` (https://e1caro.github.io/torchnep/sealfall/get.html) is the one link to give people: Android app file,
iPhone steps and the Windows program, with the visitor's own device marked. It looks up the newest `Sealfall-1.N.apk`
by itself.

## On a PC

`sealfall-pc/Sealfall.pyw` opens the game in its own window with a layout made for a monitor: a wide playmat
(seals, Champion, five places, aether, deck and trash in one row per player), the rival's hand as card backs,
a large copy of the card under the mouse, the start screen in two halves, wide backdrops
(`ui/title_wide.jpg`, `ui/table_wide.jpg`) and keys (`1`-`9`, `Space`, `Esc`, `F11`, right click).
Download for others: `Sealfall-PC.zip` in the release `sealfall-pc-1` (made with `sealfall-pc/build_windows.py`); the start
screen links to it when the game is opened in a desktop browser.
The page shows this layout when the program names itself (`SealfallPC/1`) or with `?pc` in the address, and only
while the window is wider than 1.3 to 1. Details in `sealfall-pc/README.md`.

## Deck and trash

Next to each aether box there is a stack for the deck and a pile for the trash (defeated allies, played rites,
cards thrown away), with the newest card face up. A tap on either player's trash opens the list of its cards,
newest first; a tap on a card reads it.

## Motion

Every screen has a slow moving background, all of it CSS (transform and opacity only): on the start page the compass
behind the seal turns one full circle and settles, then keeps turning slowly, the sky drifts and paper lanterns rise;
on the table two seal rings turn in opposite directions under the cards, a band of light crosses and dust floats up;
every sheet, the card reader and the booster screen carry a turning ring. With "reduce motion" set on the phone all
of it stands still. The start page cannot be scrolled: its content is scaled down to fit when the screen is short.

**Living card art.** In the card reader the picture of a card plays a short silent loop when one exists in
`art/motion/NAME.mp4` (listed in `art/motion/list.json`). The clips are made on the PC with Kinema
(`python tools/card_motion.py`, about 2 minutes per picture): the picture is the first frame, the model adds very
small motion, and the clip is played forward and backward so the loop has no jump. A card without a clip, a phone
that is offline or one with "reduce motion" shows the still picture with the slow drift it always had. The clips are
not packed in the Android app or in `web.zip`; the app loads them from the web page
(`https://e1caro.github.io/torchnep/sealfall/art/motion/`). On 15 Dec 2026 72 of the 140 pictures have a clip; 10 more were made and left out
after looking at them (stray shapes or a visible jolt).

## Card art

Every card is drawn by code (`art` in `index.html`), which is a placeholder quality. Real illustrations replace the
drawings one by one: put `art/<card id>.png` (or `.jpg`, `.webp`) in this folder. The ids, the framing rules and a
ready prompt for each of the 96 cards are in [`ART_PROMPTS.md`](ART_PROMPTS.md).

## Checks

Online play: `python sealfall-server/test_server.py` (the server alone, 56 checks with throwaway accounts),
`python tools/sync_test.py 12 --bo3` (best of 3 with random swaps) and `python tools/sync_test.py 14` (two pages play whole duels through the move list, one drops out and rejoins; both
must end in the same state) and `python tools/online_test.py SHOTS_FOLDER` (two phone-sized windows go through the
real screens against the real server code: accounts, friends, challenge, a duel with a lost connection and a
reload, giving up, the away rule, the rival queue, the turn clock with a frozen phone and a late move, a second
device, account removal).

**Full field.** The field holds five allies. With a full field an ally can still be played: the player chooses one
of their allies to discard first (used pile, no Last Breath, infused aether comes back). The computer does it for an
ally at least 3 aether dearer than its weakest.

`window.__sim(n, 'cinder', 'grove')` in the browser console plays `n` duels computer against computer without
drawing and returns the wins, turns and any error. The four starter decks win between about 48 % and 52 % of such
duels on average (runs of about 700 duels each swing by several points). The icon (a round seal broken in two with a gold spark, three solid colours, nothing behind it) is drawn at
every size by `python tools/make_icon.py`, which also writes `icons/icon.svg` and the Android launcher files.

`python tools/balance.py 50 8` plays 12,000 such duels over every crew pairing and both seats (about 6 minutes)
and prints the win share per crew. On 14 Dec 2026 (14,400 duels) all six crews were between 48.6 % and 51.4 %
(error 0.7), first seat 49.5 %, and every single pairing within 57.4 to 42.6 (before the pairing pass the worst was
65 to 35). What caused the lopsided pairings: bonuses on the rival's turn (Armored +2, Oma's Guardians +1), Glass
Tide's return-to-hand effects, Umbral Court's discards and Blaze on the cheap Kessa. `balance.py N W "" cinder,stone`
measures one pairing alone, which is the only way to see a card's effect on it: effects on a pairing are not additive,
so every package must be re-measured on the whole table. The seal rules of 14 Dec 2026 (a broken seal is drawn by
its owner, the duel ends on a hit at no seals, an own trick for each Ambush ally) moved everything: alone they put
Verdant Circle at 60 % and Glass Tide at 38 %, because a longer duel and seal healing favour the slow crews. After
tuning (healing only at 1 seal or none, Brokk awakened +1, Seren awakened +1, a few powers) 12,000 duels give 48.4 % to
52.0 % per crew (error 0.8), first seat 50.1 %, worst pairing Glass Tide over Umbral Court 62.1 to 37.9.

Floating aether (15 Dec 2026): Oma's Passive is no longer +1 power on the rival's turn. If Verdant Circle still has
unspent aether when its turn starts, it gets 1 extra aether for that turn only (`p.ae.fl`, the green gem in the aether
box; it is paid first, does not come back and does not count for the limit of 10). The computer keeps 1 aether when an
ally in hand costs exactly what it would have next turn. Bael, Rootwall went from 6 to 5 power to make up for it. 14,700
duels: crews 47.8 % to 54.0 % (error 0.7), Verdant 50.0 %, worst pairing Verdant over Stone Hold 61.6 to 38.4. Two floating
aether would give Verdant 56.6 %, one plus the old +1 power 62.1 %.

The *Sound and motion* sheet (note button, or Menu in a duel) also has *Card animation*: off stops the drift, light, sparks,
tilt and clip of a card you read (`SND.cards`, class `nocm`); battle movement stays.

The look: warm parchment, dark ink, vermilion seals and fine ornamental frames (corner brackets, crests and small
jewels, all drawn by code in the style sheet); titles in Shippori Mincho B1, labels and
numbers in Barlow Condensed (both under the SIL Open Font License; the Latin part of each weight used is in `fonts/`
with the licence texts, so the app needs no connection). The backdrops in `ui/` (title screen, duel table, one per crew) are paintings made with
Kinema from `tools/ui-art-prompts.md`; `tools/pick-ui-art.py` copies the chosen try of each one.

The illustrations in `art/` were made on a PC with Kinema's own video model drawing single frames
(`~/Kinema/scripts/stills.py ART_PROMPTS.md OUT`), then `tools/pick-art.py` copies the chosen try of each card here
as a JPG, and the next try as the card's alternate art (`art/<card id>_alt.jpg`). The style is detailed storybook
anime with fine ink lines and watercolour colour: heroes as Champions, monsters and creatures of each crew as allies.
Every monster prompt starts from a real animal and names its true body parts (a rhinoceros, a salamander, a moose, a
manta ray...), and the creature style block asks for naturalist, anatomically correct drawing: free descriptions
such as "a magma giant" gave shapeless figures.
The Champions and the other human characters have alternate art in a second, softer storybook style
(`tools/art-prompts-alt.md`, `pick-art.py STILLS --alt-from FOLDER`); the creatures use their second try. The
earlier anime prompts are kept in `tools/art-prompts-anime-old.md`.

Motion, sound and first steps: cards glide between board states (played, drawn, defeated, seals turning into
aether), attacks wind up and land with a hit sound, and the music follows the screen: an adventure theme on the title
(`audio/title.m4a`), a gentle waltz in the collection, deck builder and boosters (`workshop.m4a`), a flowing 6/8 tune while a duel
is calm (`calm.m4a`), a battle theme from the moment a Champion awakens (`battle.m4a`), and a short phrase for a win or a
loss (`win.m4a`, `lose.m4a`). Tracks cross-fade; all are own melodies for a recorded orchestra, made by
`~/MusicGen/sealfall_orchestra.py` with the recordings of VSCO 2 Community Edition (Versilian Studios, CC0). The `.ogg`
copies are for the PC program. Sound effects are synthesised in the page. Both can be switched off
under Sound. The first duel asks how much to explain: a guided start with five short tips, a 20-second summary for
card game players, or no help.
