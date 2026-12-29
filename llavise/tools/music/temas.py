"""Who is who in the music. Every character has a phrase, an instrument and a way of moving; the pieces of the story are made of these.

Lines of 12 beats start on the 12 of the compas and lean on 3, 6, 8 and 10; lines of 8 are por tangos; lines of 16 are for the march. After each line, its chords.
All are ours. Espe's, the thread, Maese's hymn and the paso of the Office grow out of the ones the game already had.
"""
# ---- Espe: a line that falls to the floor and gets up again. Guitar.   (por arriba, on E)
ESPE = [('r:1 A4:1 C5:1 B4:1.5 A4:.5 B4:.5 A4:.5 G#4:1.5* A4:.5 G#4:.5 F4:1.5 E4:2', '0 Am 3 G 6 Eb 8 F 10 E'), ('r:.5 E4:.5 G#4:.5 A4:.5 B4:1 C5:1.5* B4:.5 A4:1 D5:1.5 C5:.5 B4:.5 A4:.5 G#4:.5 F4:.5 E4:2', '0 E 3 F 6 Dm 8 F 10 E')]
# her open door: the same woman, looking up. Strings, oboe.
PUERTA = [('r:1 G4:1 C5:1 E5:2.5 D5:.5 C5:1.5 D5:.5 E5:2 C5:2', '0 G 3 C 6 F 8 C 10 C'), ('r:1 E5:1 F5:1 G5:2.5 F5:.5 E5:1.5 D5:.5 C5:1 D5:1 B4:2', '0 C 3 G 6 Am 8 Dm 10 G'),
          ('r:1 A4:1 B4:1 C5:1.5 D5:.5 E5:1 F5:1.5 E5:.5 D5:.5 C5:.5 D5:.5 C5:.5 B4:2', '0 Am 3 F 6 Dm 8 F 10 E'), ('r:1 C5:.5 B4:.5 C5:.5 A4:.5 B4:1.5 A4:.5 G4:1 A4:1.5 G4:.5 F4:1 G#4:.5 F4:.5 E4:2', '0 Am 3 G 6 F 8 F 9 E 10 E')]
# ---- Madeja, the thread: a fourth that opens. Solo violin and harp.
MADEJA = [('r:1 E4:1 A4:1 B4:1.5 C5:.5 B4:.5 A4:.5 E5:2 D5:1 C5:1 B4:2', '0 Am 3 Em 6 Am 8 G 10 Em'), ('r:1 D5:1 C5:1 B4:1.5 A4:.5 G4:1 A4:2 C5:1 D5:1 E5:2', '0 Dm 3 G 6 F 8 Am 10 C'),
          ('r:1 E5:1 F5:1 G5:1.5 E5:.5 C5:1 A5:2 G5:.5 F5:.5 E5:1 D5:2', '0 C 3 C 6 F 8 C 10 G'), ('r:1 C5:.5 D5:.5 E5:1 F5:1.5 E5:.5 D5:1 C5:1.5 B4:.5 A4:.5 G#4:.5 F4:1 E4:2', '0 Am 3 Dm 6 F 8 E 9 F 10 E')]
# ---- The grinders, don Amolao and el Chiflo: the whistle that runs up and down, and a tune that turns like the wheel. Recorder.   (por medio, on A)
CHIFLO = 'A5:.25 A#5:.25 C#6:.25 D6:.25 E6:.25 F6:.25 G6:.25 A6:1.25 G6:.17 F6:.17 E6:.16 D6:.17 C#6:.17 A#5:.16 A5:1'
RUEDA = [('A4:.5 A#4:.5 A4:.5 G4:.5 A4:1 A#4:.5 C5:.5 D5:1 C5:.5 A#4:.5 C5:.5 D5:.5 E5:.5 C5:.5 D5:.5 C5:.5 A#4:.5 G4:.5 A4:2', '0 A 3 Bb 6 C7 8 Bb 10 A'), ('E5:1 E5:.5 F5:.5 E5:.5 D5:.5 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 C5:.5 D5:.5 C5:.5 A#4:.5 A#4:.5 C5:.5 A#4:.5 G4:.5 A4:1 A4:1', '0 A 3 Bb 6 C7 8 Gm 10 A')]
# ---- Fray Lucero: courteous, and a tritone under the courtesy. Horn and low choir; harpsichord when he offers.
LUCERO = [('B4:3 A4:1 F4:3 E4:1 G4:2 F4:1 D4:1 E4:4', '0 Em 4 FE 8 Dm 12 E'), ('E4:2 F4:1 G4:1 B4:3 C5:1 D5:2 B4:1 F4:1 E4:4', '0 FE 4 Em 8 Bdim 12 E')]
# ---- The paso of the Office. Cornets, trombones, hoarse drums.
PASO = [('E4:3 F4:1 E4:4 G4:1 F4:1 E4:2 F4:4', '0 Esus 4 E 8 C 12 F'), ('A4:3 B4:1 C5:2 B4:1 A4:1 B4:8*', '0 AmE 8 E'), ('C5:2 B4:1 A4:1 B4:2 A4:1 G4:1 A4:2 G#4:1 F4:1 E4:4', '0 F 4 G 8 F 10 E 11 F 12 E'),
        ('E5:4 F5:1 E5:1 D5:2 E5:2 D5:1 C5:1 B4:4*', '0 C 4 Dm 8 Am 12 E'), ('F5:3 E5:1 D5:2 C5:2 D5:1 C5:1 B4:1 A4:1 G#4:4', '0 Dm 4 F 8 Dm 10 F 12 E')]
# ---- por tangos: the market of Below.   (por medio, on A)
ESPE_T = ('r:.5 D5:.5 F5:.75 E5:.25 D5:.5 E5:.5 D5:.5 C#5:.5 D5:.75 C5:.25 A#4:.5 C5:.5 A4:2', '0 Dm 3 A 4 Bb 6 A')
CANDAO = ('A2:.75 A2:.25 C#3:.5 D3:.5 E3:.75 F3:.25 E3:.5 r:.5 D3:.75 D3:.25 C#3:.5 A#2:.5 A2:1 r:1', '0 A 4 Bb 6 A')                          # bassoon, padlocks
PAQUI = [('F5:.75 E5:.25 D5:.5 C5:.5 D5:.5 D5:.5 r:.5 A4:.5 A#4:.5 C5:.5 D5:.25 C5:.25 A#4:.5 A4:1.5 r:.5', '0 Dm 4 Bb 6 A'), ('A5:.75 G5:.25 F5:.5 E5:.5 F5:.5 F5:.5 r:.5 C5:.5 D5:.5 E5:.5 F5:.25 E5:.25 D5:.5 C#5:1.5 r:.5', '0 F 4 Gm 6 A')]   # oboe, castanets
REMEDIOS = ('A4:1! A4:1! A4:1! r:.5 A#4:.25 A4:.25 G4:.5 A4:.5 A#4:.5 A4:.5 G4:.5 F4:.5 E4:1', '0 A 4 Gm 7 A')                                   # three knocks
LAGARTO = ('A3:1.5 A#3:.5 C#4:1 D4:.5 C#4:.5 E4:.75 F4:.25 E4:.5 D4:.5 C#4:.25 D4:.25 C#4:.25 A#3:.25 A3:1', '0 A 4 Bb 7 A')                    # psaltery, darbuka
# ---- La Giganta: bronze. Wide steps, bells and horn.
GIGANTA = [('E4:3 B4:3 E5:4 D5:1 C5:1', '0 Em 6 C'), ('B4:3 A4:3 B4:6', '0 G 3 F 6 E'), ('G4:3 C5:3 G5:4 F5:1 E5:1', '0 C 6 C'), ('D5:3 C5:2 A4:1 B4:6', '0 G 3 F 6 E')]
# ---- Maese Perez, his hymn. Organ.
MAESE = [('A4:2 C5:1 B4:1 A4:1 G4:1 A4:2 F4:2 G4:1 A4:1 E4:4', '0 Am 4 F 8 Dm 12 Em'), ('C5:2 D5:1 C5:1 B4:2 G4:2 A4:2 B4:1 C5:1 B4:4', '0 C 4 G 8 Am 12 Em'), ('D5:2 C5:1 B4:1 C5:2 A4:2 B4:1 A4:1 G#4:1 A4:1 B4:4', '0 Dm 4 Am 8 E'), ('E5:2 D5:1 C5:1 D5:1 C5:1 B4:2 C5:1 B4:1 A4:1 G#4:1 A4:4', '0 Am 4 G 8 Am 11 E 12 Am')]
# ---- falsetas, twelve beats each
FALSETA = [('E4:.5 G#4:.25 A4:.25 B4:.5 C5:.25 B4:.25 A4:.25 B4:.25 C5:.25 D5:.25 C5:.5 A4:.25 C5:.25 F5:.5 E5:.25 D5:.25 C5:.25 D5:.25 E5:.25 C5:.25 D5:.5 B4:.25 D5:.25 G5:.25 F5:.25 E5:.25 D5:.25 C5:.25 B4:.25 A4:.25 C5:.25 B4:.25 A4:.25 G#4:.25 F4:.25 E4:2', '0 E 3 F 6 G 8 F 10 E'),
           ('E5:.25 F5:.25 E5:.25 D5:.25 C5:.25 B4:.25 C5:.25 B4:.25 A4:.25 G4:.25 A4:.25 B4:.25 C5:1 r:.5 C5:.25 D5:.25 E5:.25 F5:.25 G5:.25 A5:.25 G5:.5 F5:.25 E5:.25 F5:.25 E5:.25 D5:.25 C5:.25 D5:.25 C5:.25 B4:.25 A4:.25 G#4:.5 F4:.5 E4:.25 F4:.25 G#4:.25 B4:.25 E5:1', '0 Am 3 F 6 G 8 Dm 9 E 10 E')]
PULGAR = ('E3:1 F3:.5 E3:.5 G#3:1 A3:1 G#3:.5 F3:.5 E3:1 F3:.5 G3:.5 A3:.5 B3:.5 C4:.5 B3:.5 A3:.5 G#3:.5 F3:.5 G#3:.5 E3:1', '0 Eb 3 F 6 FE 8 F 10 E')
# ---- the rest of the city
FRAGUA = [('A3:2 G#3:2 F3:3 G#3:1.5 F3:.5 F3:1 E3:2', '0 Am 2 E 4 F 7 E 9 F 10 E'), ('B3:2 C4:2 D4:3 C4:1.5 B3:.5 A3:1 B3:2', '0 G 2 C 4 Dm 7 F 10 E'), ('E4:2 F4:2 G4:3 F4:1.5 E4:.5 D4:1 E4:2', '0 C 2 F 4 G 7 Dm 10 Am'), ('C4:2 B3:2 A3:3 G#3:1.5 A3:.5 F3:1 E3:2', '0 Am 2 G 4 F 7 E 9 F 10 E')]   # seguiriya and martinete, which lean on 0 2 4 7 10: the forge, the street of Death, the Office's cellar
CUELEBRE = [('A3:3 B3:1 C4:2 E4:2 D4:2 C4:1 B3:1 A3:4', '0 Am 8 G 12 Am'), ('E4:3 D4:1 C4:2 D4:2 B3:2 C4:1 B3:1 G3:4', '0 C 4 G 12 Em'), ('G4:3 A4:1 E4:2 D4:2 E4:2 C4:1 B3:1 A3:4', '0 Em 4 Am 8 C 12 Am'), ('F3:2 A3:2 C4:2 B3:1 A3:1 G#3:2 B3:2 E3:4', '0 F 6 Dm 8 E 12 E')]   # the old serpent from the north. Cellos, flute
MONEDA = [('r:.5 E5:.5 E5:.5 D5:.5 E5:.5 G5:.5 E5:1 D5:.5 C5:.5 D5:.5 E5:.5 C5:1 r:1', '0 C 4 G 6 C'), ('r:.5 D5:.5 D5:.5 C5:.5 D5:.5 F5:.5 D5:1 C5:.5 B4:.5 A4:.5 G#4:.5 A4:1 r:1', '0 Dm 4 F 5 E 6 Am')]   # el Nino de las Monedas, and Triana: the one that whistles. Recorder, flute
AGUA = [('E4:1 G4:.5 A4:.5 A#4:2 A4:.5 G4:.5 A4:1 G4:.5 F4:.5 E4:1', '0 C7 2 Gm 4 F 6 A'), ('A4:1.5 A#4:.5 C5:1 A#4:.5 A4:.5 D5:2 C5:.5 A#4:.5 A4:1', '0 F 2 Gm 4 Bb 7 A'), ('F5:1.5 E5:.5 D5:1 C5:.5 A#4:.5 C5:1 A#4:.5 G4:.5 A4:2', '0 Bb 2 Gm 4 C7 6 A')]   # the Baths, la Vieja del Candil. Clarinet, psaltery
NORTE = [('A4:1 E4:.5 A4:.5 B4:1 C5:1 B4:.5 A4:.5 G4:1 E4:2', '0 Am 2 G 4 Em 6 Am'), ('F4:1 A4:.5 C5:.5 B4:1 A4:.5 G4:.5 A4:1 G4:.5 F4:.5 E4:2', '0 F 2 G 4 F 6 E'), ('D5:1 C5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:.5 A4:.5 B4:2', '0 Dm 2 C 4 F 6 E'), ('C5:.5 B4:.5 A4:1 B4:.5 A4:.5 G4:1 F4:1 G#4:.5 F4:.5 E4:2', '0 Am 2 G 4 F 6 E')]   # nobody hears her: farruca. Guitar alone among people
GOLPES = [('B4:1! B4:1! B4:1! C5:.5 B4:.5 A4:1 G4:1 F#4:2', '0 Bg 4 Am 5 C 6 Bg'), ('E5:1 D5:.5 C5:.5 B4:1 A4:.5 B4:.5 C5:1 B4:.5 A4:.5 B4:2', '0 Em 2 G 4 C 6 Bg'), ('G4:1 A4:.5 B4:.5 C5:1 B4:.5 A4:.5 G4:1 F#4:1 B3:2', '0 C 2 Am 4 C 5 Bg 6 Bg'), ('G5:1.5 F#5:.5 E5:1 D5:.5 E5:.5 F#5:.5 E5:.5 D5:.5 C5:.5 B4:2', '0 Em 2 G 4 D 5 C 6 Bg')]   # the beggars' gates, por granaina: three knocks and an answer
ALAMEDA = [('E4:1 A4:1 B4:1 C5:2 B4:1 A4:1 B4:1 C5:1 B4:3', '0 Am 6 F 9 E'), ('C5:1 D5:1 E5:1 F5:2 E5:1 D5:1 C5:1 D5:1 E5:3', '0 C 3 Dm 6 G 9 C'), ('E5:1.5 F5:.5 E5:1 D5:2 C5:1 B4:1.5 C5:.5 B4:1 A4:3', '0 Am 3 G 6 E 9 Am'), ('C5:1 B4:1 A4:1 G4:2 F4:1 A4:1 G#4:1 F4:1 E4:3', '0 Am 3 G 5 F 7 E 8 F 9 E')]   # the Alameda: sevillanas of a yard, danced at night
COLUMNAS = [('E4:3 G4:3 A4:4 G4:1 F4:1', '0 C 6 Am 9 F'), ('E4:3 F4:3 E4:6', '0 C 3 F 6 E')]   # Hercules and Caesar on their columns. Horns
CARIDAD = [('A4:3 C5:3 B4:2 A4:2 E4:2', '0 Am 3 F 6 G 8 Am 10 Em'), ('E5:3 D5:3 C5:2 B4:2 A4:2', '0 C 3 G 6 F 8 G 10 Am'), ('F5:3 E5:3 D5:2 C5:2 B4:2', '0 Dm 3 Am 6 Dm 8 Am 10 E'), ('C5:3 B4:3 A4:2 F4:2 E4:2', '0 Am 3 G 6 F 8 Bdim 10 E')]   # petenera, that nobody sings aloud because it calls death: the Brothers who bury the poor
FUERA = [('E4:1 A4:1 B4:.5 C5:.5 B4:1.5 A4:.5 G4:.5 A4:.5 E4:2', '0 Am 3 Em 6 Am'), ('r:.5 A4:.5 C5:.5 D5:.5 E5:1.5 F5:.5 E5:.5 D5:.5 C5:.5 D5:.5 B4:2', '0 Am 2 C 4 Dm 6 G'), ('G5:1.5 F5:.5 E5:1 D5:.5 C5:.5 D5:1 C5:.5 B4:.5 A4:2', '0 C 4 G 6 F'), ('A4:1 B4:.5 C5:.5 B4:1 A4:.5 G#4:.5 F4:1 G#4:.5 F4:.5 E4:2', '0 F 2 E 4 F 6 E')]   # outside the walls: those who were put out of the city and stayed at the foot of the gates with a lamp. Zambra. Psaltery, oboe
JACARA = [('D5:1 D5:.5 E5:.5 F5:1 E5:1.5 D5:.5 C#5:1 D5:2 A4:2 A#4:.5 A4:.5 A4:1', '0 Dm 3 A 6 Dm 10 A'), ('F5:1 F5:.5 G5:.5 A5:1 G5:1.5 F5:.5 E5:1 F5:1 E5:.5 D5:.5 E5:1 C#5:1 D5:.5 C#5:.5 A4:1', '0 F 3 C7 6 Dm 8 A'), ('A#4:1 C5:.5 A#4:.5 D5:1 C5:1.5 A#4:.5 A4:1 A#4:1 A4:.5 G4:.5 A4:1 F4:1 G4:.5 F4:.5 E4:1', '0 Bb 3 F 6 Gm 8 F 10 A'), ('D5:.5 C5:.5 A#4:.5 A4:.5 G4:1 A4:1 A#4:.5 A4:.5 G4:.5 F4:.5 E4:1 F4:1 G4:1 E4:1 A4:2', '0 Gm 3 F 6 A 7 Dm 8 C7 10 A')]   # Monipodio and his school: a jacara, which is what the rogues of the Golden Age had sung about them. Harpsichord, bassoon, castanets
CADENCIA = '0 Am 3 G 6 F 10 E'


def comprueba():
    """Every line adds up, and its long notes belong to their chords (or are the half step above, which is the style)."""
    import banda as B
    bad = []
    for k, v in list(globals().items()):
        if not k.isupper() or isinstance(v, str): continue
        for i, x in enumerate(v if isinstance(v, list) else [v]):
            T, n = B.tune(x[0]); c = B.Banda.at_chord(x[1])
            if n not in (8, 12, 16): bad.append(f'{k}[{i}] is {n} beats long')
            for q, m, d, _ in T:
                p = B.pcs(c(q))
                if d >= 1 and m % 12 not in p: bad.append(f'  rub {k}[{i}] beat {q:g}: {m % 12} over {c(q)} {p}')
    print('\n'.join(bad) or 'all lines add up')


if __name__ == '__main__': comprueba()
