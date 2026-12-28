import sys, glob, os, numpy as np, librosa
MAJ = np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]); MIN = np.array([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
N = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B']
for f in sorted(glob.glob(sys.argv[1] + '/*.mp3') + glob.glob(sys.argv[1] + '/*.wav')):
    y, sr = librosa.load(f, sr=22050, mono=True)
    tempo = float(np.atleast_1d(librosa.beat.beat_track(y=y, sr=sr)[0])[0])
    ch = librosa.feature.chroma_cqt(y=y, sr=sr).mean(axis=1)
    best = max(((np.corrcoef(np.roll(P, k), ch)[0, 1], N[k] + m) for k in range(12) for P, m in ((MAJ, ' maj'), (MIN, ' min'))))
    rms = librosa.feature.rms(y=y)[0]; db = 20 * np.log10(np.maximum(rms, 1e-6))
    cen = librosa.feature.spectral_centroid(y=y, sr=sr)[0].mean()
    on = librosa.onset.onset_detect(y=y, sr=sr); S = np.abs(librosa.stft(y)) ** 2; fr = librosa.fft_frequencies(sr=sr)
    band = lambda a, b: S[(fr >= a) & (fr < b)].sum() / S.sum() * 100
    h, p = librosa.effects.hpss(y); perc = float((p ** 2).sum() / ((h ** 2).sum() + (p ** 2).sum()) * 100)
    print(f"{os.path.basename(f):10s} {len(y)/sr:5.1f}s tempo~{tempo:5.1f} key~{best[1]:7s}({best[0]:.2f}) rms {db.mean():6.1f}dB range {np.percentile(db,95)-np.percentile(db,10):4.1f}dB peak {20*np.log10(np.abs(y).max()):5.1f} centroid {cen:5.0f}Hz onsets/s {len(on)/(len(y)/sr):4.1f} percussive {perc:4.1f}% bands <150:{band(0,150):4.1f} 150-600:{band(150,600):4.1f} 600-2k:{band(600,2000):4.1f} 2k+:{band(2000,11025):4.1f}")
