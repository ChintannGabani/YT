r"""Hindi voice test: the same lines read by each Kokoro Hindi voice, saved side by side to compare.

Run:  voice\.venv\Scripts\python.exe voice\hindi_voice_test.py
Output: voice\samples\kokoro_<voice>.wav  (24 kHz mono)
"""
import sys
import time
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro import KPipeline

LINES = [
    "अमावस की आधी रात के बाद अगर कभी पीपलखेड़ा के कच्चे रास्ते पर निकलना पड़े, तो एक नियम गाँठ बाँध लीजिए।",
    "वहाँ रात बारह बजे के बाद एक पीली बत्ती वाली टैक्सी मिलती है।",
    "उस सवाल का जवाब मत देना।",
]
VOICES = ["hf_alpha", "hf_beta", "hm_omega", "hm_psi"]  # f = female, m = male
SR = 24000
PAUSE = np.zeros(int(0.6 * SR), dtype=np.float32)


def main() -> int:
    out_dir = Path(__file__).parent / "samples"
    out_dir.mkdir(exist_ok=True)
    pipe = KPipeline(lang_code="h", repo_id="hexgrad/Kokoro-82M")
    for voice in VOICES:
        t0 = time.time()
        parts = []
        for line in LINES:
            for _, _, audio in pipe(line, voice=voice, speed=0.95):
                parts.append(np.asarray(audio, dtype=np.float32))
            parts.append(PAUSE)
        wav = np.concatenate(parts)
        path = out_dir / f"kokoro_{voice}.wav"
        sf.write(path, wav, SR)
        print(f"{path.name}: {len(wav) / SR:.1f} s audio in {time.time() - t0:.1f} s")
    return 0


if __name__ == "__main__":
    sys.exit(main())
