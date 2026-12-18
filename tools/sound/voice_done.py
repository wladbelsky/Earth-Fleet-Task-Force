"""answers for a mission done: real voices that say a job is well done (NASA's tapes, air traffic control) -> out/packs/voice_done_N.wav
   voice_done.py list | make <keys...>"""
import sys, glob, json, re, os, numpy as np, soundfile as sf
sys.argv, ARGS = sys.argv[:1], sys.argv[1:]
sys.path.insert(0, "D:/ace_step")
import packs3 as P
from scipy.signal import butter, sosfilt, resample_poly
WIN = re.compile(r"\b(good job|nice job|great job|good work|nice work|great work|well done|outstanding|excellent|beautiful|magnificent|fantastic|tremendous|nice going|good going|good show|good shot|nice shot|right on|right on the money|mission accomplished|that's it|we did it|we made it|you did it|congratulations|super job|good one|nice one|that did it|perfect|right in there|very nice|real nice|looks good|looking good|that looks great|that was great|great show|beautiful job)\b", re.I)
pool = []
for f in sorted(glob.glob('D:/ace_step/seg/*.json')):
    n = os.path.basename(f)[:-5]
    if any(k in n for k in P.SKIP): continue
    x = None
    for a, b, lev, snr, conf, t in json.load(open(f)):
        if not .6 < b - a < 4 or conf < -.7 or snr < 11 or not WIN.search(t) or P.BAD2.search(t) or len(t.split()) > 9: continue
        if x is None: x = np.load(f.replace('.json', '.npz'))['x']
        pool.append((f'{n}@{a:.2f}', a, b, t, x, snr, conf))
for a, b, ws, bad, pi, t, hide in P.A:
    if .6 < b - a < 4 and WIN.search(t) and not hide and bad < .1 and len(t.split()) <= 9: pool.append((f'atc@{a:.2f}', a, b, t, P.AX, 20, 0))
out = []
for k, a, b, t, x, snr, conf in pool:
    h = P.f0(sosfilt(butter(2, [90, 900], 'band', fs=P.SR, output='sos'), np.clip(x[int(a * P.SR):int(b * P.SR)].astype(np.float32), -1, 1)) * 6)
    out.append((k, round(h), snr, round(conf, 2), round(b - a, 1), t))
if ARGS[:1] == ['list']:
    for o in sorted(out, key=lambda o: (o[1] == 0 or o[1] > 165, -o[2])): print(o)
elif ARGS[:1] == ['make']:
    keys = ARGS[1:]; V = [v for v in json.load(open(P.OUT + 'voice.json')) if v[1] != 'done']
    for f in glob.glob(P.OUT + 'voice_done_*.wav'): os.remove(f)
    for i, key in enumerate(keys, 1):
        p = next((p for p in pool if p[0] == key), None)
        if p is None:  # a source the radio skips (SKIP) or a phrase the WIN pattern does not take: straight from its segments
            n, a0 = key.split('@'); f = f'D:/ace_step/seg/{n}.json'
            s = next(s for s in json.load(open(f)) if abs(s[0] - float(a0)) < .01); p = (key, s[0], s[1], s[5], np.load(f.replace('.json', '.npz'))['x'], s[3], s[4])
        k, a, b, t, x, snr, conf = p
        y = P.voice((0, '', a, b, '', x, [], 0), False, True)
        sf.write(P.OUT + f'voice_done_{i}.wav', np.clip(resample_poly(y, 441, 320), -1, 1), 22050); V.append([f'voice_done_{i}', 'done', t.strip()]); print(i, t)
    json.dump(V, open(P.OUT + 'voice.json', 'w'))
