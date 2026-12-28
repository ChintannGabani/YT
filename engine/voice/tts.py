r"""Voice worker: turns script lines into finished voice files with word times and mouth movement.

Called by src/voice.ts with a job file; it can also be run by hand:
    voice\.venv\Scripts\python.exe voice\tts.py jobs.json

jobs.json: {"ffmpeg": "...", "jobs": [{"key","id","text","voice","tool"?,"speed","pitch","gain","out","recorded"?}]}
For every job it writes <out>.wav (48 kHz mono, even loudness, silence trimmed) and <out>.json
({duration, words:[{w,start,end}], mouth:{hz,open,wide,round}, match}). One JSON progress line per job goes to stdout.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import unicodedata
import warnings
from difflib import SequenceMatcher
from pathlib import Path

warnings.filterwarnings("ignore")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402

SR = 48000
_pipe = None
_whisper = None
_mixed = {}
PAUSE = 0.42  # seconds of silence for "…"


def say(**kw):
    print(json.dumps(kw, ensure_ascii=False), flush=True)


def resample(x: np.ndarray, a: int, b: int) -> np.ndarray:
    """Band-limited resampling through the FFT (short clips, so this is exact and fast)."""
    if a == b or len(x) == 0:
        return x.astype(np.float32)
    n = int(round(len(x) * b / a))
    spec = np.fft.rfft(x, n=len(x))
    out = np.zeros(n // 2 + 1, dtype=complex)
    m = min(len(spec), len(out))
    out[:m] = spec[:m]
    return (np.fft.irfft(out, n=n) * (n / len(x))).astype(np.float32)


def voice_pack(voice: str):
    """One Kokoro voice, or our own voice mixed from several: "hm_omega*0.65+hm_psi*0.35"."""
    if "+" not in voice and "*" not in voice:
        return voice
    if voice not in _mixed:
        total, sum_w = None, 0.0
        for part in voice.split("+"):
            name, _, w = part.strip().partition("*")
            w = float(w or 1)
            pack = _pipe.load_voice(name.strip()) * w
            total, sum_w = pack if total is None else total + pack, sum_w + w
        _mixed[voice] = total / sum_w
    return _mixed[voice]


def one_breath(phrases: list[str], pack, speed: float) -> np.ndarray | None:
    """The whole line in one breath, then the small gaps at "…" are made longer. Clearer than separate parts
    (92 % against 88 % understood in our test of 27 December 2026), because the tune of the sentence stays whole."""
    text = ", ".join(p.rstrip(" ,;:-") for p in phrases)
    x = np.concatenate([np.asarray(a, dtype=np.float32) for _, _, a in _pipe(text, voice=pack, speed=speed)] or [np.zeros(0, dtype=np.float32)])
    loud = np.where(np.abs(x) > 0.012)[0]
    if not len(loud):
        return None
    x = x[max(0, loud[0] - 480):loud[-1] + 1400]
    hz = 100
    r = rms_track(x, 24000, hz)
    quiet, gaps, i = r < r.max() * 0.06, [], 0
    while i < len(r):
        j = i
        while j < len(r) and quiet[j]:
            j += 1
        if j - i >= 5 and i > 8 and j < len(r) - 8:
            gaps.append((i, j))
        i = max(j, i + 1)
    sizes, cuts = [len(letters(p)) for p in phrases], []
    for k in range(1, len(phrases)):
        want = sum(sizes[:k]) / sum(sizes) * len(r)
        near = [g for g in gaps if abs((g[0] + g[1]) / 2 - want) < 0.16 * len(r) and (not cuts or g[0] > cuts[-1][1])]
        if not near:
            return None
        cuts.append(max(near, key=lambda g: (g[1] - g[0]) / (1 + abs((g[0] + g[1]) / 2 - want) / (0.06 * len(r)))))
    out, at = [], 0
    for a, b in cuts:
        m = int((a + b) / 2 / hz * 24000)
        out += [x[at:m], np.zeros(int(24000 * max(0.0, PAUSE - (b - a) / hz)), dtype=np.float32)]
        at = m
    return np.concatenate(out + [x[at:]])


def speak_kokoro(text: str, voice: str, speed: float) -> tuple[np.ndarray, int]:
    global _pipe
    if _pipe is None:
        from kokoro import KPipeline
        _pipe = KPipeline(lang_code="h", repo_id="hexgrad/Kokoro-82M")
    pack, out = voice_pack(voice), []
    # "…" is a real silence before the important words
    phrases = [p.strip() for p in re.split(r"…|\.\.\.", text) if re.search(r"\w", p)] or [text]
    if len(phrases) > 1:
        x = one_breath(phrases, pack, speed)
        if x is not None:
            return x, 24000
    # no clear gap found: say the parts one by one, the later ones a little slower
    for i, phrase in enumerate(phrases):
        parts = [np.asarray(a, dtype=np.float32) for _, _, a in _pipe(phrase, voice=pack, speed=speed * (0.95 if i else 1))]
        if not parts:
            raise RuntimeError("the voice model returned no sound for this text")
        x = np.concatenate(parts)
        if len(phrases) > 1:  # cut the model's own silence, so the pause is always the same length
            loud = np.where(np.abs(x) > 0.012)[0]
            if len(loud):
                x = x[max(0, loud[0] - 480):loud[-1] + 1400]
        if i:
            out.append(np.zeros(int(24000 * PAUSE), dtype=np.float32))
        out.append(x)
    return np.concatenate(out), 24000


# Every voice tool is one function here: (text, voice, speed) -> (sound, samples per second).
# A new tool gets its own function and a name in this list; a voice picks it with "tool" in settings/voices.json or in the box of a channel.
TOOLS = {"kokoro": speak_kokoro}


def speak(text: str, voice: str, speed: float, tool: str = "kokoro") -> tuple[np.ndarray, int]:
    if tool not in TOOLS:
        raise RuntimeError(f'voice tool "{tool}" does not exist. Tools: {", ".join(TOOLS)}')
    return TOOLS[tool](text, voice, speed)


def shift_pitch(x: np.ndarray, sr: int, semis: float, ffmpeg: str) -> np.ndarray:
    """Pitch without changing speed. Formants move with it, which is what makes a child or an old person."""
    if abs(semis) < 0.05:
        return x
    with tempfile.TemporaryDirectory() as d:
        a, b = os.path.join(d, "a.wav"), os.path.join(d, "b.wav")
        sf.write(a, x, sr, subtype="FLOAT")
        subprocess.run([ffmpeg, "-v", "error", "-y", "-i", a, "-af", f"rubberband=pitch={2 ** (semis / 12):.5f}:formant=shifted:transients=smooth", "-c:a", "pcm_f32le", b], check=True)
        y, _ = sf.read(b, dtype="float32")
    return y


def rms_track(x: np.ndarray, sr: int, hz: int, win: float = 0.024) -> np.ndarray:
    hop, w = sr // hz, int(sr * win)
    pad = np.pad(x.astype(np.float64) ** 2, (w // 2, w))
    c = np.concatenate([[0], np.cumsum(pad)])
    idx = np.arange(0, len(x), hop)
    return np.sqrt((c[idx + w] - c[idx]) / w)


def trim(x: np.ndarray, sr: int, head: float = 0.05, tail: float = 0.12) -> np.ndarray:
    r = rms_track(x, sr, 100)
    loud = np.where(r > max(r.max() * 0.02, 1e-4))[0]
    if len(loud) == 0:
        return x
    a, b = max(0, int((loud[0] / 100 - head) * sr)), min(len(x), int((loud[-1] / 100 + tail) * sr))
    y = x[a:b].copy()
    f = int(sr * 0.012)
    if len(y) > 2 * f:
        y[:f] *= np.linspace(0, 1, f)
        y[-f:] *= np.linspace(1, 0, f)
    return y


def level(x: np.ndarray, sr: int, gain_db: float) -> np.ndarray:
    """Same spoken loudness for every line (quiet parts between words are ignored when measuring)."""
    r = rms_track(x, sr, 100)
    active = r[r > r.max() * 0.12]
    ref = float(np.sqrt(np.mean(active ** 2))) if len(active) else 1.0
    y = x * (10 ** ((-20 + gain_db) / 20) / max(ref, 1e-5))
    peak = float(np.max(np.abs(y))) if len(y) else 0
    return y * (0.89 / peak) if peak > 0.89 else y


def mouth_track(x: np.ndarray, sr: int, hz: int = 50) -> dict:
    """How open, wide and round the mouth is, read from the sound itself."""
    r = rms_track(x, sr, hz, 0.03)
    db = 20 * np.log10(np.maximum(r, 1e-6))
    top = np.percentile(db[db > db.max() - 40], 92) if len(db) else -20
    op = np.clip((db - (top - 26)) / 26, 0, 1) ** 1.35
    w = int(sr * 0.04)
    win = np.hanning(w)
    freqs = np.fft.rfftfreq(w, 1 / sr)
    lo, mid, hi = (freqs > 250) & (freqs < 900), (freqs >= 900) & (freqs < 1700), (freqs >= 1700) & (freqs < 3800)
    padded = np.pad(x, (w // 2, w))
    wide, rnd = np.zeros(len(op)), np.zeros(len(op))
    for i in range(len(op)):
        s = i * (sr // hz)
        m = np.abs(np.fft.rfft(padded[s:s + w] * win)) ** 2
        a, b, c = m[lo].sum(), m[mid].sum(), m[hi].sum()
        t = a + b + c + 1e-9
        wide[i] = np.clip(0.25 + 2.6 * c / t, 0, 1)
        rnd[i] = np.clip((a / t - 0.72) * 2.8, 0, 1) if op[i] > 0.1 else 0
    k = np.array([0.25, 0.5, 0.25])
    sm = lambda v: np.convolve(np.pad(v, 1, mode="edge"), k, mode="valid")
    f = lambda v: [round(float(q), 2) for q in v]
    return {"hz": hz, "open": f(sm(op)), "wide": f(sm(sm(wide))), "round": f(sm(sm(rnd)))}


# ------------------------------------------------------------------ word times
SAME = str.maketrans({"ँ": "ं", "ी": "ि", "ू": "ु", "ई": "इ", "ऊ": "उ", "़": None, "ध": "द", "ठ": "ट", "भ": "ब", "घ": "ग", "थ": "त", "श": "स", "ष": "स"})


def letters(s: str) -> str:
    s = unicodedata.normalize("NFD", s).translate(SAME)
    return "".join(ch for ch in s.lower() if unicodedata.category(ch)[0] in "LMN")


def even_words(words: list[str], x: np.ndarray, sr: int) -> list[dict]:
    """Fallback: share the voiced time between words by their length."""
    r = rms_track(x, sr, 100)
    voiced = (r > r.max() * 0.06).astype(float) + 0.02
    c = np.concatenate([[0], np.cumsum(voiced)])
    total, n = c[-1], sum(len(letters(w)) + 1 for w in words)
    out, acc = [], 0
    for w in words:
        k = len(letters(w)) + 1
        a, b = np.searchsorted(c, total * acc / n) / 100, np.searchsorted(c, total * (acc + k) / n) / 100
        out.append({"w": w, "start": float(a), "end": float(b)})
        acc += k
    return out


def align(text: str, x: np.ndarray, sr: int) -> tuple[list[dict], float]:
    """Listens to the finished line and finds when each script word is spoken."""
    global _whisper
    words = text.split()
    if len(words) <= 1:
        r = rms_track(x, sr, 100)
        loud = np.where(r > r.max() * 0.05)[0]
        a, b = (loud[0] / 100, loud[-1] / 100 + 0.02) if len(loud) else (0, len(x) / sr)
        return [{"w": w, "start": float(a), "end": float(b)} for w in words], 1.0
    if _whisper is None:
        from faster_whisper import WhisperModel
        _whisper = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=max(2, (os.cpu_count() or 4) // 2))
    segs, _ = _whisper.transcribe(resample(x, sr, 16000), language="hi", beam_size=1, word_timestamps=True, initial_prompt=text, condition_on_previous_text=False)
    heard, times = "", []
    for s in segs:
        for w in s.words or []:
            ls = letters(w.word)
            for i, ch in enumerate(ls):
                heard += ch
                times.append((w.start + (w.end - w.start) * i / len(ls), w.start + (w.end - w.start) * (i + 1) / len(ls)))
    script, owner = "", []
    for i, w in enumerate(words):
        for ch in letters(w):
            script += ch
            owner.append(i)
    sm = SequenceMatcher(None, script, heard, autojunk=False)
    match = sm.ratio() if heard else 0.0
    base = even_words(words, x, sr)
    if match < 0.45:
        return base, match
    got: dict[int, list[float]] = {}
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            t0, t1 = times[b + k]
            g = got.setdefault(owner[a + k], [t0, t1])
            g[0], g[1] = min(g[0], t0), max(g[1], t1)
    known = sorted(got)
    out = []
    for i, w in enumerate(words):
        if i in got:
            out.append({"w": w, "start": got[i][0], "end": got[i][1]})
        else:  # squeeze unheard words between their neighbours
            p = max([k for k in known if k < i], default=None)
            q = min([k for k in known if k > i], default=None)
            a = got[p][1] if p is not None else base[i]["start"]
            b = got[q][0] if q is not None else base[i]["end"]
            lo, hi = (p if p is not None else i - 1), (q if q is not None else i + 1)
            span = max(b - a, 0.05) / max(1, hi - lo - 1)
            out.append({"w": w, "start": a + span * (i - lo - 1), "end": a + span * (i - lo)})
    end = len(x) / sr
    for i, w in enumerate(out):  # keep order and give every word a visible length
        w["start"] = float(min(max(w["start"], out[i - 1]["start"] + 0.05 if i else 0.0), end - 0.03))
        nxt = out[i + 1]["start"] if i + 1 < len(out) else end
        w["end"] = float(min(max(w["end"], w["start"] + 0.08), max(nxt, w["start"] + 0.08), end))
    return outside_pauses(out, x, sr), match


def outside_pauses(words: list[dict], x: np.ndarray, sr: int) -> list[dict]:
    """A word never starts or ends inside a pause: a picture that comes "on the word" must not come before it."""
    r = rms_track(x, sr, 100)
    quiet, i = r < r.max() * 0.04, 0
    while i < len(r):
        j = i
        while j < len(r) and quiet[j]:
            j += 1
        if j - i >= 16 and i > 0 and j < len(r):
            a, b = i / 100, j / 100
            for p, n in zip(words, words[1:]):
                slack = 0.3 if re.search(r"[…,.!?।]$", p["w"]) else 0.1
                if a - slack < n["start"] < b + slack / 3 and n["end"] > b and p["start"] < a:
                    p["end"], n["start"] = float(max(p["start"] + 0.08, min(a + 0.02, b))), float(b - 0.02)
                    break
        i = max(j, i + 1)
    return words


def run(job: dict, ffmpeg: str) -> None:
    t0 = time.time()
    if job.get("recorded"):
        x, sr = sf.read(job["recorded"], dtype="float32")
        if x.ndim > 1:
            x = x.mean(axis=1)
    else:
        x, sr = speak(job["text"], job["voice"], float(job.get("speed") or 1), job.get("tool") or "kokoro")
        x = shift_pitch(x, sr, float(job.get("pitch") or 0), ffmpeg)
    x = level(trim(resample(x, sr, SR), SR), SR, float(job.get("gain") or 0))
    words, match = align(job["text"], x, SR)
    out = Path(job["out"])
    out.parent.mkdir(parents=True, exist_ok=True)
    sf.write(f"{out}.wav", x, SR, subtype="PCM_16")
    data = {"duration": round(len(x) / SR, 4), "words": [{"w": w["w"], "start": round(w["start"], 3), "end": round(w["end"], 3)} for w in words], "mouth": mouth_track(x, SR), "match": round(match, 2)}
    tmp = f"{out}.json.tmp"
    Path(tmp).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, f"{out}.json")  # the .json appears last, so a half-finished line is never reused
    say(id=job["id"], ok=True, seconds=data["duration"], match=data["match"], took=round(time.time() - t0, 1))


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    bad = 0
    for job in spec["jobs"]:
        try:
            run(job, spec["ffmpeg"])
        except Exception as e:  # report and go on, so one bad line does not lose the others
            bad += 1
            say(id=job["id"], ok=False, error=f"{type(e).__name__}: {e}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
