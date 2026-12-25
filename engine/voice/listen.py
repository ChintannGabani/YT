r"""Listens to a finished film like a viewer and reports lines that are hard to understand.

Called by "studio listen <film>". jobs.json: {"audio": "mix.wav", "lines": [{"id","text","start","end"}]}
One JSON line per script line: {id, error (0 = perfect), heard}. The recogniser makes mistakes too, so treat it as a hint.
"""
import json
import sys
import warnings
from pathlib import Path

warnings.filterwarnings("ignore")
import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402

sys.path.insert(0, str(Path(__file__).parent))
from tts import letters, resample  # noqa: E402


def distance(a: str, b: str) -> int:
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        cur = [i]
        for j, y in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x != y)))
        prev = cur
    return prev[-1]


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    from faster_whisper import WhisperModel
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    model = WhisperModel("small", device="cpu", compute_type="int8")
    info = sf.info(spec["audio"])
    for ln in spec["lines"]:
        a, b = max(0, int((ln["start"] - 0.2) * info.samplerate)), int((ln["end"] + 0.25) * info.samplerate)
        x, sr = sf.read(spec["audio"], start=a, stop=min(b, info.frames), dtype="float32")
        x = x.mean(axis=1) if x.ndim > 1 else x
        x = np.concatenate([np.zeros(4000, dtype=np.float32), resample(x, sr, 16000), np.zeros(4000, dtype=np.float32)])
        segs, _ = model.transcribe(x, language="hi", beam_size=5, condition_on_previous_text=False)
        heard = " ".join(s.text.strip() for s in segs)
        ref, hyp = letters(ln["text"]), letters(heard)
        print(json.dumps({"id": ln["id"], "error": round(min(1.0, distance(ref, hyp) / max(1, len(ref))), 2), "heard": heard}, ensure_ascii=False), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
