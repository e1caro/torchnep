# Music of Llavisé: where it stands

## 29 December 2026: new music by a band (this part wins over all below)

The player asked for livelier music with more instruments and guitar chords that never stop, in the idiom of Carlos Viola, with a tune for each character woven
into the pieces of the story, «recuerda siempre el tono que quiero». They heard the first pieces and said «perfecto! sigue así». 24 beds are new, 2:34 to 4:58
long, all recorded instruments: how they are made is in `llavise/tools/music/README.md`, where each one plays in `CUES.md`. Only `organo`, the stings, `tension1/2`
and `pulse` are still from the first music. New places with a bed of their own: `alameda` (ch03b) and `caridad` (ch08b).

- Measured: beds -19 LUFS, stealth -22.5, pursuit -17.5. All 16 chapters walked with sound: every cue comes in its beat, no file missing.
- Not done: ch05b, ch10b and ch10c have no piece of their own.
- An AI that plays a finished piece again (ACE-Step) was tried and left out: it changes the composition.

## Before: 28 December, 09:06 UTC

**The player listened to the 34 files on 28 December and approved them** («estan bbien, subelos para que la otra sesion los utilice»). The judgements
below come from measurements and logs made before that.

## What the player asked for, in order (the later one wins)

1. «la musica tampoco me gusta, hazla mas fluida y mas chula, como la de mil hogares» (a calm, flowing game of theirs). Superseded as a model.
   Still standing from then: «haz pistas más largas para que no suene el juego muy repetitivo».
2. «change the style of the music, base it on carlos viola music of blasphemous». The coordinator's reading: dark flamenco guitar, free, close and dry, in the
   solemn palos, over a church (cellos, organ, bells, long echo), Holy Week drums and trumpet for the Office, bulería for pursuit. "Use these as the idiom, and
   write your own music in it: do not quote or paraphrase any melody, falseta or theme of his, and do not fetch his recordings." That was kept.
3. «ajusta la musica a lo que pida cada escena». The coordinator: a cue sheet beat by beat, a player that lets a script ask simply, recurring themes, stingers,
   and the calls wired into the chapters. "Silence and near-silence are choices too."
4. Later context: the story is being rewritten («demasiado parecida a neverwhere, haz que no sea un plagio») and made longer (Hércules in the Alameda, cities
   that all have a city below). The coordinator: beat ids stay; name themes by their music, not by plot roles; do chapters 1 and 2 last; re-read `STORY.md`
   before finalising the sheet. **`STORY.md` had not changed when this was written, so that re-reading is still to do.**

Fixed decisions: recorded CC0 instruments rendered to files, no live synthesis for music (the sound effects stay synthesised in `js/audio.js`); MP3 at 96 kbit/s;
about 70 MB in all at most (now about 55); `tools/music/CUES.md` is the sheet and stays there.

## What exists

| | |
| --- | --- |
| `llavise/tools/music/scores.py` | the notes of all 22 pieces, 8 stingers (`st_*`), 3 layers. Compact plan notation explained at `def P` |
| `llavise/tools/music/make_music.py` | the renderer: `Guitar` (six strings), `Piece` (free phrases, bed, compás, march), `Take.master` (rooms, balance, loudness) |
| `llavise/tools/music/measure.py` | measures the MP3s |
| `llavise/tools/music/README.md` | how to render again on Windows, sample sources with commit ids and licences |
| `llavise/tools/music/CUES.md` | the cue sheet |
| `llavise/js/audio.js` | the player, section "the music": `PLACE`, `SCENE`, `CUES`, `URGENT`, class `Deck`, class `Player` |
| `llavise/js/marks.js` | written by the renderer: the phrase ends where the player may change piece |
| `llavise/ENGINE.md` | "Music": how a chapter author asks for it |
| `llavise/js/chapters/*.js` | `g.music(...)` calls in all 13 chapters |
| `handoff/music/botrun.mjs` | walks chapters with the test player and prints every cue with its beat |
| `handoff/music/crossfade_probe.mjs` | written for the first version of the player: its cue names still work, its expectations need a look |

The Mil Hogares versions are gone from the game. They lived only in the scratchpad.

## Files (filled in by the coordinator at 09:40 UTC, after the helper was cut off by the usage limit)
Every cue has a file in `llavise/assets/music/`, all rendered in the new style between 08:44 and 09:13 UTC with the renderer as it is in
`tools/music/` (the pieces after 08:58 with the memory fix: one process per piece). 34 files, 56 MB.
Pieces (length): abajo 3:20, acecho 3:36, adios 3:14, afiladores 1:56, banos 3:37, claustro 3:36, cuelebre 4:47, final 3:26, furia 1:42,
giralda 3:14, hilo 3:33, hondo 3:34, jueves 3:02, juicio 4:10, llavise 3:19, mendigos 3:33, nadie 3:06, oficio 3:41, organo 3:28,
piedra 2:56, sigilo 3:44, solea 3:12, triana 3:36.
Layers: pulse 0:24, tension1 0:28, tension2 0:37. Stingers: st_end, st_joke, st_key, st_knock, st_loss, st_reveal, st_seen, st_shut (7 to 19 s).
Not checked by anyone: that each file is the final take of its score (the helper re-rendered everything after fixing the renderer's memory
use, and was cut off while the last ones were being written; if in doubt run `measure.py` and render again), and nothing by ear.
The player was sent only the title theme `llavise.mp3` in this style (an earlier take of it) and has not yet said whether the style is right.

## Verified, and how

- All game modules parse ("modules checked") after the last edit of `audio.js` and of the chapters.
- ch01, whole, with the test player and sound on (before three more pieces were final): no errors, and the cues came in the order of the sheet: `arriba_noche` →
  `st_knock` → silence → `sigilo` → `st_key` → `sigilo` → bed again, resumed from where it had stopped → `st_shut` → `hilo` → `st_end`.
- With the first version of the player, on `tests/audio.html`: a piece's time advances, pausing stops it, the end of a piece gives a silence and then the next, and
  a missing file gives one warning and no more. The deck code is the same now.
- Sampled instruments sound in the octave they are written in (spectra); scores are well formed (`--check`; the four "rub" lines are intended).
- (The helper meant to add the result of a second walk with the test player here and was cut off before it did: treat chapters 2 to 12b as not walked with sound.)

## Not verified

- By ear: anything. In particular the balance of guitar and bed (set by loudness, `lead=` in `scores.py`), whether rasgueado, picado and ligado convince, and the trumpet.
- Levels during a cross-fade in the new player, the pulse layer in a real chase, `st_seen`, lowering under speech with a person reading at normal speed.
- Chapters 2, 3 and 5 to 11 with sound. iPhone and Android. The packed copy: `tools/pack.mjs` copies the MP3s as they are, so the host must serve `.mp3`.
- In ch12, only one ending is walked by the test player at a time.

## Left to do, in order

1. Listen to `llavise`, then `abajo`, `solea`, `oficio`, `afiladores`, `organo`. Get the player's yes or no before more composing.
2. Render what the table above says is old or missing: `python make_music.py <names> --samples <folder>`.
3. Run `botrun.mjs` on every chapter; compare with `CUES.md`.
4. When the story rewrite lands: re-read `STORY.md` and the scripts, correct "What happens" in `CUES.md`, move calls if a scene changed its meaning, then write
   music for chapters 1 and 2 and for new places. A bed name `alameda` already exists (it borrows `triana`, `abajo`, `mendigos`) but has no piece of its own.
5. Pieces under the 3 minutes asked for: `afiladores` 1:57 and `furia` 1:43 (pursuit, short on purpose), `piedra` 2:56.
6. `index.html` still loads `vendor/tone/Tone.js`; the game's sound no longer uses it. Check nothing else does, then remove it.
7. Optional: `game.js` could call `eng.audio?.sneak?.(crouched ? 1 : 0)` beside its `intensity` call, and the journal could ask for the bed `cuaderno`.

## Pitfalls

- **Memory.** One process rendering many pieces grew past 4 GB and had other programs killed. Now several names mean one process each, peaking at 950 to 1250 MB.
  Keep to two at a time on a 16 GB machine.
- A held note longer than about 24 s goes silent; the bed is therefore bowed again every 12 s (`bows` in `Piece.play`).
- `g.music('sigilo')` and other scenes end with their beat. A place name (`abajo`, `triana`...) changes the bed for good: to hand back, ask for `'bed'`.
- `Game.play` asks for the chapter's bed after the `setup` of resumed beats, so a scene asked for in `setup` is lost on resuming: ask in `run`.
- The player reads `window.__llavise` (beat, enemies, who is talking) by itself; `game.js` was not touched. If those names change (`game.beatIx`, `ui._line`,
  `actors.enemies`), automatic hand-back, nearness and lowering under speech stop working quietly.
- Edit chapters by small exact replacements: others were editing the same files.
