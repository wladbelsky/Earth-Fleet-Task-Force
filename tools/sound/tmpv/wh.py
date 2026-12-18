import glob, os, sys, numpy as np, torch, soundfile as sf
from scipy.signal import resample_poly
os.environ['HF_HUB_OFFLINE'] = '1'
from transformers import WhisperForConditionalGeneration as W, WhisperProcessor as P
m = W.from_pretrained('D:/ace_step/hf/whisper', torch_dtype=torch.float16).cuda().eval(); p = P.from_pretrained('D:/ace_step/hf/whisper')
for f in sorted(sum([glob.glob(g) for g in sys.argv[1:]], [])):
    y, sr = sf.read(f, dtype='float32'); y = y if y.ndim == 1 else y.mean(1); y = resample_poly(y, 16000, sr).astype(np.float32)[:16000 * 30]
    i = p(y, sampling_rate=16000, return_tensors='pt').input_features.cuda().half()
    print(os.path.basename(f), round(len(y) / 16000, 1), 's |', p.batch_decode(m.generate(i), skip_special_tokens=True)[0].strip())
