"""Estimated timing with NO voice: script.json -> data/lines.json (for drafting shots before the voice exists, for
the self-test, and for captions-only videos).

  scripts/py scripts/estimate.py <project> [--wps 2.3]

Kokoro hm_omega at speed 0.95 speaks Hindi at about 2.3 words a second (pauses included: ~137 words a minute all in);
an English voice (bm_fable, am_michael, af_heart) about 2.1 (~127 a minute; measured 2026-12-21): the default follows
script.json "voice". Replace the estimate with the real voice (voice.py) before rendering.
"""
import argparse, json, re
from pathlib import Path

ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('--wps', type=float); a = ap.parse_args()
P = Path(a.project); S = json.loads((P / 'script.json').read_text(encoding='utf-8'))
a.wps = a.wps or (2.1 if str(S.get('voice', 'hm_omega'))[:1] in 'ab' else 2.3)
t = float(S.get('lead', 0.3)); lines = []
for i, ln in enumerate(S['lines']):
    if ln.get('end'):
        lines.append({'i': i, 'text': ln['text'], 'start': round(t, 3), 'end': round(t + max(2.5, len(ln['text'].split()) / a.wps), 3)})
        t = lines[-1]['end']; continue
    toks = [w for w in ln['text'].split() if re.search(r'\w', w)]
    d = len(toks) / a.wps + 0.18 * len(re.findall(r'[,،]', ln['text']))
    lines.append({'i': i, 'text': ln['text'], 'start': round(t, 3), 'end': round(t + d, 3)}); t += d
    t += float(ln.get('gap', S.get('gap', 0.32))) if re.search(r'[.?!।॥…]["\'”’]*$', ln['text'].strip()) else 0.1
dur = lines[-1]['end'] + float(S.get('outro', 0.5))
(P / 'data').mkdir(exist_ok=True)
(P / 'data/lines.json').write_text(json.dumps({'duration': round(dur, 3), 'estimated': True, 'lines': lines}, indent=1, ensure_ascii=False), encoding='utf-8')
print(f'estimated timing ({a.wps} words/s): {len(lines)} lines, {dur:.2f} s')
