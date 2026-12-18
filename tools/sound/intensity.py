"""how hard each fight track drives: onset flux (broad band), beats of the low end, brightness, how steady the loud is. -> a rank"""
import glob, os, subprocess
import numpy as np
FF='D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe'; A='C:/Users/wladbelsky/Desktop/Earth-Fleet-Task-Force/assets/audio/'
rows=[]
for f in sorted(glob.glob(A+'fight_*.mp3')):
    y=np.frombuffer(subprocess.run([FF,'-loglevel','error','-i',f,'-ac','1','-ar','22050','-f','f32le','-'],capture_output=True).stdout,np.float32)
    S=np.abs(np.lib.stride_tricks.sliding_window_view(y,1024)[::512]*np.hanning(1024)); 
    S=np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(y,1024)[::512]*np.hanning(1024),axis=1)); fr=np.fft.rfftfreq(1024,1/22050)
    L=np.log1p(20*S); flux=np.maximum(np.diff(L,axis=0),0).mean(1); low=np.maximum(np.diff(L[:,fr<150],axis=0),0).mean(1)
    e=np.sqrt((S**2).sum(1)); db=20*np.log10(e+1e-6); sec=lambda x:x[:len(x)//430*430].reshape(-1,430).mean(1)
    p=sec(flux); d=sec(db[1:])
    cen=(S*fr).sum()/S.sum()
    rows.append([os.path.basename(f)[6:-4],len(y)/22050,flux.mean(),low.mean(),cen,np.percentile(d,90)-np.percentile(d,20),np.percentile(p,20),np.percentile(p,90)])
X=np.array([r[2:] for r in rows]); z=(X-X.mean(0))/X.std(0); s=z[:,0]+.6*z[:,1]+.5*z[:,2]-.5*z[:,3]+.6*z[:,4]
for i in np.argsort(s): print(f"{s[i]:6.2f} {rows[i][0]:24s} {rows[i][1]:5.0f}s flux {rows[i][2]:.3f} low {rows[i][3]:.3f} bright {rows[i][4]:.0f} range {rows[i][5]:.1f} quiet-part flux {rows[i][6]:.3f}")
