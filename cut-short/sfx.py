# Soundtrack from scene events: crunchy ASMR knife chops, whooshes, and one click/thud per
# physics impact (recorded from the real simulation), plus a soft music bed.
import sys, json, wave, numpy as np
ev = json.load(open(sys.argv[1])); SR = 44100; dur = ev['duration']
out = np.zeros(int(SR * (dur + 2)), np.float32); rng = np.random.default_rng(3)
def add(t, s, g=1.0):
    i = int(t * SR)
    if i < 0 or i >= len(out): return
    s = s[: len(out) - i]; out[i:i + len(s)] += s * g
def env(n, a, d): x = np.arange(n) / SR; return np.minimum(x / a, 1) * np.exp(-x / d)
def hp(x, k=1): return np.diff(x, k, prepend=np.zeros(k))
def lp(x, w): return np.convolve(x, np.ones(w) / w, 'same')
def bandnoise(n, lo_w, hi_k): return hp(lp(rng.standard_normal(n), lo_w), hi_k)
def chop(rate):
    n = int(SR * .16); x = np.arange(n) / SR
    crunch = bandnoise(n, 2, 1) * env(n, .0004, .018) * (1 + .6 * (rng.random(n) < .02))   # crisp fibre snap
    squelch = lp(rng.standard_normal(n), 14) * env(n, .003, .03) * .5                        # juicy body
    thock = (np.sin(2 * np.pi * 185 * x) * .8 + np.sin(2 * np.pi * 410 * x) * .35) * env(n, .0008, .035)  # blade hits board
    i = int(SR * .012); thock = np.concatenate([np.zeros(i), thock[:-i]])
    g = 1.0 if rate < 10 else .6 if rate < 30 else .34
    return (crunch * .9 + squelch + thock * .9) * g * rng.uniform(.8, 1.15)
def whoosh():
    n = int(SR * .4); w = lp(rng.standard_normal(n), 40) * 3
    return w * np.sin(np.linspace(0, np.pi, n)) ** 3 * .22
def tap(size, e):
    # bigger pieces -> lower, longer thud; tiny pieces -> bright clicks
    n = int(SR * .09); x = np.arange(n) / SR; f = np.clip(90 / max(size, .02), 120, 5200) * rng.uniform(.8, 1.25)
    body = np.sin(2 * np.pi * f * x) * env(n, .0004, .006 + .03 * min(size, 1))
    tick = bandnoise(n, 1 if size < .15 else 4, 1) * env(n, .0002, .003 + .01 * min(size, 1))
    return (body * .7 + tick * .6) * np.clip(.15 + np.sqrt(e) * .9, .08, 1.0)
for e in ev['events']:
    if e['type'] == 'chop': add(e['t'], chop(e['rate']))
    elif e['type'] == 'whoosh': add(e['t'], whoosh())
    elif e['type'] == 'split':  # soft low "drop" as it gives way
        n = int(SR * .5); x = np.arange(n) / SR; add(e['t'], np.sin(2 * np.pi * (70 - 30 * x) * x) * env(n, .005, .12) * .5)
    elif e['type'] == 'impact':
        k = int(min(e['n'], 30)); per = e['e'] / max(e['n'], 1)
        for _ in range(k): add(e['t'] + rng.random() / 30, tap(e['size'], per * 40), .55 / np.sqrt(max(k / 6, 1)))
        if e['n'] > 30:  # many tiny pieces: sandy rain
            n = int(SR / 30 * 1.5); add(e['t'], bandnoise(n, 1, 1) * np.hanning(n) * min(.35, .02 * np.sqrt(e['n'])))
# soft music bed (pluck arpeggio, 120 bpm)
notes = [57, 60, 64, 67, 65, 64, 60, 62]; beat = .25
for i in range(int(dur / beat)):
    f = 440 * 2 ** ((notes[i % 8] - 69 + (12 if (i // 32) % 2 else 0)) / 12); n = int(SR * .35); x = np.arange(n) / SR
    add(i * beat, (np.sin(2 * np.pi * f * x) + .3 * np.sin(4 * np.pi * f * x)) * env(n, .003, .09) * .05)
out = out[:int(dur * SR)]; fade = int(SR * .6); out[-fade:] *= np.linspace(1, 0, fade)
out = np.tanh(out * 1.3) / np.tanh(1.3) * .92
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
