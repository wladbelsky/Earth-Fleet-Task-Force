"""the whole ATC corpus (UWB-ATCC, CC BY-NC-SA 4.0): every word found in the sound (a CTC model trained on it, forced alignment); a name of an airline, town or navaid, a greeting, a word
   cut short is cut off at the ends of a phrase and buried in interference in its middle -> atc_all.npz + atc_all.json [[from, to, words a second, share buried, pilot?, text, [[from, to] buried...]]]"""
import re, io, json, collections, numpy as np, torch, torchaudio, warnings; warnings.filterwarnings('ignore')
import pickle, soundfile as sf
from scipy.signal import resample_poly
from transformers import Wav2Vec2ForCTC
src = open('D:/ace_step/atc.py', encoding='utf-8').read(); exec(src[src.index('NUM ='):src.index('WAR =')])
OK = CALM | set('''descending climbing present inbound vectoring vectors reach localizer altitude rate requested advise please any established passing holding intercept fully thanks sir only be by change changed
 further instructions unable due weather cancel restriction restrictions own navigation resume normal increase soon initial initially estimate estimating arrival active touch touchdown circuit base orbit orbiting complete completed area military restricted activated
 transponder ident identified emergency fuel gear engine wing formation helicopter target targets unknown clearance slot minus plus half mile knot degree second seconds new same again leaving report reporting reported released release join joining overhead outbound'''.split())
M = Wav2Vec2ForCTC.from_pretrained('D:/ace_step/hf/ctc').cuda().eval().half(); V = json.load(open('D:/ace_step/hf/ctc/vocab.json')); print({k: V[k] for k in list(V)[:8]}, M.config.pad_token_id)
blank = M.config.pad_token_id; up = 'A' in V
D = collections.defaultdict(list)
for q, t, au in pickle.load(open('D:/ace_step/src/atc/all.pkl', 'rb')):
    m = re.match(r'(.+)_(\d+)_(\d+)_([A-Z]+)$', q)
    if m: D[m[1]].append((int(m[2]) / 100, int(m[3]) / 100, m[4], t.strip().lower(), au))
print(len(D), sum(map(len, D.values()))); OUT = []; X = []; at = 0.; left = collections.Counter(); bad_al = 0
for k, L in D.items():
    L.sort(key=lambda q: q[0]); prev = None
    for a, b, who, t, au in L:
        w = [q for q in re.sub(r'[^a-z ]', ' ', t).split()]
        if len(w) < 2 or not .8 < b - a < 16: continue
        y, r = sf.read(io.BytesIO(au), dtype='float32'); y = y if y.ndim == 1 else y.mean(1)
        if r != 16000: y = resample_poly(y, 16000, r).astype(np.float32)
        ids = []; own = []
        for i, q in enumerate(w):
            for c in (q.upper() if up else q):
                if c in V: ids.append(V[c]); own.append(i)
            if '|' in V and i < len(w) - 1: ids.append(V['|']); own.append(-1)
        z = torch.tensor((y - y.mean()) / (y.std() + 1e-6)).cuda().half()[None]
        with torch.inference_mode(): e = torch.log_softmax(M(z).logits.float(), -1)
        if e.shape[1] < len(ids) + 4: continue
        try: al, sc = torchaudio.functional.forced_align(e, torch.tensor([ids]).cuda(), blank=blank)
        except Exception: continue
        sp = torchaudio.functional.merge_tokens(al[0], sc[0].exp(), blank=blank); h = len(y) / 16000 / e.shape[1]; S = [[1e9, 0, []] for _ in w]
        for s, i in zip(sp, own):
            if i >= 0: S[i][0] = min(S[i][0], s.start * h); S[i][1] = max(S[i][1], s.end * h); S[i][2].append(s.score)
        good = [q in OK and len(q) > 1 and np.mean(s[2]) > .25 or q in ('a', 'i') for q, s in zip(w, S)]; left.update(q for q, g in zip(w, good) if not g)
        i, j = 0, len(w)
        while i < j and not good[i]: i += 1
        while j > i and not good[j - 1]: j -= 1
        if j - i < 2: continue
        n_bad = sum(not g for g in good[i:j])
        if n_bad / (j - i) > .34: continue
        f = max(0, S[i][0] - .12 if i == 0 else (S[i - 1][1] + S[i][0]) / 2); g = min(len(y) / 16000, S[j - 1][1] + .16 if j == len(w) else (S[j - 1][1] + S[j][0]) / 2)
        if g - f < .8: continue
        hide = [[(S[q - 1][1] + S[q][0]) / 2 - f, (S[q][1] + S[q + 1][0]) / 2 - f] for q in range(i, j) if not good[q]]; y = y[int(f * 16000):int(g * 16000)]
        at += .8 if prev is not None and a - prev < 6 else 30; prev = b
        X.append((at, y)); OUT.append([round(at, 3), round(at + len(y) / 16000, 3), round((j - i) / (g - f), 2), round(n_bad / (j - i), 2), 'PI' in who, ' '.join(w[i:j]), [[round(at + u, 3), round(at + v, 3)] for u, v in hide]]); at += len(y) / 16000
x = np.zeros(int((at + 2) * 16000), np.float16)
for z, y in X: x[int(z * 16000):int(z * 16000) + len(y)] = y
np.savez('D:/ace_step/atc_all.npz', x=x); json.dump(OUT, open('D:/ace_step/atc_all.json', 'w'))
print(len(OUT), 'phrases', round(sum(o[1] - o[0] for o in OUT) / 60), 'min; untouched', sum(not o[6] for o in OUT)); print(left.most_common(60)); print(' | '.join(o[5] for o in OUT[::max(1, len(OUT) // 60)]))
