# Satisfying ASMR soundtrack, built from the scene's events (stereo, 48 kHz).
#  chop   : fibre crunch while the blade passes through (t -> tc), then a crisp surface "tock" + tiny blade ring at contact
#  impact : one juicy "plip"/thud per piece landing (from the real physics), panned to where it lands; swarms become sandy rain
#  whoosh / split : soft air before a round, low release when it falls apart
# A short room reverb glues it together. No music, so nothing covers the sound.
import sys, json, wave, numpy as np
ev = json.load(open(sys.argv[1])); SR = 48000; dur = ev['duration']
SOUND = ev.get('sound', 'juicy')  # juicy (fruit/food) | sand (kinetic sand, clay) | hard (soap, wax, crayon)
N = int(SR * (dur + 1.5)); L = np.zeros(N, np.float32); R = np.zeros(N, np.float32); rng = np.random.default_rng(11)

def add(t, s, g=1.0, pan=0.0):
    i = int(t * SR)
    if i < 0 or i >= N or g <= 0: return
    s = s[:N - i]; a = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    L[i:i + len(s)] += s * g * np.cos(a); R[i:i + len(s)] += s * g * np.sin(a)
def tt(sec): return np.arange(int(SR * sec)) / SR
def lp(x, w): return np.convolve(x, np.ones(w) / w, 'same') if w > 1 else x
def hp(x): return np.diff(x, prepend=0.0)
def modal(freqs, decs, amps, sec, pitch=1.0):
    x = tt(sec); return sum(a * np.sin(2 * np.pi * f * pitch * x + rng.random() * 6) * np.exp(-x / d) for f, d, a in zip(freqs, decs, amps))

def chop(te, tc, rate, j, n, pan):
    fast = rate > 30; mid = rate > 10; pitch = rng.uniform(.96, 1.04) * (1 + .12 * j / max(n, 1))
    gain = .45 if fast else .7 if mid else 1.0
    # 1) crunch: granular fibre snaps + juicy squelch, while the blade travels through
    D = float(np.clip(tc - te, .012, .09)); seg = np.zeros(int(SR * (D + .02)))
    k = int(D * (500 if fast else 900))
    for _ in range(k):
        p = rng.random() ** .8; i = int(p * D * SR); m = int(SR * rng.uniform(.0006, .0018))
        f = rng.uniform(2500, 7500); x = np.arange(m) / SR
        seg[i:i + m] += (np.sin(2 * np.pi * f * x) * .6 + rng.standard_normal(m) * .5)[:len(seg) - i] * np.exp(-x / .0005) * rng.uniform(.2, 1) * (1 - .5 * p)
    env = np.sin(np.linspace(0, np.pi, len(seg))) ** 1.5
    if SOUND == 'sand':   # soft sandy "shhk": dense, quiet grains + low hiss
        seg = seg * .15 + lp(rng.standard_normal(len(seg)), 5) * env * .55
    elif SOUND == 'hard': # waxy scrape: band-limited friction noise
        seg = seg * .3 + hp(lp(rng.standard_normal(len(seg)), 3)) * env * 1.1
    else:                 # juicy: fibre snaps + squelch
        seg = seg * .55 + lp(rng.standard_normal(len(seg)), 18) * 4 * env * .22
    add(te, seg, gain * .9, pan)
    # 2) contact: surface tock (wood/stone modes) + transient click + faint steel ring
    dec = .5 if fast else 1.0
    tock = modal([190, 430, 920, 1780], [.05 * dec, .035 * dec, .02 * dec, .012 * dec], [1, .55, .3, .16], .25, pitch)
    click = np.zeros_like(tock); m = int(SR * .0015); click[:m] = hp(rng.standard_normal(m)) * np.exp(-np.arange(m) / SR / .0003)
    ring = modal([3350, 5150, 7900], [.035 * dec, .022 * dec, .012 * dec], [.06, .04, .02], .25, pitch)
    if SOUND == 'sand': tock, ring = lp(tock, 6) * .8, ring * .3
    add(tc, tock * .55 + click * .5 + ring, gain, pan * .6)

def plip(size, dv):
    if SOUND == 'sand':   # soft "pff" crumble
        s = float(np.clip(size, .03, 1.2)); x = tt(.12)
        out = lp(rng.standard_normal(len(x)), 12 if s > .2 else 5) * np.exp(-x / (.006 + .025 * s)) * 2 + np.sin(2 * np.pi * 90 * x) * np.exp(-x / .03) * .5 * s
        return out * float(np.clip(.25 + .12 * dv, .2, 1.0)) * (.35 + .65 * min(s, 1) ** .5)
    if SOUND == 'hard':   # clicky "tick/clack"
        s = float(np.clip(size, .03, 1.2)); x = tt(.08); f = float(np.clip(380 / s ** .6, 600, 5200)) * rng.uniform(.9, 1.15)
        out = np.sin(2 * np.pi * f * x) * np.exp(-x / (.004 + .012 * s)) + hp(rng.standard_normal(len(x))) * np.exp(-x / .0008) * .4
        return out * float(np.clip(.25 + .12 * dv, .2, 1.0)) * (.35 + .65 * min(s, 1) ** .5)
    # a piece landing: pitch-dropping body + wet tick; big pieces also get a low thump
    s = float(np.clip(size, .03, 1.2)); f0 = float(np.clip(150 / s ** .8, 160, 4200)) * rng.uniform(.85, 1.2)
    x = tt(.16); f = f0 * (1 - .35 * np.minimum(x / .025, 1)); ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-x / (.006 + .045 * min(s, 1)))
    wet = lp(rng.standard_normal(len(x)), 3 if s < .2 else 8) * np.exp(-x / (.002 + .006 * s)) * 1.4
    out = body * .7 + wet * .5
    if s > .3: out += np.sin(2 * np.pi * rng.uniform(70, 110) * x) * np.exp(-x / .06) * .9 * s
    return out * float(np.clip(.25 + .12 * dv, .2, 1.0)) * (.35 + .65 * min(s, 1) ** .5)

for e in sorted(ev['events'], key=lambda e: e['t']):
    ty = e['type']
    if ty == 'chop': chop(e['t'], e.get('tc', e['t'] + .02), e['rate'], e.get('j', 0), e.get('n', 1), e.get('pan', 0))
    elif ty == 'whoosh':
        x = tt(.35); w = lp(rng.standard_normal(len(x)), 30) * 3 * np.sin(np.linspace(0, np.pi, len(x))) ** 3
        add(e['t'], w, .12, -.3)
    elif ty == 'split':
        x = tt(.6); add(e['t'], np.sin(2 * np.pi * (75 - 35 * x) * x) * np.exp(-x / .14) * .5 + lp(rng.standard_normal(len(x)), 60) * 2 * np.exp(-x / .2) * .15, .8)
    elif ty == 'impact':
        n, size = e['n'], e['size']; per = e['e'] / max(n, 1); dv = np.sqrt(per / max(size, 1e-3) ** 3)
        pan = float(np.clip(e.get('x', 0) / 3, -1, 1)); k = int(min(n, 24))
        for _ in range(k): add(e['t'] + rng.random() / 30, plip(size, dv), .6 / np.sqrt(max(k / 5, 1)), pan + rng.uniform(-.35, .35))
        if n > 24:  # sandy rain: many tiny ticks + soft hiss
            for _ in range(int(min(n - 24, 160))):
                m = int(SR * .004); x = np.arange(m) / SR
                add(e['t'] + rng.random() / 30, np.sin(2 * np.pi * rng.uniform(3000, 8000) * x) * np.exp(-x / .0008), rng.uniform(.03, .09), pan + rng.uniform(-.8, .8))
            m = int(SR / 30 * 1.6); add(e['t'], hp(rng.standard_normal(m)) * np.hanning(m), min(.2, .012 * np.sqrt(n)), pan)

# short room reverb (decaying-noise impulse response, separate per channel for width)
def reverb(x, seed):
    g = np.random.default_rng(seed); ir_t = np.arange(int(SR * .55)) / SR
    ir = lp(g.standard_normal(len(ir_t)), 6) * np.exp(-ir_t / .12); ir[:int(SR * .012)] = 0; ir /= np.abs(ir).sum() / 6
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir)))); return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[:len(x)]
L, R = L + reverb(L, 1) * .14, R + reverb(R, 2) * .14
out = np.stack([L, R], 1)[:int(dur * SR)]; fade = int(SR * .5); out[-fade:] *= np.linspace(1, 0, fade)[:, None]
out = out / (np.percentile(np.abs(out), 99.95) + 1e-9) * .8; out = np.tanh(out * 1.2) / np.tanh(1.2) * .95  # gentle limiter
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
