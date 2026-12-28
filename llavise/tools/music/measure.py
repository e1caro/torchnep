"""Measures the finished pieces: python measure.py [folder of mp3]. Needs librosa as well. Length, loudness, peak, range, share of the energy by band,
seconds for the last sound to die away, onsets a second, and the five strongest notes (to see that a piece is in its key)."""
import sys,glob,os,numpy as np,librosa
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); from make_music import loudness,SR
for f in sorted(glob.glob((sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'../../assets/music'))+'/*.mp3')):
    y,sr=librosa.load(f,sr=SR,mono=False); m=y.mean(0); S=np.abs(librosa.stft(m,n_fft=4096))**2; fr=librosa.fft_frequencies(sr=sr,n_fft=4096); b=lambda a,c:100*S[(fr>=a)&(fr<c)].sum()/S.sum()
    e=librosa.feature.rms(y=m,frame_length=8192,hop_length=2048)[0]; db=20*np.log10(e+1e-9); i=len(db)-1
    while i>0 and db[i]<-68: i-=1
    k=i-int(1.6*sr/2048); j=max(0,k-int(3.0*sr/2048)); sl=np.polyfit(np.arange(j,k)*2048/sr,db[j:k],1)[0] if k-j>5 else -1; r=librosa.resample(m,orig_sr=sr,target_sr=22050); on=len(librosa.onset.onset_detect(y=r,sr=22050))
    C=librosa.feature.chroma_cqt(y=r,sr=22050,norm=None).sum(1); N='C C# D Eb E F F# G Ab A Bb B'.split()
    print(f"{os.path.basename(f)[:-4]:10s} {len(m)/sr:4.0f}s {loudness(y.T):6.1f} LUFS pk {20*np.log10(np.abs(y).max()):5.1f} rms {db.mean():6.1f} rng {np.percentile(db,95)-np.percentile(db,10):4.1f} | <80 {b(0,80):4.1f} 80-150 {b(80,150):4.1f} 150-600 {b(150,600):4.1f} 600-2k {b(600,2000):4.1f} 2k+ {b(2000,2e4):4.1f} | tail {-60/sl if sl<0 else 0:4.1f}s on/s {on/(len(m)/sr):3.1f} | {' '.join(N[q] for q in np.argsort(-C)[:5])}")
