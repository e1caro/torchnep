"""The choir, note by note, out of MuseScore_General (MIT): muestras/coro/{aah,ooh}/<note>.wav"""
import os, sys, time, numpy as np, soundfile as sf, tinysoundfont as tsf
N = 'C C# D D# E F F# G G# A A# B'.split(); R = 'muestras/coro/'; t = time.time(); s = tsf.Synth(samplerate=44100); i = s.sfload(R + 'ms.sf3'); print('loaded', round(time.time() - t, 1), flush=True)
for name, prog in (('aah', 52), ('ooh', 53)):
    os.makedirs(R + name, exist_ok=True); s.program_select(0, i, 0, prog)
    for m in range(38, 82, 2):
        s.noteon(0, m, 96); b = np.frombuffer(bytes(s.generate(44100 * 6)), np.float32).reshape(-1, 2).copy(); s.sounds_off_all() if hasattr(s, 'sounds_off_all') else s.noteoff(0, m); s.generate(44100 * 2); sf.write(f'{R}{name}/{name}_{N[m % 12]}{m // 12 - 1}.wav', b, 44100)
    print(name, b.shape, float(np.abs(b).max()), round(time.time() - t, 1), flush=True)
