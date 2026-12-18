"""the tapes -> bursts of speech: seg.py  (writes D:/ace_step/seg/<name>_<ch>.npz: 16 kHz mono + the bursts' times, level, SNR)"""
import glob,os,subprocess,sys,numpy as np
FF='D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe'; SR=16000
os.makedirs('D:/ace_step/seg',exist_ok=True)
def dec(f):
    r=subprocess.run([FF,'-v','error','-i',f,'-af','highpass=f=250,lowpass=f=3600','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,2)
def bursts(x):
    H=320; n=len(x)//H; e=np.sqrt((x[:n*H].reshape(n,H)**2).mean(1)+1e-12); db=20*np.log10(e)
    W=1500 # 30 s: the floor under this half minute
    fl=np.array([np.percentile(db[max(0,i-W):i+W],15) for i in range(0,n,100)]).repeat(100)[:n]
    if len(fl)<n: fl=np.pad(fl,(0,n-len(fl)),mode='edge')
    on=db>np.maximum(fl+9,-52); out=[]; i=0
    while i<n:
        if not on[i]: i+=1; continue
        j=i; gap=0
        while j<n and gap<28: # up to .56 s of quiet inside a phrase
            gap=0 if on[j] else gap+1; j+=1
        j-=gap
        if j-i>=30: out.append((i*H/SR,j*H/SR,float(np.median(db[i:j][on[i:j]])),float(np.median(db[i:j][on[i:j]])-fl[i]),float(on[i:j].mean())))
        i=j+1
    return out
for f in sys.argv[1:] or sorted(glob.glob('D:/ace_step/src/ia/*.mp3')+glob.glob('D:/ace_step/src/nasa/*poll*.mp3')+glob.glob('D:/ace_step/src/nasa/*liftoff*.mp3')+glob.glob('D:/ace_step/src/nasa/*splash*.mp3')+glob.glob('D:/ace_step/src/nasa/*check*.mp3')):
    nm=os.path.splitext(os.path.basename(f))[0]; a=dec(f)
    if len(a)<SR*5: continue
    c=float(np.corrcoef(a[::7,0],a[::7,1])[0,1]) if a[:,0].std()>1e-5 and a[:,1].std()>1e-5 else 9
    chs=[('M',a.mean(1))] if abs(c)>.6 and c!=9 else [(k,a[:,i]) for i,k in enumerate('LR') if a[:,i].std()>1e-4]
    for k,x in chs:
        b=bursts(x); t=sum(q[1]-q[0] for q in b); np.savez(f'D:/ace_step/seg/{nm}_{k}.npz',x=x.astype(np.float16),b=np.array(b))
        print(f'{nm}_{k}: {len(x)/SR/60:.1f} min, corr {c:.2f}, {len(b)} bursts, speech {t/60:.1f} min, snr {np.median([q[3] for q in b]) if b else 0:.0f} dB',flush=True)
