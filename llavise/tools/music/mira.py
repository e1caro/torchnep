"""A look at a piece: how loud each second is, where its weight lies, and its colours.  mira.py <wav ...> --png out.png"""
import sys, numpy as np, soundfile as sf, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy.signal import stft
a = sys.argv[1:]; png = a[a.index('--png') + 1] if '--png' in a else 'mira.png'; F = [x for x in a if x.endswith(('.wav', '.mp3', '.flac'))]
fig, ax = plt.subplots(len(F), 1, figsize=(15, 3.2 * len(F)), squeeze=False); BANDS = [(30, 80), (80, 160), (160, 320), (320, 640), (640, 1280), (1280, 2560), (2560, 5120), (5120, 10240), (10240, 16000)]
for i, f in enumerate(F):
    y, sr = sf.read(f, always_2d=True); m = y.mean(1); fr, t, Z = stft(m, sr, nperseg=8192, noverlap=6144); P = np.abs(Z) ** 2; e = [10 * np.log10(P[(fr >= lo) & (fr < hi)].sum(0).mean() + 1e-15) for lo, hi in BANDS]; e = np.array(e) - max(e); n = sr; k = len(m) // n; r = 10 * np.log10((y[:k * n] ** 2).mean(1).reshape(k, n).mean(1) + 1e-12); w = np.corrcoef(y.T)[0, 1]
    print(f, 'bands', ' '.join(f'{int(lo)}:{x:.0f}' for (lo, _), x in zip(BANDS, e)), '| rms every 5 s', ' '.join(f'{x:.0f}' for x in r[::5]), f'| left-right {w:.2f}, crest {20*np.log10(np.abs(y).max()) - 10*np.log10((y**2).mean()):.0f} dB')
    ax[i, 0].imshow(10 * np.log10(P[(fr < 9000)] + 1e-12), origin='lower', aspect='auto', extent=[0, t[-1], 0, 9], vmin=-95, vmax=-30, cmap='magma'); ax[i, 0].set_title(f.split('/')[-1], fontsize=9)
plt.tight_layout(); plt.savefig(png, dpi=70)
