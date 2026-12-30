"""Makes the cash sounds of the app from scratch:  python3 tool/make_sounds.py"""
import os
import shutil
import wave

import numpy as np

RATE = 44100
rng = np.random.default_rng(7)


def empty(seconds):
    return np.zeros(int(RATE * seconds))


def put(track, sound, at):
    i = int(at * RATE)
    n = min(len(sound), len(track) - i)
    track[i:i + n] += sound[:n]


def bell(freq, length=1.0, loud=1.0, decay=5.0, parts=((1, 1), (2.76, .35), (5.4, .15))):
    t = np.arange(int(RATE * length)) / RATE
    s = sum(a * np.sin(2 * np.pi * freq * m * t) * np.exp(-decay * m ** .6 * t) for m, a in parts)
    return loud * s * np.minimum(1, t * 900)


def coin(freq=3100, loud=1.0, length=.45):
    return bell(freq, length, loud, 9, ((1, 1), (1.47, .6), (2.09, .4), (2.9, .25)))


def noise(length, loud, decay, smooth=1):
    n = int(RATE * length)
    s = rng.uniform(-1, 1, n)
    if smooth > 1:
        s = np.convolve(s, np.ones(smooth) / smooth, 'same') * smooth ** .5
    return loud * s * np.exp(-decay * np.arange(n) / RATE)


def slide(start, end, length, loud):
    t = np.arange(int(RATE * length)) / RATE
    f = start * (end / start) ** (t / length)
    return loud * np.sin(2 * np.pi * np.cumsum(f) / RATE) * np.sin(np.pi * t / length) ** .5


def cha_ching():
    s = empty(1.4)
    put(s, noise(.06, .35, 80), 0)
    put(s, noise(.06, .4, 80), .06)
    put(s, bell(1568, 1.1, .5, 4), .13)
    put(s, bell(2093, 1.1, .6, 4), .21)
    return s


def coin_drop():
    s = empty(1.1)
    at, gap, loud = 0, .19, 1.0
    for _ in range(8):
        put(s, coin(3000 + rng.uniform(-60, 60), loud), at)
        at, gap, loud = at + gap, gap * .72, loud * .68
    return s


def coin_rain():
    s = empty(1.8)
    for at in np.sort(rng.beta(1.6, 2.2, 34)) * 1.4:
        put(s, coin(rng.uniform(2300, 4300), rng.uniform(.25, .7), .35), at)
    return s


def jackpot():
    s = empty(1.9)
    for i, f in enumerate((784, 988, 1175, 1568, 1175, 1568, 1976)):
        put(s, bell(f, .5, .55, 7), i * .085)
    for i, f in enumerate((1568, 1976, 2349)):
        put(s, bell(f, 1.2, .45, 3.2), .62 + i * .012)
    for at in rng.uniform(.65, 1.4, 12):
        put(s, coin(rng.uniform(2800, 4200), .22, .3), at)
    return s


def money_counter():
    s = empty(1.25)
    for i in range(20):
        put(s, noise(.03, .5, 130, 4), i * .034)
    put(s, bell(1760, .5, .6, 8), .76)
    return s


def doodle():
    """The app's own sound: two pencil strokes, a pop and a bright 'ta-da'."""
    s = empty(1.2)
    for at, length in ((0, .09), (.11, .12)):
        n = noise(length, .5, 4, 3)
        put(s, n * np.sin(np.pi * np.arange(len(n)) / len(n)), at)
    put(s, slide(380, 1250, .09, .8), .27)
    put(s, bell(1319, .6, .5, 7), .37)
    put(s, bell(1976, .75, .6, 6), .46)
    return s


def shop_bell():
    s = empty(1.5)
    put(s, bell(2217, 1.0, .7, 4.5), 0)
    put(s, bell(1760, 1.2, .7, 4), .2)
    return s


here = os.path.join(os.path.dirname(__file__), '..')
assets = os.path.join(here, 'assets/sounds')
raw = os.path.join(here, 'android/app/src/main/res/raw')
os.makedirs(assets, exist_ok=True)
os.makedirs(raw, exist_ok=True)
for make in (cha_ching, coin_drop, coin_rain, jackpot, money_counter, doodle, shop_bell):
    s = make()
    s[-2000:] *= np.linspace(1, 0, 2000)
    s = s / np.abs(s).max() * .8
    path = os.path.join(assets, make.__name__ + '.wav')
    with wave.open(path, 'wb') as w:
        w.setparams((1, 2, RATE, len(s), 'NONE', ''))
        w.writeframes((s * 32767).astype('<i2').tobytes())
    # Android plays notification sounds only from its own folder.
    shutil.copy(path, raw)
    print(make.__name__, f'{len(s) / RATE:.1f}s', 'loudness', round(float(np.sqrt((s ** 2).mean())), 3))
