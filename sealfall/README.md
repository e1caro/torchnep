# Sealfall

An original card duel for the phone, in one page (`index.html`, no build step, no server). Two clans face each other:
each has a **Sealbearer** protected by five **seals**. You begin with 2 **aether** and gain 1 more every turn, spend
it to play **allies** and **rites**, and attack the rival Sealbearer to break seals. When a seal breaks, its owner draws
that card and gains 1 aether, so the player who is being hit has more to play. Each clan has a 0-cost **Ambush** ally that can also be played while the rival attacks, as a surprise
defender, each with its own trick when it arrives that way (Spark Imp burns a weak attacker, Thorn Sprout grows, Mist Fry sends the attacker back to hand, Shade Usher makes the rival discard, Gale Wren pins the attacker for a turn, Pebble Sprite takes the hit for the Sealbearer). Every attack after your first in a turn has +1 power (**Momentum**). You may attack the rival Sealbearer or a **tilted**
rival ally: a ready (upright) ally cannot be attacked, and attacking tilts your own card. To defend, tilt your own ready allies
for their **Cover** bonus, block with a Guardian or pay for a Counter rite. Breaking the last seal does not end the duel: the next hit on a Sealbearer with no seals left wins.

- **Against the computer**, or **two players on the same device** (pass and play: hands are hidden at each handoff).
- **Online against a friend**: make an account (a name and a password, no e-mail), add friends by name, challenge
  one who is online. See *Online play* below.
- Six clans, 126 cards. Cinder Vanguard (fast, fire removal), Verdant Circle (guardians and giants), Glass Tide (card draw
  and returning allies to hand) and Umbral Court (Stalkers, allies that come back from the trash, discards) are open from
  the start; Storm Aerie (many quick Volt strikes) joins at level 3 and Stone Hold (Armored defenders, giants) at level 5.
- Two **Sealbearers** per clan, each with a 30-card starter deck and 12 side cards. Three of them can win without breaking
  seals: Nereo (14 waves, one per Rite), Lazar (14 allies in his trash at the start of his turn) and Marga (6 held attacks,
  one per turn). The ring on their card shows the count (`goalOf`, `goalNow`, `addGoal`).
- **Deck builder** (title screen): build your own 30-card clan, up to 4 copies of a card and up to 6 guest cards from
  other clans, from the cards you own; decks are saved on the device and chosen under your Sealbearer before a duel.
- **Best of 3** (switch on the title screen, for the computer, the same phone and online; the campaign stays one game):
  the first to win two games wins the match. Every deck has a **side deck** of up to 12 cards. After each game a
  screen shows the side deck and the deck: tap a card of one, then a card of the other, and they trade places, so
  the deck always keeps 30 cards. Whoever lost the last game goes first in the next. Copies in the deck and in the
  side deck count together (up to 4), the limit of 6 guest cards holds after every swap, and the deck goes back to
  its first list when the match ends. A match gives twice the experience of one duel. The computer swaps up to 4
  cards after a loss. Each clan's starter set holds 12 side cards (`SIDES`), which every player with that clan owns.
- **Collection** (title screen): you begin with the four starter decks and 3 boosters. A duel against the computer
  gives experience (60 for a win, 30 for a loss), each new level gives a booster, and a booster holds 5 cards: three
  mostly Common, one Uncommon or better, one Rare or better (rarity follows the cost). About one card in eight comes
  with **alternate art** when it is Rare or Legend, a full-colour painting over the whole card that you can switch on in the card reader; a fifth copy
  of a card becomes 5 experience. Everything is kept on the device (`sealfall.coll.v1`).
- **Clan skills**, one own keyword per clan: *Blaze* (Cinder Vanguard: once a turn, an ally that defeats an ally in
  battle stands ready again), *Growth* (Verdant Circle: +1 power at the start of each of your turns, up to +2),
  *Echo* (Glass Tide: +1 power this turn for every Rite you play), *Gravebound* (Umbral Court: +1 power while 3 or
  more allies lie in your discard pile), *Volt* (Storm Aerie: +1 power for each attack already made this turn, up
  to +3), *Armored* (Stone Hold: +1 power during the rival turn).
- **Campaign** (title screen): 54 duels in three acts. Each act goes through the six clans, three duels each. The rival's
  level, deck (starter, sharp, master: `BOTDECKS`) and seals grow with the stage (`stageInfo`). Every win gives boosters and
  cards of that clan. Progress is kept in `sealfall.camp.v1`.
- **Five levels** for the computer: Novice, Fighter, Veteran, Master, Legend. The upper levels play the position out many
  times with every hidden card shuffled before they choose. Its numbers were trained with `tools/train_bot.py` (it plays
  against itself), its decks with `tools/train_decks.py`; `tools/arena.py` measures two players against each other.
- **Rarity** follows card strength (cost, power, cover and abilities) and shows as an ink mark at the foot of every card:
  empty ring Common, ringed dot Uncommon, gold diamond Rare, red star Legend.
- **Living cards**: the large card you read leans toward your finger and springs back, and its picture drifts slowly.
- Keywords: *Guardian* (can take a hit aimed at something else), *Dash* (attacks the turn it lands), *Cleave* (breaks
  two seals), *Stalker* (Guardians cannot block it), *Last Breath* (does something when defeated), *Cover* (tilt the ready ally to add its bonus to a defence), *Counter* rites, *Awakened* Sealbearers at two seals or fewer.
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
(seals, Sealbearer, five places, aether, deck and trash in one row per player), the rival's hand as card backs,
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

**Ink circles.** `CIRC(clan)` in `index.html` draws a magic circle as SVG: the same rings and marks for every clan, with
the clan's own figure inside (`cinder`, `grove`, `tide`, `dusk`, `storm`, `stone`, and `all` for the app itself). The same
drawing is the card back, the seals, the empty places, the moving background and the picture of a card without art.
`inkCircle(x, y, size, clan)` makes one draw itself on the table with flying ink drops: when an ally lands, when a Rite is
cast, when a Sealbearer awakens, and (cracking, in red) when a seal breaks.

## Card art

Every card has a picture `art/<card id>.jpg`: black ink on cream paper with one muted colour for its clan. The 44 cards
that are Rare, Legend or a Sealbearer also have an alternate, `art/<card id>_alt.jpg`: the same character in full colour,
in a wilder pose, painted to the edges of the card and shown over the whole card, also in the reader. A card without a
picture shows its clan's circle and its initial.

The pictures are made on the PC with Kinema's card studio (`tools/ink_art.py`): a posed anatomy model gives the body,
photos of the real animal give the details, FLUX.2 klein paints, about 10 seconds a picture. What each card shows is in
`tools/ink_briefs.py`, with the look and the clan colours in `tools/ink_art.py`.

```
python tools/ink_art.py paint OUT --kind normal --tries 2 --missing
python tools/ink_art.py sheet OUT SHEET.jpg --kind normal
python tools/ink_art.py install OUT PICKS.json art
```

Run it with Kinema's own Python. `--kind alt` paints the alternates, `--kind ui` the title, table and clan backgrounds.
The first pictures of December 2026 (storybook anime, moving clips) were all removed; Git history keeps them.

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
duels on average (runs of about 700 duels each swing by several points). The icon (a gold star that glows a little inside two rings, each ring one brush stroke, nothing behind it) is drawn at
every size by `python tools/make_icon.py`, which also writes `icons/icon.svg` and the Android launcher files.

`python tools/balance.py 50 8` plays 12,000 such duels over every clan pairing and both seats (about 6 minutes)
and prints the win share per clan. On 14 Dec 2026 (14,400 duels) all six clans were between 48.6 % and 51.4 %
(error 0.7), first seat 49.5 %, and every single pairing within 57.4 to 42.6 (before the pairing pass the worst was
65 to 35). What caused the lopsided pairings: bonuses on the rival's turn (Armored +2, Oma's Guardians +1), Glass
Tide's return-to-hand effects, Umbral Court's discards and Blaze on the cheap Kessa. `balance.py N W "" cinder,stone`
measures one pairing alone, which is the only way to see a card's effect on it: effects on a pairing are not additive,
so every package must be re-measured on the whole table. The seal rules of 14 Dec 2026 (a broken seal is drawn by
its owner, the duel ends on a hit at no seals, an own trick for each Ambush ally) moved everything: alone they put
Verdant Circle at 60 % and Glass Tide at 38 %, because a longer duel and seal healing favour the slow clans. After
tuning (healing only at 1 seal or none, Brokk awakened +1, Seren awakened +1, a few powers) 12,000 duels give 48.4 % to
52.0 % per clan (error 0.8), first seat 50.1 %, worst pairing Glass Tide over Umbral Court 62.1 to 37.9.

Floating aether (15 Dec 2026): Oma's Passive is no longer +1 power on the rival's turn. If Verdant Circle still has
unspent aether when its turn starts, it gets 1 extra aether for that turn only (`p.ae.fl`, the green gem in the aether
box; it is paid first, does not come back and does not count for the limit of 10). The computer keeps 1 aether when an
ally in hand costs exactly what it would have next turn. Bael, Rootwall went from 6 to 5 power to make up for it. 14,700
duels: clans 47.8 % to 54.0 % (error 0.7), Verdant 50.0 %, worst pairing Verdant over Stone Hold 61.6 to 38.4. Two floating
aether would give Verdant 56.6 %, one plus the old +1 power 62.1 %.

No card twins (16 Dec 2026): no card may cost more than another card with the same text and be no better in power,
cover or keywords, in any clan (`tools/test_card_twins.py`). Fixed: Bael cover 1 to 3, Ursa Armored, Tani Blaze, Orla power
4 to 5, Rune Forge draws 1, Second Spring works at 2 seals or fewer. 7,920 duels: clans 45.8 % to 52.0 % (before 46.2 % to
54.6 %), Verdant 51.1 %, Stone Hold 52.0 %.

The *Sound and motion* sheet (note button, or Menu in a duel) also has *Card animation*: off stops the drift, light, sparks
and tilt of a card you read (`SND.cards`, class `nocm`); battle movement stays.

The look: cream paper, black ink, vermilion seals, thin double lines and magic circles; titles in Shippori Mincho B1,
labels and numbers in Barlow Condensed (both under the SIL Open Font License; the Latin part of each weight used is in
`fonts/` with the licence texts, so the app needs no connection).

Motion, sound and first steps: cards glide between board states (played, drawn, defeated, seals turning into
aether), attacks wind up and land with a hit sound, and the music follows the screen: an adventure theme on the title
(`audio/title.m4a`), a gentle waltz in the collection, deck builder and boosters (`workshop.m4a`), a flowing 6/8 tune while a duel
is calm (`calm.m4a`), a battle theme from the moment a Sealbearer awakens (`battle.m4a`), and a short phrase for a win or a
loss (`win.m4a`, `lose.m4a`). Tracks cross-fade; all are own melodies for a recorded orchestra, made by
`~/MusicGen/sealfall_orchestra.py` with the recordings of VSCO 2 Community Edition (Versilian Studios, CC0). The `.ogg`
copies are for the PC program. Sound effects are synthesised in the page. Both can be switched off
under Sound. The first duel asks how much to explain: a guided start with five short tips, a 20-second summary for
card game players, or no help.
