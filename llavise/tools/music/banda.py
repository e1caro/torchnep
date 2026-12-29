"""The band of Llavisé: pieces in compas, with a guitar that never stops strumming, palmas, cajon, castanets, strings, brass, organ and choir.

make_music.py plays free phrases over a bed that hardly moves; this plays in time, in layers. Everything is a recorded instrument (README.md), the notes are
in temas.py (who is who) and piezas.py (the pieces).   python banda.py <piece ...> --out DIR
Times are in beats of the piece. A chord is a shape on the fingerboard, so what is strummed is what a hand can hold.
"""
import glob, os, re, sys, zlib
from functools import lru_cache
import numpy as np, soundfile as sf
from scipy.signal import lfilter, resample, butter, sosfilt, oaconvolve
from scipy.ndimage import minimum_filter1d, uniform_filter1d
sys.path.insert(0, os.environ.get('LLAVISE_MUSIC', os.path.dirname(os.path.abspath(__file__))))
import make_music as mm

ROOT = os.environ.get('LLAVISE_SAMPLES', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'muestras')); mm.ROOT = ROOT
SR = 44100; V, S = 'sgossner/vcsl/', 'sgossner/vsco-2-ce/'
AER, IDI, MEM = V + 'Aerophones/Edge-blown Aerophones/', V + 'Idiophones/Struck Idiophones/', V + 'Membranophones/Struck Membranophones/'
MUN = 'mundo/WorldPercussion SFZ+FLAC-20200905/samples/'
# files, octave correction of the names, pan, release in seconds, held?, brightness, bus
INST = dict(
    gtr=('freepats/spanish-classical-guitar/samples/*.flac', 0, 0, 0.12, False, 7500, 'gtr'),
    vln=(S + 'Strings/Violin Section/susVib/*.wav', 12, -0.42, 0.45, True, 4200, 'orq'), vlt=(S + 'Strings/Violin Section/Trem/*.wav', 12, -0.42, 0.4, True, 4200, 'orq'),
    vls=(S + 'Strings/Violin Section/Spic/*.wav', 12, -0.4, 0.18, False, 5000, 'orq'), vlp=(S + 'Strings/Violin Section/Pizz/*.wav', 12, -0.4, 0.3, False, 5000, 'orq'),
    vsolo=(S + 'Strings/Solo Violin/Arco Vib/*.wav', 0, -0.15, 0.35, True, 3600, 'solo'),
    vla=(S + 'Strings/Viola Section/susvib/*.wav', 12, 0.18, 0.5, True, 3000, 'orq'), vlas=(S + 'Strings/Viola Section/spic/*.wav', 12, 0.2, 0.18, False, 4200, 'orq'),
    cel=(S + 'Strings/Cello Section/susvib/*.wav', 12, 0.36, 0.7, True, 2400, 'orq'), cels=(S + 'Strings/Cello Section/spic/*.wav', 12, 0.36, 0.2, False, 3400, 'orq'),
    celt=(S + 'Strings/Cello Section/trem/*.wav', 12, 0.36, 0.5, True, 2400, 'orq'), celp=(S + 'Strings/Cello Section/pizzT/*.wav', 12, 0.36, 0.4, False, 3000, 'orq'),
    cb=(S + 'Strings/Solo Contrabass/SusVib/*.wav', 12, 0.5, 0.7, True, 1300, 'orq'), cbp=(S + 'Strings/Solo Contrabass/Pizz/*.wav', 12, 0.12, 0.35, False, 2200, 'bajo'), cbs=(S + 'Strings/Solo Contrabass/Spic/*.wav', 12, 0.45, 0.2, False, 2200, 'orq'),
    tpt=(S + 'Brass/Trumpet/susvib/*.wav', 12, 0.1, 0.2, True, 6000, 'metal'), tpts=(S + 'Brass/Trumpet/stac/*.wav', 12, 0.1, 0.12, False, 6500, 'metal'),
    trn=(S + 'Brass/Tenor Trombone/sus/*.wav', 12, 0.4, 0.25, True, 3800, 'metal'), trns=(S + 'Brass/Tenor Trombone/stac/*.wav', 12, 0.4, 0.14, False, 4200, 'metal'),
    hrn=(S + 'Brass/F Horn/sus/*.wav', 12, -0.45, 0.35, True, 3000, 'metal'), tub=(S + 'Brass/Tuba/sus/*.wav', 12, 0.3, 0.3, True, 1600, 'metal'), tubs=(S + 'Brass/Tuba/stac/*.wav', 12, 0.3, 0.16, False, 2000, 'metal'),
    flu=(S + 'Woodwinds/Flute/susvib/*.wav', 12, 0.2, 0.2, True, 5000, 'solo'), obo=(S + 'Woodwinds/Oboe/Vib/*.wav', 12, 0.12, 0.2, True, 5200, 'solo'), obs=(S + 'Woodwinds/Oboe/Stacc/*.wav', 12, 0.12, 0.12, False, 5200, 'solo'),
    fag=(S + 'Woodwinds/Bassoon/vib/*.wav', 12, 0.25, 0.2, True, 3600, 'solo'), fags=(S + 'Woodwinds/Bassoon/stac/*.wav', 12, 0.25, 0.14, False, 3800, 'solo'), cla=(S + 'Woodwinds/Clarinet/susLong/*.wav', 12, -0.2, 0.25, True, 4200, 'solo'),
    rec=(AER + 'Baroque Tenor Recorder/SusVib/*.wav', 12, 0.25, 0.14, True, 5200, 'solo'), chi=(AER + 'Baroque Soprano Recorder/Sus*/*.wav', 12, -0.3, 0.1, True, 7000, 'solo'),
    org=(AER + "Renaissance Organ/8'/*.wav", 12, 0, 0.14, True, 5200, 'org'), org4=(AER + "Renaissance Organ/4'/*.wav", 12, 0.05, 0.14, True, 5200, 'org'), orgf=(AER + 'Pipe Organ/Quiet/*.wav', 12, 0, 0.6, True, 2600, 'org'), ped=(AER + 'Pipe Organ/Quiet Pedal/*.wav', 12, 0, 0.6, True, 900, 'org'),
    psp=(V + 'Chordophones/Zithers/Psaltery, Bowed and Plucked/Pluck/*.wav', 12, 0.4, 0.6, False, 5000, 'solo'), arp=(V + 'Chordophones/Composite Chordophones/Folk Harp/*.wav', 12, -0.35, 0.8, False, 5500, 'solo'), clv=(V + 'Chordophones/Zithers/Harpsichord, Flemish/Sus*/**/*.wav', 12, -0.3, 0.2, False, 5000, 'solo'),
    bell=(IDI + 'Tubular Bells 1/*_p*.wav', 12, -0.2, 3, False, 3400, 'camp'),
    aah=('coro/aah/*.wav', 0, 0, 0.5, True, 5000, 'coro'), ooh=('coro/ooh/*.wav', 0, 0, 0.6, True, 3600, 'coro'),
)
ATT = dict(org=.02, org4=.02, orgf=.05, ped=.05, tpt=.025, trn=.03, hrn=.05, tub=.03, rec=.03, chi=.012, obo=.04, fag=.04, cla=.04, flu=.04, vsolo=.07, aah=.16, ooh=.22)
HITS = dict(  # files, pan, low-pass, bus
    caja=(MEM + 'Snare Drum, Rope Tension/**/RopeSnare_hi_sn_Main_vl[23]*.wav', 0.15, 4200, 'tamb'), ronco=(S + 'VSCO 1 Percussion/drums/snare/OldSnare/snare_mf*.wav', 0.15, 3000, 'tamb'), bombo=(S + 'VSCO 1 Percussion/drums/bass/bdrum_m*_*.wav', 0, 900, 'tamb'), marco=(MEM + 'Frame Drum/HDrumL_Hit_v2_*.wav', -0.1, 1600, 'perc'),
    dar=(MEM + 'Darbuka/*.wav', -0.35, 6000, 'perc'), pan=(MUN + 'Tambourine/0?_01.flac', -0.45, 9000, 'perc'), palma=(MUN + 'HandClap/01_*.flac', -0.3, 5200, 'palm'), sorda=(MUN + 'HandClap/02_*.flac', 0.35, 1800, 'palm'), cas=(MUN + 'Castanets/*.flac', 0.5, 9000, 'perc'),
    yun=(IDI + 'Anvil/*.wav', 0.42, 7000, 'perc'), plato=(IDI + 'Clash Cymbals 1/cymbal_crash1_[mf]*[0-9].wav', -0.1, 7000, 'tamb'), crot=(IDI + 'Finger Cymbals/*.wav', 0.3, 9000, 'perc'), susp=(IDI + 'Suspended Cymbal 1/susCymb1_hit_[mf]*.wav', -0.2, 7000, 'tamb'),
    caj=('*caj', 0.06, 1400, 'perc'), cas_=('*slap', 0.1, 6500, 'perc'), golpe=('*caj', -0.12, 2600, 'gtr'),
)
SHAPE = {k: [None if c == 'x' else int(c, 16) for c in v] for k, v in dict(  # frets, thick string first
    Am='x02210', Am9='x02010', AmE='002210', E='022100', Eb='022101', E7='020100', E9='020131', Em='022000', F='133200', Fm='133211', G='320003', G6='320000', C='x32010', C7='x32310', Dm='x00231', Dm9='x00230', D='x00232', D7='x00212',
    A='x02220', A7='x02020', Ab='x02320', Bb='x13330', Bbm='x13331', Gm='310033', Gm6='3x0330', B7='x21202', Bm='224432', Fs='244300', FsG='245400', Bg='x24440', Bdim='x2343x', FE='033200', Cs='x46660', GB='x20003', CE='032010', DF='200232', AmG='302210', Esus='022200', A5='x022xx', E5='022xxx').items()}
OPEN = [40, 45, 50, 55, 59, 64]
CHPC = dict(Am='A C E', Am9='A C E G', AmE='A C E', E='E G# B', Eb='E G# B F', E7='E G# B D', E9='E G# B D', Em='E G B', F='F A C E', Fm='F A C', G='G B D', G6='G B D E', C='C E G', C7='C E G A#', Dm='D F A', Dm9='D F A E', D='D F# A', D7='D F# A C', A='A C# E', A7='A C# E G', Ab='A D E', Bb='A# D F E', Bbm='A# D F',
            Gm='G A# D', Gm6='G A# D E', B7='B D# F# A', Bm='B D F#', Fs='F# A# C# E', FsG='F# G C#', Bg='B D# F# E', Bdim='B D F', FE='F A C E', Cs='C# F G#', GB='G B D', CE='C E G', DF='D F# A', AmG='A C E G', Esus='E A B', A5='A E', E5='E B')
pcs = lambda c: [mm.NOTE[x[0]] + (len(x) > 1) for x in CHPC[c].split()]
root = lambda c: pcs(c)[0]


def midi(s): return mm.NOTE[s[0]] + (s[1] == '#') + 12 * (int(s[-1]) + 1)


def tune(txt):
    """'A4:1.5 C5:.5 r:1' -> [(beat, note, length, mark)], length. A * turns round the note above, a ~ slides in from below, a ! is hit hard."""
    q, out = 0.0, []
    for tk in txt.replace('|', ' ').split():
        mk = next((x for x in tk if x in '*~!'), ''); a, d = re.sub('[*~!]', '', tk).split(':'); d = float(d)
        if a == '_': out[-1] = (*out[-1][:2], out[-1][2] + d, out[-1][3])
        elif a != 'r': out.append((q, midi(a), d, mk))
        q += d
    return out, q


def chords(txt):
    c = txt.split(); return [(float(c[i]), c[i + 1]) for i in range(0, len(c), 2)]


# ------------------------------------------------------------------------------------------------------ the samples
@lru_cache(None)
def cajon():
    """The flamenco cajon's strokes, told apart by where their weight is: low ones and slaps."""
    L = []
    for f in sorted(glob.glob(os.path.join(glob.escape(ROOT), MUN + 'CajonFlamenco/*.flac'))):
        y, sr = mm.load(f); X = np.abs(np.fft.rfft(y[:int(.2 * sr)])) ** 2; fr = np.fft.rfftfreq(int(min(len(y), int(.2 * sr))), 1 / sr); L.append((float((X * fr).sum() / X.sum()), f))
    L.sort(); n = len(L) // 3; return [f for _, f in L[:n]], [f for _, f in L[-n:]]


@lru_cache(None)
def bank(name):
    pat, octv = INST[name][:2]; out = {}
    for f in sorted(glob.glob(os.path.join(glob.escape(ROOT), pat), recursive=True)):
        b = os.path.splitext(os.path.basename(f))[0]; q = re.search(r'(?:^|[_ -])([A-G]#?)(\d)(?=_|\.|-|$)', b)
        if not q: continue
        l = re.search(r'_v(\d)', b); y = re.search(r'_(p|f)$', b); out.setdefault(midi(q[1] + q[2]) + octv, {}).setdefault(int(l[1]) if l else dict(p=1, f=2)[y[1]] if y else 1, []).append(f)
    if not out: raise SystemExit(f'no samples for {name}: {pat}')
    return out


@lru_cache(400)
def sample(name, path, key):
    y, sr = mm.load(path); y = y / (np.sqrt(np.mean(y[: int(0.5 * sr)] ** 2)) + 1e-9) * 0.1; return y.astype(np.float32), sr, 0.0 if name in ('bell',) else mm.tune_of(y.astype(np.float64), sr, key)


@lru_cache(1400)
def pitched(name, m, alt, vel, secs, det):
    """The note m, from the nearest recordings in turn (alt), as long as it is wanted. det in cents."""
    b = bank(name); near = sorted(b, key=lambda k: (abs(k - m), k)); near = [k for k in near[:3] if abs(k - m) <= (3 if not INST[name][4] else 1) or k == near[0]]; k = near[alt % len(near)] if not INST[name][4] else near[0]
    L = sorted(b[k]); lay = b[k][L[min(len(L) - 1, int(vel * len(L)))]]; y, sr, off = sample(name, lay[(alt // len(near)) % len(lay)], k); r = 2 ** ((m + det / 100 - k - off) / 12) * sr / SR; need = int(secs * SR * r) + 64
    if len(y) < need and INST[name][4]:
        a, e = int(len(y) * .35), int(len(y) * .8); x = int(.25 * sr); mid = y[a:e]; w = np.linspace(0, 1, x, dtype=np.float32); out = y[:e].copy()
        while len(out) < need: out[-x:] = out[-x:] * np.sqrt(1 - w) + mid[:x] * np.sqrt(w); out = np.concatenate([out, mid[x:]])
        y = out
    y = y[:need]; n = max(8, int(len(y) / r)); p = np.arange(n) * r; i = np.minimum(p.astype(np.int64), len(y) - 2); f = (p - i).astype(np.float32); a, c = y[i], y[i + 1]; pv, nx = y[np.maximum(i - 1, 0)], y[np.minimum(i + 2, len(y) - 1)]
    return (a + .5 * f * (c - pv + f * (2 * pv - 5 * a + 4 * c - nx + f * (3 * (a - c) + nx - pv)))).astype(np.float32)   # Catmull-Rom


pole = mm.one_pole


# --------------------------------------------------------------------------------------------------------- the band
OTRA = dict(obo='cla', cla='obo', flu='obo', rec='flu')   # who sings instead, the second time round


class Banda:
    vueltas = 1; ahora = None; vuelta = 0; desde = 0   # in the game a piece goes round twice, and the second time it is played by others and by more of them
    def __new__(c, *a, **k): return c.ahora or object.__new__(c)
    def __init__(s, name, bpm, seed=0):
        if s.ahora: s.vuelta += 1; s.desde += float(np.ceil(s.end)); s.end = 0; s.tr = 0; s.tm.append((s.desde, bpm)); return
        s.name, s.bpm = name, bpm; s.rng = np.random.default_rng(zlib.crc32(name.encode()) + seed); s.tm = [(0.0, bpm)]; s.bus = {}; s.last = {}; s.n = 0; s.end = 0; s.log = []; s.str_ = {}; s.vo = {}; s.marks = []; s.tr = 0; s.tono = 4
    # ---- time
    def tempo(s, b, bpm): s.tm.append((float(b) + s.desde, bpm)); s.tm.sort()
    def respira(s, b): s.marks.append(round(s.at(b), 1))
    def at(s, b):
        """Seconds of a beat. The tempo goes in straight lines between the marks, and breathes a little: nobody is a clock."""
        if not hasattr(s, '_T') or s._k != len(s.tm):
            s._k = len(s.tm); g = np.arange(0, 2400, .25); v = np.interp(g, [x for x, _ in s.tm], [y for _, y in s.tm]) * (1 + .006 * np.sin(g * .13 + 1) + .004 * np.sin(g * .041)); s._g = g; s._T = .4 + np.concatenate([[0], np.cumsum(15 / v[:-1])])
        return float(np.interp(b + s.desde, s._g, s._T))
    # ---- the desk
    def put(s, bus, y, t, pan, g):
        if bus not in s.bus: s.bus[bus] = np.zeros((int(s.secs * s.vueltas * SR), 2), np.float32)
        b = s.bus[bus]; i = max(0, int(t * SR)); y = y[: len(b) - i]
        if len(y) < 2: return
        a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; b[i:i + len(y), 0] += y * np.float32(g * np.cos(a) * 1.414); b[i:i + len(y), 1] += y * np.float32(g * np.sin(a) * 1.414); s.n += 1
    def nota(s, name, b, m, d, v, how='', pan=None, det=0.0, tight=False, bus=None):
        """One note of any instrument but the guitar."""
        m += s.tr; _, _, p0, rel, held, bright, bs = INST[name]; alt = s.last.get((name, m), -1) + 1; s.last[name, m] = alt; t0, t1 = s.at(b), s.at(b + d); dur = max(.07, t1 - t0); tail = rel * 2.6; v = float(np.clip(v * s.rng.uniform(.93, 1.05), .04, 1.15))
        y = pitched(name, int(m), alt % 6, min(.99, round(v, 1)), round(min(dur + tail, 30) * 2 + .5) / 2, float(det)); n = min(len(y), int((dur + tail) * SR)); y = y[:n].copy(); k = min(n, int(dur * SR)); env = np.ones(n, np.float32); env[k:] = np.exp(-np.arange(n - k) / (rel * SR / 2.2)); a = ATT.get(name, .09 if held else 0)
        if held:
            up = min(n, int(min(a, dur * .4) * SR)); env[:up] *= np.sin(np.linspace(0, np.pi / 2, up)) ** 2
            if name not in ('org', 'org4', 'orgf', 'ped'): q = np.arange(n) / max(1, k); env *= .80 + .20 * np.sin(np.pi * np.clip(q * (1 if how != 'cresc' else .5), 0, 1)); env *= np.linspace(.45, 1.25, n) if how == 'cresc' else np.linspace(1, .25, n) if how == 'dim' else 1
        w = min(n, 400); env[-w:] *= np.linspace(1, 0, w); y = pole(y * env, (600 + bright * v ** 1.2) * (.5 if name == 'aah' and m < 57 else 1)).astype(np.float32); s.put(bus or bs, y, t0 + s.rng.normal(0, .005 if tight else .009) - (a * .55 if held else 0), p0 if pan is None else pan, v ** 1.25)
    def golpe(s, name, b, v, pan=None):
        pat, p0, fc, bs = HITS[name]; fs = cajon()[0 if pat == '*caj' else 1] if pat[0] == '*' else sorted(glob.glob(os.path.join(glob.escape(ROOT), pat), recursive=True)); assert fs, name; k = s.rng.integers(len(fs)); y = hit(fs[k]); v = float(v * s.rng.uniform(.88, 1.08)); s.put(bs, pole(y, fc * (.45 + .6 * v)).astype(np.float32), s.at(b) + s.rng.normal(0, .004), p0 if pan is None else pan, .5 * v ** 1.2)
    # ---- the guitars: six strings each; a string that is used again stops what it was doing
    def cuerda(s, who, k, t, m, v, ring=5.0, how='', pan=0.0):
        s.str_.setdefault(who, [[] for _ in range(6)])[k].append([t, m + s.tr if m else 0, v, ring, how, pan])
    def toca(s, who, b, name, st, v, pan, cej=0, len_=1.0):
        """One stroke on a chord. D down, d light down, u up, R rasgueado that lands on the beat, T three even strokes (abanico), x the hand falls on the strings, - stop, g knock,
        6..1 one string (6 the lowest of the chord), P thumb with force on the lowest two."""
        F = SHAPE[name]; w = [(k, OPEN[k] + f + cej) for k, f in enumerate(F) if f is not None]; t = s.at(b); r = s.rng
        def down(t, v, sp, w=w, how=''):
            for i, (k, m) in enumerate(w): s.cuerda(who, k, t + i * sp * r.uniform(.8, 1.2), m, v * (.80 + .05 * i) * r.uniform(.86, 1.08), how=how, pan=pan)
            s.roce(who, t, v, pan, len(w) * sp)
        def up(t, v, sp, n=4):
            for i, (k, m) in enumerate(w[::-1][:n]): s.cuerda(who, k, t + i * sp * r.uniform(.8, 1.2), m, v * (.98 - .1 * i) * r.uniform(.86, 1.08), how='up', pan=pan)
            s.roce(who, t, v * .8, pan, n * sp)
        if st == 'D': down(t - .012, v, .0065)
        elif st == 'd': down(t - .004, v * .58, .0055, w[1:] if len(w) > 4 else w)
        elif st == 'u': up(t, v * .55, .005)
        elif st == 'R':
            dt = .047
            for i in range(4): (down if i % 2 == 0 or i < 3 else up)(t - dt * (4 - i), v * (.38 + .1 * i), .0035, *([w[2:]] if i < 3 else []))
            down(t, v * 1.05, .0065)
        elif st == 'T':
            dt = (s.at(b + len_) - t) / 3; down(t, v * .95, .006); down(t + dt, v * .55, .004, w[2:]); up(t + 2 * dt, v * .62, .004, 5)
        elif st == 'x':
            for i, (k, m) in enumerate(w): s.cuerda(who, k, t + .003 * i, m, v * .5, ring=.035, pan=pan)
            s.golpe('golpe', b, v * .55, pan)
        elif st == '-':
            for k in range(6): s.cuerda(who, k, t, 0, 0)
        elif st == 'g': s.golpe('golpe', b, v * .9, pan)
        elif st == 'P': [s.cuerda(who, k, t + .012 * i, m, v * (1 - .12 * i), how='thumb', pan=pan) for i, (k, m) in enumerate(w[:2])]
        elif st in '123456':
            i = 6 - int(st); i = min(i, len(w) - 1); k, m = w[i]; s.cuerda(who, k, t + r.normal(0, .004), m, v * (.95 if i == 0 else .72), how='thumb' if i < 2 else '', pan=pan)
    def roce(s, who, t, v, pan, w):
        """The nails on the strings: what tells a strummed guitar from six plucked notes."""
        n = int((.018 + w) * SR); y = s.rng.standard_normal(n + 200).astype(np.float32); y = sosfilt(ROCE, y)[200:]; y *= np.hanning(n) ** .7; s.put(who, y.astype(np.float32), t, pan, .016 * v)
    def acomp(s, who, b0, nb, ch, pat, v=.7, pan=0.0, cej=0, sub=2, shape=None):
        """The guitar that never stops: a pattern of strokes, over and over, on whatever chord is due."""
        pat = pat.replace(' ', ''); n = int(round(nb * sub)); c_at = s.at_chord(ch)
        for i in range(n):
            p = pat[i % len(pat)]; b = b0 + i / sub
            if p == '.': continue
            c = c_at((i / sub) + 1e-6); s.toca(who, b, c, p, v * (1 + .10 * np.sin(np.pi * i / n)), pan, cej, 1 / sub if p != 'T' else 1.0)
    @staticmethod
    def at_chord(ch):
        L = chords(ch) if isinstance(ch, str) else ch; n = L[-1][0]
        return lambda q: [c for x, c in L if x <= q + 1e-6][-1]
    def mel(s, b0, txt, v=.8, who='lead', pan=0.1, up=0, how='', sub=.25):
        """A tune on the guitar. how: '' plucked with the strings ringing, trem, oct (octaves), ter (a third or fourth of the scale below), pul (thumb)."""
        T, n = tune(txt) if isinstance(txt, str) else (txt, 0); prev = None; hist = [-9] * 6
        if s.vuelta % 2 and who == 'lead' and T: s._k2 = getattr(s, '_k2', 0) + 1; how = {'': ('', 'ter')[s._k2 % 2] if min(x[1] for x in T) + up >= 55 else '', 'ter': 'oct' if min(x[1] for x in T) + up >= 60 else '', 'trem': 'trem'}.get(how, how)
        def one(t, m, v, ring=5.0, h=''):
            best, bc = 5, 1e9
            for k, o in enumerate(OPEN):
                f = m - o
                if 0 <= f <= 17: c = abs(f - 5) * .12 + (3 if t - hist[k] < .05 else 0) + (0 if f else -.2)
                else: continue
                if c < bc: best, bc = k, c
            hist[best] = t; s.cuerda(who, best, t, m, v, ring, h, pan)
        for i, (q, m, d, mk) in enumerate(T):
            m += up; t, e = s.at(b0 + q), s.at(b0 + q + d); a = v * (1.08 if abs(q - round(q)) < 1e-6 else .88) * (1.12 if mk == '!' else 1); h = 'thumb' if how == 'pul' else ''
            if prev is not None and d <= .5 and 0 < abs(m - prev) <= 2 and i % 2 and not how: h = 'lig'; a *= .72
            if how == 'trem' and e - t > .3:
                k = max(1, int(round((e - t) / .088))); dt = (e - t) / k; [one(t + j * dt + s.rng.normal(0, .002), m, a * (.62 + .22 * np.sin(np.pi * j / k)), .3) for j in range(k)]
            elif mk == '*' and e - t > .22: x = m + (1 if (m + 1) % 12 in s.esc else 2); one(t, m, a); one(t + .062, x, a * .6, h='lig'); one(t + .124, m, a * .75, h='lig')
            elif mk == '~': one(t - .055, m - 1, a * .6); one(t, m, a, h='lig')
            else: one(t, m, a, h=h or ('vib' if e - t > .55 else ''))
            if how == 'oct': one(t + .008, m - 12, a * .8)
            if how == 'ter': x = m - 3; x -= 0 if x % 12 in s.esc else 1; one(t + .006, x, a * .72)
            if how == 'pul': one(t + .01, m + 12, a * .3)
            prev = m
        s.fin(b0 + n)
    def seccion(s, names, b0, txt, v=.8, up=0, n=1, third=None, how='', tight=False):
        """A tune by one or more instruments. n players each; third: a second voice so many steps of the scale below."""
        T, L = tune(txt) if isinstance(txt, str) else (txt, 0)
        for name in names.split():
            if s.vuelta % 2 and T and min(x[1] for x in T) + up >= 60: name = OTRA.get(name, name)
            for q, m, d, mk in T:
                m2 = m + up; vs = [(m2, 1.0)] + ([(s.paso(m2, third), .82)] if third else [])
                for m3, g in vs:
                    for j in range(n):
                        p0 = INST[name][2]; dd = d * (.96 if d > .5 else .9); w = v * g * (1.08 if mk == '!' else 1) / n ** .5
                        if mk == '*' and d >= 1: x = m3 + (1 if (m3 + 1) % 12 in s.esc else 2); s.nota(name, b0 + q, m3, .18, w * .9, tight=True); s.nota(name, b0 + q + .16, x, .18, w * .8, tight=True); s.nota(name, b0 + q + .32, m3, dd - .32, w, how, None if n == 1 else p0 + (j - (n - 1) / 2) * .3, (j - (n - 1) / 2) * 7)
                        else: s.nota(name, b0 + q, m3, dd, w, how, None if n == 1 else p0 + (j - (n - 1) / 2) * .3, (j - (n - 1) / 2) * 7, tight)
        s.fin(b0 + L)
    esc = {4, 5, 7, 8, 9, 11, 0, 2}   # the scale of the piece: por arriba, with both thirds
    def paso(s, m, k):
        E = sorted(s.esc - {(s.tono + 4) % 12}); d = 1 if k > 0 else -1
        for _ in range(abs(k)):
            m += d
            while m % 12 not in E: m += d
        return m
    def acordes(s, names, b0, nb, ch, v=.5, lo=52, hi=74, how='', key=None):
        """Held harmony, each voice going to the nearest note of the next chord."""
        L = chords(ch) if isinstance(ch, str) else ch
        for i, (q, c) in enumerate(L):
            if q >= nb: break
            e = min(nb, L[i + 1][0] if i + 1 < len(L) else nb); P = pcs(c)[:3]; k = key or names; prev = s.vo.get(k) or [lo + (hi - lo) * j // 3 for j in range(1, 4)]; best, bc = None, 1e9
            from itertools import permutations
            for pr in permutations(P):
                w = []; cst = 0
                for a, x in zip(prev, pr): m = x + 12 * round((a - x) / 12); m += 12 if m < lo else -12 if m > hi else 0; cst += abs(m - a) + 9 * any(abs(m - o) < 2 for o in w); w.append(m)
                if cst < bc: best, bc = w, cst
            s.vo[k] = best
            for name in names.split():
                for m in best: s.nota(name, b0 + q, m, e - q, v * .8, how)
        s.fin(b0 + nb)
    def bajo(s, names, b0, nb, ch, v=.7, oct_=2, pat=None, sub=1):
        """The bass: the root under each chord, held; or a pattern: r root, q fifth, o octave, b half a step above, l half a step below, . nothing."""
        L = chords(ch) if isinstance(ch, str) else ch; c_at = s.at_chord(L)
        for name in names.split():
            if not pat:
                for i, (q, c) in enumerate(L):
                    if q < nb: e = min(nb, L[i + 1][0] if i + 1 < len(L) else nb); s.nota(name, b0 + q, s.base(c, oct_), e - q, v)
            else:
                P = pat.replace(' ', '')
                for i in range(int(round(nb * sub))):
                    p = P[i % len(P)]
                    if p == '.': continue
                    up = p.isupper(); m = s.base(c_at(i / sub), oct_) + dict(r=0, q=7, o=12, b=1, l=-1, t=(pcs(c_at(i / sub))[1] - root(c_at(i / sub))) % 12, s=10)[p.lower()]; j = 1
                    while P[(i + j) % len(P)] == '.' and j < 2 * sub: j += 1
                    s.nota(name, b0 + i / sub, m, min(j, sub) / sub * .9, v * (1.15 if up else .8), tight=True)
        s.fin(b0 + nb)
    def arpa(s, b0, nb, ch, v=.6, sub=2):
        """The harp runs up and down each chord while it lasts."""
        L = chords(ch) if isinstance(ch, str) else ch
        for i, (q, c) in enumerate(L):
            e = min(nb, L[i + 1][0] if i + 1 < len(L) else nb); P = sorted(m for o in (3, 4, 5) for x in pcs(c)[:3] for m in [x + 12 * (o + 1)] if 48 <= m <= 84); P = P[: 8]; W = P + P[-2:0:-1]
            for j in range(int(round((e - q) * sub))): s.nota('arp', b0 + q + j / sub, W[j % len(W)], 1.5, v * (1 if j == 0 else .7), tight=True)
    @staticmethod
    def base(c, o): m = root(c) + 12 * (o + 1); return m if m >= 12 * (o + 1) + 4 else m + 12
    def bate(s, name, b0, nb, pat, v=.8, sub=2, pan=None):
        """Drums: one figure a step, 1 to 9 how hard, . nothing, r a roll into the next step."""
        P = pat.replace(' ', '')
        for i in range(int(round(nb * sub))):
            p = P[i % len(P)]
            if p == '.': continue
            b = b0 + i / sub
            if p == 'r': n = max(3, int((s.at(b + 1 / sub) - s.at(b)) / .058)); [s.golpe(name, b + j / n / sub, v * (.30 + .30 * j / n), pan) for j in range(n)]
            else: s.golpe(name, b, v * int(p) / 9, pan)
    def palmas(s, b0, nb, pat, v=.8, sub=2, n=3, name='palma'):
        """Several pairs of hands, each a little early or late and in its own place; the last ones only mark the strong claps."""
        P = pat.replace(' ', '')
        for i in range(int(round(nb * sub))):
            p = P[i % len(P)]
            if p == '.': continue
            for j in range(n):
                if j == n - 1 and int(p) < 7 and n > 2: continue
                s.golpe(name, b0 + i / sub + s.rng.normal(0, .008) * s.bpm / 60, v * int(p) / 9 * (.95 - .12 * j), -.55 + 1.0 * j / max(1, n - 1))
    def fin(s, b): s.end = max(s.end, b)
    # ---- playing the strings
    def _cuerdas(s):
        for who, L in s.str_.items():
            for k, ev in enumerate(L):
                ev.sort(key=lambda e: e[0])
                for i, (t, m, v, ring, how, pan) in enumerate(ev):
                    if not m: continue
                    nx = ev[i + 1][0] if i + 1 < len(ev) else t + 9; dur = float(np.clip(min(ring, nx - t), .03, 5.5)); alt = s.last.get((who, m), {'gtr': -1, 'gtr2': 0}.get(who, 1)) + 1; s.last[who, m] = alt; y = pitched('gtr', int(m), alt % 3, .5, 5.6, (-2.0, 1.0, 3.0)[alt % 3]); n = min(len(y), int((dur + .1) * SR)); y = y[:n].copy()
                    if how == 'vib' and n > SR // 3: a = np.arange(n); dl = 26 * np.minimum(1, a / (.35 * SR)) * (1 + np.sin(2 * np.pi * 5.3 * a / SR)); y = np.interp(a - dl, a, y).astype(np.float32)
                    d = min(n, int(dur * SR)); env = np.ones(n, np.float32); env[d:] = np.exp(-np.arange(n - d) / (.018 * SR)); w = min(n, 200); env[-w:] *= np.linspace(1, 0, w); y *= env; v = min(1.1, v); fc = 700 + 7000 * v ** 1.3 * (1.25 if how == 'up' else .5 if how == 'thumb' else .7 if how == 'lig' else 1) * (1 - .05 * (5 - k))
                    if how == 'lig' and n > 1200: y = y[700:]; y[:220] *= np.linspace(0, 1, 220)
                    z = max(2, int(SR / mm.hz(m) * (.13 + .04 * (alt % 3)))); c = y.copy(); c[z:] -= .35 * y[:-z] if z < len(y) else 0   # where on the string it is plucked
                    s.put(who, pole(c, fc).astype(np.float32), t, pan, v ** 1.15)
    # ---- the record
    def mezcla(s, lev, lufs=-17.0, wet=1.0, tail=3.6, final=3.0):
        """Buses at the loudness each is given (dB under the leading guitar), two rooms, a little glue, and a ceiling."""
        s._cuerdas(); n = min(int(s.secs * s.vueltas * SR), int((s.at(s.end) + final + 4) * SR)); near = np.zeros((n, 2), np.float32); far = np.zeros((n, 2), np.float32); st = np.zeros((n, 2), np.float32); s.niv = {}
        SEND = dict(gtr=(1, .22, .05), gtr2=(1, .22, .06), lead=(1, .28, .10), perc=(1, .30, .06), palm=(1, .34, .05), bajo=(1, .15, .03), tamb=(.8, .2, .28), orq=(.62, 0, .55), metal=(.6, 0, .6), solo=(.75, 0, .5), org=(.4, 0, .75), coro=(.42, 0, .9), camp=(.5, 0, .9))
        for b in list(s.bus):
            x = s.bus.pop(b)[:n]; L = mm.loudness(x) if np.abs(x).max() > 1e-6 else -99
            if L < -80: continue
            x = sosfilt(HP[b] if b in HP else HP['*'], x, axis=0).astype(np.float32); L = mm.loudness(x); g = 10 ** ((-20 + lev.get(b, -8) - L) / 20); s.niv[b] = round(float(L), 1); d, a, c = SEND[b]; near += x * (g * d); st += x * (g * a); far += x * (g * c)
        con = lambda x, ir: np.stack([oaconvolve(x[:, c] * .78 + x[:, 1 - c] * .22, ir[:, c].astype(np.float32))[:n] for c in range(2)], 1).astype(np.float32)
        y = near + con(st, mm.room('stone', .8)) * .8 + con(far, mm.room('nave', tail)) * (.62 * wet); y = sosfilt(butter(2, 32, 'high', fs=SR, output='sos'), y, axis=0); y += np.float32(.55) * sosfilt(butter(1, 3200, 'high', fs=SR, output='sos'), y, axis=0); y *= 10 ** ((-18 - mm.loudness(y)) / 20)   # a little air
        h = 441; m = len(y) // h; e = np.sqrt((y[:m * h] ** 2).sum(1).reshape(m, h).mean(1) + 1e-12); e = np.maximum.accumulate(np.stack([e, np.roll(e, 1)]), 0)[-1]; k = np.exp(-1 / 18); sm = lfilter([1 - k], [1, -k], e); th = 10 ** (-17 / 20); G = np.where(sm > th, (sm / th) ** -.32, 1); y = y * np.interp(np.arange(len(y)), np.arange(m) * h, G)[:, None]   # glue: 1.5 to 1 over the threshold
        lv = np.sqrt(np.maximum(uniform_filter1d((y ** 2).sum(1), 4410), 0)); last = np.nonzero(lv > lv.max() * .0012)[0][-1]; y = y[: min(len(y), last + int(.4 * SR))]; f = int(1.6 * SR); y[-f:] *= np.cos(np.linspace(0, np.pi / 2, f))[:, None] ** 2
        for _ in range(2): y = y * 10 ** ((lufs - mm.loudness(y)) / 20); lim = 10 ** (-1.6 / 20); g = np.minimum(1, lim / (np.abs(y).max(1) + 1e-9)); y = y * uniform_filter1d(minimum_filter1d(g, 881), 881)[:, None]
        return y


@lru_cache(None)
def hit(f):
    y, sr = mm.load(f); y = resample(y, int(len(y) * SR / sr))[: int(3 * SR)]; y = y / (np.abs(y).max() + 1e-9); k = min(len(y), 2000); y[-k:] *= np.linspace(1, 0, k); return y.astype(np.float32)


ROCE = butter(2, [1800, 6500], 'band', fs=SR, output='sos')
HP = {'*': butter(2, 70, 'high', fs=SR, output='sos'), 'gtr': butter(2, 75, 'high', fs=SR, output='sos'), 'gtr2': butter(2, 140, 'high', fs=SR, output='sos'), 'tamb': butter(2, 38, 'high', fs=SR, output='sos'), 'orq': butter(2, 42, 'high', fs=SR, output='sos'), 'org': butter(2, 34, 'high', fs=SR, output='sos'), 'perc': butter(2, 45, 'high', fs=SR, output='sos'), 'palm': butter(2, 250, 'high', fs=SR, output='sos'), 'bajo': butter(2, 38, 'high', fs=SR, output='sos'), 'metal': butter(2, 45, 'high', fs=SR, output='sos')}
