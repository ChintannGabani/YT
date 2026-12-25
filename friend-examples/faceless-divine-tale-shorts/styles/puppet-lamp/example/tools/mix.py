"""Puppet Lamp soundtrack: narration + procedural Indian-style music + soft effects (numpy) + real background sounds
(sounds/*.ogg: CC0 field recordings, listed in sounds/SOURCES.txt). No AI audio, no downloads. Leveled to -14 LUFS
(YouTube's loudness) at the end.

  python3 tools/mix.py [project=.]          -> data/mix.wav (48 kHz stereo)
  python3 tools/mix.py . --plan             only print which music and which background sounds play when
  python3 tools/mix.py --list               every sound name a cue can use (synth effects + real recordings)

BACKGROUND SOUNDS follow the picture by themselves: every scene asks for its ambience (src/core/sound.js: the river
scene a flowing river, a night scene crickets, a yagna its fire...) and capture.mjs cues writes that map to
data/cues.json "sound". Here they are laid quietly under everything (about 22 dB under the voice, a little lower
while a word is spoken; at most two at once; soft fades at every change). Text cards add a paper sound, lightning
its thunder, a vision a shimmer. script.json "ambience": "auto" (default) | "off"; "sound_volume": dB (e.g. -3, +3).

script.json "music": "auto" (default: each part of the story gets the mode that fits it, from the lines' "feel":
"danger" | "sad" | "prayer" | "story" | "joy" | "wonder", else from the light of the picture), one mode for the whole
film, or sections [[line, mode], ...]. Parts cross-fade at their lines; all modes share one key and one loudness:
"spiritual" (a plucked tanpura with its buzzing bloom, bansuri phrases in raag Bhupali that land in the pauses, soft
string chords; calm, for most stories), "spiritual_tabla" (the same with a soft keherwa tabla: a journey, a festival,
a happy ending), "devotional" (tanpura drone + sitar plucks), "emotional" (warm pad), "tension" (dark drone),
"bed" (light pad), "none", or "audio/your-track.mp3" (a royalty-free file in the project).
The music is stereo and dips under the voice (fast down when a word starts, slow back up in a pause); the flute dips
more than the drone, so a melody never talks over the narrator.
"""
import json, os, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
P = Path(ARGS[0] if ARGS else '.')
SND_DIR = next((d for d in (P / 'sounds', Path(__file__).resolve().parent.parent / 'sounds') if d.is_dir()), P / 'sounds')
SR = 48000
rng = np.random.default_rng(42)
if '--list' in sys.argv:
    print('synth effects: whoosh pop thud slam sparkle tock alarm bell chant slide conch damru shimmer')
    print('real sounds (' + str(SND_DIR) + '): ' + (' '.join(sorted(f.stem for f in SND_DIR.glob('*.ogg'))) or 'none'))
    sys.exit(0)
cj = json.loads((P / 'data/cues.json').read_text())
script = json.loads((P / 'script.json').read_text())
DUR = float(cj['duration'])
N = int(DUR * SR) + SR // 10

def lp(x, f, o=2): b, a = signal.butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, f0, f1, o=2): b, a = signal.butter(o, [f0 / (SR / 2), f1 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def db(x): return 10 ** (x / 20)
def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=None):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    rest = n - na; e[na:] = np.exp(-np.linspace(0, r or 5, rest)) if rest > 0 else 1; return e
def sweep(f0, f1, d, shape='exp'):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d) if shape == 'exp' else f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(d): return rng.standard_normal(int(d * SR))

# ---------- effects ----------
def whoosh(d=0.38, **_):
    n = noise(d); lo, hi = lp(n, 500), lp(n, 2200)
    k = np.sin(np.pi * np.linspace(0, 1, len(n))); x = (lo * (1 - k) + hi * k) * k ** 1.5
    return x / (np.abs(x).max() + 1e-9) * 0.5
def pop(**_): x = sweep(560, 240, 0.11) * env(int(0.11 * SR), 0.002, 6); return lp(x, 3000) * 0.7
def thud(**_):
    d = 0.35; t = tt(d); x = np.sin(2 * np.pi * (70 + 40 * np.exp(-t * 30)) * t) * env(len(t), 0.002, 7)
    return x * 0.9 + lp(noise(d), 220) * env(len(t), 0.001, 12) * 0.3
def slam(**_):
    d = 0.5; t = tt(d); x = np.sin(2 * np.pi * (60 + 60 * np.exp(-t * 25)) * t) * env(len(t), 0.002, 6)
    return np.tanh(1.6 * (x + lp(noise(d), 1200) * env(len(t), 0.001, 10) * 0.6)) * 0.9
def sparkle(d=1.2, **_):
    notes = [523, 659, 784, 880, 1047, 1319]; x = np.zeros(int(d * SR) + SR // 2)
    for k, f in enumerate(notes):
        st = int(k * d / len(notes) * SR); n = int(0.5 * SR); t = tt(0.5)
        x[st:st + n] += (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(n, 0.004, 6) * 0.22
    return lp(x, 4500)
def tock(**_): d = 0.09; t = tt(d); return (np.sin(2 * np.pi * 420 * t) + 0.3 * np.sin(2 * np.pi * 840 * t)) * env(len(t), 0.001, 9) * 0.35
def alarm(d=2.0, **_):
    x = np.zeros(int(d * SR)); one = np.sin(2 * np.pi * 150 * tt(0.22)) * env(int(0.22 * SR), 0.02, 5)
    for st in np.arange(0, d - 0.25, 0.5): i = int(st * SR); x[i:i + len(one)] += one
    return lp(x, 900) * 0.55
def bell(d=2.0, **_):
    """temple bell: rich harmonics with long decay"""
    t = tt(d); x = np.zeros(len(t))
    for f, g in [(261.6, 1.0), (523.2, 0.6), (784.9, 0.3), (1046.5, 0.15)]:
        x += np.sin(2 * np.pi * f * t + rng.uniform(0, 2*np.pi)) * g
    return lp(x * env(len(t), 0.002, 3), 3000) * 0.7
def chant(d=3.0, **_):
    """soft om-like pad"""
    t = tt(d); x = np.zeros(len(t))
    for f in [130.8, 196.0, 261.6]: x += np.sin(2 * np.pi * f * t + np.sin(t * 0.3) * 0.5)
    e = np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)
    return lp(x * e, 1500) * 0.4
def slide(d=1.0, **_):
    n = lp(noise(d), 700); e = np.sin(np.pi * np.linspace(0, 1, len(n))) ** 2
    return n / (np.abs(n).max() + 1e-9) * e * 0.35 + sweep(260, 120, d) * e * 0.08

def conch(d=2.6, **_):
    """the shankh: a brass-like call that swells, rises a little in pitch, holds and falls away (synthesized: no CC0
    recording of a conch was found)"""
    t = tt(d); f = 233 * (1 + 0.03 * np.minimum(1, t / 0.35)) * (1 + 0.004 * np.sin(2 * np.pi * 5.2 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.zeros(len(t))
    for k in range(1, 14): x += np.sin(k * ph + rng.uniform(0, 6.3)) / k ** 0.7
    x = bp(x, 300, 2600) + 0.06 * bp(noise(d), 900, 2400)
    e = np.minimum(1, t / 0.35) ** 1.5 * np.minimum(1, (d - t) / 0.7); return np.tanh(1.4 * x * e) * 0.8
def damru(d=1.6, **_):
    """Shiva's damru: fast alternating strokes of a small two-headed drum"""
    x = np.zeros(int(d * SR) + SR // 4); st, k = 0.0, 0
    while st < d:
        n = int(0.16 * SR); tq = tt(0.16); f0 = (240 if k % 2 else 200) * (1 + 0.3 * np.exp(-tq * 40))
        one = np.sin(2 * np.pi * np.cumsum(f0) / SR) * env(n, 0.001, 9) + bp(noise(0.16), 1500, 5000) * env(n, 0.0005, 30) * 0.25
        i = int(st * SR); x[i:i + n] += one * (0.6 + 0.4 * np.sin(np.pi * st / d)); st += 0.085 + 0.01 * (k % 2); k += 1
    return lp(x, 6000) * 0.7
def shimmer(d=2.4, **_):
    """a vision opens: a soft rising chord of bells over a low om"""
    a = sparkle(d * 0.6); b = chant(d); x = np.zeros(max(len(a), len(b))); x[:len(a)] += a; x[:len(b)] += b * 0.7; return x
def rumble(d=3.0, **_):
    """a deep earth rumble (a city sinking, Yama's road)"""
    n = lp(noise(d), 90, 4); t = tt(d)[:len(n)]; return n / (np.abs(n).max() + 1e-9) * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 1.0) * 0.9

FX = dict(whoosh=whoosh, pop=pop, thud=thud, slam=slam, sparkle=sparkle, tock=tock, alarm=alarm,
          bell=bell, chant=chant, slide=slide, conch=conch, damru=damru, shimmer=shimmer)
LEVEL = dict(whoosh=-18, pop=-15, thud=-12, slam=-10, sparkle=-16, tock=-18, alarm=-18,
             bell=-14, chant=-18, slide=-19, conch=-13, damru=-14, shimmer=-17)

# ---------- music ----------
def music_devotional():
    """tanpura drone + sitar-like plucks on a pentatonic scale — meditative, warm"""
    t = np.arange(N) / SR; x = np.zeros(N)
    # tanpura drone: Sa (C3) + Pa (G3) with slow modulation
    for f, g in [(130.8, 0.5), (196.0, 0.35), (261.6, 0.2), (392.0, 0.15)]:
        x += np.sin(2 * np.pi * f * t + np.sin(t * 0.15) * 0.6) * g
    # slow swell
    x *= 0.5 + 0.5 * np.sin(2 * np.pi * t / 12) ** 2
    # sitar-like plucks: pentatonic (Sa Re Ga Pa Dha)
    pen = [261.6, 293.7, 329.6, 392.0, 440.0, 523.2, 587.3]
    beat = 60 / 72  # slow tempo
    for k in range(int(DUR / beat) + 1):
        f = pen[k % len(pen)] * (2 if k % 5 == 3 else 1)
        st = int(k * beat * SR); n = int(0.8 * SR)
        if st + n >= N: continue
        pt = tt(0.8)
        # sitar = sine + harmonics + fast attack + long decay
        pluck = (np.sin(2 * np.pi * f * pt) + 0.4 * np.sin(4 * np.pi * f * pt) +
                 0.15 * np.sin(6 * np.pi * f * pt)) * env(n, 0.002, 5)
        # slight vibrato
        pluck *= 1 + 0.03 * np.sin(2 * np.pi * 5 * pt)
        x[st:st + n] += pluck * 0.15
    x = lp(x, 3500)
    fade = np.ones(N); fo = int(2.0 * SR); fade[-fo:] = np.linspace(1, 0, fo)
    fi = int(1.0 * SR); fade[:fi] *= np.linspace(0, 1, fi)
    return x / (np.abs(x).max() + 1e-9) * fade

def music_emotional():
    """warm strings-like pad with gentle chord movement"""
    t = np.arange(N) / SR; x = np.zeros(N)
    chords = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 293.7], [196.0, 261.6, 392.0]]
    bar = 60 / 60 * 4  # one bar = 4 beats at 60 bpm
    for b in range(int(np.ceil(DUR / bar)) + 1):
        ch = chords[b % 4]; st = int(b * bar * SR); n = int(bar * SR)
        if st >= N: break
        pt = tt(bar); e = np.minimum(1, pt / 1.0) * np.minimum(1, (bar - pt) / 1.0)
        pad = sum(np.sin(2 * np.pi * f / 2 * pt) + 0.3 * np.sin(2 * np.pi * f * pt) +
                  0.1 * np.sin(4 * np.pi * f * pt) for f in ch) * e * 0.12
        end = min(n, N - st)
        x[st:st + end] += pad[:end]
    x = lp(x, 2800)
    fade = np.ones(N); fo = int(2.0 * SR); fade[-fo:] = np.linspace(1, 0, fo)
    fi = int(1.0 * SR); fade[:fi] *= np.linspace(0, 1, fi)
    return x / (np.abs(x).max() + 1e-9) * fade

def music_tension():
    """dark drone for dramatic moments"""
    t = np.arange(N) / SR; x = np.zeros(N)
    for f, g in [(55, 0.5), (82.4, 0.3), (110, 0.2), (130.8, 0.12)]: x += np.sin(2 * np.pi * f * t + np.sin(t * 0.3) * 0.5) * g
    x *= 0.55 + 0.45 * np.sin(2 * np.pi * t / 8) ** 2
    beat = 60 / 84; ping = lambda f: (np.sin(2 * np.pi * f * tt(1.2)) + 0.3 * np.sin(4 * np.pi * f * tt(1.2))) * env(int(1.2 * SR), 0.01, 5)
    seq = [220.0, 261.6, 196.0, 174.6]
    for k in range(int(DUR / (beat * 2))):
        i = int(k * beat * 2 * SR); pg = ping(seq[(k // 2) % 4]) * 0.35
        if i + len(pg) < N: x[i:i + len(pg)] += pg
    x = lp(x, 2200); fade = np.ones(N); fo = int(1.5 * SR); fade[-fo:] = np.linspace(1, 0, fo); fi = int(0.8 * SR); fade[:fi] *= np.linspace(0, 1, fi)
    return x / (np.abs(x).max() + 1e-9) * fade

def music_bed():
    """light pad — same as the original faceless-shorts bed"""
    bpm = 100; beat = 60 / bpm; bar = beat * 4
    chords = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]]
    x = np.zeros(N)
    for b in range(int(np.ceil(DUR / bar)) + 1):
        ch = chords[b % 4]; st = int(b * bar * SR); n = int(bar * SR)
        if st >= N: break
        t = tt(bar); e = np.minimum(1, t / 0.4) * np.minimum(1, (bar - t) / 0.4)
        pad = sum(np.sin(2 * np.pi * f / 2 * t) + 0.25 * np.sin(2 * np.pi * f * t) for f in ch) * e * 0.10
        x[st:st + n] += pad[:max(0, min(n, N - st))]
        for k in range(8):
            f = ch[[0, 1, 2, 1, 2, 0, 1, 2][k]] * (2 if k % 4 == 2 else 1); ps = st + int(k * beat / 2 * SR); pn = int(0.5 * SR)
            if ps + pn >= N: continue
            pt = tt(0.5); pl = (np.sin(2 * np.pi * f * pt) + 0.35 * np.sin(4 * np.pi * f * pt)) * env(pn, 0.003, 7) * 0.12
            x[ps:ps + pn] += pl
    x = lp(x, 3200)
    fade = np.ones(N); fo = int(1.2 * SR); fade[-fo:] = np.linspace(1, 0, fo)
    return x / (np.abs(x).max() + 1e-9) * fade

# ---------- music: "spiritual" and "spiritual_tabla" (our own: tanpura + bansuri + soft strings [+ tabla]) ----------
# Key: Sa = C3, the key of every mode here, so sections cross-fade in tune. Everything is made once per note and placed, so a
# 12-minute film costs about as much as a 1-minute one. Returns (bed, lead): stereo float32; the lead (flute) is
# ducked deeper under the voice than the bed.
F32 = np.float32
SA = 130.81
BHUP = [196.00, 220.00, 261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33]   # P. D. | S R G P D | S' R'


def put(dst, x, t, g=1.0, pan=0.0):
    """add mono x into stereo dst at t seconds (equal-power pan, centre = unity)"""
    i = int(t * SR)
    if i >= len(dst) or g == 0: return
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(dst) - i)
    if n <= 0: return
    a = (pan + 1) * np.pi / 4
    dst[i:i + n, 0] += x[:n] * (g * np.cos(a) * 1.4142)
    dst[i:i + n, 1] += x[:n] * (g * np.sin(a) * 1.4142)


def _ir(seed, sec=2.8):
    """a hall impulse response: dark tail, a little brighter early (each channel its own, for width)"""
    r = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR; x = r.standard_normal(n)
    lo = lp(x, 2000); ir = lo * np.exp(-t / (sec * 0.30)) + (x - lo) * np.exp(-t / (sec * 0.10)) * 0.5
    ir[:int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))
    ir = np.concatenate([np.zeros(int(0.022 * SR)), ir])
    return (ir / np.sqrt(np.sum(ir ** 2))).astype(F32)


_IRS = []
def hall(x, wet):
    if not _IRS: _IRS.extend([_ir(11), _ir(12)])
    out = np.empty_like(x)
    for c in range(2): out[:, c] = x[:, c] * (1 - wet) + signal.oaconvolve(x[:, c], _IRS[c])[:len(x)].astype(F32) * wet * 1.3
    return out


def rmsn(x, db_=0.0):
    r = float(np.sqrt(np.mean(x.astype(np.float64) ** 2)) + 1e-12); return (x * (db(db_) / r)).astype(F32)


_TN = {}
def tanpura_note(f, v=0):
    """one tanpura pluck (~7 s): 24 harmonics; the jawari bridge makes a band of upper harmonics bloom after the pluck
    and slide down over the note (the 'ji' shimmer)"""
    if (f, v) in _TN: return _TN[(f, v)]
    r = np.random.default_rng(int(f * 10) + v); d = 7.5; t = tt(d); x = np.zeros(len(t))
    c = 15 - 8 * (1 - np.exp(-t / 2.2))                              # the bloom's centre harmonic, sliding down
    for k in range(1, 25):
        fk = f * k * (1 + 0.00002 * k * k)
        base = k ** -1.0 * np.exp(-t / (4.5 / (1 + 0.07 * k)))
        bloom = 0.55 * np.exp(-((k - c) / 3.5) ** 2) * (1 - np.exp(-t / 0.35)) * np.exp(-t / 3.0)
        x += (base + bloom * k ** -0.35) * np.sin(2 * np.pi * fk * t + r.uniform(0, 2 * np.pi))
    x *= np.minimum(1, t / 0.006) * (1 + 0.04 * np.sin(2 * np.pi * (0.7 + 0.2 * v) * t))
    x[:int(0.02 * SR)] += hp(r.standard_normal(int(0.02 * SR)), 2500) * np.linspace(0.12, 0, int(0.02 * SR))
    x = lp(x, 7000); x *= np.minimum(1, (d - t) / 1.5)
    _TN[(f, v)] = (x / (np.abs(x).max() + 1e-9)).astype(F32); return _TN[(f, v)]


def tanpura_layer(dst, t0=0.0):
    """the classic cycle: Pa (low) · Sa · Sa · Sa (an octave down), then a breath, again and again"""
    r = np.random.default_rng(5); t = t0; k = 0
    while t < DUR:
        for j, (f, g) in enumerate([(SA * 0.75, 0.85), (SA, 1.0), (SA, 0.95), (SA / 2, 1.1)]):
            put(dst, tanpura_note(f, (k + j) % 2), t + r.normal(0, 0.012), g * r.uniform(0.9, 1.0), -0.3)
            t += 1.3
        t += 0.9; k += 1


def flute_phrase(notes, r):
    """bansuri: one breath through a phrase [(freq, dur), ...]: glides (meend) between notes, delayed vibrato on long
    notes, a soft chiff at the start, breath noise"""
    d = sum(n for _, n in notes) + 0.6; L = int(d * SR); f = np.zeros(L); a = np.zeros(L); t0 = 0.0; prev = None
    for j, (fr, nd) in enumerate(notes):
        i0, i1 = int(t0 * SR), int((t0 + nd) * SR); f[i0:i1] = fr
        if prev:                                                       # meend: glide in from the last note
            g = min(int(0.11 * SR), i1 - i0); f[i0:i0 + g] = prev * (fr / prev) ** (np.linspace(0, 1, g) ** 0.6)
        tl = np.arange(i1 - i0) / SR
        if nd > 0.7: f[i0:i1] *= 1 + 0.006 * np.sin(2 * np.pi * 5.2 * tl) * np.clip((tl - 0.35) / 0.4, 0, 1)
        a[i0:i1] = 1 - 0.25 * np.exp(-tl / 0.05) if prev else 1           # a small dip as the finger moves
        prev = fr; t0 += nd
    a[int(t0 * SR):] = 0
    e = lp(a, 9) * np.minimum(1, np.arange(L) / (0.12 * SR))
    e *= np.clip((t0 + 0.35 - np.arange(L) / SR) / 0.7, 0, 1) ** 0.7   # the breath runs out softly
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) + 0.20 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    breath = bp(r.standard_normal(L), 1200, 4200) * 0.09
    chiff = np.zeros(L); n = int(0.06 * SR); chiff[:n] = bp(r.standard_normal(n), 1800, 6000) * np.linspace(0.25, 0, n)
    return ((tone + breath) * e + chiff).astype(F32)


def flute_notes(r, first=False):
    """a phrase in raag Bhupali: mostly steps, now and then a leap; it rests on Sa, Ga or Pa"""
    i = int(r.choice([2, 4])) if first else int(r.integers(2, 7)); out = []
    for _ in range(int(r.integers(3, 7))):
        out.append([BHUP[i], float(r.choice([0.42, 0.55, 0.8, 1.1], p=[0.25, 0.35, 0.25, 0.15]))])
        i = int(np.clip(i + r.choice([-2, -1, -1, 1, 1, 2]), 1, 7))
    out.append([BHUP[int(r.choice([2, 4, 5]))], float(r.uniform(1.8, 3.0))])
    if r.random() < 0.5:                                               # a kan: a quick grace note from above
        lo = BHUP.index(out[-1][0]); out[-1][1] -= 0.07; out.insert(-1, [BHUP[min(8, lo + 1)], 0.07])
    return out


def pauses():
    """the gaps in the narration (from data/lines.json), so the flute can answer the voice there"""
    lf = P / 'data/lines.json'
    if not lf.exists(): return []
    L = json.loads(lf.read_text())['lines']
    return [L[0]['start']] + [b['start'] for a_, b in zip(L, L[1:]) if b['start'] - a_['end'] > 0.25] + [L[-1]['end']]


def flute_layer(dst):
    r = np.random.default_rng(9); ps = pauses(); t = 5.5; first = True
    while t < DUR - 5:
        near = [p for p in ps if abs(p - t) < 2.2]                    # start in a pause of the voice if one is near
        t = (min(near, key=lambda p: abs(p - t)) - 0.15) if near else t
        x = flute_phrase(flute_notes(r, first), r); first = False
        put(dst, x, t, r.uniform(0.8, 1.0), 0.22)
        t += len(x) / SR + r.uniform(3.5, 7.5)
    put(dst, flute_phrase([[BHUP[4], 0.6], [BHUP[3], 0.5], [BHUP[2], 2.6]], r), max(0, DUR - 4.6), 0.9, 0.22)   # home to Sa at the end


_CH = {}
def string_bar(ch, d=8.0):
    """a soft string chord swell: 3 slightly detuned bowed voices per note, panned wide"""
    if ch in _CH: return _CH[ch]
    t = tt(d); out = np.zeros((len(t), 2), F32); r = np.random.default_rng(len(_CH))
    sw = (np.minimum(1, t / 2.6) * np.minimum(1, (d - t) / 2.6)) ** 1.3
    for f in ch:
        for det, pan in [(-6, -0.6), (0, 0.0), (6, 0.6)]:
            ph = 2 * np.pi * f * 2 ** (det / 1200) * t + r.uniform(0, 6.28)
            x = sum(np.sin(k * ph) / k for k in range(1, 9))
            put(out, lp(x * sw, 1400).astype(F32), 0, 0.33, pan)
    _CH[ch] = out; return out


def strings_layer(dst):
    prog = [(130.81, 196.00, 329.63), (110.00, 164.81, 261.63), (87.31, 174.61, 261.63), (130.81, 196.00, 293.66)]
    t, k = 0.0, 0
    while t < DUR:
        b = string_bar(prog[k % 4]); i = int(t * SR); n = min(len(b), len(dst) - i)
        if n > 0: dst[i:i + n] += b[:n]
        t += 6.0; k += 1                                               # bars overlap by 2 s: a seamless swell


def _drum(parts, d, click=0.0, seed=0):
    t = tt(d); x = sum(g * np.exp(-t / dec) * np.sin(2 * np.pi * f * t) for f, g, dec in parts)
    if click: n = int(0.004 * SR); x[:n] += hp(np.random.default_rng(seed).standard_normal(n), 3000) * click
    return (x * np.minimum(1, t / 0.0015)).astype(F32)


def tabla_kit():
    na = _drum([(261.6, 1, .32), (523.3, .45, .22), (784.9, .3, .16), (1052, .16, .1), (1317, .08, .07)], .7, .5, 1)
    tin = _drum([(523.3, 1, .25), (784.9, .35, .15), (1052, .2, .09)], .5, .3, 2)
    ti = _drum([(261.6, .6, .045), (523.3, .4, .035), (1605, .2, .02)], .12, .7, 3)
    t = tt(0.8); fg = 82 * (1 + 0.22 * np.minimum(1, t / 0.12) * np.exp(-t / 0.5))   # bayan: the palm presses, the pitch rises
    ge = (np.sin(2 * np.pi * np.cumsum(fg) / SR) * np.exp(-t / 0.32) * np.minimum(1, t / 0.003)).astype(F32)
    ke = (lp(np.random.default_rng(4).standard_normal(int(0.05 * SR)), 500) * np.linspace(1, 0, int(0.05 * SR)) ** 2 * 0.6).astype(F32)
    z = lambda *xs: sum(np.pad(x, (0, max(map(len, xs)) - len(x))) for x in xs)
    return {'na': na, 'tin': tin, 'ti': ti, 'ge': ge, 'ke': ke, 'dha': z(na, ge * 0.8), 'dhi': z(tin, ge * 0.8)}


def tabla_layer(dst, start):
    """keherwa (8 beats: dha ge na ti | na ke dhi na), slow and soft, a small change every fourth cycle"""
    K = tabla_kit(); r = np.random.default_rng(21); beat = 0.42
    theka = ['dha', 'ge', 'na', 'ti', 'na', 'ke', 'dhi', 'na']; fill = ['dha', 'ge', 'na', 'ti', 'na', 'ti', 'dha', 'ge']
    acc = [1.0, 0.6, 0.75, 0.55, 0.8, 0.5, 0.85, 0.65]; t = start; c = 0; end = DUR - 3.2
    while t + 8 * beat < end:
        for j, bol in enumerate(fill if c % 4 == 3 else theka):
            g = acc[j] * r.uniform(0.88, 1.0) * min(1.0, 0.35 + 0.33 * c)          # fades in over two cycles
            put(dst, K[bol], t + j * beat + r.normal(0, 0.006), g, -0.12 if bol in ('ge', 'ke') else 0.12)
        t += 8 * beat; c += 1
    put(dst, K['dha'], t, 1.0, 0)                                    # sam: one last dha to close


def music_spiritual(tabla=False):
    tan = np.zeros((N, 2), F32); tanpura_layer(tan)
    strn = np.zeros((N, 2), F32); strings_layer(strn)
    fl = np.zeros((N, 2), F32); flute_layer(fl)
    bed = rmsn(tan, 0) + rmsn(strn, -7)
    if tabla:
        tb = np.zeros((N, 2), F32); ps = pauses(); tabla_layer(tb, next((p for p in ps if p > 6), 6.0) if ps else 6.0)
        bed += rmsn(lp(tb.T, 4000).T.astype(F32), -5)
    bed = hall(hp(bed.T, 75).T.astype(F32), 0.30); lead = hall(rmsn(fl, -1.5), 0.42)
    fade = np.ones(N, F32); fi = int(2.5 * SR); fade[:fi] = np.linspace(0.35, 1, fi) ** 1.5   # a soft start under the hook
    fo = int(2.5 * SR); fade[-fo:] = np.linspace(1, 0, fo) ** 1.2                            # rings out to the very end
    return bed * fade[:, None], lead * fade[:, None]


def load_audio(f):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).reshape(-1, 2).astype(np.float64)

# ---------- real sounds ----------
_RS = {}
def real(name):
    """sounds/<name>.ogg as mono float32 at 48 kHz, or None"""
    if name not in _RS:
        f = SND_DIR / f'{name}.ogg'
        if not f.is_file(): _RS[name] = None
        else:
            out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
            _RS[name] = np.frombuffer(out, dtype=np.float32).astype(F32)
    return _RS[name]
def active_rms(x):
    """the loudness reference of a sound: its loudest 0.15 s (as sounds/LEVELS.txt measures it)"""
    x = np.asarray(x, np.float64); h = int(0.15 * SR)
    if len(x) <= h: return float(np.sqrt(np.mean(x ** 2) + 1e-12))
    c = np.concatenate([[0], np.cumsum(x ** 2)]); return float(np.sqrt((c[h:] - c[:-h]).max() / h + 1e-12))
def _levels():
    """sounds/LEVELS.txt: how many dB under the voice each recording sits (its loudest moment)"""
    out = {}
    try:
        for ln in (SND_DIR / 'LEVELS.txt').read_text(encoding='utf-8').splitlines():
            w = ln.split()
            if len(w) > 3 and w[1] in ('bed', 'single'):
                try: out[w[0]] = float(w[3])
                except ValueError: pass
    except OSError: pass
    return out
UNDER = _levels()
def loop_to(x, n, seed=0):
    """x repeated to n samples with 1 s equal-power cross-fades, from a random start (two scenes never sound alike)"""
    r = np.random.default_rng(seed); xf = min(SR, len(x) // 3); out = np.zeros(n, F32)
    pos = 0; x = np.roll(x, -int(r.integers(0, max(1, len(x) - xf))))
    fin, fout = np.sin(np.linspace(0, np.pi / 2, xf)).astype(F32), np.cos(np.linspace(0, np.pi / 2, xf)).astype(F32)
    while pos < n:
        seg = x.copy(); seg[:xf] *= fin if pos else 1; seg[-xf:] *= fout
        k = min(len(seg), n - pos); out[pos:pos + k] += seg[:k]; pos += len(seg) - xf
    return out
# the beds the scenes ask for, in order of importance (at most two play at once: the first two a scene asks for)
BEDS = ['fire', 'rain', 'waves', 'river', 'waterfall', 'rumble', 'crowd_murmur', 'temple', 'village', 'wind_high', 'wind', 'cave_drip', 'birds_forest', 'birds_morning', 'crickets_night']
BED_UNDER = dict(rumble=24, temple=26)                              # the synth beds; the recordings: sounds/LEVELS.txt
BED_LIFT = 8   # the beds play under music too: LEVELS.txt's numbers (for a film without music) + 8 dB → ~20-22 dB under the speaking voice
HIT = dict(paper=('paper_flip', 'page_turn', 'paper_rustle'), thunder=('thunder', 'thunder_far'), vision=('shimmer',))
HIT_UNDER = dict(paper_flip=16, page_turn=16, paper_rustle=17, shimmer=17)   # a card's paper is softer than the file's level
AMB = str(script.get('ambience', 'auto') or 'off').lower(); VOL = float(script.get('sound_volume', 0) or 0)
snd = cj.get('sound') or {}
def bed_plan():
    """-> {name: gain per step 0..1 (with fades)}, step"""
    st = float(snd.get('step') or 0.25); steps = snd.get('beds') or []
    if AMB == 'off' or not steps: return {}, st
    if snd.get('times'):                                               # samples at given times → a 0.25 s grid
        tm = np.asarray(snd['times'], float); st = 0.25
        idx = np.clip(np.searchsorted(tm, np.arange(0, DUR, st), 'right') - 1, 0, len(steps) - 1); steps = [steps[k] for k in idx]
    names = [b for b in BEDS if any(b in x for x in steps)] + sorted({b for x in steps for b in x} - set(BEDS))
    m = {b: np.zeros(len(steps)) for b in names}
    for k, x in enumerate(steps):
        for b in sorted(set(x), key=lambda q: names.index(q))[:2]: m[b][k] = 1
    out, fade = {}, max(1, int(round(0.8 / st)))
    for b, a in m.items():
        on = np.flatnonzero(a)
        for i, j in zip(on, on[1:]):                                   # a gap under 1 s (a quick cut away): keep playing
            if 1 < j - i <= int(1.0 / st) + 1: a[i:j] = 1
        # a run under 0.8 s (only a dissolve's half): drop it
        d = np.diff(np.concatenate([[0], a, [0]])); s0, s1 = np.flatnonzero(d == 1), np.flatnonzero(d == -1)
        for i, j in zip(s0, s1):
            if j - i < fade: a[i:j] = 0
        if a.any(): out[b] = np.convolve(np.pad(a, fade), np.ones(fade) / fade, 'same')[fade:-fade]
    return out, st
PLAN, STEP = bed_plan()
def plan_text():
    if not PLAN: return 'background sounds: ' + ('off (script.json "ambience")' if AMB == 'off' else 'none (run capture.mjs cues first)')
    n = len(next(iter(PLAN.values()))); runs, cur = [], None
    for k in range(n):
        now = '+'.join(b for b in PLAN if PLAN[b][k] > 0.5) or '-'
        if now != cur: runs.append([k * STEP, now]); cur = now
    hits = snd.get('hits') or []
    return 'background sounds: ' + ' | '.join(f'{t:.0f} s {b}' for t, b in runs) + (f'  ·  {len(hits)} hits ({", ".join(sorted({h[1] for h in hits}))})' if hits else '')
print(plan_text())
missing = sorted(b for b in PLAN if b not in ('temple', 'rumble') and real(b) is None)
if missing: print(f'  (no recording in {SND_DIR} for: {", ".join(missing)}: silent)')

# ---------- mix ----------
mix = np.zeros((N, 2), F32)
vf = P / 'data/narration.wav'
voice = None
if vf.exists():
    v = load_audio(vf)[:N]; voice = np.zeros((N, 2), F32); voice[:len(v)] = v
    rms = np.sqrt(np.mean(voice.astype(np.float64) ** 2) + 1e-12); voice *= db(-19) / rms
    mix += voice


def duck_gain(depth):
    """music gain under the voice: down fast (30 ms) when a word starts, back up slowly (400 ms) in a pause, starting
    60 ms early so the first syllable is never covered; depth in dB"""
    hop = int(0.01 * SR); vm = np.abs(voice.mean(1)); n = len(vm) // hop
    r = np.sqrt(np.mean(vm[:n * hop].reshape(n, hop).astype(np.float64) ** 2, 1)); r /= np.percentile(r, 95) + 1e-9
    on = np.clip((20 * np.log10(r + 1e-6) + 32) / 14, 0, 1)            # -32 dB under loud speech → 0, -18 dB → full
    on = np.concatenate([on[6:], np.zeros(6)])                          # look ahead 60 ms
    ka, kr = np.exp(-0.01 / 0.03), np.exp(-0.01 / 0.4); sm = np.empty(n); cur = 0.0
    for k, x in enumerate(on): c = ka if x > cur else kr; cur = c * cur + (1 - c) * x; sm[k] = cur
    return np.interp(np.arange(N), np.arange(n) * hop, db(-depth * sm)).astype(F32)


MODES = ('spiritual', 'spiritual_tabla', 'devotional', 'emotional', 'tension', 'bed')
music_fn = {'devotional': music_devotional, 'emotional': music_emotional, 'tension': music_tension, 'bed': music_bed}
# "auto": the music follows the story. A line's "feel" (written in script.json, it holds until the next one) decides;
# before any "feel", the light of the picture at that line does (data/cues.json "moods", from capture.mjs cues).
FEEL = {'danger': 'tension', 'sad': 'emotional', 'prayer': 'devotional', 'story': 'spiritual', 'joy': 'spiritual_tabla', 'wonder': 'bed'}
LIGHT = {'danger': 'tension', 'ember': 'tension', 'twilight': 'emotional', 'divine': 'devotional', 'void': 'bed'}   # any other light: spiritual

def auto_sections(lines):
    """-> [[line, mode], ...], each part long enough to be heard as music"""
    moods, feel, want = cj.get('moods') or [], None, []
    for i, _ in enumerate(lines):
        f = str(script['lines'][i].get('feel') or '').lower()
        if f and f not in FEEL: sys.exit(f'line {i}: unknown "feel": "{f}" (have: {", ".join(FEEL)})')
        feel = f or feel
        want.append(FEEL[feel] if feel else LIGHT.get(moods[i] if i < len(moods) else '', 'spiritual'))
    if not feel and 'tension' in want:                                 # the danger is over: the ending is a victory
        k = len(want) - want[::-1].index('tension')
        k = max(k, next((i for i, l in enumerate(lines) if l['start'] >= 0.7 * DUR), len(want)))   # only the last third
        if k < len(want): want[k:] = ['spiritual_tabla'] * (len(want) - k)
    runs = []
    for i, m in enumerate(want):
        if runs and runs[-1][1] == m: continue
        runs.append([i, m])
    at = lambda r: lines[r[0]]['start'] if r[0] else 0.0
    while len(runs) > 1:                                               # a part under 8 s (the hook: 5 s) joins a neighbour
        ends = [at(r) for r in runs[1:]] + [DUR]; d = [e - at(r) for r, e in zip(runs, ends)]
        bad = [k for k, x in enumerate(d) if x < (5 if k == 0 else 8)]
        if not bad: break
        k = min(bad, key=lambda q: d[q])
        # into the calmer neighbour first (danger music must not spread over a quiet part), then into the longer one
        near = [q for q in (k - 1, k + 1) if 0 <= q < len(runs)]
        if min(near, key=lambda q: (runs[q][1] == 'tension', -d[q])) > k: runs[k + 1][0] = runs[k][0]
        runs.pop(k)
        runs = [r for q, r in enumerate(runs) if q == 0 or runs[q - 1][1] != r[1]]
    return runs

MUSIC_DB = -29.5                                                      # every mode and music file at the same loudness
def level(bed, lead=None):
    x = bed if lead is None else bed + lead
    return db(MUSIC_DB) / (np.sqrt(np.mean(x.astype(np.float64) ** 2)) + 1e-12)

def track(mode):
    """-> (bed, lead or None), stereo float32, at the film's music level (before the dips under the voice)"""
    if mode in ('spiritual', 'spiritual_tabla'):
        bed, lead = music_spiritual(tabla=mode == 'spiritual_tabla'); g = level(bed, lead); return bed * g, lead * g
    if mode in music_fn: m = music_fn[mode](); m = np.stack([m, m], 1).astype(F32)
    elif (P / mode).is_file(): a = load_audio(P / mode)[:N]; m = np.zeros((N, 2), F32); m[:len(a)] = a   # a music file keeps its stereo
    else: sys.exit(f'unknown music "{mode}" (have: auto, {", ".join(MODES)}, none, or a file in the project)')
    return m * level(m), None

mus = script.get('music', 'auto') or 'none'
if mus != 'none':
    lines = json.loads((P / 'data/lines.json').read_text())['lines']
    secs = auto_sections(lines) if mus == 'auto' else [[0, mus]] if isinstance(mus, str) else mus
    bed, lead, xf = np.zeros((N, 2), F32), np.zeros((N, 2), F32), int(1.5 * SR)
    bounds = [(lines[min(i, len(lines) - 1)]['start'] if i else 0.0, mode) for i, mode in secs] + [(DUR + 1, None)]
    print('music' + (' (chosen from the story)' if mus == 'auto' else '') + ': ' + ' | '.join(f'{t0:.0f}-{min(t1, DUR):.0f} s {m}' for (t0, m), (t1, _) in zip(bounds, bounds[1:])))
    if '--plan' in sys.argv: sys.exit(0)                               # only show the choice
    for want in dict.fromkeys(m for _, m in bounds[:-1] if m != 'none'):   # one mode at a time, to keep memory low
        b_, l_ = track(want)
        for (t0, mode), (t1, _) in zip(bounds, bounds[1:]):
            if mode != want: continue
            a, b = max(0, int(t0 * SR) - xf // 2), min(N, int(t1 * SR) + xf // 2)
            w = np.ones(b - a, F32); k = min(xf, (b - a) // 2)
            if a > 0: w[:k] = np.linspace(0, 1, k)
            if b < N: w[-k:] = np.linspace(1, 0, k)
            bed[a:b] += b_[a:b] * w[:, None]
            if l_ is not None: lead[a:b] += l_[a:b] * w[:, None]
        del b_, l_
    if voice is not None: bed *= duck_gain(6)[:, None]; lead *= duck_gain(11)[:, None]
    else: bed *= db(3); lead *= db(3)                                    # no voice: the music is the whole sound
    if os.environ.get('MIX_STEMS'): wavfile.write(P / 'data/music_stem.wav', SR, np.clip(bed + lead, -1, 1))   # for checks
    mix += bed + lead; del bed, lead
# ---------- background sounds (the scenes' ambience) ----------
if PLAN:
    amb = np.zeros((N, 2), F32); xs = np.arange(N) / SR; tg = np.arange(len(next(iter(PLAN.values())))) * STEP
    for k, (b, g) in enumerate(PLAN.items()):
        if b == 'rumble': x = rumble(min(DUR, 60.0)).astype(F32); x = loop_to(x, N, k)
        elif b == 'temple':                                            # a soft Om with a far bell now and then
            x = chant(12.0).astype(F32); x = loop_to(x, N, k); bl = real('temple_bell'); bl = bl if bl is not None else bell(3.0).astype(F32)
            for t0 in np.arange(2.0, DUR, 11.0): i = int((t0 + rng.uniform(-2, 2)) * SR); n = min(len(bl), N - i); x[i:i + n] += bl[:n] * 0.5 if n > 0 else 0
        else:
            x = real(b)
            if x is None: continue
            x = loop_to(x, N, k)
        under = BED_UNDER[b] if b in BED_UNDER else UNDER.get(b, 22)
        x *= db(-19 - under + BED_LIFT + VOL) / active_rms(x[:min(N, 30 * SR)])
        gs = np.interp(xs, tg, g).astype(F32); x *= gs
        d = int(0.013 * SR); amb[:, 0] += x; amb[d:, 1] += x[:-d]           # a little width: the right side 13 ms later
        del x, gs
    if voice is not None: amb *= duck_gain(3)[:, None]
    if os.environ.get('MIX_STEMS'): wavfile.write(P / 'data/amb_stem.wav', SR, np.clip(amb, -1, 1))   # for checks
    mix += amb; del amb
# the one-shot hits the picture asks for: a card's paper, lightning's thunder, a vision's shimmer
last = {}
for t0, h in (snd.get('hits') or []) if AMB != 'off' else []:
    if t0 - last.get(h, -9) < 2.0 or t0 < 0.3: continue
    last[h] = t0; x, nm = None, h
    for nm in HIT.get(h, (h,)):
        x = FX[nm]() if nm in FX else real(nm)
        if x is not None: break
    if x is None: continue
    x = np.asarray(x, F32) * (db(-19 - HIT_UNDER.get(nm, UNDER.get(nm, 12)) + VOL) / active_rms(x))
    put(mix, x, t0, 1.0, float(rng.uniform(-0.25, 0.25)))
for c in cj['cues']:
    fn = FX.get(c['type'])
    if not fn:                                                         # a real recording: sounds/<type>.ogg
        x = real(c['type'])
        if x is None: print('unknown cue type, skipped:', c['type'], '(python3 tools/mix.py --list)'); continue
        x = x[:int(c['dur'] * SR)] if c.get('dur') else x
        x = x * (db(-19 - UNDER.get(c['type'], 12)) / active_rms(x)) * c.get('gain', 1.0)
        put(mix, x, c['t'], 1.0, c.get('pan', 0.0)); continue
    x = fn(**({'d': c['dur']} if c.get('dur') else {}))
    lvl = LEVEL.get(c['type'], -15)
    x = lp(x, 5000) * db(lvl) * c.get('gain', 1.0) / (np.abs(x).max() + 1e-9) * 0.9
    i = int(c['t'] * SR); n = min(len(x), N - i)
    if n > 0 and i >= 0: pan = c.get('pan', 0.0); mix[i:i + n, 0] += x[:n] * (1 - max(0, pan)); mix[i:i + n, 1] += x[:n] * (1 + min(0, pan))

mix = np.tanh(mix * 1.2) / 1.2
mix *= db(-1) / (np.abs(mix).max() + 1e-9)
mix = mix.astype(np.float64)
raw = P / 'data/mix_raw.wav'
wavfile.write(raw, SR, (mix * 32767).astype(np.int16))
# level to -14 LUFS (YouTube plays everything at about that loudness) with a -1.5 dB true-peak ceiling
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), str(P / 'data/mix.wav')], check=True)
raw.unlink()
print(f"data/mix.wav: {DUR:.2f} s | voice: {'yes' if voice is not None else 'NO'} | music: {mus} | {len(cj['cues'])} cues | background: {', '.join(PLAN) or 'none'}")
