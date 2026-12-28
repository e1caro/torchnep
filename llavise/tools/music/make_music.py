#!/usr/bin/env python3
"""The music of Llavise: the notes of every piece, and the band that plays them on recorded instruments (all CC0, see README.md).

    python make_music.py              every piece
    python make_music.py abajo solea  only these
    python make_music.py --check      read the scores and report bars that do not add up; renders nothing

Writes ../../assets/music/<piece>.mp3 (and keeps a WAV beside it with --wav DIR). Needs numpy, scipy, soundfile and ffmpeg.
Where the sample libraries live: --samples DIR, or LLAVISE_SAMPLES (default /home/user), with freepats/ and sgossner/ inside.
"""
import glob, os, re, subprocess, sys, tempfile, zlib
from functools import lru_cache
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve, lfilter, resample, butter, sosfilt

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '../../assets/music'))
ROOT = os.environ.get('LLAVISE_SAMPLES', '/home/user')
NOTE = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def midi(s):
    return NOTE[s[0]] + (s[1] == '#') + 12 * (int(s[-1]) + 1)


# ------------------------------------------------------------------------------------------------ the instruments
V, S = 'sgossner/vcsl/', 'sgossner/vsco-2-ce/'
AER, ZIT, STR = V + 'Aerophones/Edge-blown Aerophones/', V + 'Chordophones/Zithers/Psaltery, Bowed and Plucked/', S + 'Strings/'
# files, octave correction of the names, level, pan, release in seconds, sustained?, brightness (low-pass at full strength)
INST = dict(
    gtr=('freepats/spanish-classical-guitar/samples/*.flac', 0, 1.00, -0.04, 0.2, False, 7000),
    rec=(AER + 'Baroque Tenor Recorder/SusVib/*.wav', 12, 0.34, 0.22, 0.16, True, 3000),
    flu=(S + 'Woodwinds/Flute/susvib/*.wav', 12, 0.32, 0.20, 0.2, True, 3000),
    org=(AER + "Renaissance Organ/8'/*.wav", 12, 0.34, 0.0, 0.14, True, 4200),
    org4=(AER + "Renaissance Organ/4'/*.wav", 12, 0.12, 0.05, 0.14, True, 4200),
    ped=(AER + 'Pipe Organ/Quiet Pedal/*.wav', 12, 0.36, 0.0, 0.8, True, 700),
    harp=(V + 'Chordophones/Composite Chordophones/Folk Harp/*_v2_*.wav', 12, 0.85, 0.12, 0.9, False, 4200),
    psp=(ZIT + 'Pluck/*.wav', 12, 0.42, 0.28, 0.7, False, 3400),
    psb=(ZIT + 'LongBow/*.wav', 12, 0.15, -0.25, 0.4, True, 2600),
    cel=(STR + 'Cello Section/susvib/*_v1_*.wav', 12, 0.36, 0.18, 0.9, True, 1700),
    celt=(STR + 'Cello Section/trem/*_v1_*.wav', 12, 0.34, 0.15, 0.6, True, 1800),
    celp=(STR + 'Cello Section/pizzT/*_v1_*.wav', 12, 0.55, 0.15, 0.4, False, 2400),
    vla=(STR + 'Viola Section/susvib/*.wav', 12, 0.26, -0.28, 0.5, True, 2000),
    cb=(STR + 'Solo Contrabass/SusVib/*.wav', 12, 0.50, -0.05, 1.0, True, 900),
    cbp=(STR + 'Solo Contrabass/Pizz/*_v1_*.wav', 12, 0.60, 0.05, 0.3, False, 1600),
    tpt=(S + 'Brass/Trumpet/susvib/*_v1_*.wav', 12, 0.30, 0.1, 0.25, True, 2600),
    celsp=(STR + 'Cello Section/spic/*_v1_*.wav', 12, 0.42, 0.1, 0.25, False, 2200),
    orgf=(AER + 'Pipe Organ/Quiet/*.wav', 12, 0.17, 0.0, 0.8, True, 1500),
    bell=(V + 'Idiophones/Struck Idiophones/Tubular Bells 1/*_p*.wav', 12, 0.34, -0.15, 2.5, False, 1900),
)
HITS = dict(  # name: files, level, pan, low-pass
    caj=(V + 'Idiophones/Struck Idiophones/Cajon/Cajon_hit3_mp_*.wav', 0.34, 0.08, 900),
    cajs=(V + 'Idiophones/Struck Idiophones/Cajon/Cajon_hit2_pp_*.wav', 0.13, 0.1, 3200),
    palma=(V + 'Idiophones/Struck Idiophones/Claps/SoloClap_vl*.wav', 0.15, -0.35, 2000),
    golpe=(V + 'Idiophones/Struck Idiophones/Cajon/Cajon_hit3_p_*.wav', 0.22, -0.04, 1500),
    bombo=(S + 'VSCO 1 Percussion/drums/bass/bdrum_m*_*.wav', 0.62, 0.0, 400),
    ronco=(S + 'VSCO 1 Percussion/drums/snare/OldSnare/snare_mf*.wav', 0.17, 0.12, 1900),
    drum=(V + 'Membranophones/Struck Membranophones/Frame Drum/HDrumL_Hit_v2_*.wav', 0.42, 0.0, 700),
    drumm=(V + 'Membranophones/Struck Membranophones/Frame Drum/HDrumL_HitMuted_v2_*.wav', 0.26, 0.1, 1300),
)


def load(path):
    y, sr = sf.read(path, always_2d=True); y = y.mean(1).astype(np.float64)
    a = int(np.argmax(np.abs(y) > 0.03 * np.abs(y).max())); y = y[max(0, a - int(0.004 * sr)):]
    n = min(len(y), int(0.003 * sr)); y[:n] *= np.linspace(0, 1, n); return y, sr


def tune_of(y, sr, m):
    """How many semitones the recording is off its name, from the strongest agreement of its first five partials."""
    seg = y[int(0.12 * sr):int(1.3 * sr)]
    if len(seg) < sr // 4: return 0.0
    N = 1 << 18; X = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), N)); d = np.arange(-0.6, 0.601, 0.01); f = hz(m + d); sc = np.zeros(len(d))
    for h in range(1, 6):
        k = np.minimum((f * h * N / sr).round().astype(int), len(X) - 1); sc += X[k] / (X[k].max() + 1e-9) * (1 if X[k].max() > 0.02 * X.max() else 0)
    return float(d[int(np.argmax(sc))])


@lru_cache(None)
def bank(name):
    pat, octv = INST[name][:2]; out = {}
    for f in sorted(glob.glob(os.path.join(ROOT, pat))):
        q = re.search(r'(?:^|_)([A-G]#?)(\d)(?=_|\.|$)', os.path.splitext(os.path.basename(f))[0])
        if q: out.setdefault(midi(q[1] + q[2]) + octv, []).append(f)
    if not out: raise SystemExit(f'no samples for {name} under {ROOT}')
    return out


@lru_cache(120)
def sample(name, path, key):
    y, sr = load(path); y = y / (np.sqrt(np.mean(y[: int(0.6 * sr)] ** 2)) + 1e-9) * 0.1
    return y, sr, 0.0 if name == 'bell' else tune_of(y, sr, key)


@lru_cache(160)  # long notes are some megabytes each: a big cache costs gigabytes
def pitched(name, m, alt, secs):
    b = bank(name); keys = sorted(b, key=lambda k: (abs(k - m), k)); k = keys[min(alt, 1) if INST[name][5] is False and len(keys) > 1 and abs(keys[1] - m) < 4 else 0]
    y, sr, off = sample(name, b[k][alt % len(b[k])], k); r = 2 ** ((m - k - off) / 12) * sr / SR; need = int(secs * SR * r) + 64
    if len(y) < need and INST[name][5]:  # a held note longer than the recording: go round its steady middle
        a, e = int(len(y) * 0.35), int(len(y) * 0.8); x = int(0.25 * sr); mid = y[a:e]; w = np.linspace(0, 1, x); out = y[:e].copy()
        while len(out) < need: out[-x:] = out[-x:] * np.sqrt(1 - w) + mid[:x] * np.sqrt(w); out = np.concatenate([out, mid[x:]])
        y = out
    y = y[:need]; return resample(y, max(8, int(len(y) / r))).astype(np.float32)


def one_pole(y, fc):
    a = 1 - np.exp(-2 * np.pi * fc / SR); return lfilter([a], [1, a - 1], y)


# ------------------------------------------------------------------------------------------------------- the desk
@lru_cache(None)
def room(kind, t60=4.6):
    """stone: the small chapel where the guitar sits. nave: the cathedral behind it. Noise that dies away and darkens, with the first walls answering."""
    pre, dark, n1 = dict(stone=(0.007, 3600, 9), nave=(0.035, 2000, 6))[kind]; n = int(t60 * 1.1 * SR); rng = np.random.default_rng(7); ir = np.zeros((n, 2)); t = np.arange(n) / SR
    for c in range(2):
        x = rng.standard_normal(n); hi = one_pole(x, dark); lo = one_pole(x, dark * 0.3); mixk = np.exp(-t / (t60 * 0.22)); y = hi * mixk + lo * 1.6 * (1 - mixk); y *= 10 ** (-3 * t / t60) * np.minimum(1, t / 0.02); ir[:, c] = np.roll(y, int(pre * SR)); ir[: int(pre * SR), c] = 0
        for k in range(n1): ir[int((pre + 0.004 + 0.055 * rng.random() ** 1.5) * SR), c] += rng.choice([-1, 1]) * 2.2 * (1 - k / n1)
    ir = sosfilt(butter(2, 60 if kind == 'nave' else 160, 'high', fs=SR, output='sos'), ir, axis=0); return ir / np.sqrt((ir ** 2).sum(0).mean())


def loudness(x):
    """Integrated loudness (ITU-R BS.1770, gated)."""
    f = lambda b, a, y: lfilter(np.array(b) / a[0], np.array(a) / a[0], y, axis=0)
    A = 10 ** (3.99984385 / 40); w = 2 * np.pi * 1681.974450955533 / SR; al = np.sin(w) / (2 * 0.7071752369554196); c = np.cos(w); q = 2 * np.sqrt(A) * al
    y = f([A * ((A + 1) + (A - 1) * c + q), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - q)], [(A + 1) - (A - 1) * c + q, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - q], x)
    w = 2 * np.pi * 38.13547087602444 / SR; al = np.sin(w) / (2 * 0.5003270373238773); c = np.cos(w); y = f([(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al], y)
    n, h = int(0.4 * SR), int(0.1 * SR); cs = np.concatenate([[0], np.cumsum((y ** 2).sum(1))]); i = np.arange(0, len(y) - n, h); p = (cs[i + n] - cs[i]) / n; L = -0.691 + 10 * np.log10(p + 1e-12); g = p[L > -70]; L2 = -0.691 + 10 * np.log10(g.mean()) - 10
    return -0.691 + 10 * np.log10(g[(-0.691 + 10 * np.log10(g + 1e-12)) > L2].mean())


TAKE = None


class Take:
    """A recording session: notes go in with a time in seconds, a stereo track comes out."""
    def __init__(s, secs, seed): s.x = np.zeros((int((secs + 8) * SR), 2), np.float32); s.d = np.zeros_like(s.x); s.rng = np.random.default_rng(seed); s.last = {}; s.n = 0
    def put(s, y, t, pan, g, dry=False):
        i = max(0, int(t * SR)); y = y[: len(s.x) - i]; a = (pan + 1) * np.pi / 4; b = s.d if dry else s.x; b[i:i + len(y), 0] += y * g * np.cos(a) * 1.414; b[i:i + len(y), 1] += y * g * np.sin(a) * 1.414
    def note(s, name, t, m, dur, v, pan=None, how=''):
        _, _, lvl, p0, rel, held, bright = INST[name]; alt = s.last.get((name, m), -1) + 1; s.last[name, m] = alt; tail = rel * 3.2; dur = max(0.06, dur)
        y = pitched(name, int(m), alt % (3 if held else 2), round(min(dur + tail, 24 if held else 9) * 4 + 0.5) / 4); n = min(len(y), int((dur + tail) * SR)); y = y[:n].copy(); d = min(n, int(dur * SR)); env = np.ones(n); env[d:] = np.exp(-np.arange(n - d) / (rel * SR / 2.2))
        if held: up = min(n, int((0.10 if name not in ('org', 'org4', 'ped', 'orgf') else 0.02) * SR)); env[:up] *= np.sin(np.linspace(0, np.pi / 2, up)) ** 2; q = np.arange(n) / max(1, d); env *= 1 if name in ('org', 'org4', 'ped', 'orgf') else 0.78 + 0.22 * np.sin(np.pi * np.clip(q, 0, 1))
        k = min(n, 400); env[-k:] *= np.linspace(1, 0, k); v = float(np.clip(v * s.rng.uniform(0.95, 1.05), 0.03, 1.1)); y = y * env
        if how == 'thumb': y = one_pole(y, 2600) * 1.12  # the flesh of the thumb, resting on the next string
        elif how == 'lig' and len(y) > 1500: y = y[900:]; y[:260] *= np.linspace(0, 1, 260); y = one_pole(y, 3200)  # hammered or pulled by the left hand
        elif how == 'harm': f0 = hz(m); y = sosfilt(butter(2, [f0 * 0.8, min(f0 * 1.25, SR * 0.45)], 'band', fs=SR, output='sos'), y) * 1.3
        y = one_pole(y, 500 + bright * v ** 1.3)
        s.put(y, t + s.rng.normal(0, 0.004) - (0.05 if held and name not in ('org', 'org4', 'ped', 'orgf') else 0), p0 if pan is None else pan, lvl * v, name == 'gtr'); s.n += 1
    def hit(s, name, t, v):
        pat, lvl, pan, fc = HITS[name]; fs = sorted(glob.glob(os.path.join(ROOT, pat))); y, sr = load(fs[s.rng.integers(len(fs))]); y = resample(y, int(len(y) * SR / sr))[: int(2.4 * SR)]; y = y / (np.abs(y).max() + 1e-9); y[-2000:] *= np.linspace(1, 0, 2000)
        s.put(one_pole(y, fc), t + s.rng.normal(0, 0.005), pan, lvl * v * s.rng.uniform(0.9, 1.08), name in ('palma', 'caj', 'cajs', 'golpe'))
    def master(s, end, wet, tail, dry, lufs=-19.0, fade=1.5, lead=None):
        """The guitar close, in a small stone room, with only a breath of the nave; everything else far down the nave."""
        n = int((end + 7) * SR); far, near = s.x[:n], s.d[:n]; con = lambda x, ir: np.stack([fftconvolve(x[:, c] * 0.75 + x[:, 1 - c] * 0.25, ir[:, c].astype(np.float32))[: len(x)] for c in range(2)], 1).astype(np.float32)
        nave = room('nave', tail); y = near + con(near, room('stone', 0.9)) * dry + con(near, nave) * 0.13; far = far * 0.55 + con(far, nave) * (0.62 * wet)
        if lead is not None and np.abs(y).max() > 0:  # how far in front of the bed the guitar sits, in loudness
            g = 10 ** ((loudness(y) - lead - loudness(far)) / 20); far *= float(np.clip(g, 0.3, 2.0)); s.bal = 20 * np.log10(g)
        y += far; del far, near; s.x = s.d = None
        y = sosfilt(butter(2, 30, 'high', fs=SR, output='sos'), y, axis=0)
        lev = np.sqrt(np.convolve((y ** 2).sum(1), np.ones(4410) / 4410, 'same')); last = np.nonzero(lev > lev.max() * 0.0015)[0][-1]; y = y[: min(len(y), last + int(0.4 * SR))]; n = int(fade * SR); y[-n:] *= np.cos(np.linspace(0, np.pi / 2, n))[:, None] ** 2
        y = y * 10 ** ((lufs - loudness(y)) / 20); pk = np.abs(y).max(); lim = 10 ** (-3.2 / 20)
        if pk > lim:  # hold back the few highest peaks, looking ahead
            from scipy.ndimage import minimum_filter1d, uniform_filter1d
            g = np.minimum(1, lim / (np.abs(y).max(1) + 1e-9)); y = y * uniform_filter1d(minimum_filter1d(g, 1323), 1323)[:, None]
        return y


# ----------------------------------------------------------------------------------------------- reading the scores
# chord: what the held voices may sing, and how the guitar holds it (thumb string first)
CH = {
    'Am': ('A C E B', 'A2 E3 A3 C4 E4'), 'Am9': ('C E G B', 'A2 E3 G3 C4 E4 B4'), 'F': ('F A C E', 'F2 C3 F3 A3 B3 E4'), 'G': ('G B D E', 'G2 D3 G3 B3 E4'), 'G7': ('F B D E', 'G2 D3 F3 B3 E4'),
    'E': ('E G# B D', 'E2 B2 E3 G#3 B3 E4'), 'Es': ('E A B D', 'E2 B2 E3 A3 B3 E4'), 'Em': ('E G B D', 'E2 B2 E3 G3 D4 E4'), 'C': ('C E G B', 'C3 E3 G3 B3 E4'), 'Dm': ('D F A E', 'D3 A3 C4 F4 A4'), 'Bb': ('A# D F A', 'A#2 F3 A3 D4 E4'),
    'Bd': ('B D F A', 'B2 F3 A3 D4 F4'), 'A7': ('A C# E G', 'A2 E3 G3 C#4 E4'), 'A': ('A C# E B', 'A2 E3 A3 C#4 E4'), 'D': ('D F# A E', 'D3 A3 D4 F#4 A4'), 'Bm': ('B D F# A', 'B2 F#3 A3 D4 F#4'), 'Fsm': ('F# A C# E', 'F#2 C#3 F#3 A3 E4'),
    'Ef': ('E G# B D', 'E2 B2 E3 G#3 B3 F4'), 'Fa': ('F A C E', 'F2 C3 F3 A3 B3 E4'), 'Ga': ('G B D E', 'G2 B2 D3 G3 B3 E4'), 'Aph': ('A C# E G', 'A2 E3 A3 C#4 E4'), 'Ab9': ('A C# E G', 'A2 E3 A#3 C#4 E4'), 'Bbm': ('A# D F A', 'A#2 F3 A#3 D4 E4'), 'Cm': ('C E G A', 'C3 E3 G3 A#3 E4'), 'C5': ('C E G C', 'C3 G3 C4 E4 G4'),
    'Fs': ('F# A# C# E', 'F#2 C#3 F#3 A#3 B3 E4'), 'Fsg': ('F# C# G B', 'F#2 C#3 F#3 G3 B3 E4'), 'Gt': ('G B D F#', 'G2 D3 G3 B3 D4 F#4'), 'Dt': ('D F# A C#', 'D3 A3 D4 F#4 A4'), 'Bmt': ('B D F# A', 'B2 F#3 B3 D4 E4'), 'Emt': ('E G B D', 'E2 B2 E3 G3 B3 F#4'),
    'Bg': ('B D# F# A', 'B2 F#3 B3 D#4 E4'), 'Cg': ('C E G B', 'C3 G3 B3 E4 F#4'), 'Dg': ('D F# A C', 'D3 A3 C4 F#4 A4'), 'Eg': ('E G B D', 'E2 B2 E3 G3 B3 E4'), 'Amg': ('A C E G', 'A2 E3 A3 C4 E4 F#4'), 'Dd': ('D F A D', 'D3 A3 D4 F4'), 'Asus': ('A D E A', 'A2 E3 A3 D4 E4'),
    'Gm': ('G A# D F', 'G2 D3 G3 A#3 D4'), 'E5': ('E B E B', 'E2 B2 E3 B3 E4'), 'FE': ('F A C E', 'E2 C3 F3 A3 E4'), 'AE': ('A C E B', 'E2 C3 A3 C4 E4'), 'Eo': ('E G# B E', 'E2 B2 E3 G#3 B3 E4'),
}
pcs = lambda s: [NOTE[x[0]] + (len(x) > 1) for x in s.split()]


def read(txt):
    out = []; last = None
    for bar in txt.split('|'):
        s = 0; row = []
        for tk in bar.split():
            a, d = tk.split(':'); d = float(d)
            if a == '_': last[2] += d
            elif a != 'r': last = [s, midi(a.rstrip('*')), d, a.endswith('*')]; row.append(last)
            s += d
        out.append((s, row))
    return out


def lead_voices(prev, names):
    """The nearest way of singing the next chord."""
    from itertools import permutations
    best, bc = None, 1e9
    for p in permutations(pcs(names)):
        v, c = [], 0
        for a, x in zip(prev, p): m = x + 12 * round((a - x) / 12); c += abs(m - a) + 4 * (m < 48) + 4 * (m > 71) + 7 * any(abs(m - o) < 2 for o in v); v.append(m)
        if c < bc: best, bc = v, c
    return best


OPEN = [64, 59, 55, 50, 45, 40]  # the six strings


class Guitar:
    """Six strings. A note stops when its string is used again or when the hand damps them; until then it rings, as on the instrument."""
    def __init__(s, take): s.take, s.ev = take, []
    def n(s, t, m, v, kind='', ring=6.0): s.ev.append([t, int(m), v, kind, ring])
    def damp(s, t): s.ev.append([t, 0, 0, 'damp', 0])
    def render(s):
        s.ev.sort(key=lambda e: e[0]); on = [None] * 6; done = []
        for t, m, v, kind, ring in s.ev:
            if kind == 'damp':
                for k, o in enumerate(on):
                    if o: o[5] = min(o[5], t); on[k] = None
                continue
            best, bc = 5, 1e9
            for k, o in enumerate(OPEN):
                if o <= m <= o + 17:
                    c = (m - o) * 0.35 + (0 if on[k] is None else max(0, 2.6 - 1.3 * (t - on[k][0])) + (4 if t - on[k][0] < 0.09 else 0))
                    if c < bc: best, bc = k, c
            if on[best]: on[best][5] = min(on[best][5], t)
            r = [t, m, v, kind, best, t + ring]; on[best] = r; done.append(r)
        for t, m, v, kind, k, end in done: s.take.note('gtr', t, m, max(0.07, end - t), v, how=kind)


class Piece:
    """Phrases, not bars. `lines` are what is sung: 'note:beats ...', with the chords under it as 'beat chord ...'. `plan` says how each phrase is played:
    (line, how, options). how: plain, thumb, arp, trem, bare, duo, ras; org (the organ says it, with its own chords); or an instrument (cel, vla, tpt, flu,
    psb...) while the guitar only accompanies. Options: dyn, up (semitones), beat (slower or faster), rest (seconds after), lv (0 no bed ... 4 full), bed (a
    chord, or 'follow'), close (roll cut ras run harm golpe none), orn (how much a returning line is changed), acc (guitar under it), bell, line, second,
    compas (1-3, twelve beats), march (1 bass drum, 2 with the hoarse drums)."""
    def __init__(s, name, beat, lines, plan, tonic='E', scale='A B C D E F G', lufs=-19.0, wet=1.0, tail=4.6, dry=0.2, seed=0, ring=True, lead=3.0):
        s.name, s.beat, s.plan, s.tonic, s.lufs, s.wet, s.tail, s.dry, s.seed, s.ring, s.lead = name, beat, plan, tonic, lufs, wet, tail, dry, seed, ring, lead; s.scale = pcs(scale); s.lines = {}
        for k, (tune, ch) in lines.items(): n, row = read(tune)[0]; c = ch.split(); s.lines[k] = (n, row, [(float(c[i]), c[i + 1]) for i in range(0, len(c), 2)])
    def check(s):
        bad = [f'{s.name}.{k}: chord {c}' for k, (_, _, ch) in s.lines.items() for _, c in ch if c not in CH] + [f'{s.name}: no line {p[0]}' for p in s.plan if p[0] not in s.lines]
        if bad: return bad
        for k in {p[0]: 1 for p in s.plan}:
            n, row, ch = s.lines[k]
            for q, m, d, _ in row:
                c = [c for b, c in ch if b <= q + 1e-6][-1]; pc = [midi(x) % 12 for x in CH[c][1].split()] + pcs(CH[c][0])
                if d >= 1.5 and m % 12 not in pc and (m - 1) % 12 in pc and (m % 12 - pcs(CH[c][0])[0]) % 12 != 1: bad.append(f'  (rub) {s.name}.{k} beat {q:g}: {m} over {c}')
        return bad
    def degrees(s, c):
        p = set(pcs(CH[c][0])); return p | {x for x in s.scale if (x + 1) % 12 not in p or (x + 2) % 12 in p}
    def step(s, m, k, c):
        q = s.degrees(c); d = 1 if k > 0 else -1
        for _ in range(abs(k)):
            m += d
            while m % 12 not in q: m += d
        return m

    def play(s, take):
        rng = take.rng; G = Guitar(take); t = 0.5; beds = []; marks = []
        for pi, ph in enumerate(s.plan):
            name, how = ph[0], ph[1]; o = dict(dyn=0.8, close='roll', up=0, beat=1.0, rest=1.2, bed=None, lv=1, compas=None, second=None, orn=0.0, bell=None, line=None, acc=True, pat=None, march=None); o.update(ph[2] if len(ph) > 2 else {})
            nb, row, chords = s.lines[name]; row = [list(r) for r in row]; bt = s.beat * o['beat']; strict = bool(o['compas'] or o['march']); last = pi == len(s.plan) - 1 and s.ring
            # the clock: a free phrase leans into its middle and dies away at its end; with compas it only breathes
            g = np.arange(0, nb + 1e-9, 0.125); u = g / nb; f = 1 + 0.012 * np.sin(6 * u) if strict else 1.10 - 0.20 * np.sin(np.pi * np.minimum(1, u * 1.15)) + 0.42 * u ** 5 + (0.25 * u ** 3 if last else 0); f = f * (1 + rng.normal(0, 0.012 if not strict else 0.002, len(g)))
            T = t + np.concatenate([[0], np.cumsum(f[:-1] * 0.125 * bt)]); at = lambda q, T=T, g=g, nb=nb, bt=bt: float(np.interp(q, g, T)) if q <= nb else T[-1] + (q - nb) * bt
            ch_at = lambda q: [c for b, c in chords if b <= q + 1e-6][-1]; V_ = lambda c: [midi(x) for x in CH[c][1].split()]; dyn = o['dyn']; arc = lambda q: dyn * (0.82 + 0.24 * np.sin(np.pi * min(1, (q + 0.3) / (nb * 0.9 + 0.3))))
            if o['orn']: row = s.vary(row, o['orn'], rng, ch_at)
            solo = how in ('plain', 'thumb', 'arp', 'trem', 'bare', 'ras', 'duo'); up = o['up'] - (12 if how == 'thumb' else 0); starts = {round(q, 3) for q, *_ in row}
            # ---- the sung line
            if solo:
                prev = None
                for j, (q, m, d, orn) in enumerate(row):
                    m += up; c = ch_at(q); v = arc(q) * (0.96 if how == 'thumb' else 0.88) * (0.9 if d < 0.4 else 1); kind = 'mel'; t0 = at(q); m += 12 if m < 40 else 0
                    if prev is not None and d <= 0.5 and 0 < abs(m - prev) <= 2 and j % 2 == 1 and how in ('plain', 'thumb', 'duo', 'bare'): kind = 'lig'; v *= 0.62
                    if orn: a = s.step(m, 1, c); G.n(t0, m, v * 0.75, 'mel'); G.n(t0 + 0.085, a, v * 0.5, 'lig'); G.n(t0 + 0.17, m, v * 0.6, 'lig')
                    elif how == 'trem' and d >= 1:
                        dt = 0.118; x = t0; k = 0; t1 = at(q + d); G.n(x, m, v * 0.72, 'mel')
                        while x < t1 - dt * 1.4:
                            x += dt; k += 1
                            if k % 4: G.n(x + rng.normal(0, 0.003), m, v * (0.40 + 0.16 * np.sin(np.pi * (x - t0) / (t1 - t0))), 'mel')
                    else: G.n(t0, m, v, 'thumb' if how == 'thumb' and kind == 'mel' else kind)
                    if how == 'duo' and d >= 0.5:
                        w = m - 3; pc = {x % 12 for x in V_(c)}
                        while w % 12 not in pc: w -= 1
                        G.n(t0 + 0.01, w, v * 0.6)
                    prev = m
            else:
                for w in [how] + ([o['second']] if o['second'] else []):
                    for q, m, d, orn in row:
                        m += o['up'] - (12 if w == 'cel' and o['up'] == 0 else 0); t0, t1 = at(q), at(q + d)
                        if orn: a = s.step(m, 1, ch_at(q)); take.note(w, t0, m, 0.16, 0.6 * dyn); take.note(w, t0 + 0.13, a, 0.16, 0.55 * dyn); t0 += 0.27
                        take.note(w, t0, m, t1 - t0 + (0.06 if w != 'org' else -0.02), 0.85 * arc(q))
                if how == 'org':
                    vo = [52, 57, 60, 64]
                    for k, (b, c) in enumerate(chords):
                        e = chords[k + 1][0] if k + 1 < len(chords) else nb; vo = lead_voices(vo, CH[c][0]); top = min([m + o['up'] for q, m, *_ in row if b <= q < e] or [72])
                        for m in [x for x in sorted(vo) if x < top - 2][:3]: take.note('org', at(b), m, at(e) - at(b) - 0.03, 0.42 * dyn)
                        r = V_(c)[0]; take.note('ped', at(b), r - 12 if r >= 40 else r, at(e) - at(b), 0.8 * dyn)
            # ---- the hand under it
            if o['acc'] and how != 'org':
                for k, (b, c) in enumerate(chords):
                    e = chords[k + 1][0] if k + 1 < len(chords) else nb; v = V_(c); a = arc(b); top = lambda q: next((m + up for x, m, d, _ in row if x <= q < x + d), 99) if solo else 99
                    if how in ('plain', 'duo') or not solo:
                        G.n(at(b) - 0.012, v[0], 0.80 * a, 'thumb')
                        for x, m, d, _ in (row if solo else [(b, 99, e - b, 0)]):  # where the tune holds, the hand answers from the chord, each time by another way
                            if b <= x < e and d >= 1.75:
                                n_ = int(min(d - 0.5, 3.5) * 2); w = [z for z in v[1:] if z < (m + up if solo else 99) - 1] or v[1:3]; path = [w, w + w[-2:0:-1], [w[i % len(w)] for i in (0, 2, 1, 3, 2, 1)], w[::-1]][rng.integers(4)]
                                for i in range(min(n_, len(path))): G.n(at(x + 0.5 + 0.5 * i), path[i], (0.36 - 0.02 * i) * a)
                    elif how == 'thumb':
                        for x, m, d, _ in row:
                            if b <= x < e and d >= 1.5:
                                for r0, g0 in ((0.75, 0.34), (2, 0.26)):
                                    if d > r0 + 0.7: [G.n(at(x + r0) + 0.02 * i, z, g0 * a) for i, z in enumerate(v[-3:])]
                    elif how == 'arp':
                        pat = o['pat'] or ['0123', '0213', '012321', '0321', '0231', '021323'][rng.integers(6)]; q = b; i = 0; sub = (1 / (3 if len(pat) == 6 else 4)) if bt > 0.62 else 0.5
                        while q < e - 0.02:
                            z = int(pat[i % len(pat)]); beat0 = i % len(pat) == 0
                            if z == 0: G.n(at(q) - 0.008, v[0] if (i // len(pat)) % 2 == 0 or len(v) < 5 else v[1], (0.74 if beat0 else 0.5) * a, 'thumb')
                            elif round(q, 3) not in starts: w = v[min(len(v) - 1, z + 1)]; w = w if w < top(q) - 1 else v[1 + z % 2]; G.n(at(q), w, 0.40 * a * (1 - 0.05 * (i % 4)))
                            q += sub; i += 1
                    elif how == 'trem':
                        q = b; i = 0
                        while q < e - 0.3: G.n(at(q), [v[0], v[2], v[1], v[2]][i % 4], (0.72 if i % 4 == 0 else 0.5) * a, 'thumb'); q += 0.5 if bt > 0.7 else 1; i += 1
                    elif how == 'ras' and not o['compas']: s.ras(G, at(b), v, 0.8 * a, cut=k % 2 == 1)
            if o['compas']: s.compas(take, G, at, nb, ch_at, V_, o, arc, how)
            if o['march']:
                for q in range(int(nb)):
                    b4, b8 = q % 4, q % 8
                    if b4 in (0, 2): take.hit('bombo', at(q), (0.9 if b4 == 0 else 0.55) * dyn)
                    if o['march'] > 1:
                        take.hit('ronco', at(q), (0.62 if b4 == 0 else 0.42) * dyn)
                        if b4 in (1, 3): [take.hit('ronco', at(q + x), y * dyn) for x, y in ((0.5, 0.26), (0.75, 0.34))]
                        if b8 == 7: [take.hit('ronco', at(q + 0.0833 * i), (0.16 + 0.026 * i) * dyn) for i in range(12)]
                        if b8 == 3: [take.hit('ronco', at(q + 1) - 0.05 * i, 0.3 * dyn) for i in (2, 1)]
            # ---- how the phrase closes
            end = at(nb); c = chords[-1][1]; v = V_(c); cl = o['close']
            if o['acc'] and how != 'org' and cl != 'none':
                tl = at(row[-1][0] + min(1.0, row[-1][2] * 0.45)) if row else end - bt
                if cl == 'roll': [G.n(tl + 0.075 * i, z, 0.46 * dyn * (1 - 0.05 * i)) for i, z in enumerate(v[:5]) if not (solo and how != 'thumb' and z >= row[-1][1] + up - 1)]
                elif cl == 'cut': x = end - 0.1; s.ras(G, x, v, 0.72 * dyn, cut=True); take.hit('golpe', x + 0.62, 0.8 * dyn)
                elif cl == 'ras': s.ras(G, tl, v, 0.66 * dyn)
                elif cl == 'run':
                    m = row[-1][1] + up; m = m + 12 if m < 57 else m; notes = [s.step(m, i, c) for i in range(6, 0, -1)] if rng.random() < 0.5 else [s.step(m, -5 + i, c) for i in range(5)] + [s.step(m, 1, c)]; x = end - 0.1
                    for i, z in enumerate(notes): G.n(x + 0.098 * i, z, (0.5 + 0.05 * i) * dyn, 'mel')
                    x += 0.098 * len(notes); G.n(x + 0.02, m, 0.86 * dyn, 'mel'); G.n(x + 0.01, v[0], 0.7 * dyn, 'thumb'); end = x + 2.0
                elif cl == 'harm': [G.n(end - 0.4 + 0.42 * i, z, 0.5 * dyn, 'harm') for i, z in enumerate([76, 71, 83][: 2 + int(rng.integers(2))])]; end += 0.9
                elif cl == 'golpe': take.hit('golpe', end, 0.7 * dyn)
            if last and o['acc']: [G.n(end + 0.4 + 0.13 * i, z, 0.42 * dyn) for i, z in enumerate(v)]; end += 3.0
            rest = 0 if strict and o['rest'] == 1.2 else o['rest'] * rng.uniform(0.85, 1.2); nxt = end + rest
            for w, txt in (o['line'] or {}).items():  # a slow second voice, stretched over the phrase
                n_, r_ = read(txt)[0]; [take.note(w, at(q * nb / n_), m, at((q + d) * nb / n_) - at(q * nb / n_) + 0.25, 0.62 * dyn) for q, m, d, _ in r_]
            for q, m in o['bell'] or []: take.note('bell', at(q), m, 9, 0.7 * dyn)
            if o['lv']:
                bd = [(at(b), c) for b, c in chords] if o['bed'] == 'follow' else [(t, o['bed'] or s.tonic)]; bd = [(x, c, bd[i + 1][0] if i + 1 < len(bd) else nxt) for i, (x, c) in enumerate(bd)]
                for x, c, e in bd:
                    if beds and beds[-1][1] == c and beds[-1][3] == o['lv'] and x - beds[-1][2] < 0.1: beds[-1][2] = e
                    else: beds.append([x, c, e, o['lv'], dyn])
            t = nxt; marks.append(round(end + (nxt - end) * 0.4, 1))
        s.marks = marks; G.render(); vo = [50, 55, 59, 62]
        bows = []
        for x, c, e, lv, dyn in beds:  # no bow lasts for ever: a long chord is taken over by a new one every twelve seconds or so
            k = max(1, int(round((e - x) / 12.5)))
            for i in range(k): bows.append((x + (e - x) * i / k - (1.0 if i else 0), c, x + (e - x) * (i + 1) / k, lv, dyn))
        for x, c, e, lv, dyn in bows:  # the bed: it changes when it must, and takes its time
            r = midi(CH[c][1].split()[0]); r = r - 12 if r >= 40 else r; vo = lead_voices(vo, CH[c][0]); w = sorted(vo); d = e - x + 1.0; g = 0.55 + 0.35 * dyn
            take.note('cb', x, r, d, 0.85 * g); take.note('cel', x + 0.2, r + 12, d, 0.62 * g)
            if lv >= 2: take.note('ped', x, r, d, 0.62 * g); take.note('cel', x + 0.5, w[0] if w[0] < 58 else w[0] - 12, d - 0.4, 0.5 * g)
            if lv >= 3: [take.note('orgf', x + 0.05, z, d - 0.2, 0.5 * g) for z in w[:3]]
            if lv >= 4: [take.note('vla', x + 0.4, z, d - 0.2, 0.5 * g) for z in w[1:3]]
        return t

    def ras(s, G, t, v, a, cut=False, n=4):
        """Rasgueado: the fingers open one after another, the last stroke is the loud one; the hand may fall on the strings straight after."""
        dt = 0.062
        for k in range(n):
            w = v if k % 2 == 0 else v[::-1]
            for i, z in enumerate(w[-5:] if k < n - 1 else w): G.n(t + k * dt + i * (0.007 if k < n - 1 else 0.011), z, a * (0.42 + 0.5 * k / (n - 1)) * (0.92 - 0.05 * i), 'ras')
        if cut: G.damp(t + n * dt + 0.26)
    def compas(s, take, G, at, nb, c_at, V_, o, arc, how):
        """Soleá por bulería: the twelve, accents on 3 6 8 10 12."""
        kind = o['compas']
        for q in range(int(nb)):
            p = q % 12 + 1; acc = p in (3, 6, 8, 10, 12); a = arc(q); v = V_(c_at(q)); take.hit('palma', at(q), (0.85 if acc else 0.4) * a)
            if kind > 1 and p in (1, 2, 7, 8, 9, 10, 11): take.hit('palma', at(q + 0.5), 0.34 * a)
            if p in (1, 3, 7, 10): take.hit('caj', at(q), (0.9 if p in (3, 10) else 0.7) * a)
            if p in (6, 8, 12): take.hit('cajs', at(q), 0.9 * a)
            if kind > 1 and p in (2, 5, 9, 11): take.hit('cajs', at(q + 0.5), 0.45 * a)
            if kind > 1 and p in (1, 4, 7, 10): take.hit('drum', at(q), 0.75 * a)
            if kind > 2: r = v[0] if v[0] >= 40 else v[0] + 12; [take.note('celsp', at(q + x), r if x == 0 or p % 3 else r + 1, 0.2, (0.9 if acc and x == 0 else 0.6) * a) for x in (0, 0.5)]
            if o['acc'] and how not in ('ras', 'arp', 'trem') and p in (3, 6, 10): s.ras(G, at(q) - 0.19, v, (0.62 if p != 6 else 0.5) * a, cut=p != 10)
            if o['acc'] and how == 'ras':
                if acc: s.ras(G, at(q) - 0.19, v, 0.7 * a, cut=p in (6, 12))
                elif p != 11:
                    [G.n(at(q) + 0.011 * i, z, 0.44 * a, 'ras') for i, z in enumerate(v[-4:])]
                    if p in (2, 5, 9): G.damp(at(q + 0.5))
    def vary(s, row, amount, rng, ch_at):
        """When a line comes back it is not the same line: held notes turn round their neighbour, leaps are filled, notes arrive late."""
        out = []
        for j, (q, m, d, o) in enumerate(row):
            c = ch_at(q); after = row[j + 1][1] if j + 1 < len(row) else None
            if d >= 1 and rng.random() < amount:
                k = rng.integers(5)
                if k == 0: out += [[q, m, d - 0.5, o], [q + d - 0.5, s.step(m, 1, c), 0.25, 0], [q + d - 0.25, m, 0.25, 0]]; continue
                if k == 1 and after and abs(after - m) > 2: z = 1 if after > m else -1; out += [[q, m, d - 0.5, o], [q + d - 0.5, s.step(m, z, c), 0.25, 0], [q + d - 0.25, s.step(after, -z, c), 0.25, 0]]; continue
                if k == 2: out += [[q, s.step(m, 1, c), 0.25, 0], [q + 0.25, m, d - 0.25, 0]]; continue
                if k == 3 and d >= 1.5: out += [[q, s.step(m, -2, c), 0.25, 0], [q + 0.25, s.step(m, -1, c), 0.25, 0], [q + 0.5, m, d - 0.5, 0]]; continue
                if k == 4: out.append([q, m, d, 1]); continue
            out.append([q, m, d, o])
        return out
    def seconds(s):
        o = lambda p: p[2] if len(p) > 2 else {}
        return sum(s.lines[p[0]][0] * s.beat * o(p).get('beat', 1) * (1.0 if o(p).get('compas') or o(p).get('march') else 1.05) + (o(p).get('rest', 0 if o(p).get('compas') or o(p).get('march') else 1.2)) + (0.8 if o(p).get('close') in ('run', 'harm') else 0) for p in s.plan) + 4
    def render(s):
        global TAKE; take = TAKE = Take(s.seconds() * 1.2 + 25, zlib.crc32(s.name.encode()) + s.seed); end = s.play(take); return take.master(end + 2, s.wet, s.tail, s.dry, s.lufs, lead=s.lead)


def write_marks(name, marks):
    """js/marks.js: one line a piece, the ends of its phrases in seconds."""
    path = os.path.normpath(os.path.join(HERE, '../../js/marks.js')); rows = dict(re.findall(r'^  (\w+): (\[.*\]),$', open(path).read(), re.M)) if os.path.exists(path) else {}
    rows[name] = '[' + ', '.join(f'{m:g}' for m in marks) + ']'
    with open(path, 'w') as f: f.write('// Where each piece of music takes a breath, in seconds: the ends of its phrases. Written by tools/music/make_music.py; not to be edited.\nexport const MARKS = {\n' + ''.join(f'  {k}: {v},\n' for k, v in sorted(rows.items())) + '};\n')


def main():
    global ROOT
    a = sys.argv[1:]; wavs = None
    if '--samples' in a: i = a.index('--samples'); ROOT = a[i + 1]; del a[i:i + 2]
    if '--wav' in a: i = a.index('--wav'); wavs = a[i + 1]; del a[i:i + 2]
    sys.path.insert(0, HERE); sys.modules.setdefault('make_music', sys.modules['__main__']); from scores import PIECES, LAYERS
    if '--check' in a:
        for p in PIECES.values(): [print(x) for x in p.check()]; print(f'{p.name:10s} about {p.seconds():4.0f} s')
        return
    os.makedirs(OUT, exist_ok=True); names = a or [*PIECES, *LAYERS]
    if len(names) > 1:  # one process a piece: a piece takes over a gigabyte, and this way all of it comes back
        for name in names: subprocess.run([sys.executable, os.path.abspath(__file__), name, '--samples', ROOT, *(['--wav', wavs] if wavs else [])], check=False)
        return
    for name in names:
        y = PIECES[name].render() if name in PIECES else LAYERS[name](Take); w = os.path.join(wavs or tempfile.gettempdir(), name + '.wav'); sf.write(w, y.astype(np.float32), SR, subtype='PCM_16')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a', '96k', '-joint_stereo', '1', os.path.join(OUT, name + '.mp3')], check=True); wavs or os.remove(w)
        if name in PIECES and not name.startswith('st_'): write_marks(name, PIECES[name].marks)
        print(f'{name:10s} {len(y) / SR:5.1f} s  peak {20 * np.log10(np.abs(y).max()):5.1f} dB' + (f'   bed moved {TAKE.bal:+.1f} dB' if getattr(TAKE, 'bal', None) is not None else ''), flush=True)


if __name__ == '__main__': main()
