import glob,os,sys,json,numpy as np,torch
os.environ['HF_HUB_OFFLINE']='1'
from transformers import WhisperForConditionalGeneration as W,WhisperProcessor as P
m=W.from_pretrained('D:/ace_step/hf/whisper',torch_dtype=torch.float16).cuda().eval(); p=P.from_pretrained('D:/ace_step/hf/whisper'); SR=16000
for f in sys.argv[1:] or sorted(glob.glob('D:/ace_step/seg/*.npz')):
    o=f.replace('.npz','.json')
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): continue
    z=np.load(f); x=z['x'].astype(np.float32); b=z['b']; R=[]
    B=[q for q in b if q[1]-q[0]>=.8]
    for i in range(0,len(B),8):
        bb=B[i:i+8]; a=[]
        for s in bb:
            y=x[int(s[0]*SR):int(min(s[1],s[0]+29)*SR)]; a.append(y/(np.abs(y).max()+1e-6)*.7)
        F=p(a,sampling_rate=SR,return_tensors='pt').input_features.half().cuda()
        with torch.no_grad(): g=m.generate(F,max_new_tokens=200,output_scores=True,return_dict_in_generate=True)
        sc=m.compute_transition_scores(g.sequences,g.scores,normalize_logits=True).float().cpu().numpy(); sc=np.where(np.isfinite(sc),sc,0)
        for s,t,c in zip(bb,p.batch_decode(g.sequences,skip_special_tokens=True),sc): R.append([round(float(s[0]),2),round(float(s[1]),2),round(float(s[2]),1),round(float(s[3]),1),round(float(c.mean()),2),t.strip()])
    json.dump(R,open(o,'w')); print(os.path.basename(f),len(R),flush=True)
