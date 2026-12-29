r"""Voice helper of the page "Voices": one program that stays open, so a model loads only one time.

    python speak.py libra      speaks with Libra    (files in voice/models/libra)
    python speak.py maya       speaks with Maya 2   (files in voice/models/maya)
    python speak.py check      listens to finished lines and finds wrong words and long silence

Jobs come as one JSON line each on stdin, answers go as one JSON line each to stdout:
    {"id","text","voice","style","seed","out"}  ->  {"id","ok":true,"seconds","took","seed"}
    {"id","text","file","also"}                 ->  {"id","ok":true,"seconds","wrong","heard","gap","hints","off"}
    "off" are the words of the line that were not heard at their place. "also": the line of the script, when a hard word got another spelling.
The first line is {"ready":true} or {"ready":false,"error"}. The program ends when stdin is closed.
Nothing is loaded from the internet.
"""
import json
import os
import re
import sys
import time
import types
import warnings
from pathlib import Path

warnings.filterwarnings("ignore")
os.environ["HF_HUB_OFFLINE"] = "1"
import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402

HERE = Path(__file__).resolve().parent
MODELS = Path(os.environ.get("STUDIO_MODELS") or HERE / "models")
SR = 24000
sys.path.insert(0, str(HERE))
from listen import distance, words_of, words_off  # noqa: E402
from tts import letters, level, resample, rms_track, trim  # noqa: E402

OUT = sys.stdout


def answer(**kw):
    OUT.write(json.dumps(kw, ensure_ascii=False) + "\n")
    OUT.flush()


# ------------------------------------------------------------------ the two free tools: (job, seed) -> sound, 24 kHz
def libra():
    sys.path.insert(0, str(MODELS / "libra"))
    from libra_tts import LibraTTS
    engine = LibraTTS(str(MODELS / "libra" / "model"), backend="onnx", threads=THREADS)

    def speak(job: dict, seed: int) -> np.ndarray:
        return np.asarray(engine.synthesize(job["text"], voice=job["voice"], lang="hi", style=job.get("style") or None, pace=job.get("pace") or None, seed=seed), np.float32)
    return speak


def maya():
    try:
        import psutil  # noqa: F401
    except ImportError:  # Maya only asks it how much memory is used
        class Process:
            def __init__(self, *_):
                pass

            def memory_info(self):
                return types.SimpleNamespace(rss=0)
        sys.modules["psutil"] = types.SimpleNamespace(Process=Process)
    sys.path.insert(0, str(MODELS / "maya"))
    from src.maya_fast.engine import MayaFast
    engine = MayaFast(assets_dir=str(MODELS / "maya" / "assets" / "v1"), threads=THREADS)

    def speak(job: dict, seed: int) -> np.ndarray:
        x, _ = engine.synthesize(job["text"], voice=job["voice"], seed=seed, lang="hi")
        return np.asarray(x, np.float32)
    return speak


# ------------------------------------------------------------------ measuring
def longest_gap(x: np.ndarray, sr: int) -> float:
    """The longest silence between the first and the last word, in seconds."""
    if len(x) < sr // 20:
        return 0.0
    r = rms_track(x, sr, 50)
    loud = np.where(r > r.max() * 0.02)[0]
    return float(np.diff(loud).max() / 50) if len(loud) > 1 else 0.0


def hints_of(text: str, x: np.ndarray, sr: int, gap: float) -> list[str]:
    """Things that a person should hear again. Half a second or less is normal; three dots in the text make a longer pause."""
    n, talk, out = len(letters(text)), len(x) / sr, []
    if gap > (1.6 if re.search(r"…|\.\.\.", text) else 1.1):
        out.append("silence")
    if n >= 6 and n / max(talk, 0.05) > 26:
        out.append("fast")
    if n >= 6 and n / max(talk, 0.05) < 4.5:
        out.append("slow")
    return out


def faults(text: str, x: np.ndarray, sr: int) -> float:
    """0: nothing is wrong with the sound. More than 1: broken. In between: a hole that no pause in the text explains. The words are not checked here."""
    n, talk = len(letters(text)), len(x) / sr
    if len(x) == 0 or float(np.abs(x).max()) < 0.02 or talk > 3 + n / 3.5 or (n >= 8 and talk < n / 34):
        return 10.0
    gap = longest_gap(x, sr)
    return 1 + gap if gap > 2.2 else gap / 2.2 if gap > (1.8 if re.search(r"…|\.\.\.", text) else 1.5) else 0.0


def sound_of(file: str) -> tuple[np.ndarray, int]:
    x, sr = sf.read(file, dtype="float32")
    return (x.mean(axis=1) if x.ndim > 1 else x), sr


def voice_job(speak, job: dict) -> dict:
    """A free try costs nothing, so one that is broken or has a long hole is made again, at most two times. The best one stays."""
    t0, plain = time.time(), re.sub(r"\[[^\]]*\]|<[^>]*>", " ", job["text"])
    first, best = int(job.get("seed") or 1), None
    for i in range(3):
        x = speak(job, first + i * 1000)
        bad = faults(plain, trim(x, SR) if len(x) else x, SR)
        if best is None or bad < best[0]:
            best = (bad, x, first + i * 1000)
        if not bad:
            break
    _, x, seed = best
    if len(x) == 0 or float(np.abs(x).max()) < 0.005:
        raise RuntimeError("the tool gave back silence")
    x = level(trim(x, SR), SR, 0)
    out = Path(job["out"])
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_name(out.name + ".tmp")
    sf.write(str(tmp), x, SR, format="FLAC", subtype="PCM_16")
    os.replace(tmp, out)  # the file appears only when it is complete
    return {"seconds": round(len(x) / SR, 2), "took": round(time.time() - t0, 1), "seed": seed}


def checker():
    from faster_whisper import WhisperModel
    model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=THREADS, local_files_only=True)

    def check(job: dict) -> dict:
        x, sr = sound_of(job["file"])
        gap = longest_gap(x, sr)
        ear = np.concatenate([np.zeros(4000, dtype=np.float32), resample(trim(x, sr), sr, 16000), np.zeros(4000, dtype=np.float32)])
        lines = [job["text"]] + ([job["also"]] if job.get("also") else [])
        limit = 0.4 if len(letters(job["text"])) >= 8 else 0.7  # the computer understands very short lines badly

        def hear(**how) -> tuple[float, str]:
            segs, _ = model.transcribe(ear, language="hi", beam_size=5, condition_on_previous_text=False, **how)
            text = " ".join(s.text.strip() for s in segs)
            return min(1.0, *(distance(letters(t), letters(text)) / max(1, len(letters(t))) for t in lines)), text

        def missed(heard: str) -> list[str]:
            """A hard word has another spelling only for the tool. If the word of the script was heard, all is fine."""
            return words_off(lines[0], heard) if all(words_off(t, heard) for t in lines) else []

        # The quick way looks only at the length of this line. If something is wrong, the slow way listens again, and only what both miss counts.
        wrong, heard = hear(without_timestamps=True, temperature=0.0, chunk_length=int(max(8, min(30, len(ear) / 16000 + 3))))
        off = missed(heard)
        if wrong > limit or off:
            again = hear()
            second = missed(again[1])
            off = [w for w in off if w in second]
            wrong, heard = min((wrong, heard), again)
        hints = hints_of(job["text"], trim(x, sr), sr, gap)
        if wrong > limit or len(off) > max(2, len(words_of(job["text"])) / 2):  # nearly everything is different, so single words say nothing
            hints.insert(0, "words")
            off = []
        return {"seconds": round(len(x) / sr, 2), "wrong": round(wrong, 2), "heard": heard[:400], "gap": round(gap, 2), "hints": hints, "off": off}
    return check


THREADS = int(os.environ.get("STUDIO_THREADS") or max(1, min(4, (os.cpu_count() or 4) - 1)))


def main() -> int:
    global OUT
    sys.stdin.reconfigure(encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    OUT, sys.stdout = sys.stdout, sys.stderr  # what a tool prints by itself must not mix with the answers
    what = sys.argv[1] if len(sys.argv) > 1 else ""
    try:
        t0 = time.time()
        if what == "check":
            work = checker()
        else:
            speak = {"libra": libra, "maya": maya}[what]()
            work = lambda job: voice_job(speak, job)  # noqa: E731
        answer(ready=True, took=round(time.time() - t0, 1))
    except Exception as e:
        answer(ready=False, error=f"{type(e).__name__}: {e}")
        return 1
    for line in sys.stdin:
        if not line.strip():
            continue
        job = json.loads(line)
        try:
            answer(id=job["id"], ok=True, **work(job))
        except Exception as e:  # say it and go on with the next line
            answer(id=job["id"], ok=False, error=f"{type(e).__name__}: {e}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
