"""the fight's rougher radio of round two, kept apart so other scripts can use it"""
import numpy as np
from scipy.signal import butter, sosfilt

SR = 16000
SOS_N = butter(4, [500, 2700], "band", fs=SR, output="sos")
RNG = np.random.default_rng(3)


def harsh(y):
    """a cheap set pushed past its limit: narrower, overdriven, hiss under it, now and then a dropout"""
    y = sosfilt(SOS_N, y)
    y = np.tanh(y / (np.abs(y).max() + 1e-6) * 4.5) * 0.36
    hiss = sosfilt(SOS_N, RNG.normal(0, 1, len(y))).astype(np.float32)
    y = y + hiss / (np.abs(hiss).max() + 1e-6) * 0.035
    if RNG.random() < 0.5:  # a short dropout
        i, k = int(RNG.uniform(0.3, 0.7) * len(y)), int(0.07 * SR)
        y[i : i + k] *= 0.15
    return y.astype(np.float32)
