# align.py: time the script's lines inside your own recorded voice (one audio file per block, in order).
#   bash SKILL/scripts/py align.py <proj> <block1.mp3> <block2.mp3> ...     (data/blocks.json = [[first, last], ...] line numbers)
# Writes data/narration.wav + data/lines.json (what voice.py would write), then prints every line's time.
import json, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
SR, HOP = 24000, 240                                                     # 10 ms frames
P = Path(sys.argv[1]); files = sys.argv[2:]
S = json.loads((P / 'script.json').read_text(encoding='utf-8')); B = json.loads((P / 'data/blocks.json').read_text())
assert len(B) == len(files), f'{len(B)} blocks in data/blocks.json but {len(files)} audio files'
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)
def db(x):
    fr = x[:len(x) // HOP * HOP].reshape(-1, HOP); return 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
def trim(x):                                                             # cut silence at both ends (keep 30 ms / 100 ms)
    e = db(x); on = np.where(e > e.max() - 40)[0]; return x[max(0, on[0] * HOP - 720):min(len(x), (on[-1] + 1) * HOP + 2400)]
def pauses(x, min_len=0.12):                                             # quiet runs inside the speech: (start, end) s
    e = db(x); thr = np.median(e[e > e.max() - 50]) - 22; q = e < thr; out, s = [], None
    for i, v in enumerate(np.append(q, False)):
        if v and s is None: s = i
        elif not v and s is not None:
            if (i - s) * HOP / SR >= min_len and s > 0 and i < len(q): out.append((s * HOP / SR, i * HOP / SR))
            s = None
    return out
def weight(t):                                                           # spoken length of a line ~ its letters
    return max(1, sum(ch.isalnum() for ch in t)) + 6 * len([c for c in t if c in ',;:—-'])
def cuts(n_lines, texts, x):                                             # pick n-1 pauses: near the expected spot, longer is better
    L = len(x) / SR; ps = pauses(x); w = np.array([weight(t) for t in texts], float); exp = np.cumsum(w)[:-1] / w.sum() * L
    k, m = n_lines - 1, len(ps)
    if k == 0: return []
    if m < k: raise SystemExit(f'only {m} pauses for {k} line breaks: regenerate this block with clearer pauses ("..." after each line)')
    mid = np.array([(a + b) / 2 for a, b in ps]); ln = np.array([b - a for a, b in ps])
    cost = np.abs(mid[None, :] - exp[:, None]) - 10.0 * np.minimum(ln, 1.5)[None, :]   # line ends = the long pauses
    D = np.full((k, m), np.inf); arg = np.zeros((k, m), int); D[0] = cost[0]
    for i in range(1, k):
        best = np.minimum.accumulate(D[i - 1]); bi = np.zeros(m, int); j0 = 0
        for j in range(m): j0 = j if D[i - 1][j] <= D[i - 1][j0] else j0; bi[j] = j0
        D[i, 1:] = best[:-1] + cost[i, 1:]; arg[i, 1:] = bi[:-1]
    j = int(np.argmin(D[k - 1])); pick = [j]
    for i in range(k - 1, 0, -1): j = arg[i, j]; pick.append(j)
    chosen = [ps[j] for j in reversed(pick)]; short = min(b - a for a, b in chosen)
    amb = [p for p in ps if p not in chosen and (p[1] - p[0]) > short + 0.05]
    return chosen, amb
lead, gap, outro = float(S.get('lead', 0.3)), float(S.get('gap', 0.35)), float(S.get('outro', 0.6))
out = [np.zeros(int(lead * SR))]; t = lead; lines = [None] * len(S['lines']); unclear = []
for (a, b), f in zip(B, files):
    x = trim(load(f)); texts = [S['lines'][i]['text'] for i in range(a, b + 1)]; c, amb = cuts(len(texts), texts, x) if len(texts) > 1 else ([], []); L = len(x) / SR
    if amb: unclear.append(f); print(f'CHECK {f}: {len(amb)} pause(s) inside a line are longer than a pause between lines')
    if L > 30: print(f'NOTE: block {f} is {L:.0f} s long; blocks of 3-8 lines (under 30 s) time best')
    for j, i in enumerate(range(a, b + 1)):
        s0 = 0.0 if j == 0 else c[j - 1][1]; e0 = L if j == len(texts) - 1 else c[j][0]
        lines[i] = {'i': i, 'text': S['lines'][i]['text'], 'start': round(t + s0, 3), 'end': round(t + e0, 3)}
    out += [x, np.zeros(int(gap * SR))]; t += L + gap
missing = [i for i, l in enumerate(lines) if l is None]; assert not missing, f'lines not in any block: {missing}'
out.append(np.zeros(int(outro * SR))); y = np.concatenate(out); y = y / (np.abs(y).max() + 1e-9) * 0.9
(P / 'data').mkdir(exist_ok=True); wavfile.write(P / 'data/narration.wav', SR, (y * 32767).astype(np.int16))
(P / 'data/lines.json').write_text(json.dumps({'duration': round(len(y) / SR, 3), 'voice': 'own recording', 'lines': lines}, indent=1))
rate = [weight(l['text']) / max(0.05, l['end'] - l['start']) for l in lines]; med = float(np.median(rate)); bad = 0
for l, r in zip(lines, rate):
    flag = '   <<< CHECK: too fast/slow for its words, a cut may be wrong' if (r > med * 1.7 or (r < med / 1.8 and len(l['text'].split()) > 3)) else ''; bad += bool(flag)
    print(f"{l['i']:2d} {l['start']:7.2f}-{l['end']:7.2f}  {l['text']}{flag}")
if unclear: print(f'TIMING CHECK: regenerate {", ".join(unclear)} with a longer pause ("...") after every line')
elif bad: print(f'TIMING CHECK: {bad} line(s) flagged; regenerate that block with a clear pause after every line')
else: print('TIMING OK')
print(f'data/narration.wav ({len(y) / SR:.2f} s) + data/lines.json. Next: node tools/capture.mjs check')
