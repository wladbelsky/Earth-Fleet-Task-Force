"""is there a choir, all the way through, and with the instruments (not alone)? CLAP over 10 s windows every 10 s"""
import sys, glob, os, subprocess, numpy as np, torch
FF = "D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
from transformers import ClapModel, ClapProcessor
M='D:/ace_step/hf/clap_fixed'; m=ClapModel.from_pretrained(M).eval().cuda(); p=ClapProcessor.from_pretrained(M)
PR={'choir':('epic orchestral music with a large choir singing','epic orchestral music, instrumental, no voices'),'alone':('a cappella choir without instruments','choir singing together with a full orchestra and drums'),'epic':('epic orchestral battle music','calm relaxing ambient music')}
with torch.no_grad():
    t=p(text=[s for a in PR.values() for s in a],return_tensors='pt',padding=True).to('cuda'); te=torch.nn.functional.normalize(m.get_text_features(**t),dim=-1)
    for f in sorted(glob.glob(sys.argv[1])):
        y=np.frombuffer(subprocess.run([FF,'-nostdin','-v','error','-i',f,'-ac','1','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32)
        W=480000; xs=[y[i:i+W]*(0.1/(np.sqrt(np.mean(y[i:i+W]**2))+1e-9)) for i in range(0,len(y)-W+1,W)]
        a=p(audios=xs,sampling_rate=48000,return_tensors='pt').to('cuda'); e=torch.nn.functional.normalize(m.get_audio_features(**a),dim=-1)
        s=(e@te.T).cpu().numpy()*100; c=s[:,0]-s[:,1]; al=s[:,2]-s[:,3]
        print(os.path.basename(f),'choir %.1f (low third %.1f)'%(c.mean(),np.percentile(c,33)),'alone max %.1f'%al.max(),'epic %.1f'%(s[:,4]-s[:,5]).mean(),' '.join('%d'%x for x in c))
