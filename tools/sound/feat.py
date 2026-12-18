"""what can be measured of a sketch: major or minor, how fast it really goes, how hard it hits"""
import sys; sys.path.insert(0,'D:/ace_step/pylib')
import sys,glob,os,json,numpy as np,librosa,warnings; warnings.filterwarnings('ignore')
MJ=np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]); MN=np.array([6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
o=[]
for f in sorted(sum((glob.glob(a) for a in sys.argv[1:]),[])):
    y,sr=librosa.load(f,sr=22050,mono=True); c=librosa.feature.chroma_cqt(y=librosa.effects.harmonic(y),sr=sr).mean(1)
    z=lambda P:max(np.corrcoef(np.roll(P,i),c)[0,1] for i in range(12)); e=librosa.onset.onset_strength(y=y,sr=sr); n=len(librosa.onset.onset_detect(onset_envelope=e,sr=sr))/(len(y)/sr)
    t=float(np.atleast_1d(librosa.feature.tempo(onset_envelope=e,sr=sr))[0]); r=librosa.feature.rms(y=y)[0]; cen=librosa.feature.spectral_centroid(y=y,sr=sr).mean()
    o.append((os.path.basename(f)[:-5],round(z(MN)-z(MJ),2),round(n,1),round(t),round(float(e.mean()),2),round(float(r.mean()),3),round(cen))); print(*o[-1],flush=True)
