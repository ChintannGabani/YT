r"""Clarity check: speech recognition writes down what it hears in each sample, then we compare with the script.

A lower character error rate (CER) means the words came through more clearly. It is a rough signal, not a
judge of beauty or emotion: a human must still listen.

Run:  voice\.venv\Scripts\python.exe voice\check_clarity.py
"""
import sys
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel

sys.path.insert(0, str(Path(__file__).parent))
from hindi_voice_test import LINES  # noqa: E402

KEEP = lambda ch: unicodedata.category(ch)[0] in "LM"  # letters and vowel signs only


def clean(text: str) -> str:
    text = unicodedata.normalize("NFC", text).replace("़", "")  # ignore nukta (ज़ vs ज)
    return "".join(ch for ch in text if KEEP(ch))


def cer(ref: str, hyp: str) -> float:
    prev = list(range(len(hyp) + 1))
    for i, a in enumerate(ref, 1):
        cur = [i]
        for j, b in enumerate(hyp, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a != b)))
        prev = cur
    return prev[-1] / max(1, len(ref))


def main() -> int:
    samples = sorted((Path(__file__).parent / "samples").glob("*.wav"))
    model = WhisperModel("small", device="cpu", compute_type="int8")
    ref = clean(" ".join(LINES))
    for wav in samples:
        audio, sr = sf.read(wav, dtype="float32")
        if audio.ndim > 1:
            audio = audio.mean(axis=1)
        n = int(len(audio) * 16000 / sr)  # whisper wants 16 kHz; pass samples directly (no PyAV decode)
        audio = np.interp(np.linspace(0, len(audio) - 1, n), np.arange(len(audio)), audio).astype(np.float32)
        segs, _ = model.transcribe(audio, language="hi", beam_size=5, word_timestamps=True)
        segs = list(segs)
        heard = " ".join(s.text.strip() for s in segs)
        words = sum(len(s.words or []) for s in segs)
        print(f"{wav.stem}: CER {cer(ref, clean(heard)):.0%}, {words} timed words")
        print(f"   heard: {heard}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
