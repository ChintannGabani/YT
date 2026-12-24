"""The look-and-rhythm check of a finished film, against numbers measured from 20 top puppet-stage Shorts
(115K-3.8M views): how dark the stage is, deep corners, the light pooled behind the action, colour, and the picture
rhythm (a change every ~2.6 s, never ~7 s without one, mostly hard cuts). A long 16:9 video (script.json "format":
"long") is read in its own frame, with the same look aims and a slower rhythm (2.5-4.5 s, never 9 s, 40 %+ cuts).

  bash SKILL/scripts/py SKILL/scripts/score.py <project> renders/<name>.mp4

Reads a frame a second (the end card left out) and data/shots.json (written by `node tools/capture.mjs check`).
The toran and the caption strip are our own fixed marks: they are left out of the corner and light-centre measures.
Prints PASS / WARN per measure and SCORE OK or SCORE WARN. numpy + ffmpeg only."""
import json, subprocess, sys
from pathlib import Path
import numpy as np

P, video = Path(sys.argv[1]), sys.argv[2]
SH = json.loads((P / 'data/shots.json').read_text()) if (P / 'data/shots.json').exists() else None
end = next((s['at'] for s in (SH or {}).get('shots', []) if s['id'] == 'END'), None)
fmt = (SH or {}).get('format') or json.loads((P / 'script.json').read_text()).get('format', 'short')
LONG = str(fmt).lower() in ('long', '16:9', 'landscape')     # a long 16:9 video: the same look aims, its own frame and rhythm
w, h = (960, 540) if LONG else (540, 960)
T0 = 50 if LONG else 100                              # the toran's height in the analysed frame
CAP = (440, 525) if LONG else (650, 735)              # the caption strip's rows
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'fps=1,scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float32)
if end: F = F[:max(1, int(end))]
F = F[1:] if len(F) > 3 else F                      # skip the fade-in frame


def lstar(rgb):
    c = rgb / 255; c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    Y = c @ np.array([0.2126, 0.7152, 0.0722], np.float32); f = np.where(Y > 0.008856, np.cbrt(Y), 7.787 * Y + 16 / 116)
    return 116 * f - 16


def box(a, k):                                       # a k x k box blur (light centre)
    c = np.cumsum(np.cumsum(np.pad(a, ((k, k), (k, k)), mode='edge'), 0), 1)
    return (c[2 * k:, 2 * k:] - c[:-2 * k, 2 * k:] - c[2 * k:, :-2 * k] + c[:-2 * k, :-2 * k]) / (4 * k * k)


Ls, sats, corners, glows = [], [], [], []
for f in F:
    g = f @ np.array([0.299, 0.587, 0.114], np.float32)
    Ls.append(float(lstar(f).mean()))
    mx, mn = f.max(2), f.min(2); sats.append(float(np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0).mean()))
    s = 60                                           # corners (top ones just under the toran), centre 320 px square
    corner = np.mean([g[T0:T0 + s, :s].mean(), g[T0:T0 + s, -s:].mean(), g[-s:, :s].mean(), g[-s:, -s:].mean()])
    corners.append(float(corner / max(1.0, g[h // 2 - 80:h // 2 + 80, w // 2 - 80:w // 2 + 80].mean())))
    gg = g.copy(); gg[:T0] = gg[T0:2 * T0].mean(); a0, a1 = CAP; gg[a0:a1] = np.minimum(gg[a0:a1], gg[a0 - 60:a0].mean())
    glows.append(int(np.unravel_index(np.argmax(box(gg[::4, ::4], 6)), gg[::4, ::4].shape)[0] * 4 * 2))

rows = []
def grade(name, v, lo, hi, fmt='{:.2f}', slack=0.0):
    ok = lo - slack <= v <= hi + slack
    rows.append(ok); print(f"{'PASS' if ok else 'WARN'}  {name:38s} {fmt.format(v):>7}   aim {fmt.format(lo)}-{fmt.format(hi)}")

grade('stage brightness (mean L*)', float(np.median(Ls)), 35, 46, '{:.1f}', 1.5)
grade('colour (saturation)', float(np.median(sats)), 0.33, 0.50, slack=0.02)
grade('corner ÷ centre light (vignette)', float(np.median(corners)), 0.25, 0.45, slack=0.02)
if LONG: grade('light centre height (px of 1080)', float(np.median(glows)), 430, 760, '{:.0f}', 30)
else: grade('light centre height (px of 1920)', float(np.median(glows)), 880, 1260, '{:.0f}', 40)
if SH:
    shots = [s for s in SH['shots'] if s['id'] != 'END']; endAt = end or SH['duration']
    ch = sorted([s['at'] for s in shots if s['at'] > 0.2] + [s['at'] + b for s in shots for b in s.get('beats', []) if 0.2 < s['at'] + b < endAt])
    pts = [0] + ch + [endAt]; gaps = np.diff(pts)
    joins = shots[1:]; cuts = sum(1 for s in joins if s['tr'] == 'cut') / max(1, len(joins))
    pa = (2.5, 4.5, 9.0, 0.40) if LONG else (2.2, 3.2, 7.5, 0.5)   # a long video breathes a little more
    grade('seconds per picture change', endAt / max(1, len(ch) + 1), pa[0], pa[1], '{:.1f}', 0.2)
    grade('longest hold without a change (s)', float(gaps.max()), 0, pa[2], '{:.1f}')
    grade('hard cuts share of joins', cuts, pa[3], 0.78, slack=0.05)
else:
    print('(no data/shots.json: run node tools/capture.mjs check for the rhythm numbers)')
print('SCORE OK' if all(rows) else f'SCORE WARN: {rows.count(False)} measure(s) off: adjust the light (shot light / dark), add beats or cuts, render again')
