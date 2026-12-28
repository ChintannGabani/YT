r"""Makes the real sound files in this folder from sources.json. The engine only plays the finished files and never needs this.

    E:\YouTube\learn-from\earshot-venv\Scripts\python.exe make.py            all sounds
    E:\YouTube\learn-from\earshot-venv\Scripts\python.exe make.py owl dog    only these

A sound comes from earshot (github.com/Leonxlnx/earshot, MIT, learned from public-domain recordings) or from one
public-domain (CC0) recording. "level" is the loudest tenth of a second (K-weighted), so a new sound sits in the mix
exactly like the old one. Needs earshot, numpy, scipy and FFmpeg.
"""
import json
import re
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

import numpy as np
from scipy.signal import butter, lfilter, sosfiltfilt

HERE, SR = Path(__file__).parent, 48000
DOWNLOADS = Path(tempfile.gettempdir()) / "studio-sounds"


def run(*a):
    r = subprocess.run([str(x) for x in a], capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr.decode("utf-8", "replace")[-600:])
    return r.stdout


def read(f, ch):
    return np.frombuffer(run("ffmpeg", "-v", "error", "-nostdin", "-i", f, "-f", "f32le", "-ac", ch, "-ar", SR, "-"), "<f4").reshape(-1, ch).astype(float)


def write(x, f):
    q = ["-c:a", "libvorbis", "-q:a", "4"] if str(f).endswith(".ogg") else ["-c:a", "flac", "-sample_fmt", "s16", "-compression_level", "12"]
    p = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-f", "f32le", "-ar", str(SR), "-ac", str(x.shape[1]), "-i", "-", "-map_metadata", "-1", *q, str(f)], input=x.astype("<f4").tobytes(), capture_output=True)
    if p.returncode:
        raise RuntimeError(p.stderr.decode()[-600:])


def level(x):
    """Loudest 100 ms with the ear's weighting (ITU BS.1770 K filter), in dB."""
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x.mean(axis=1))
    y = lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y) ** 2
    n = SR // 10
    c = np.concatenate([[0], np.cumsum(np.pad(y, (0, n)))])
    return 10 * np.log10(((c[n:] - c[:-n]) / n).max() + 1e-12)


def band(x, hp=None, lp=None):
    for f, kind in ((hp, "high"), (lp, "low")):
        if f:
            x = sosfiltfilt(butter(2, f, kind, fs=SR, output="sos"), x, axis=0)
    return x


def trim(x, keep=0.004, floor=0.02, fade=0.05):
    """Starts where the sound can be heard, so it lands on the picture; soft ends, no clicks."""
    a = np.abs(x).max(axis=1)
    on = np.where(a > a.max() * floor)[0]
    x = x[max(0, on[0] - int(keep * SR)):min(len(x), on[-1] + int(0.06 * SR))].copy()
    f, g = min(len(x) // 4, int(0.002 * SR)), min(len(x) // 3, int(fade * SR))
    x[:f] *= np.linspace(0, 1, f)[:, None]
    x[-g:] *= np.linspace(1, 0, g)[:, None]
    return x


def loop(x, fade=2.0):
    n = len(x) - int(fade * SR)
    f = len(x) - n
    t = np.linspace(0, 1, f)[:, None]
    out = x[:n].copy()
    out[:f] = x[:f] * np.sqrt(t) + x[n:] * np.sqrt(1 - t)
    return out


def raw(s, i, ch):
    if "earshot" in s:
        import earshot.make as em  # noqa: F401  (a clear error when earshot is missing)
        ids = s["earshot"] if isinstance(s["earshot"], list) else [s["earshot"]]
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "a.wav"
            run(sys.executable, "-m", "earshot", "make", "--sound", ids[i % len(ids)], "--seed", 11 + i * 7, "-o", f, *s.get("args", []), *(["--mono"] if ch == 1 else []))
            return read(f, ch)
    cuts = s["cuts"]
    DOWNLOADS.mkdir(exist_ok=True)
    f = DOWNLOADS / re.sub(r"\W+", "_", s["url"])
    if not f.exists():
        with urllib.request.urlopen(urllib.request.Request(s["url"], headers={"User-Agent": "sound-maker/1.0"}), timeout=90) as r:
            f.write_bytes(r.read(60_000_000))
    a, b = cuts[i]
    return read(f, ch)[int(a * SR):int(b * SR)]


def main():
    src = json.loads((HERE / "sources.json").read_text(encoding="utf-8"))
    out_file = HERE / "sounds.json"
    done = json.loads(out_file.read_text(encoding="utf-8")) if out_file.exists() else {}
    for name, s in src.items():
        if name.startswith("_") or (sys.argv[1:] and name not in sys.argv[1:]):
            continue
        files, isloop = [], s.get("loop", False)
        for old in HERE.glob(f"{name}.*"):
            old.unlink()
        n = len(s["cuts"]) if "cuts" in s else 1 if isloop else s.get("takes", 1)
        for i in range(n):
            if i + 1 in s.get("skip", []):  # this take did not sound right
                continue
            x = band(raw(s, i, 2 if isloop else 1), s.get("hp", 45 if isloop else 35), s.get("lp"))
            if isloop:
                x = loop(x[SR // 5:-SR // 5])  # the filter disturbs the very ends, so drop them and blend end into start
                x *= 10 ** (-24 / 20) / np.sqrt((x ** 2).mean())
                x = np.tanh(x * 1.4) / 1.4
                f = f"{name}.ogg"
            else:
                x = trim(x, fade=s.get("fade", 0.05))
                x *= 0.8 / np.abs(x).max()
                f = f"{name}.{i + 1}.flac"
            write(x, HERE / f)
            files.append({"file": f, **({} if isloop else {"gain": round(float(s["level"] - level(x)), 1)}), "seconds": round(len(x) / SR, 2)})
        done[name] = {"note": s["note"], "loop": isloop, **({"level": s["level"]} if isloop else {}), "files": files, "source": s.get("source") or "earshot " + ", ".join(s["earshot"] if isinstance(s["earshot"], list) else [s["earshot"]]), "license": s.get("license", "CC0 / public domain recordings, rendered with earshot (MIT)")}
        print(f"{name:16s} {[(q['seconds'], q.get('gain')) for q in files]}", flush=True)
    done = {k: done[k] for k in src if k in done}
    out_file.write_text("{\n" + ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in done.items()) + "\n}\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
