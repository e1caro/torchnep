"""Make the brush-stroke sound of Sealfall from scratch: a loaded ink brush landing on paper, dragged round, running dry and lifting off.

Nothing is recorded or downloaded. The sound is built from noise shaped like a real stroke: the soft press of the wet tip, the hiss of
bristles on paper that rises and falls with the speed of the hand, the grain of the paper as small ticks, and a dry scratch where the
ink runs out. Every take comes from a fixed seed, so a new run gives the same sounds.

Writes WAV files to the folder given (default: sealfall/tools/brush_takes), one per take:
    soft   wet sumi stroke, low and round
    dry    dry bristles, more paper grain and scratch at the end
    sweep  fast, heavy calligraphy sweep with a firm landing
    quiet  very light, close and intimate

usage:
    python sealfall/tools/make_brush_sound.py [OUT_FOLDER] [--only NAME] [--length SECONDS]
    python sealfall/tools/make_brush_sound.py --help
"""
import argparse
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100

TAKES = {
    "soft": dict(seed=11, length=1.25, band=(700, 2600), grain=0.35, dry=0.35, land=0.9, wet=0.8, peak=0.48),
    "dry": dict(seed=23, length=1.2, band=(1400, 5200), grain=1.0, dry=1.0, land=0.45, wet=0.3, peak=0.55),
    "sweep": dict(seed=37, length=0.95, band=(900, 4200), grain=0.6, dry=0.6, land=1.3, wet=0.6, peak=0.42),
    "quiet": dict(seed=5, length=1.3, band=(1100, 3600), grain=0.5, dry=0.5, land=0.5, wet=0.5, peak=0.55),
}


def band(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "bandpass", fs=SR, output="sos"), x)


def smooth(rng, n, knots):
    k = np.linspace(0, 1, knots)
    return np.interp(np.linspace(0, 1, n), k, rng.uniform(-1, 1, knots))


def speed_curve(t, peak):
    rise = np.clip(t / peak, 0, 1)
    fall = np.clip((1 - t) / (1 - peak), 0, 1)
    return np.where(t < peak, np.sin(rise * np.pi / 2) ** 1.6, np.sin(fall * np.pi / 2) ** 0.9)


def sweep_filter(x, centres, width=0.9, blocks=64):
    out = np.zeros_like(x)
    edges = np.linspace(0, len(x), blocks + 1).astype(int)
    win_len = 2 * (edges[1] - edges[0])
    for i in range(blocks):
        a = max(0, edges[i] - win_len // 4)
        b = min(len(x), edges[i + 1] + win_len // 4)
        c = centres[(edges[i] + edges[i + 1]) // 2]
        seg = band(x[a:b], c / (1 + width), min(c * (1 + width), SR / 2 - 100))
        w = np.hanning(b - a)
        out[a:b] += seg * w
    return out


def take(name, length=None):
    p = TAKES[name]
    rng = np.random.default_rng(p["seed"])
    dur = length or p["length"]
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    speed = speed_curve(t, p["peak"]) * (1 + 0.18 * smooth(rng, n, 9))
    ink = np.clip(1 - t ** 1.4, 0, 1)

    lo, hi = p["band"]
    centres = lo + (hi - lo) * (0.35 * speed + 0.65 * (1 - ink) * 0.8 + 0.1)
    hiss = sweep_filter(rng.standard_normal(n), centres)
    flutter = 1 + 0.25 * np.sin(2 * np.pi * np.cumsum(9 + 14 * speed) / SR) * speed
    hiss *= speed ** 1.2 * flutter * (0.55 + 0.45 * ink)

    body = band(rng.standard_normal(n), 180, 900) * speed * ink * p["wet"] * 0.55

    ticks = np.zeros(n)
    rate = (60 + 900 * p["grain"]) * speed * (0.4 + 1.4 * (1 - ink) * p["dry"])
    hits = rng.random(n) < rate / SR
    ticks[hits] = rng.uniform(0.3, 1, hits.sum()) * np.sign(rng.standard_normal(hits.sum()))
    ticks = band(ticks, 2500, 9000) * 0.9

    scratch = band(rng.standard_normal(n), 3000, 8000) * np.clip((t - 0.55) / 0.45, 0, 1) ** 1.5 * speed * p["dry"] * 0.5
    scratch *= np.clip(smooth(rng, n, 40) * 1.8, 0, 1)

    land_n = int(0.09 * SR)
    lt = np.arange(land_n) / SR
    thump = np.sin(2 * np.pi * (95 - 260 * lt) * lt) * np.exp(-lt * 45)
    press = band(rng.standard_normal(land_n), 250, 1400) * np.exp(-lt * 30)
    landing = np.zeros(n)
    landing[:land_n] = (0.5 * thump + 0.6 * press) * p["land"]

    lift_n = int(0.07 * SR)
    flick = band(rng.standard_normal(lift_n), 2000, 7000) * np.hanning(lift_n) * 0.35 * p["dry"]
    landing[n - lift_n - int(0.02 * SR):n - int(0.02 * SR)] += flick

    x = hiss + body + ticks + scratch + landing
    room = rng.standard_normal(int(0.12 * SR)) * np.exp(-np.arange(int(0.12 * SR)) / SR * 38)
    room = band(room, 300, 6000)
    x = x + 0.06 * fftconvolve(x, room)[:n] / np.max(np.abs(room))
    fade = int(0.008 * SR)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-int(0.06 * SR):] *= np.linspace(1, 0, int(0.06 * SR)) ** 2
    return (x / np.max(np.abs(x)) * 0.89).astype(np.float32)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("out", nargs="?", default=str(Path(__file__).resolve().parent / "brush_takes"))
    ap.add_argument("--only", choices=sorted(TAKES))
    ap.add_argument("--length", type=float)
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    for name in [a.only] if a.only else TAKES:
        sf.write(out / f"brush_{name}.wav", take(name, a.length), SR)
        print("wrote", out / f"brush_{name}.wav")


if __name__ == "__main__":
    main()
