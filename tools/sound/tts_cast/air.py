"""The air round our voices (the user, 2026-12-15: more interference and other sounds, ours stood out against the real ones for want of them).
   Measured (compare.py): between the words ours fell to nothing (75 dB under the voice), the real ones to 23-27 dB; ours were brighter over 3.5 kHz.
   So every speaker of a run is given **the channel of a real phrase**: its band (the voice's long spectrum leans to it) and its noise (the
   spectrum of its pauses, made anew from random phases), the set's own gain coming up in the pauses, and then what happens on a channel:
   crackle, fading, a burst of static over a word, a faint whistle, hum, another voice far off under it. Soft at both ends (no click of a key)."""
import json
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

SR, NF = 22050, 1024
PK = "D:/ace_step/out/packs/"
FR = np.fft.rfftfreq(NF, 1 / SR)
WIN = np.hanning(NF)
BAND = butter(4, [280, 3500], "band", fs=SR, output="sos")
#        dB under the voice, then how often each thing happens
KIND = {
    "calm": dict(snr=(21, 32), crackle=0.6, fade=0.45, burst=0.22, whistle=0.16, hum=0.3, far=0.18, agc=0.25),
    "fight": dict(snr=(19, 29), crackle=0.75, fade=0.5, burst=0.3, whistle=0.2, hum=0.12, far=0.25, agc=0.25),
    "voice": dict(snr=(25, 32), crackle=0.5, fade=0.2, burst=0.0, whistle=0.08, hum=0.15, far=0.0, agc=0.25),  # an answer to the player: to be understood
}


def smooth(s):
    """a spectrum (power) in thirds of an octave, dB"""
    c = np.concatenate([[0], np.cumsum(s)])
    lo = np.searchsorted(FR, FR / 1.12)
    hi = np.maximum(np.searchsorted(FR, FR * 1.12), lo + 1)
    return 10 * np.log10((c[np.minimum(hi, len(s))] - c[np.minimum(lo, len(s) - 1)]) / (hi - lo) + 1e-12)


def spectra(y):
    S = np.abs(np.fft.rfft(y[: len(y) // NF * NF].reshape(-1, NF) * WIN, axis=1)) ** 2
    p = S.sum(1)
    return smooth(S[p > np.percentile(p, 50)].mean(0)), smooth(S[p <= np.percentile(p, 15)].mean(0)), 10 * np.log10(np.percentile(p, 95) / (np.percentile(p, 10) + 1e-12))


def channels():
    idx = json.load(open(PK + "radio.json"))
    out = {}
    for mood in ("calm", "fight"):
        out[mood] = []
        for f, runs in idx[mood]:
            y, _ = sf.read(PK + f + ".wav", dtype="float32")
            for r in runs:
                for a, n in r:
                    s = y[int(a * SR / 1000) : int((a + n) * SR / 1000)]
                    s = s[1200:-1800]  # its faded ends are no noise of its own
                    if len(s) > 1.6 * SR:
                        v, q, snr = spectra(s)
                        if 12 < snr < 34:
                            out[mood].append((v, q))
    out["voice"] = out["calm"]
    return out


def noise(n, q, R):
    """noise with the spectrum q (dB)"""
    N = n + 2 * NF
    X = np.fft.rfft(R.normal(0, 1, N))
    f = np.fft.rfftfreq(N, 1 / SR)
    X *= 10 ** (np.interp(f, FR, q - q.max()) / 20) * (f < 4200)
    y = np.fft.irfft(X, N)[NF : NF + n]
    return y / (np.sqrt((y**2).mean()) + 1e-9)


def curve(n, step, lo, hi, R):
    k = int(n / (step * SR)) + 3
    return np.interp(np.arange(n) / (step * SR), np.arange(k), R.uniform(lo, hi, k))


def bump(n, at, d, ramp=0.03):
    t = np.arange(n) / SR
    return np.clip(np.minimum((t - at) / ramp, (at + d - t) / ramp) + 0.5, 0, 1)


def air(y16, kind, ch, seed, far=None):
    """y16: the phrase at 16 kHz as gen.py left it; ch: (voice, noise) spectra of a real phrase; far: another phrase, for the voice under it"""
    R = np.random.default_rng(seed)
    K = KIND[kind]
    P = lambda k: R.random() < K[k]
    y = resample_poly(y16, 441, 320).astype(np.float64)
    pre, post = int(R.uniform(0.08, 0.2) * SR), int(R.uniform(0.12, 0.3) * SR)  # the carrier is there before the voice and after it
    y = np.concatenate([np.zeros(pre), y, np.zeros(post)])
    n = len(y)
    # the band: leaning to the real one's
    v, _, _ = spectra(y)
    g = np.clip((ch[0] - v) - np.median((ch[0] - v)[(FR > 500) & (FR < 2500)]), -14, 8) * 0.75
    f = np.fft.rfftfreq(n, 1 / SR)
    y = np.fft.irfft(np.fft.rfft(y) * 10 ** (np.interp(f, FR, g) / 20) / (1 + (f / 4000) ** 12), n)
    e = np.sqrt(np.convolve(y**2, np.ones(441) / 441, "same"))
    y /= np.percentile(e, 95) + 1e-9  # the loud of the voice is 1 from here
    hiss = noise(n, ch[1], R) * 10 ** (-R.uniform(*K["snr"]) / 20) * 10 ** (curve(n, 0.35, -2.5, 2.5, R) / 20)
    if P("fade"):  # the signal sinks and comes back, the noise fills in
        d = curve(n, R.uniform(0.12, 0.4), 0, 1, R) ** 2
        y *= 1 - 0.65 * d
        hiss *= 1 + 0.8 * d
    if P("burst"):  # static over a word
        for _ in range(R.integers(1, 3)):
            m = bump(n, R.uniform(0.1, 0.85) * n / SR, R.uniform(0.08, 0.3))
            y *= 1 - 0.6 * m
            hiss = hiss + sosfilt(BAND, R.normal(0, 1, n)) * m * R.uniform(0.35, 0.6)
    x = y + hiss
    if P("crackle"):
        c = np.zeros(n)
        for at in R.uniform(0, n, R.integers(2, 6)):  # in little flurries, not evenly
            i = (at + np.abs(R.normal(0, 0.05 * SR, R.integers(3, 14)))).astype(int)
            c[i[i < n]] = R.uniform(-1, 1, (i < n).sum())
        x += sosfilt(BAND, c) * R.uniform(0.7, 1.6)
    t = np.arange(n) / SR
    if P("whistle"):  # another carrier close by
        w = R.uniform(700, 2300) + np.cumsum(curve(n, 0.5, -60, 60, R)) / SR
        x += np.sin(2 * np.pi * np.cumsum(w) / SR) * R.uniform(0.025, 0.055) * curve(n, 0.4, 0.4, 1, R)
    if P("hum"):
        x += sum(np.sin(2 * np.pi * 120 * k * t + R.uniform(0, 6)) / k**0.5 for k in (2, 3, 4, 6)) * R.uniform(0.015, 0.035)
    if far is not None and P("far"):
        z = sosfilt(BAND, resample_poly(far, 441, 320))
        z = np.resize(z, n) if len(z) < n else z[:n]
        x += z / (np.percentile(np.abs(z), 95) + 1e-9) * R.uniform(0.05, 0.1)
    # the set's own gain: down under a loud voice, up in the pauses
    e = np.sqrt(np.convolve(x**2, np.ones(3307) / 3307, "same")) + 0.02
    x *= (e / e.max()) ** -K["agc"]
    x = np.tanh(x * 0.9)
    i, j = int(pre * 0.9), int(post * 0.9)
    x[:i] *= np.sin(np.linspace(0, np.pi / 2, i)) ** 2
    x[-j:] *= np.cos(np.linspace(0, np.pi / 2, j)) ** 2
    return x
