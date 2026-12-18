import glob, os, numpy as np, torch, soundfile as sf
from scipy.signal import resample_poly
os.environ['HF_HUB_OFFLINE'] = '1'
from transformers import WhisperForConditionalGeneration as W, WhisperProcessor as P
m = W.from_pretrained('D:/ace_step/hf/whisper', torch_dtype=torch.float16).cuda().eval(); p = P.from_pretrained('D:/ace_step/hf/whisper')
for f in sorted(glob.glob('D:/ace_step/out/packs/voice_done_*.wav')):
    y, sr = sf.read(f, dtype='float32'); y = resample_poly(y, 320, 441).astype(np.float32)
    i = p(y, sampling_rate=16000, return_tensors='pt').input_features.cuda().half()
    t = p.batch_decode(m.generate(i), skip_special_tokens=True)[0]
    print(os.path.basename(f), round(len(y) / 16000, 2), 's |', t.strip())
