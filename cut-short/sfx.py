# Synthesizes the soundtrack from scene events: knife chops, whooshes, piece scatter, soft music bed.
import sys, json, wave, numpy as np
ev = json.load(open(sys.argv[1])); SR = 44100; dur = ev['duration']
out = np.zeros(int(SR * (dur + 1)), np.float32); rng = np.random.default_rng(3)
def add(t, s, g=1.0):
    i = int(t * SR); s = s[: max(0, len(out) - i)]; out[i:i + len(s)] += s * g
def env(n, a, d): x = np.arange(n) / SR; return np.minimum(x / a, 1) * np.exp(-x / d)
def chop(rate):
    n = int(SR * .12); x = np.arange(n) / SR
    thud = np.sin(2 * np.pi * (140 - 400 * x) * x) * env(n, .001, .025)
    crisp = np.convolve(rng.standard_normal(n), np.ones(6) / 6, 'same') * env(n, .0005, .012)
    tick = np.sin(2 * np.pi * 2400 * x) * env(n, .0002, .004) * .3
    g = 0.9 if rate < 10 else 0.55 if rate < 30 else 0.32
    return (thud * .9 + crisp * .7 + tick) * g * rng.uniform(.8, 1.1)
def whoosh():
    n = int(SR * .45); w = rng.standard_normal(n); w = np.convolve(w, np.hanning(60) / 30, 'same')
    return w * np.sin(np.linspace(0, np.pi, n)) ** 2 * .25
def scatter(npieces):
    k = int(min(80, 6 + np.log10(max(npieces, 2)) * 14)); n = int(SR * 1.4); s = np.zeros(n, np.float32)
    for _ in range(k):
        t = rng.beta(1.3, 3) * 1.1; L = int(SR * .05); x = np.arange(L) / SR
        f = rng.uniform(300, 1400) if npieces < 1000 else rng.uniform(1500, 5000)
        click = (np.sin(2 * np.pi * f * x) + rng.standard_normal(L) * .6) * np.exp(-x / .008)
        i = int(t * SR); s[i:i + L] += click[: n - i] * rng.uniform(.1, .35)
    if npieces > 5000:  # sand-like rush
        r = rng.standard_normal(n) * np.exp(-np.arange(n) / SR / .45) * .18; s += np.convolve(r, np.ones(3) / 3, 'same')
    thump = np.sin(2 * np.pi * 70 * np.arange(n) / SR) * env(n, .002, .08) * .6
    return s + thump
for e in ev['events']:
    if e['type'] == 'chop': add(e['t'], chop(e['rate']))
    elif e['type'] == 'whoosh': add(e['t'], whoosh())
    elif e['type'] == 'split': add(e['t'], scatter(e['n']))
# light music bed: plucky arpeggio at 120 bpm
notes = [57, 60, 64, 67, 65, 64, 60, 62]; beat = .25
for i in range(int(dur / beat)):
    f = 440 * 2 ** ((notes[i % 8] - 69 + (12 if (i // 32) % 2 else 0)) / 12); n = int(SR * .35); x = np.arange(n) / SR
    add(i * beat, (np.sin(2 * np.pi * f * x) + .3 * np.sin(4 * np.pi * f * x)) * env(n, .003, .09) * .07)
fade = int(SR * .6); out[int(dur * SR) - fade:int(dur * SR)] *= np.linspace(1, 0, fade); out = out[:int(dur * SR)]
out = np.tanh(out * 1.2) / np.tanh(1.2) * .9
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
