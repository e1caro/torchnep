import numpy as np, banda as B, sys
def f0(y, sr):
    y = y[int(.15*sr):int(.75*sr)].astype(float); n = len(y); X = np.fft.rfft(y*np.hanning(n), 2*n); r = np.fft.irfft(np.abs(X)**2); w = np.fft.irfft(np.abs(np.fft.rfft(np.hanning(n),2*n))**2); r = r[:n//2]/np.maximum(w[:n//2],1e-9*w[0]); r/=r[0]; a=int(sr/2400); L=np.arange(a,int(sr/38)); v=r[L]; p=[i for i in range(1,len(v)-1) if v[i]>v[i-1] and v[i]>=v[i+1]]
    if not p: return 0
    m=max(v[i] for i in p); i=next(i for i in p if v[i]>.88*m); return sr/(L[i])
for k in B.INST:
    try: b=B.bank(k)
    except SystemExit as e: print('!!',e); continue
    ks=sorted(b); d=[]
    for m in ks[::max(1,len(ks)//7)]:
        L=b[m][sorted(b[m])[-1]]; y,sr=B.mm.load(L[0]); f=f0(y,sr); d.append(round(12*np.log2(f/440)+69-m) if f else 99)
    print(f'{k:6s} {len(ks):3d} notes {ks[0]}-{ks[-1]} layers {sorted(b[ks[len(ks)//2]])} off by {d}')
import glob, os
for k,(p,*_) in B.HITS.items():
    if p[0]!='*': print(k, len(glob.glob(os.path.join(glob.escape(B.ROOT),p))), end='; ')
print('cajon', [len(x) for x in B.cajon()])
