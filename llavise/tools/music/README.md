# The music

**Since 29 December the pieces are played by a band** (`banda.py`), as the player asked: livelier, with more instruments, a guitar that strums all the
time underneath, and a theme for each character inside the pieces of the story. The hymn of the organ (`organo.py`), the stingers `st_*` and the
layers `tension1`, `tension2`, `pulse` (`golpes.py`) are played by it too since the 30th. `make_music.py` and `scores.py` are the first version: none of its
pieces is in the game any more, but it lends `banda.py` its loader, its rooms and its loudness meter.

| File | What is in it |
| --- | --- |
| `temas.py` | who is who: the tune and the chords of each character and place |
| `banda.py` | the band: strummed guitars string by string, palmas, cajón, castanets, basses, strings, brass, organ, choir; the desk and the rooms |
| `palos.py` | the compases (soleá, bulería, seguiriya, fandango, tangos, march) at five levels, from one guitar to everybody |
| `piezas.py`, `ciudad.py`, `organo.py` | the pieces |
| `golpes.py` | the short ones over whatever is playing, and the strings and drums of being looked for |
| `afina.py`, `largo.py`, `mira.py` | checks: is every instrument in tune, how long is each piece and is any note missing, loudness and bands |
| `instala.py` | WAV to MP3 (104 kbit/s) and the breaths of each piece into `js/marks.js` |

```
python afina.py ; python temas.py ; python largo.py 2            # checks, nothing is written
python ciudad.py solea abajo --juego --out juego                 # twice round, the second time played by others and by more of them
python piezas.py llavise --juego --out juego
python instala.py juego solea abajo llavise
```

It needs `numpy scipy soundfile` (`music21` and `tinysoundfont` for some checks and for `coro.py`), about 1.8 GB of memory a piece, and in the samples folder,
besides what is below, FreePats' World and Rare Percussion (CC0, https://freepats.zenvoid.org/Percussion/world-and-rare-percussion.html), more folders of VCSL and
VSCO 2 CE (`INST` and `HITS` in `banda.py` name them), and the "aah" and "ooh" voices that `coro.py` plays from MuseScore_General (MIT; its notices are in the
game's credits). `cuelebre` goes round once: it is long enough.

Original pieces, written as notes in `scores.py` and played by `make_music.py` on recorded instruments. The game plays the finished files in
`assets/music/`; nothing here is needed to run it. Which piece goes with which scene is in `CUES.md`.

**The score is original.** Its idiom (dark, free flamenco guitar over low strings, organ, bells and the drums of Holy Week) follows the player's reference,
Carlos Viola's music for *Blasphemous*. Only the idiom: no melody, falseta or theme of his was used, quoted or consulted.

## Rendering again

Needs Python 3.10 or later, `numpy scipy soundfile` (and `librosa` for `measure.py`), `ffmpeg` on the PATH, git, and about 1.5 GB of free memory per
piece. In PowerShell, on Windows (choose any folder for the samples; about 2 GB):

```
winget install Gyan.FFmpeg
python -m pip install numpy scipy soundfile librosa
mkdir C:\samples\freepats; mkdir C:\samples\sgossner

git clone https://github.com/freepats/spanish-classical-guitar C:\samples\freepats\spanish-classical-guitar

git clone --filter=blob:none --no-checkout https://github.com/sgossner/vcsl C:\samples\sgossner\vcsl
cd C:\samples\sgossner\vcsl
git config core.longpaths true
git sparse-checkout set --no-cone "/LICENSE*" "/README*" "/Aerophones/Edge-blown Aerophones/Renaissance Organ/" "/Aerophones/Edge-blown Aerophones/Pipe Organ/" "/Chordophones/Zithers/Psaltery, Bowed and Plucked/" "/Idiophones/Struck Idiophones/Cajon/" "/Idiophones/Struck Idiophones/Claps/" "/Idiophones/Struck Idiophones/Tubular Bells 1/" "/Membranophones/Struck Membranophones/Frame Drum/"
git checkout 7f9e4b50cf48d03092cbcb8091c77bc67cd81409

git clone --filter=blob:none --no-checkout https://github.com/sgossner/vsco-2-ce C:\samples\sgossner\vsco-2-ce
cd C:\samples\sgossner\vsco-2-ce
git sparse-checkout set --no-cone "/LICENSE*" "/README*" "/Strings/Cello Section/" "/Strings/Viola Section/" "/Strings/Solo Contrabass/" "/Woodwinds/Flute/" "/Brass/Trumpet/" "/VSCO 1 Percussion/drums/bass/" "/VSCO 1 Percussion/drums/snare/"
git checkout 52ceb8232052f43e60090dbdccc6eff7d0252ac2
```

Then, in this folder:

```
python make_music.py --check --samples C:\samples          # are the scores well formed? renders nothing
python make_music.py abajo solea --samples C:\samples      # only these
python make_music.py --samples C:\samples                  # every piece, the stingers and the layers, one process each
python measure.py                                          # loudness, bands, echo of what is in assets/music
```

`LLAVISE_SAMPLES` can hold the folder instead of `--samples`; `--wav DIR` keeps the WAV files. Each piece has its own fixed random seed, so a render is
repeatable. Rendering also writes `js/marks.js`: where each piece takes a breath, which is where the game changes from one to another. (These Windows
steps are the Linux ones translated; they have not been run on Windows.)

## The instruments, all CC0 1.0 (public domain dedication)

| Folder | What is used | Source |
| --- | --- | --- |
| `freepats/spanish-classical-guitar/` | the guitar | FreePats, Spanish classical guitar, 2019-06-18, https://github.com/freepats/spanish-classical-guitar (http://freepats.zenvoid.org/Guitar/acoustic-guitar.html) |
| `sgossner/vcsl/` | Renaissance organ, pipe organ and pedal, bowed psaltery, tubular bells, cajón, claps, frame drum | Versilian Community Sample Library, https://github.com/sgossner/vcsl |
| `sgossner/vsco-2-ce/` | cello and viola sections, contrabass, flute, trumpet, bass drum, old snare | VSCO 2 Community Edition, https://github.com/sgossner/vsco-2-ce |

Only rendered music is in the repository, no raw samples. The Holy Week trumpet and drums are orchestral ones played that way: there is no recorded cornet band.

## How it is played

- A piece is a handful of sung lines and a plan of phrases. Each time a line returns it is played another way: by the thumb, in tremolo, in arpeggios, by
  another instrument, with its long notes broken, closed differently (rolled, damped, rasgueado, a short run, harmonics, a golpe).
- Free phrases lean into their middle, die away at the end, and leave a silence. Marches and bulerías keep time.
- The guitar has six strings: a note rings until its string is needed again. The thumb is fuller and darker; ligados have no attack; harmonics are thin.
- The guitar sits close, in a small stone room. Everything else is far down a nave of 4.6 to 5.4 seconds.
- Beds are levelled to -19 LUFS, stealth to -22.5, pursuit to -17.8, peaks under -3 dB; MP3 at 96 kbit/s.
