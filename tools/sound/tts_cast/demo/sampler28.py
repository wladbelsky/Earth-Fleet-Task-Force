import json, numpy as np, soundfile as sf, subprocess
D="D:/ace_step/tts_cast/"; FF="D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
I=json.load(open(D+"items.json")); T=json.load(open(D+"tags_new.json")); old=json.load(open(D+"tags_before_stage28.json"))
seen=set(); runs=[]
for mood in ("calm","fight"):
    rs=sorted({it["run"] for it in I.values() if it["mood"]==mood and f"{mood}_{it['run']}" in T and f"{mood}_{it['run']}" not in old})
    for r in rs:
        tag=T[f"{mood}_{r}"]
        if tag in seen or tag=="trade:cov": continue
        seen.add(tag); runs.append((tag,[it for it in sorted(I.values(),key=lambda x:x["id"]) if it["mood"]==mood and it.get("run")==r]))
for k in ("build","handover"):
    runs.append(("voice:"+k,[I[f"voice_{k}_1"]]))
SR=22050; beep=np.concatenate([0.25*np.sin(2*np.pi*1000*np.arange(int(.12*SR))/SR), np.zeros(int(.4*SR))])
out=[]; lines=[]
for n,(tag,its) in enumerate(runs,1):
    out+= [np.zeros(int(.6*SR)), beep]
    for it in its:
        y,_=sf.read(D+"aired/"+it["id"]+".wav",dtype="float32"); out+=[y,np.zeros(int(.3*SR))]
    lines.append(f"{n}. {tag}: " + " / ".join(it["text"] for it in its))
y=np.concatenate(out); sf.write(D+"demo/stage28.wav",y,SR)
subprocess.run([FF,"-y","-loglevel","error","-i",D+"demo/stage28.wav","-b:a","128k",D+"demo/stage28_radio.mp3"])
open(D+"demo/stage28.txt","w",encoding="utf-8").write("\n".join(lines)); print(len(runs), round(len(y)/SR), "s"); print("\n".join(lines))
