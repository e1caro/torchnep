"""The notes. Dark flamenco guitar over a church: free phrases, a bed of low strings and organ that hardly moves, Holy Week drums when they are called for.

LINES: what is sung, 'note:beats ...' (r a rest, * a mordent), and the chords under it, 'beat chord ...'.
PLAN: the phrases in order, (line, how, options); see Piece in make_music.py. A line that comes back comes back changed: by the thumb, in tremolo,
in wide arpeggios, on another instrument, with its long notes broken (orn), closed in another way (close).
"""
from make_music import Piece, SR, midi
P_ = {}
def piece(name, *a, **k): P_[name] = Piece(name, *a, **k)

# The title, por arriba. The house tune is A C B A G# F E: one line falling to the floor. Said plainly by the guitar alone, then with the bed.
HOUSE = {
    'T1': ('A4:1.5 C5:0.5 B4:1 A4:1 G#4:0.75 F4:0.75 E4:3', '0 Am 4 Ef'),
    'T2': ('r:0.5 B3:0.5 E4:1 F4:0.5 G#4:0.5 A4:1 B4:3.5', '0 Ef'),
    'T3': ('C5:1.5 D5:0.5 C5:1 B4:1 A4:1 G4:0.5 A4:0.5 B4:3', '0 Fa 4 Ga'),
    'T4': ('A4:1 C5:0.5 B4:0.5 A4:1 G#4:0.5 F4:0.5 E4:4', '0 Fa 3 Ef'),
    'U1': ('r:0.5 G4:0.5 C5:1 E5:2 D5:0.5 C5:0.5 D5:1 E5*:3', '0 C5 6 Am'),
    'U2': ('F5:1.5 E5:0.5 D5:1 E5:0.5 D5:0.5 C5:1 B4:3', '0 Dm 5 Ga'),
    'U3': ('A4:1 B4:0.5 C5:0.5 F5:2 E5:1 D5:0.5 C5:0.5 B4:3', '0 Fa 6 Ef'),
    'U4': ('C5:0.5 B4:0.5 A4:1 B4:0.5 A4:0.5 G#4:1 A4:0.5 G#4:0.5 F4:1 E4:4', '0 Am 4 Fa 6 Ef'),
    'P1': ('E3:1 F3:0.5 E3:0.5 G#3:1 A3:0.5 G#3:0.5 B3:2 A3:0.5 G#3:0.5 F3:1 E3:3', '0 Ef 6 Fa 8 Ef'),
    'P2': ('A3:1 B3:0.5 C4:0.5 B3:0.5 A3:0.5 G3:1 F3:0.5 G3:0.5 A3:1 G#3:0.5 F3:0.5 E3:3', '0 Am 3 Ga 4 Fa 6 Ef'),
    'S1': ('E4:3 F4:1 G#4*:3 A4:0.5 G#4:0.5 F4:1 E4:4', '0 Ef'),
    'S2': ('A4:2 B4:0.5 C5:0.5 D5:3 C5:0.5 B4:0.5 C5:1 B4*:4', '0 Am 3 Dm 8 Ef'),
    'S3': ('C5:2 B4:0.5 A4:0.5 B4:1 A4:0.5 G4:0.5 A4:2 G#4:1 F4:1 E4:4', '0 Fa 5 Am 7 Ef'),
}
piece('llavise', 0.82, HOUSE, [
    ('T1', 'plain', dict(lv=0, close='none', rest=1.6)), ('T2', 'plain', dict(lv=0, close='roll', dyn=0.72)), ('T3', 'plain', dict(lv=1, close='none')), ('T4', 'plain', dict(lv=1, close='roll', rest=2.2, bell=[(5, 52)])),
    ('P1', 'thumb', dict(lv=2, dyn=0.86, close='cut')), ('P2', 'thumb', dict(lv=2, dyn=0.9, close='run')),
    ('U1', 'arp', dict(lv=2, bed='follow', dyn=0.84, close='none', rest=0.5)), ('U2', 'arp', dict(lv=2, bed='follow', dyn=0.9, close='none', rest=0.5)), ('U3', 'arp', dict(lv=3, bed='follow', dyn=0.96, close='ras')), ('U4', 'plain', dict(lv=3, orn=0.2, close='cut', rest=2.0)),
    ('S1', 'cel', dict(lv=3, acc=False, dyn=0.95, bell=[(0, 52)], rest=0.8)), ('S2', 'cel', dict(lv=3, dyn=0.95, bed='follow', close='none', rest=0.6, beat=0.95)), ('S3', 'bare', dict(lv=2, close='harm', dyn=0.7, orn=0.4, rest=2.0)),
    ('T1', 'trem', dict(lv=3, bed='follow', dyn=0.8, close='none', rest=0.5, beat=1.1)), ('T3', 'trem', dict(lv=3, bed='follow', dyn=0.88, close='none', rest=0.5, beat=1.1)), ('U3', 'trem', dict(lv=4, bed='follow', dyn=0.95, close='run', beat=1.08)),
    ('U4', 'ras', dict(lv=4, dyn=0.95, close='cut', bed='follow', rest=2.4)),
    ('T1', 'plain', dict(lv=2, dyn=0.7, orn=0.6, close='none', bell=[(0, 52)])), ('T4', 'plain', dict(lv=2, dyn=0.62, orn=0.3, close='harm', beat=1.12))])

# ---------------------------------------------------------------- the lines the other pieces are made of
# Maese Pérez's hymn. He always plays it on the organ; the guitar may only answer.
MAESE = {
    'M1': ('A4:2 C5:1 B4:1 A4:1 G4:1 A4:2 F4:2 G4:1 A4:1 E4:4', '0 Am 4 F 8 Dm 12 Em'), 'M2': ('C5:2 D5:1 C5:1 B4:2 G4:2 A4:2 B4:1 C5:1 B4:4', '0 C 4 G 8 Am 12 Em'),
    'M3': ('D5:2 C5:1 B4:1 C5:2 A4:2 B4:1 A4:1 G#4:1 A4:1 B4:4', '0 Dm 4 Am 8 E'), 'M4': ('E5:2 D5:1 C5:1 D5:1 C5:1 B4:2 C5:1 B4:1 A4:1 G#4:1 A4:4', '0 Am 4 G 8 Am 11 E 12 Am'),
    'M5': ('E4:1 F4:1 G4:1 A4:1 B4:2 C5:2 D5:1 C5:1 B4:1 A4:1 G#4:4', '0 C 4 G 6 F 8 Dm 12 E'), 'M6': ('A4:3 E4:1 F4:2 D4:2 E4:3 D4:1 C#4:4', '0 Am 4 Dm 8 A7'),
}
# The Holy Office: the paso's march, and a saeta over it.
OFICIO = {
    'O1': ('E4:3 F4:1 E4:4 G4:1 F4:1 E4:2 F4:4', '0 E5 12 F'), 'O2': ('A4:3 B4:1 C5:2 B4:1 A4:1 B4*:8', '0 AE 8 E5'), 'O3': ('C5:2 B4:1 A4:1 B4:2 A4:1 G4:1 A4:2 G#4:1 F4:1 E4:4', '0 F 4 G 8 Am 10 E 11 F 12 E'),
    'O4': ('E5:4 F5:1 E5:1 D5:2 E5:2 D5:1 C5:1 B4*:4', '0 C 4 Dm 8 Am 12 E5'), 'O5': ('F5:3 E5:1 D5:2 C5:2 D5:1 C5:1 B4:1 A4:1 G#4:4', '0 Dm 4 F 8 Dm 12 E'), 'O0': ('r:16', '0 E5'), 'O9': ('r:8', '0 E5'),
}
# The cuélebre: an old lament from the north, sung by the cellos.
CUEL = {
    'C1': ('A3:3 B3:1 C4:2 E4:2 D4:2 C4:1 B3:1 A3:4', '0 Am'), 'C2': ('E4:3 D4:1 C4:2 D4:2 B3:2 C4:1 B3:1 G3:4', '0 C 4 G 12 Em'), 'C3': ('G4:3 F#4:1 E4:2 D4:2 E4:2 C4:1 B3:1 A3:4', '0 Em 4 D 8 Am'),
    'C4': ('F3:2 A3:2 C4:2 B3:1 A3:1 G#3:2 B3:2 E3:4', '0 F 6 Bd 8 E'), 'C5': ('E3:1 F3:1 E3:2 G3:1 F3:1 E3:2 A3:2 G#3:1 F3:1 E3:4', '0 Ef'),
}
# The beggars' gate: three knocks and an answer. Por granaína.
GATE = {
    'G1': ('B4:1 B4:1 B4:2 C5:0.5 B4:0.5 A4:1 G4:1 F#4:3', '0 Bg 5 Amg 6 Cg 7 Bg'), 'G2': ('E5:1 D5:0.5 C5:0.5 B4:2 A4:0.5 B4:0.5 C5:1 B4:3', '0 Eg 4 Amg 6 Bg'),
    'G3': ('G4:1 A4:0.5 B4:0.5 C5:2 B4:0.5 A4:0.5 G4:1 F#4:1 G4:0.5 F#4:0.5 D#4:1 B3:3', '0 Cg 6 Bg'), 'G4': ('D5:1 E5:0.5 D5:0.5 C5:1 B4:1 C5:0.5 B4:0.5 A4:1 B4:3', '0 Dg 3 Cg 4 Amg 6 Bg'),
    'G5': ('B3:1 B3:1 B3:2 C4:0.5 D4:0.5 E4:1 D4:0.5 C4:0.5 B3:3', '0 Bg'), 'G6': ('G5:1.5 F#5:0.5 E5:1 D5:0.5 E5:0.5 F#5:1 E5:0.5 D5:0.5 C5:1 B4:3', '0 Eg 4 Dg 6 Cg 7 Bg'),
}
# The thread between Madeja and Espe: two voices, a fourth that opens.
HILO = {
    'H1': ('E4:1 A4:2 B4:1 C5:2 B4:0.5 A4:0.5 E5:3 D5:1', '0 Am 4 F 7 C'), 'H2': ('C5:2 B4:1 A4:1 G4:1 A4:1 B4:4', '0 F 4 G 6 Em'), 'H3': ('A4:1 D5:2 C5:1 B4:1 A4:1 G#4:1 A4:1 B4:4', '0 Dm 4 Am 6 E'),
    'H4': ('E5:1.5 D5:0.5 C5:1 B4:1 A4:2 G#4:1 A4:5', '0 Am 4 F 6 E 7 Am'), 'H5': ('A4:2 E4:1 C5:2 B4:1 A4:1 G4:1 F4:4', '0 Am 3 F 8 Dm'), 'H6': ('D4:1 F4:1 A4:2 G4:1 F4:1 E4:4', '0 Dm 6 E'),
}
SOLEA = {
    'S1': ('E4:0.5 F4:0.5 G#4:1 A4:0.5 G#4:0.5 F4:1 E4:3', '0 Ef'), 'S2': ('B4:1 C5:0.5 B4:0.5 A4:0.5 B4:0.5 A4:0.5 G#4:0.5 F4:1 E4:3', '0 Ef 2 Fa 5 Ef'), 'S3': ('A4:1 C5:1 B4:0.5 C5:0.5 D5:1 C5:0.5 B4:0.5 A4:1 G4:0.5 A4:0.5 B4:3', '0 Am 3 Ga 5 Fa 7 Ef'),
    'S4': ('E5:2 D5:0.5 C5:0.5 D5:1 C5:0.5 B4:0.5 C5:1 B4:0.5 A4:0.5 G#4:4', '0 C5 3 Ga 4 Fa 7 Ef'), 'S5': ('E3:1.5 F3:0.5 G#3:1 B3:1 C4:0.5 B3:0.5 A3:0.5 G#3:0.5 F3:1 E3:3', '0 Ef 6 Fa 7 Ef'), 'S6': ('A3:1 G3:0.5 A3:0.5 C4:1 B3:0.5 A3:0.5 G3:1 F3:0.5 G3:0.5 A3:0.5 G#3:0.5 F3:1 E3:3', '0 Am 4 Ga 5 Fa 8 Ef'),
}
TARANTA = {
    'N1': ('F#4:1 G4:0.5 F#4:0.5 A#4:1 B4:0.5 A#4:0.5 C#5:3', '0 Fs'), 'N2': ('D5:1.5 C#5:0.5 B4:1 A4:0.5 B4:0.5 C#5:1 B4:0.5 A4:0.5 G4:3', '0 Bmt 4 A 6 Gt'), 'N3': ('B4:1 A4:0.5 G4:0.5 A4:1 G4:0.5 F#4:0.5 E4:1 G4:0.5 F#4:3.5', '0 Gt 4 Emt 5.5 Fs'),
    'N4': ('F#5:2 E5:0.5 D5:0.5 C#5:1 D5:0.5 C#5:0.5 B4:1 A4:0.5 B4:0.5 C#5:3', '0 Dt 4 Bmt 7 Fs'), 'N5': ('E5:1.5 D5:0.5 C#5:0.5 B4:0.5 A#4:1 B4:0.5 A#4:0.5 G4:1 F#4:4', '0 Emt 3 Fs'), 'N6': ('F#3:1.5 G3:0.5 F#3:0.5 E3:0.5 F#3:1 A#3:1 B3:0.5 C#4:0.5 B3:0.5 A#3:0.5 G3:1 F#3:3', '0 Fs'),
    'N7': ('B3:1 C#4:0.5 D4:0.5 C#4:1 B3:0.5 A3:0.5 G3:2 A3:0.5 G3:0.5 F#3:3.5', '0 Bmt 4 Gt 7 Fs'), 'N8': ('C#4:3 D4:1 C#4:2 B3:2 A3:2 G3:2 F#3:4', '0 Fs 4 Bmt 8 Gt 12 Fs'), 'N9': ('F#4:3 A4:1 B4:3 A4:1 G4:2 A4:1 G4:1 F#4:4', '0 Dt 4 Bmt 8 Emt 12 Fs'),
}
MEDIO = {
    'Q1': ('A4:1.5 A#4:0.5 A4:1 G4:0.5 F4:0.5 E4:1 F4:0.5 E4:0.5 C#4:3', '0 Aph'), 'Q2': ('D5:2 C5:0.5 A#4:0.5 A4:1 A#4:0.5 A4:0.5 G4:1 A4:4', '0 Dm 2 Bb 6 Aph'), 'Q3': ('F5:1.5 E5:0.5 D5:1 C5:1 D5:0.5 C5:0.5 A#4:1 A4:4', '0 F 3 Cm 4 Bb 6 Aph'),
    'Q4': ('E4:1 G4:0.5 A4:0.5 A#4:2 A4:0.5 G4:0.5 A4:0.5 G4:0.5 F4:1 E4:4', '0 Aph 2 Bb 7 Aph'), 'Q5': ('A3:1.5 A#3:0.5 A3:0.5 G3:0.5 A3:2 C#4:1 D4:0.5 C#4:0.5 A#3:1 A3:3', '0 Aph'), 'Q6': ('D4:1 E4:0.5 F4:0.5 E4:0.5 D4:0.5 C4:1 A#3:1 C4:0.5 A#3:0.5 A3:4', '0 Dm 3 Cm 4 Bb 6 Aph'),
    'Q7': ('A4:3 A#4:1 C5:2 A#4:1 A4:1 G4:2 F4:1 G4:1 A4:4', '0 Dm 4 F 8 Gm 12 Aph'), 'Q8': ('D5:3 E5:1 F5:3 E5:1 D5:2 C5:1 A#4:1 A4:4', '0 Dm 4 Bb 8 Gm 12 Aph'),
}
TWELVE = {  # twelve beats each, for when there is no time to be free
    'B1': ('r:1 A4:1 A#4:1 A4:0.5 G4:0.5 A4:2 r:1 D5:1 C5:1 A#4:1 A4:2', '0 Aph 6 Dm 8 Cm 9 Bb 10 Aph'), 'B2': ('r:1 F5:1 E5:0.5 D5:0.5 E5:1 D5:0.5 C5:0.5 D5:1 C5:0.5 A#4:0.5 C5:1 A#4:1 A4:0.5 G4:0.5 A4:2', '0 Dm 3 Cm 6 Bb 9 Aph'),
    'B3': ('A4:1 E4:1 A4:1 A#4:0.5 A4:0.5 A4:1 C#5:1 D5:1 E5:0.5 D5:0.5 C#5:1 A#4:1 A4:2', '0 Aph 9 Bb 10 Aph'), 'B4': ('r:12', '0 Aph 3 Bb 6 Cm 8 Bb 10 Aph'), 'B5': ('r:1 A3:1 A#3:1 C#4:1 D4:1 C#4:1 A#3:1 C4:1 A#3:1 A3:3', '0 Aph 7 Bb 9 Aph'),
    'E1': ('r:1 E5:1 F5:1 E5:0.5 D5:0.5 C5:1 B4:1 C5:1 B4:1 A4:1 G#4:0.5 F4:0.5 E4:2', '0 Ef 4 Fa 6 Ga 8 Fa 10 Ef'), 'E2': ('B4:0.5 C5:0.5 B4:1 r:1 B4:0.5 C5:0.5 D5:1 C5:1 r:1 A4:0.5 B4:0.5 C5:1 B4:1 A4:0.5 G#4:0.5 F4:0.5 E4:0.5', '0 Ef 3 Fa 6 Ga 7 Fa 9 Ef'),
    'E3': ('r:12', '0 Ef 2 Fa 5 Ga 7 Fa 9 Ef'), 'E4': ('r:1 E3:1 F3:1 G#3:1 A3:1 G#3:1 F3:1 G3:1 F3:1 E3:3', '0 Ef 6 Fa 9 Ef'), 'E5': ('A4:2 C5:1 B4:1 A4:1 G#4:1 F4:1 G#4:1 A4:1 F4:1 E4:2', '0 Am 4 Fa 9 Ef'), 'E6': ('E5:3 F5:1 E5:1 D5:1 C5:2 D5:1 C5:1 B4:2', '0 C5 3 Dm 6 Fa 10 Ef'),
}
TORRE = {
    'J1': ('E5:1 D5:1 C5:1 B4:3 A4:1 B4:1 C5:1 B4:3', '0 Am 3 Ga 6 Fa 9 Ef'), 'J2': ('C5:1 B4:1 A4:1 G#4:3 A4:1 B4:1 G#4:1 E4:3', '0 Am 3 Ef 6 Fa 8 Ef'), 'J3': ('G4:1 C5:1 E5:1 G5:2 F5:1 E5:1 D5:1 C5:1 D5:3', '0 C5 5 Dm 9 Ga'), 'J4': ('F5:2 E5:1 D5:1 C5:1 B4:1 A4:1 G#4:1 F4:1 E4:3', '0 Dm 4 Am 6 Fa 7 Ef 8 Fa 9 Ef'),
}
RIO = {
    'V1': ('G4:1 C5:1 B4:0.5 C5:0.5 D5:1 E5:2 D5:0.5 C5:0.5 B4:3', '0 C5 6 Ga'), 'V2': ('A4:1 B4:0.5 C5:0.5 D5:1 C5:0.5 B4:0.5 A4:1 G#4:1 A4:0.5 G#4:0.5 F4:1 E4:3', '0 Dm 4 Fa 5 Ef 7 Fa 8 Ef'), 'V3': ('E4:0.5 G4:0.5 C5:1.5 D5:0.5 E5:1 F5:0.5 E5:0.5 D5:1 E5:3', '0 C5 5 Ga 6 C5'), 'V4': ('C4:1 D4:0.5 E4:0.5 G3:1 A3:0.5 B3:0.5 C4:2 B3:0.5 A3:0.5 G3:1 F3:1 E3:3', '0 C5 6 Ga 8 Fa 9 Ef'),
}
NADIE = {
    'K1': ('A4:1 E4:0.5 A4:0.5 B4:1 C5:1 B4:0.5 A4:0.5 E4:3', '0 Am'), 'K2': ('F4:1 A4:0.5 C5:0.5 B4:1 A4:0.5 G4:0.5 A4:1 G4:0.5 F4:0.5 E4:3', '0 F 4 Dm 6 Em'), 'K3': ('D5:1 C5:0.5 D5:0.5 E5:2 D5:0.5 C5:0.5 B4:1 C5:0.5 B4:0.5 A4:3', '0 Dm 2 C 4 G 7 Am'), 'K4': ('B4:1 C5:0.5 B4:0.5 A4:1 G#4:1 A4:0.5 B4:0.5 E4:4', '0 E 2 Am 3 E 4 Am'),
}
QUIET = {
    'Z1': ('E4:3 r:2 F4:1 E4:4', '0 Ef'), 'Z2': ('r:2 B4:2 r:1 C5:1 B4:5', '0 Ef'), 'Z3': ('A3:2 r:1 G#3:1 F3:2 E3:6', '0 Ef'), 'Z4': ('r:12', '0 Ef'), 'Z5': ('r:1 G#4:2 A4:1 F4:2 r:1 E4:5', '0 Ef'), 'Z6': ('E3:1 r:2 F3:1 r:2 E3:6', '0 Ef'),
    'W1': ('F#4:3 r:2 G4:1 F#4:5', '0 Fs'), 'W2': ('r:2 C#5:2 B4:1 A#4:1 r:1 G4:1 F#4:4', '0 Fs'), 'W3': ('B3:2 r:1 A#3:1 G3:2 F#3:6', '0 Fs'), 'W4': ('r:12', '0 Fs'), 'W5': ('r:1 E4:1 r:2 D4:1 C#4:1 r:1 F#3:5', '0 Fs'),
}
CLOSE = ('roll', 'cut', 'ras', 'run', 'harm', 'golpe', 'none')
def P(text):
    """'S1 plain 2 .8 cut o.3 b1.1 r2 u12' = line, how, bed level, loudness, close, orn, beat, rest, up. Also f (bed follows the chords), x (no guitar under it), k2 (compás), m2 (march), t52 or t52@4 (a bell), +vla (second voice), ~A (bed chord)."""
    out = []
    for ph in text.strip().replace('\n', ';').split(';'):
        w = ph.split()
        if not w: continue
        o = {}
        for x in w[2:]:
            if x in CLOSE: o['close'] = x
            elif x == 'f': o['bed'] = 'follow'
            elif x == 'x': o['acc'] = False
            elif x[0] == '.' or x[0].isdigit() and '.' in x: o['dyn'] = float(x)
            elif x.isdigit(): o['lv'] = int(x)
            elif x[0] == 't': a, _, q = x[1:].partition('@'); o.setdefault('bell', []).append((float(q or 0), int(a)))
            elif x[0] == '+': o['second'] = x[1:]
            elif x[0] == '~': o['bed'] = x[1:]
            else: k = dict(o='orn', b='beat', r='rest', u='up', k='compas', m='march')[x[0]]; v = float(x[1:]); o[k] = int(v) if k in ('up', 'compas', 'march') else v
        out.append((w[0], w[1], o))
    return out
A_PHR, F_PHR, B_PHR = dict(tonic='Aph', scale='A A# C D E F G'), dict(tonic='Fs', scale='F# G A B C# D E'), dict(tonic='Bg', scale='B C D E F# G A')

# ---------------------------------------------------------------- the places
piece('solea', 0.80, SOLEA | {k: HOUSE[k] for k in ('T1', 'T4')}, P("""S1 plain 0 .7 r1.8; S2 plain 0 .75 roll r1.6; S3 plain 0 .8 none; S2 plain 1 .78 o.4 cut r2; S5 thumb 1 .85 none r1; S6 thumb 1 .9 run r1.8
    S4 plain 1 .85 roll t52@7; S3 arp 1 .8 none r.5 f; S2 arp 2 .8 ras r1.8 f; S1 duo 2 .75 o.3 none; S3 duo 2 .8 cut r2.2; S5 thumb 1 .8 o.4 golpe r2; S4 trem 2 .8 none r.6 b1.1 f; S2 trem 2 .8 run b1.12 r2 f
    T1 plain 1 .7 o.3 none; T4 plain 1 .7 roll r2 t52; S6 thumb 1 .85 o.5 cut r2; S1 bare 1 .6 harm r2; S2 plain 1 .6 o.5 roll b1.1"""), lead=6)
piece('nadie', 0.84, NADIE | {k: SOLEA[k] for k in ('S1', 'S2')}, P("""K1 plain 0 .62 none r2.2; K2 plain 0 .66 roll r2.4; K1 bare 1 .55 harm r2.4; K3 plain 1 .7 none r1.2; K4 plain 1 .7 roll r2.2; K2 arp 1 .66 none r.8 f; K3 arp 1 .7 none r.8 f; K4 arp 1 .66 roll r2.4 f
    K1 cel 1 .7 x r1.6; K2 cel 2 .75 none f r1.2; K3 cel 2 .8 roll f r2; K1 duo 1 .6 o.4 none r1.6; K4 bare 1 .55 harm r2.6; K2 thumb 1 .75 cut r2.2; K3 trem 2 .66 none b1.12 f r.8; K4 trem 1 .62 roll b1.15 f r2.4; K1 plain 1 .55 o.5 none r2; K4 plain 0 .5 harm b1.15"""), tonic='Am', lead=5)
piece('abajo', 0.82, TARANTA, P("""N6 thumb 1 .85 golpe r2; N1 plain 1 .75 roll r1.8; N3 plain 1 .75 none r1.4; N7 thumb 2 .85 run r2.2; N2 plain 2 .78 none r1; N5 plain 2 .82 cut r2.4; N8 cel 3 .85 x f r1.4
    N4 arp 2 .82 none f r.6; N5 arp 2 .85 none f r.6; N3 arp 2 .78 ras f r2; N1 trem 2 .75 none b1.15 r.8; N2 trem 3 .8 none b1.1 f r.6; N3 trem 3 .78 roll b1.1 f r2.2 t54; N6 thumb 2 .9 o.4 cut r2; N9 cel 3 .85 none f r1.2; N1 bare 1 .6 harm r2.4; N5 plain 1 .7 o.4 roll r2; N3 plain 1 .62 o.4 harm b1.1"""), **F_PHR)
piece('hondo', 0.86, MEDIO | {k: HILO[k] for k in ('H6',)}, P("""Q5 thumb 1 .85 golpe r2; Q1 plain 1 .78 roll r1.8; Q4 plain 1 .78 none r1.4; Q2 plain 2 .8 cut r2.2; Q7 cel 3 .9 x f r1.2 t57; Q8 cel 3 .92 none f r1; Q6 thumb 2 .88 run r2
    Q3 arp 2 .85 none f r.6; Q2 arp 2 .82 none f r.6; Q1 arp 2 .78 ras r2.2; Q4 bare 1 .6 harm r2; Q3 trem 3 .82 none b1.12 f r.8; Q2 trem 3 .8 roll b1.12 f r2.2; Q5 thumb 2 .9 o.5 cut r2; Q7 vla 3 .8 none f r1.4; Q1 plain 1 .7 o.5 none r1.6; Q2 plain 1 .62 o.4 roll b1.1 t57"""), **A_PHR)
piece('jueves', 0.44, TWELVE | {k: MEDIO[k] for k in ('Q1', 'Q2', 'Q5')}, P("""Q5 thumb 1 .8 golpe r1.4 b1.8; Q1 plain 1 .75 ras r1 b1.8; B1 plain 1 .72 none k1; B1 plain 1 .75 none k1 o.4; B2 plain 1 .78 none k1; B3 plain 1 .75 none k1; B4 arp 1 .7 none k1 f; B4 arp 1 .72 none k2 f; B2 duo 1 .75 none k1 o.4; B5 thumb 2 .85 none k1; B5 thumb 2 .85 none k1 o.5; B4 ras 1 .7 none k1; B1 vla 2 .7 none k1 f; B2 vla 2 .75 none k1 f; B3 plain 2 .75 none k1 o.5; B4 ras 2 .75 none k2; B1 plain 1 .72 cut k1 r2
    Q2 plain 1 .72 roll r1.6 b1.8; Q5 thumb 1 .8 none r1 b1.8 o.4; B1 duo 1 .7 none k1; B3 plain 1 .75 none k1 o.4; B4 arp 2 .72 none k1 f; B2 cel 2 .8 none k1 f u-12; B1 cel 2 .8 none k1 f u-12; B5 thumb 2 .85 none k2; B2 plain 2 .78 none k1 o.6; B1 plain 1 .7 cut k1 r1.6; Q1 plain 1 .62 o.4 roll b1.9"""), **A_PHR, wet=0.8, dry=0.26)
piece('mendigos', 0.80, GATE, [('G1', 'plain', dict(dyn=0.75, lv=0, close='golpe', rest=1.4))] + P("""G2 plain 1 .75 roll r1.6; G1 plain 1 .75 o.3 none r1.2; G3 plain 1 .8 cut r2; G5 thumb 2 .88 golpe r1.6; G4 arp 1 .8 none f r.6; G6 arp 2 .85 none f r.6; G2 arp 2 .8 ras f r2; G1 duo 1 .75 none r1.2; G4 duo 1 .78 run r2
    G5 thumb 2 .88 o.5 cut r2; G3 flu 2 .7 none f r1.2; G6 plain 2 .8 roll r1.8; G4 trem 2 .78 none b1.12 f r.6; G2 trem 2 .78 none b1.12 f r.6; G3 trem 2 .8 roll b1.1 f r2; G1 cel 2 .85 none f r1.4; G2 plain 1 .7 o.5 none r1.4; G5 thumb 1 .8 golpe r1.6; G1 plain 1 .6 o.3 harm b1.1"""), **B_PHR)
piece('banos', 0.90, MEDIO | {k: SOLEA[k] for k in ('S1',)}, P("""Q4 bare 1 .62 harm r2.6; Q1 bare 1 .62 none r2; Q3 trem 2 .72 none b1.1 f r.8; Q2 trem 2 .72 none b1.1 f r.8; Q1 trem 2 .68 roll b1.15 f r2.6; Q5 thumb 2 .8 golpe r2.4; Q8 cel 3 .8 x f r1.6; Q2 arp 2 .72 none f r.8; Q3 arp 2 .76 none f r.8; Q4 arp 2 .7 harm f r2.8
    Q7 psb 2 .7 x f r1.6; Q1 plain 1 .65 o.5 none r2; Q6 thumb 2 .8 run r2.4; Q7 trem 3 .72 none f r1; Q4 bare 1 .56 o.4 harm r2.6; Q2 plain 1 .6 o.5 roll b1.1"""), **A_PHR, wet=1.35, tail=5.2, dry=0.3)
piece('claustro', 0.84, MAESE | {k: SOLEA[k] for k in ('S2', 'S3')} | {k: HILO[k] for k in ('H2', 'H4')}, P("""M1 plain 1 .7 none r1.2 b.95; M2 plain 1 .74 roll r1.8 b.95; M1 org 0 .62 r1.2; S3 plain 1 .75 cut r2; M5 arp 1 .72 none f r.6 b.9; M3 arp 2 .76 roll f r1.8 b.9; M6 org 0 .62 r1.4; S2 plain 1 .74 o.3 none r1.4; H2 duo 1 .7 roll r1.8; H4 trem 2 .72 none b1.12 f r1
    M4 trem 2 .75 roll b1.05 f r2.2 t57; M4 org 0 .7 r1.6; S3 thumb 1 .8 golpe r2; M1 plain 1 .62 o.4 none r1.4; M6 plain 1 .6 harm"""), tonic='Am')
piece('triana', 0.76, RIO | {k: SOLEA[k] for k in ('S2', 'S3', 'S5')}, P("""V1 plain 0 .75 roll r1.4; V2 plain 1 .78 none r1; V1 plain 1 .78 o.4 none r1; V2 plain 1 .8 o.4 cut r1.8; V4 thumb 2 .88 run r1.6; V3 arp 1 .8 none f r.5; V1 arp 2 .82 none f r.5; V2 arp 2 .82 ras f r1.8; S3 duo 1 .76 none r1; V3 duo 1 .78 roll r1.6
    S5 thumb 2 .88 cut r1.8; V3 cel 2 .85 none f r1; V1 cel 2 .88 none f r1; V2 cel 2 .85 roll f r1.8; V1 trem 2 .8 none b1.15 f r.6; V3 trem 2 .8 none b1.15 f r.6; V2 trem 2 .8 run b1.12 f r1.8; S2 plain 1 .75 o.4 cut r1.8; V4 thumb 1 .8 o.4 golpe r1.6; V3 plain 1 .68 o.3 none r1; V2 plain 1 .62 o.4 roll b1.1"""))
piece('giralda', 0.72, TORRE | {k: SOLEA[k] for k in ('S4', 'S6')}, P("""J1 plain 0 .72 none r1.4 t52 t59@6; J2 plain 1 .74 roll r2 t52@9; J3 arp 1 .78 none f r.6; J4 arp 2 .8 none f r.6 t57; J1 arp 2 .82 none f r.6 t52@3; J2 arp 2 .8 ras f r2.2; S6 thumb 2 .88 cut r2; J3 cel 3 .85 none f r1 t55; J4 cel 3 .9 none f r1.2 t52@9; S4 plain 1 .8 run r2
    J1 trem 2 .78 none f r.6 b1.12 t59; J3 trem 3 .82 none f r.6 b1.1; J4 trem 3 .84 roll f r2.2 b1.1 t52@9; J2 duo 1 .72 none r1.4; J1 bare 1 .6 harm r2.2 t52 t59@4 t57@8; J4 plain 1 .7 o.4 none r1.2; J2 plain 1 .62 o.4 roll b1.1 t52@9"""), lead=3)
# ---------------------------------------------------------------- stealth: the bed, and the guitar holding its breath
piece('sigilo', 0.95, QUIET, P("""Z4 bare 2 .7 golpe r1; Z1 bare 2 .55 none r2; Z6 thumb 2 .7 none r2; Z2 bare 2 .55 harm r2.4; Z4 bare 3 .7 none r.5; Z5 bare 3 .58 none r2; Z3 thumb 2 .7 golpe r2; Z1 bare 1 .5 harm r2.4; Z4 bare 2 .75 none r1 t40; Z2 bare 2 .52 none r2
    Z6 thumb 3 .7 none r1.6; Z5 bare 3 .55 harm r2.6; Z4 bare 2 .75 none r1; Z3 thumb 2 .66 none r2; Z1 bare 2 .5 none r2; Z2 bare 1 .5 harm r2"""), lufs=-22.5, wet=1.2, lead=-1)
piece('acecho', 0.95, QUIET, P("""W4 bare 2 .72 none r1; W1 bare 2 .55 none r2; W3 thumb 2 .7 golpe r2; W2 bare 3 .56 none r2.4; W4 bare 3 .72 none r.6; W5 bare 2 .56 none r2; W1 bare 1 .5 none r2.4; W4 bare 2 .75 golpe r1 t42; W3 thumb 2 .7 none r2; W2 bare 2 .52 none r2
    W5 bare 3 .55 none r2.4; W4 bare 3 .75 none r1; W1 bare 2 .52 none r2; W3 thumb 2 .66 golpe r2; W2 bare 1 .5 none r2"""), **F_PHR, lufs=-22.5, wet=1.2, lead=-1)
# ---------------------------------------------------------------- the scenes
piece('organo', 0.86, MAESE, P("""M1 org 0 .62 r.6; M2 org 0 .66 r.6; M1 org 0 .7 r.4 +org4; M3 org 0 .74 r1.4 +org4; M6 org 0 .6 r1.2; M5 org 0 .72 r.4; M2 org 0 .78 r.4 +orgf; M4 org 0 .82 r1.4 +orgf; M3 org 0 .7 r.6 u-12; M6 org 0 .64 r1.4; M5 org 0 .8 r.4 +org4; M4 org 0 .9 r1 +org4; M1 org 0 .62 b1.12 r1"""), tonic='Am', scale='A B C D E F G', wet=1.25, tail=5.4, lead=None)
piece('oficio', 0.78, OFICIO, P("""O0 bare 1 .75 none m1; O0 bare 1 .8 none m2; O1 tpt 1 .8 x none m2; O2 tpt 1 .85 x none m2; O0 bare 2 .85 none m2 t40; O3 tpt 2 .9 x none m2 +cel f; O9 bare 2 .85 none m2; O4 tpt 2 .95 x none m2 f; O5 tpt 3 .98 x none m2 f +cel; O3 tpt 3 .98 x none m2 f +cel; O0 bare 2 .8 none m1 t40
    O1 cel 2 .85 x none m1; O2 cel 2 .88 x none m1 f; O9 bare 2 .8 none m2; O4 tpt 3 .95 x none m2 f +vla; O5 tpt 3 .98 x none m2 f +cel; O2 tpt 2 .8 x none m2; O0 bare 1 .75 none m1"""), wet=1.1, lead=None)
piece('juicio', 0.95, OFICIO | {k: QUIET[k] for k in ('Z1', 'Z3', 'Z6')} | {k: MAESE[k] for k in ('M6',)}, P("""O9 bare 2 .8 none r0 t40; O1 cel 2 .7 x none r2; Z6 thumb 2 .7 golpe r2; O2 vla 2 .7 x none r1.6; O3 cel 3 .78 x none f r2.4 t40; Z1 bare 2 .55 none r2; O0 bare 2 .55 none m1; O1 cel 3 .75 x none m1 f; O3 cel 3 .8 x none m1 f; O9 bare 2 .7 none r1; Z3 thumb 2 .7 golpe r2.4
    O5 vla 3 .75 x none f r1.6; O4 cel 3 .78 x none f r2 t40; Z1 bare 1 .5 harm r2.4; O1 tpt 2 .5 x none r2; Z6 thumb 2 .66 none r2"""), lufs=-21, wet=1.25, lead=-3)
piece('hilo', 0.86, HILO, P("""H1 duo 0 .66 none r1.4; H2 duo 1 .68 roll r1.8; H1 cel 2 .8 none f r.8; H3 cel 2 .84 roll f r1.6; H5 plain 1 .7 none r1.2; H6 plain 1 .7 roll r2; H4 arp 2 .74 none f r.8; H2 arp 2 .74 none f r.8; H3 arp 2 .76 roll f r2; H4 vla 3 .85 none f r1 +cel; H5 vla 3 .8 none f r1.6
    H1 trem 2 .7 none f r.8 b1.12; H3 trem 3 .74 none f r.8 b1.12; H4 trem 2 .7 roll f r2.2 b1.12; H6 bare 1 .6 none r2; H1 duo 1 .6 o.3 none r1.4; H4 plain 1 .58 o.3 harm b1.1"""), tonic='Am', lead=1)
piece('piedra', 0.92, HOUSE | {k: MAESE[k] for k in ('M6', 'M3')}, P("""T1 org 1 .55 r1.4 t40 b1.15; P1 thumb 2 .85 golpe r2.2; T1 cel 3 .85 x none r1.4 t52; T4 cel 3 .85 roll r2; T1 plain 1 .7 none r1.4; T4 plain 2 .7 harm r2.4 t40@4; S1 vla 3 .8 x none r1.6; P2 thumb 2 .85 cut r2.2; M3 org 1 .6 r1.8; S3 cel 3 .85 none f r1.4; T3 trem 3 .76 none f r.8 b1.1; U4 trem 3 .76 roll f r2.2 b1.1 t52
    T1 bare 2 .6 none r2 t40; T4 bare 1 .55 harm b1.1"""), wet=1.2, tail=5.4, lead=0)
piece('cuelebre', 0.92, CUEL | {k: QUIET[k] for k in ('Z6',)}, P("""C5 cb 2 .85 x none r2; C1 cel 2 .85 x none r1.6; C2 cel 2 .88 none f r1.2; C1 plain 1 .7 roll r2 u12; C3 cel 3 .9 none f r1.2 u12; C4 cel 3 .9 roll f r2.2 u12; C5 thumb 2 .85 golpe r2; C1 flu 2 .72 none f r1.2 u12; C3 flu 2 .75 none f r1.6; C2 arp 2 .76 none f r.8 u12; C1 arp 2 .74 roll r2 u12
    C4 cel 3 .85 x none f r1.6; C3 trem 3 .76 none f r1 b1.05 u12; C1 trem 2 .7 none r1.4 b1.05 u12; C2 cel 2 .8 x none f r2; C1 bare 1 .58 harm u12"""), tonic='Am', scale='A B C D E F# G', wet=1.25, tail=5.4, lead=-1)
piece('adios', 0.84, HILO | {k: HOUSE[k] for k in ('T1', 'T3', 'T4', 'U1', 'U2')} | {'A9': ('A4:1.5 C#5:0.5 B4:1 A4:1 E5:5', '0 A')}, P("""T1 plain 0 .64 none r1.6; H1 duo 1 .66 none r1; H2 duo 1 .68 roll r1.8; U1 arp 1 .74 none f r.6; U2 arp 2 .76 none f r.6; H4 arp 2 .76 roll f r1.8; T3 cel 2 .82 none f r1; H3 cel 2 .84 none f r1.2; H4 plain 1 .7 roll r1.8; H1 trem 2 .74 none f r.6 b1.12; U1 trem 2 .76 none f r.6 b1.1; H4 trem 2 .74 roll f r2 b1.1
    H1 vla 2 .74 none f r1 +cel; H2 plain 1 .66 o.3 none r1.2; T1 duo 1 .64 none r1.4; T4 plain 1 .6 roll r1.6; A9 plain 1 .6 none ~A r1; A9 bare 1 .5 none ~A b1.2 u-12"""), tonic='Am')
piece('final', 0.80, HOUSE | {k: MAESE[k] for k in ('M4', 'M5')} | {k: OFICIO[k] for k in ('O0', 'O4', 'O5')}, P("""P1 thumb 2 .85 golpe r1.6 t40; T1 plain 1 .74 none r1.2; T3 plain 1 .76 none r1; T4 plain 2 .78 cut r2; O0 bare 2 .7 none m1; U1 cel 2 .85 none m1 f; U2 cel 3 .9 none m1 f; M5 org 1 .7 r.6 m1; M4 org 1 .78 r1.6 m1; P2 thumb 2 .9 run r1.6; U3 arp 3 .86 none f r.5; U4 arp 3 .86 ras f r1.6
    O4 cel 3 .92 x none m2 f +vla; O5 cel 4 .95 x none m2 f +vla; T1 trem 4 .82 none f r.5 b1.1; U3 trem 4 .88 run f b1.1 r1.4; U4 ras 4 .95 cut f r2.4; T1 plain 2 .7 o.3 none r1.4 t52; T4 plain 1 .62 harm b1.12"""), wet=1.1, lead=1)
# ---------------------------------------------------------------- pursuit: compás
piece('afiladores', 0.27, TWELVE, P("""E3 ras 1 .8 none k3; E3 ras 1 .85 none k3; E2 plain 1 .85 none k3; E1 plain 2 .88 none k3; E4 thumb 2 .92 none k3; E4 thumb 2 .92 none k3 o.5; E3 ras 2 .9 none k3; E2 plain 2 .9 none k3 o.3; E2 vla 3 .88 none k3 f; E1 vla 3 .92 none k3 f; E3 ras 3 .95 none k3 f; E6 cel 3 .95 none k3 f; E5 cel 3 .95 none k3 f; E3 arp 2 .8 none k2 f; E3 arp 2 .84 none k2 f
    E5 plain 2 .88 none k3; E1 plain 2 .9 none k3 o.4; E4 thumb 2 .92 none k3; E3 ras 3 .95 none k3 f; E6 vla 4 .95 none k3 f +cel; E1 vla 4 .95 none k3 f +cel; E3 ras 3 .95 none k3 f; E2 plain 2 .9 none k3 o.5; E4 thumb 2 .92 none k3 o.6; E3 arp 2 .82 none k3 f; E5 plain 2 .9 none k3 o.4; E6 plain 2 .92 none k3; E1 plain 3 .95 none k3 o.5
    E3 ras 3 .98 none k3 f; E6 cel 4 .98 none k3 f +vla; E5 cel 4 .98 none k3 f +vla; E3 ras 3 .95 none k3 f; E4 thumb 2 .9 none k3; E2 plain 2 .9 none k3 o.4"""), lufs=-17.8, wet=0.7, dry=0.24, ring=False, lead=2)
piece('furia', 0.30, TWELVE | {'X1': ('E3:4 F3:2 E3:6', '0 Ef'), 'X2': ('E4:3 G4:3 F4:3 E4:3', '0 Em 6 F 9 E')}, P("""X1 cb 2 .95 x none k2; X1 cel 2 .95 x none k3; B4 ras 2 .9 none k3 ~E; E3 ras 3 .92 none k3; E4 thumb 3 .95 none k3; X2 tpt 3 .9 none k3; X2 tpt 3 .95 none k3 +cel; E3 ras 3 .95 none k3 f; E1 plain 2 .92 none k3; E2 plain 2 .92 none k3 o.4; E6 cel 4 .98 none k3 f +vla; E5 cel 4 .98 none k3 f +vla; X1 cb 2 .95 x none k2; X1 cel 3 .95 x none k3
    E4 thumb 3 .95 none k3 o.5; E3 ras 3 .96 none k3 f; X2 tpt 4 .98 none k3 +vla; E6 tpt 4 .98 none k3 f +cel; E3 ras 3 .98 none k3 f; E5 plain 2 .92 none k3; E1 plain 2 .92 none k3 o.5; E3 arp 2 .85 none k3 f; E4 thumb 3 .95 none k3; X2 cel 4 .98 none k3 +tpt; E6 vla 4 .98 none k3 f +cel; E3 ras 4 .98 none k3 f; X1 cb 2 .95 x none k3"""), lufs=-17.8, wet=0.9, ring=False, lead=0)
# ---------------------------------------------------------------- stingers: a few seconds, over whatever is playing
SH = dict(ring=False, tail=4.6, lead=None)
_st = {
    'st_reveal': (0.8, {'a': ('E4:1 F4:1 B4:4', '0 FE')}, 'a cel 3 .95 x none t40 t47@2 u12 r1', dict(lufs=-19)), 'st_key': (0.6, {'a': ('E5:0.5 B5:1 G#5:0.5 E5:3', '0 Eo')}, 'a bare 1 .8 harm t64@1 r1', dict(lufs=-21)),
    'st_shut': (0.8, {'a': ('A3:0.5 G#3:0.5 F3:1 E3:4', '0 Ef')}, 'a thumb 3 .98 cut m1 t40@2 r1.5', dict(lufs=-18.5)), 'st_seen': (0.5, {'a': ('F5:0.25 E5:0.25 F5:2', '0 FE')}, 'a ras 3 1.0 cut x r.5', dict(lufs=-18)),
    'st_loss': (0.95, {'a': ('C5:2 B4:1 A4:1 G#4:1 F4:1 E4:5', '0 F 2 Am 4 Ef')}, 'a cel 2 .9 x none f r2', dict(lufs=-20)), 'st_end': (0.85, {'a': ('A4:1 G#4:0.75 F4:0.75 E4:5', '0 Fa 1 Ef')}, 'a plain 3 .85 roll t52@2.5 r3', dict(lufs=-19)),
    'st_joke': (0.42, {'a': ('B4:0.5 C5:0.5 B4:0.5 A4:0.5 G#4:0.5 F4:0.5 E4:2', '0 Ef')}, 'a plain 0 .72 cut r.5', dict(lufs=-21)), 'st_knock': (0.6, {'a': ('B3:1 B3:1 B3:2', '0 Bg')}, 'a thumb 1 .9 golpe r1', dict(lufs=-20, tonic='Bg')),
}
for _k, (_b, _l, _p, _o) in _st.items(): piece(_k, _b, _l, P(_p), **SH, **_o)

PIECES = P_


# Tension: held strings that breathe in and out of silence, on E and B, which every piece can carry (they are the guitar's open strings).
def _layer(notes, secs, seed, lufs):
    import numpy as np
    def make(Take):
        k = Take(secs, seed)
        for name, m, v, t0, d in notes: k.note(name, t0, m, d, v)
        y = k.master(secs, 1.0, 4.6, 0.2, lufs)[: int(secs * SR)]; y = np.pad(y, ((0, int(secs * SR) - len(y)), (0, 0))); n = int(3.0 * SR); w = np.sin(np.linspace(0, np.pi / 2, n)) ** 2; y[:n] *= w[:, None]; y[-n:] *= w[::-1, None]; return y
    return make
def _pulse(Take):
    import numpy as np
    k = Take(24, 9); u = 0.375
    for i in range(64):
        a = i % 16; v = {0: 0.95, 3: 0.55, 6: 0.7, 8: 0.85, 11: 0.5, 14: 0.75}.get(a, 0)
        if v: k.hit('drum' if a in (0, 6, 8, 14) else 'caj', 0.02 + i * u, v)
        k.note('celsp', 0.02 + i * u, 40 if a not in (6, 14) else 41, 0.2, 0.8 if a % 8 == 0 else 0.5)
    y = k.master(24, 0.6, 3.0, 0.3, -25); n = 24 * SR; y = np.pad(y, ((0, max(0, n * 2 - len(y))), (0, 0))); return y[:n] + y[n:2 * n]  # its echo goes round into the next turn
LAYERS = {
    'pulse': _pulse,
    'tension1': _layer([('celt', 40, 0.55, 0, 13), ('celt', 47, 0.4, 3, 12), ('cb', 28, 0.5, 0, 25), ('celt', 41, 0.4, 13, 7), ('celt', 40, 0.5, 19, 9), ('celt', 47, 0.35, 17, 10)], 28, 5, -27),
    'tension2': _layer([('psb', 76, 0.3, 1, 11), ('vla', 59, 0.4, 0, 16), ('vla', 60, 0.3, 15, 6), ('vla', 59, 0.4, 20, 16), ('psb', 77, 0.22, 14, 6), ('psb', 76, 0.26, 22, 12), ('cel', 52, 0.4, 0, 36)], 37, 6, -28),
}
