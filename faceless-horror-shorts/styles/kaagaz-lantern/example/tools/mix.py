"""Kaagaz Lantern soundtrack: narration + a horror sound kit made in code (numpy). No samples, no AI audio, no
downloads. Leveled to -14 LUFS (YouTube's loudness) at the end.

  python3 tools/mix.py [project=.] [--no-fx] [--no-music]     -> data/mix.wav (48 kHz stereo)

Music, script.json "music": one mode, or sections [[line, mode], ...] that cross-fade at those lines:
  "drone"   low dark drone with a slow pulse (the default bed)
  "tension" the drone + a high wavering tone + a ticking pulse (something is coming)
  "silence" nothing (the quiet before a scare is the scare's half)
  "outro"   a soft low drone that fades out
  "none", or "audio/your-track.mp3": YOUR OWN music / AI music file in the project (any format ffmpeg reads)
Effects come from data/cues.json (node tools/capture.mjs cues, from the shots' cue() calls):
  wind crickets heartbeat step run creak slam thud breath riser whoosh sting stinger crows fire drip hum rumble thunder
A "stinger" (the big scare) automatically dips the music to silence for 0.9 s before it hits. Use 1-2 per Short.
Your own complete soundtrack instead (voice included, made elsewhere): put it at data/mix.wav and skip this script.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

args = [a for a in sys.argv[1:] if not a.startswith('--')]
P = Path(args[0] if args else '.')
NOFX, NOMUS = '--no-fx' in sys.argv, '--no-music' in sys.argv
SR = 48000
rng = np.random.default_rng(42)
cj = json.loads((P / 'data/cues.json').read_text())
script = json.loads((P / 'script.json').read_text())
DUR = float(cj['duration'])
N = int(DUR * SR) + SR // 10

def lp(x, f, o=2): b, a = signal.butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f0, f1, o=2): b, a = signal.butter(o, [f0 / (SR / 2), f1 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def db(x): return 10 ** (x / 20)
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=5):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    if n > na: e[na:] = np.exp(-np.linspace(0, r, n - na))
    return e
def fadeio(x, a=0.3, b=0.3):
    n = len(x); na, nb = min(n // 2, int(a * SR)), min(n // 2, int(b * SR))
    if na: x[:na] *= np.linspace(0, 1, na)
    if nb: x[-nb:] *= np.linspace(1, 0, nb)
    return x
def sweep(f0, f1, d):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(d): return rng.standard_normal(int(d * SR))
def norm(x, k=1.0): return x / (np.abs(x).max() + 1e-9) * k

# ---------- effects ----------
def wind(d=8, **_):
    n = noise(d); g = 0.5 + 0.5 * np.abs(np.convolve(rng.standard_normal(int(d * 4) + 4), np.ones(4) / 4, 'same'))
    g = np.interp(np.linspace(0, len(g) - 1, len(n)), np.arange(len(g)), g)
    x = bp(n, 200, 900) * g + bp(n, 900, 1800) * g ** 2 * 0.3
    return fadeio(norm(x), 1.5, 1.5)
def crickets(d=10, **_):
    x = np.zeros(int(d * SR)); one = np.sin(2 * np.pi * 4300 * tt(0.018)) * np.hanning(int(0.018 * SR))
    for c in range(3):
        per = 0.9 + c * 0.23; off = rng.uniform(0, per)
        for st in np.arange(off, d - 0.2, per):
            for k in range(3):
                i = int((st + k * 0.03) * SR)
                if i + len(one) < len(x): x[i:i + len(one)] += one * (0.6 + 0.4 * c / 2)
    return fadeio(norm(x), 1.0, 1.0)
def heartbeat(d=5, **_):
    x = np.zeros(int(d * SR)); bpm = 92
    def beat(f=55): t = tt(0.18); return np.sin(2 * np.pi * f * t) * env(len(t), 0.004, 9)
    for st in np.arange(0, d - 0.4, 60 / bpm):
        i = int(st * SR); b1, b2 = beat(58), beat(48) * 0.7; j = i + int(0.17 * SR)
        x[i:i + len(b1)] += b1; x[j:j + len(b2)] += b2
    return fadeio(lp(x, 160), 0.4, 0.8)
def step(**_):
    d = 0.16; t = tt(d); x = lp(noise(d), 700) * env(len(t), 0.002, 14) + np.sin(2 * np.pi * 80 * t) * env(len(t), 0.002, 18) * 0.6
    return x
def run(d=2.4, **_):
    x = np.zeros(int(d * SR)); s = step()
    for st in np.arange(0, d - 0.2, 0.27): i = int(st * SR); x[i:i + len(s)] += s * rng.uniform(0.7, 1)
    return x
def creak(d=1.4, **_):
    t = tt(d); f = 180 + 120 * np.sin(2 * np.pi * 0.6 * t) + 30 * rng.standard_normal(len(t)).cumsum() / np.sqrt(len(t))
    saw = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 7 * t)))
    return fadeio(bp(saw, 300, 2400), 0.1, 0.3)
def slam(**_):
    d = 0.7; t = tt(d); x = np.sin(2 * np.pi * (55 + 70 * np.exp(-t * 25)) * t) * env(len(t), 0.002, 6)
    x = x + lp(noise(d), 1500) * env(len(t), 0.001, 14) * 0.7
    out = np.zeros(int(1.2 * SR)); out[:len(x)] += x
    for dl, g in [(0.07, 0.3), (0.15, 0.18), (0.26, 0.1)]: k = int(dl * SR); out[k:k + len(x)] += x * g
    return np.tanh(1.5 * out)
def thud(**_):
    d = 0.45; t = tt(d); return np.sin(2 * np.pi * (48 + 40 * np.exp(-t * 30)) * t) * env(len(t), 0.002, 7) + lp(noise(d), 200) * env(len(t), 0.001, 12) * 0.3
def breath(d=1.4, **_):
    x = bp(noise(d), 500, 3000); t = np.linspace(0, 1, len(x))
    return x * (np.sin(np.pi * t) ** 2) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.2 * t * d))
def riser(d=3, **_):
    t = tt(d); x = sweep(80, 520, d) * 0.4 + bp(noise(d), 300, 3000) * 0.5 * (t / d)
    x += np.sin(2 * np.pi * 61 * t) * 0.3
    return x * (t / d) ** 2
def whoosh(d=0.5, **_):
    n = noise(d); k = np.sin(np.pi * np.linspace(0, 1, len(n))); x = (lp(n, 500) * (1 - k) + lp(n, 2500) * k) * k ** 1.5
    return x
def sting(**_):
    d = 1.6; t = tt(d); x = np.zeros(len(t))
    for f in [311, 330, 466, 494]: x += np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * (1 + 0.02 * np.sin(2 * np.pi * 6 * t))
    return lp(x * env(len(t), 0.004, 4), 4000)
def stinger(**_):
    """the big scare: a hit (low boom + noise) + a dissonant cluster that shrieks then decays"""
    d = 2.6; t = tt(d)
    boom = np.sin(2 * np.pi * (40 + 90 * np.exp(-t * 18)) * t) * env(len(t), 0.001, 5)
    hit = lp(noise(d), 3500) * env(len(t), 0.001, 16)
    cl = np.zeros(len(t))
    for f in [233, 247, 349, 370, 523, 554, 740]: cl += np.sin(2 * np.pi * f * t * (1 + 0.004 * np.sin(2 * np.pi * 5 * t)) + rng.uniform(0, 6))
    cl = cl * env(len(t), 0.003, 3.5) * 0.35 + hp(noise(d), 3000) * env(len(t), 0.002, 5) * 0.25
    return np.tanh(1.8 * (boom * 0.9 + hit * 0.5 + cl))
def crows(d=1.6, **_):
    x = np.zeros(int(d * SR))
    for k in range(4):
        st = rng.uniform(0, d - 0.4); c = 0.25; t = tt(c)
        caw = signal.sawtooth(2 * np.pi * (600 - 250 * t / c) * t) * np.sin(np.pi * t / c) ** 0.5
        caw = bp(caw, 500, 2600); i = int(st * SR); x[i:i + len(caw)] += caw * rng.uniform(0.5, 1)
    flap = bp(noise(d), 200, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * tt(d)))
    return x + flap * 0.25 * np.linspace(1, 0, len(flap))
def fire(d=10, **_):
    x = lp(noise(d), 900) * 0.15
    for st in rng.uniform(0, d - 0.05, int(d * 14)):
        i = int(st * SR); c = hp(noise(0.012), 1500) * np.hanning(int(0.012 * SR)); x[i:i + len(c)] += c * rng.uniform(0.2, 1)
    return fadeio(x, 1, 1)
def drip(**_): d = 0.25; t = tt(d); return np.sin(2 * np.pi * (900 + 1400 * np.exp(-t * 40)) * t) * env(len(t), 0.001, 12)
def hum(d=6, **_): t = tt(d); return fadeio(np.sin(2 * np.pi * 100 * t) * 0.5 + np.sin(2 * np.pi * 200 * t) * 0.3 + hp(noise(d), 4000) * 0.05, 0.3, 0.3)
def rumble(d=5, **_): t = tt(d); return fadeio(lp(noise(d), 120) * 2 + np.sin(2 * np.pi * 38 * t + np.sin(2 * np.pi * 9 * t)) * 0.4, 0.8, 0.8)
def thunder(d=4, **_):
    t = tt(d); x = lp(noise(d), 300) * env(len(t), 0.02, 3) * 1.5 + lp(noise(d), 2000) * env(len(t), 0.001, 12) * 0.5
    return x

FX = dict(wind=wind, crickets=crickets, heartbeat=heartbeat, step=step, run=run, creak=creak, slam=slam, thud=thud,
          breath=breath, riser=riser, whoosh=whoosh, sting=sting, stinger=stinger, crows=crows, fire=fire, drip=drip,
          hum=hum, rumble=rumble, thunder=thunder)
LEVEL = dict(wind=-24, crickets=-30, heartbeat=-16, step=-24, run=-20, creak=-20, slam=-11, thud=-13, breath=-24,
             riser=-20, whoosh=-20, sting=-16, stinger=-8, crows=-22, fire=-27, drip=-22, hum=-30, rumble=-20, thunder=-12)

# ---------- music beds ----------
T = np.arange(N) / SR
def drone():
    x = np.zeros(N)
    for f, g in [(43.65, 0.6), (65.4, 0.35), (87.3, 0.2), (92.5, 0.12)]: x += np.sin(2 * np.pi * f * T + np.sin(T * 0.21 + f) * 0.8) * g
    x *= 0.6 + 0.4 * np.sin(2 * np.pi * T / 9) ** 2
    x += bp(rng.standard_normal(N), 150, 600) * 0.05
    return lp(x, 900)
def tension():
    x = drone() * 0.8
    hi = np.sin(2 * np.pi * (740 + 18 * np.sin(2 * np.pi * 0.23 * T)) * T) * 0.05 + np.sin(2 * np.pi * 784 * T) * 0.03
    x += hi * (0.5 + 0.5 * np.sin(2 * np.pi * T / 6))
    tick = np.zeros(N); one = lp(noise(0.03), 1500) * np.hanning(int(0.03 * SR))
    for st in np.arange(0, DUR, 0.75): i = int(st * SR); tick[i:i + len(one)] += one[:max(0, min(len(one), N - i))]
    return x + tick * 0.12
def outro():
    x = drone() * 0.8; fo = min(N, int(4 * SR)); x[-fo:] *= np.linspace(1, 0, fo); return x
def load_audio(f):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).reshape(-1, 2).astype(np.float64)
MUSIC = {'drone': drone, 'tension': tension, 'outro': outro}

# ---------- mix ----------
mix = np.zeros((N, 2))
vf = P / 'data/narration.wav'; voice = None
if vf.exists():
    v = load_audio(vf)[:N]; voice = np.zeros((N, 2)); voice[:len(v)] = v
    rms = np.sqrt(np.mean(voice ** 2) + 1e-12); voice *= db(-18) / rms
    mix += voice
cues = [] if NOFX else cj['cues']
mus = 'none' if NOMUS else script.get('music', 'drone')
if mus and mus != 'none':
    lines = json.loads((P / 'data/lines.json').read_text())['lines']
    secs = [[0, mus]] if isinstance(mus, str) else mus
    cache, m, xf = {}, np.zeros(N), int(1.2 * SR)
    bounds = [(lines[min(i, len(lines) - 1)]['start'] if i else 0.0, mode) for i, mode in secs] + [(DUR + 1, None)]
    for (t0, mode), (t1, _) in zip(bounds, bounds[1:]):
        if mode in ('silence', 'none'): continue
        if mode not in cache: cache[mode] = MUSIC[mode]() if mode in MUSIC else (lambda a: np.pad(a.mean(1), (0, max(0, N - len(a))))[:N])(load_audio(P / mode))
        a, b = max(0, int(t0 * SR) - xf // 2), min(N, int(t1 * SR) + xf // 2)
        w = np.ones(b - a); k = min(xf, (b - a) // 2)
        if a > 0: w[:k] = np.linspace(0, 1, k)
        if b < N: w[-k:] = np.linspace(1, 0, k)
        m[a:b] += norm(cache[mode])[a:b] * w
    fi = int(0.6 * SR); m[:fi] *= np.linspace(0, 1, fi)
    # the silence before each big scare: the bed dips away 0.9 s before a stinger and comes back after it
    for c in cues:
        if c['type'] != 'stinger': continue
        i = int(c['t'] * SR); a = max(0, i - int(0.9 * SR)); g = np.ones(N)
        g[a:i] = np.linspace(1, 0.03, i - a); r = min(N, i + int(1.6 * SR)); g[i:r] = np.linspace(0.03, 1, r - i); m *= g
    m = np.stack([m, m], 1) * db(-22 if voice is not None else -18)
    if voice is not None:
        lev = np.abs(voice.mean(1)); lev = signal.lfilter([1 - 0.9995], [1, -0.9995], lev); lev /= lev.max() + 1e-9
        m *= (1 - 0.45 * np.clip(lev * 3, 0, 1))[:, None]
    mix += m
for c in cues:
    fn = FX.get(c['type'])
    if not fn: print('unknown cue type, skipped:', c['type']); continue
    x = fn(**({'d': c['dur']} if c.get('dur') else {}))
    x = lp(x, 9000) * db(LEVEL.get(c['type'], -18)) * c.get('gain', 1.0) / (np.abs(x).max() + 1e-9)
    i = int(c['t'] * SR); n = min(len(x), N - i)
    if n > 0 and i >= 0: pan = c.get('pan', 0.0); mix[i:i + n, 0] += x[:n] * (1 - max(0, pan)); mix[i:i + n, 1] += x[:n] * (1 + min(0, pan))

mix = np.tanh(mix * 1.2) / 1.2
mix *= db(-1) / (np.abs(mix).max() + 1e-9)
raw = P / 'data/mix_raw.wav'
wavfile.write(raw, SR, (mix * 32767).astype(np.int16))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), str(P / 'data/mix.wav')], check=True)
raw.unlink()
print(f"data/mix.wav: {DUR:.2f} s | voice: {'yes' if voice is not None else 'NO'} | music: {mus} | {len(cues)} cues")
