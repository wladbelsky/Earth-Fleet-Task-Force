"""more interference on a radio voice (16 kHz): hiss that comes and goes, crackle, a dropout or two — the tactical officer's"""
import numpy as np
from scipy.signal import butter, sosfilt

SR = 16000
R = np.random.default_rng(7)
SOS = butter(4, [400, 3200], "band", fs=SR, output="sos")


def noisy(y):
    n = len(y)
    hiss = sosfilt(SOS, R.normal(0, 1, n))
    hiss = hiss / np.abs(hiss).max()
    swell = 0.06 + 0.05 * np.sin(np.linspace(0, R.uniform(2, 6), n) + R.uniform(0, 6))
    crack = np.zeros(n)
    idx = R.integers(0, n, max(3, n // 1200))
    crack[idx] = R.uniform(-1, 1, len(idx)) * 0.5
    crack = sosfilt(SOS, crack)
    y = y.copy()
    for _ in range(R.integers(1, 3)):
        i, k = int(R.uniform(0.15, 0.8) * n), int(R.uniform(0.05, 0.12) * SR)
        y[i : i + k] *= 0.1
    return (y + hiss * swell + crack).astype(np.float32)
