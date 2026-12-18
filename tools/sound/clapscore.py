"""how much of what a text says a track has, by the CLAP music model converted right (hf/clap_fixed): clapscore.py <globs> -> clap.json
   Each track: ten-second windows every 20 s, their audio embeddings averaged; scored against prompts in pairs (it / its opposite)."""
import sys, glob, json, os, subprocess, numpy as np, torch
FF = "D:/ace_step/pytools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
from transformers import ClapModel, ClapProcessor
M = 'D:/ace_step/hf/clap_fixed'; dev = 'cuda' if torch.cuda.is_available() else 'cpu'
m = ClapModel.from_pretrained(M).eval().to(dev); p = ClapProcessor.from_pretrained(M)
PAIRS = {'brass': ('loud low brass, trombones and tuba playing the melody', 'a string orchestra playing the melody'),
         'brass_g': ('loud low brass, trombones and tuba playing the melody', 'distorted electric guitars playing the melody'),
         'epic': ('epic orchestral battle music', 'calm relaxing ambient music'),
         'orch': ('full symphony orchestra with choir', 'electric guitars, bass and drums only'),
         'guitar': ('heavy distorted metal guitars', 'orchestral music without guitars')}
with torch.no_grad():
    t = p(text=[s for a in PAIRS.values() for s in a], return_tensors='pt', padding=True).to(dev)
    te = torch.nn.functional.normalize(m.get_text_features(**t), dim=-1)
def emb(f):
    sr = 48000; y = np.frombuffer(subprocess.run([FF, '-nostdin', '-v', 'error', '-i', f, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
    # the same loudness for all: the model hears level as a quality of the music
    y = y * (0.1 / (np.sqrt(np.mean(y ** 2)) + 1e-9))
    W = 480000; xs = [y[i:i + W] for i in range(0, max(1, len(y) - W), 20 * sr)] or [y]
    with torch.no_grad():
        a = p(audios=xs, sampling_rate=48000, return_tensors='pt').to(dev)
        return torch.nn.functional.normalize(torch.nn.functional.normalize(m.get_audio_features(**a), dim=-1).mean(0), dim=-1)
R = json.load(open('clap.json')) if os.path.exists('clap.json') else {}
E = dict(np.load('clap_emb.npz')) if os.path.exists('clap_emb.npz') else {}
for g in sys.argv[1:]:
    for f in sorted(glob.glob(g)):
        e = emb(f); E[os.path.basename(f)] = e.cpu().numpy(); s = (te @ e).cpu().numpy() * 100
        R[os.path.basename(f)] = {k: round(float(s[2 * i] - s[2 * i + 1]), 2) for i, k in enumerate(PAIRS)}
        print(os.path.basename(f), R[os.path.basename(f)], flush=True)
json.dump(R, open('clap.json', 'w'), indent=0); np.savez('clap_emb.npz', **E)
