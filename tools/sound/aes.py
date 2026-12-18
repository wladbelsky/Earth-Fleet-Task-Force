"""scores of music by a listener's model (Meta's audiobox-aesthetics: PC how complex, PQ how well made, CE how enjoyable) beside drive and mode -> aes.json; aes.py <glob> ..."""
import sys, glob, json, os, warnings; warnings.filterwarnings('ignore')
sys.path.append('D:/ace_step/pylib_aes')
import torch, torchaudio, numpy as np
from audiobox_aesthetics.infer import AesPredictor
from audiobox_aesthetics.model.aes import AesMultiOutput
_f = AesMultiOutput.from_pretrained; AesMultiOutput.from_pretrained = classmethod(lambda c, n: _f('D:/ace_step/hf/aes'))
P = AesPredictor(checkpoint_pth=None); J = 'D:/ace_step/aes.json'; D = json.load(open(J)) if os.path.exists(J) else {}
MJ = np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]); MN = np.array([6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
def own(w, sr):  # onsets a second, the low end's punch, minor against major
    x = torchaudio.functional.resample(w.mean(0).cuda(), sr, 22050); S = torch.stft(x, 2048, 512, window=torch.hann_window(2048).cuda(), return_complex=True).abs(); M = torch.log1p(30 * S)
    fl = (M[:, 1:] - M[:, :-1]).clamp(min=0).mean(0).cpu().numpy(); t = np.convolve(fl, np.ones(43) / 43, 'same'); pk = (fl[1:-1] > fl[:-2]) & (fl[1:-1] > fl[2:]) & (fl[1:-1] > t[1:-1] * 1.35); sec = len(x) / 22050
    f = np.arange(1025) * 22050 / 2048; e = S.pow(2).mean(1).cpu().numpy(); c = np.zeros(12)
    for i in range(1025):
        if 80 < f[i] < 2000: c[int(round(12 * np.log2(f[i] / 440) + 69)) % 12] += np.sqrt(e[i])
    z = lambda Q: max(np.corrcoef(np.roll(Q, i), c)[0, 1] for i in range(12)); lv = S.pow(2).sum(0).sqrt().cpu().numpy(); q = np.array_split(lv, 8)
    return dict(ons=round(float(pk.sum() / sec), 2), flux=round(float(fl.mean()), 3), mn=round(float(z(MN) - z(MJ)), 2), quiet=round(float(min(a.mean() for a in q) / np.mean(lv)), 2))
for f in sorted(sum((glob.glob(a) for a in sys.argv[1:]), [])):
    k = os.path.basename(f)
    if k in D and os.path.getmtime(J) > os.path.getmtime(f): continue
    w, sr = torchaudio.load(f); w = w[:, :sr * 170]; r = P.forward([{'path': w, 'sample_rate': sr}])[0]; D[k] = {a: round(r[a], 2) for a in ('PC', 'PQ', 'CE')} | own(w, sr)
json.dump(D, open(J, 'w'))
W = [k for a in sys.argv[1:] for k in D if __import__('fnmatch').fnmatch(k, os.path.basename(a))]
S = lambda d: d['PC'] * 1. + d['PQ'] * 1. + d['CE'] * .8 + min(d['ons'], 5) * .35 + min(max(d['mn'], -.3), .2) * 2
for k in sorted(dict.fromkeys(W), key=lambda k: -S(D[k]))[:45]: print(round(S(D[k]), 2), k, D[k])
