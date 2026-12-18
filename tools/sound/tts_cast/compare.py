"""Ours against the real voices, phrase by phrase in the finished packs: noise between words, band, crest, flatness."""
import json, sys
import numpy as np, soundfile as sf
P = "D:/ace_step/out/packs/"; SR = 22050
idx = json.load(open(P + "radio.json"))
B = [(0,300),(300,600),(600,1200),(1200,2000),(2000,2700),(2700,3500),(3500,5000),(5000,8000)]
def stats(y):
    n = 441; m = len(y)//n
    e = 20*np.log10(np.sqrt((y[:m*n].reshape(m,n)**2).mean(1))+1e-6)
    S = np.abs(np.fft.rfft(y[:len(y)//1024*1024].reshape(-1,1024)*np.hanning(1024),axis=1))**2
    f = np.fft.rfftfreq(1024,1/SR); fr = S.sum(1); q = S[fr<=np.percentile(fr,15)].mean(0); L = S.mean(0)
    b = lambda s: [10*np.log10(s[(f>=a)&(f<c)].sum()/s.sum()+1e-9) for a,c in B]
    return [np.percentile(e,95), np.percentile(e,95)-np.percentile(e,10), np.percentile(e,95)-np.percentile(e,50), 20*np.log10(np.abs(y).max()/np.sqrt((y**2).mean())+1e-9), *b(L), *b(q)]
for k in ("calm","calm_ours","fight","fight_ours"):
    A=[]
    for f,runs in idx[k][:12]:
        y,_=sf.read(P+f+".wav",dtype="float32")
        for r in runs:
            for a,l in r:
                s=y[int(a*SR/1000):int((a+l)*SR/1000)]
                if len(s)>SR*.8: A.append(stats(s))
    A=np.array(A); print(k,len(A)); 
    print("  p95 dB, over quiet(p10), over median, crest:", np.round(np.median(A[:,:4],0),1), " quiet spread p20/p80", np.round(np.percentile(A[:,1],[10,20,80,90]),1))
    print("  band whole ", np.round(np.median(A[:,4:12],0),1)); print("  band quiet ", np.round(np.median(A[:,12:],0),1))
