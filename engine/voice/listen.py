r"""Listens to a finished film like a viewer and reports lines that are hard to understand.

Called by "studio listen <film>". jobs.json: {"audio": "mix.wav", "lines": [{"id","text","start","end"}]}
One JSON line per script line: {id, error (0 = perfect), heard, off (words that were not heard there)}.
The recogniser makes mistakes too, so treat it as a hint. The page "Voices" uses the same word check (speak.py).
"""
import json
import re
import sys
import unicodedata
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


# ------------------------------------------------------------------ word by word
# Letters that a small recogniser mixes up although the voice is right: with and without breath (ख क), hard and soft (ग क), long and short vowels.
NEAR = {c: row[0] for row in ("कखगघ", "चछजझ", "टठडढ", "तथदध", "पफबभ", "सशष", "नणञङ") for c in row}
NEAR |= {"ी": "ि", "ू": "ु", "ै": "े", "ौ": "ो", "ॉ": "ा", "ई": "इ", "ऊ": "उ", "ऐ": "य", "ए": "य", "औ": "ओ", "ऑ": "आ", "ृ": "रि", "ऋ": "रि", "ं": "", "ँ": "", "ः": "", "़": "", "्": ""}
COUNT = ("शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस "
         "तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास "
         "पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर "
         "सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी "
         "नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे").split()


def in_words(n: int) -> str:
    """500 -> पाँच सौ. The recogniser likes to write numbers as digits, the script has words."""
    for size, name in ((10_000_000, "करोड़"), (100_000, "लाख"), (1000, "हज़ार"), (100, "सौ")):
        if n >= size:
            return " ".join(x for x in (in_words(n // size), name, in_words(n % size) if n % size else "") if x)
    return COUNT[n]


def spoken(s: str) -> str:
    """Numbers as they are said: "9:42" and "500" become words."""
    s = re.sub(r"(?<=\d),(?=\d)", "", s)
    s = re.sub(r"\b(\d{1,2}):(\d{2})\b", lambda m: f"{in_words(int(m[1]))} बजकर {in_words(int(m[2]))} मिनट" if int(m[2]) else f"{in_words(int(m[1]))} बजे", s)
    return re.sub(r"\d{1,9}", lambda m: f" {in_words(int(m[0]))} ", s)


def near(word: str) -> str:
    """The word with only the letters that the recogniser can tell apart."""
    s = unicodedata.normalize("NFD", word.lower())
    s = re.sub("[नमणञङ]्(?=[क-ह])", "", s)  # बन्द and बंद are the same word
    s = "".join(NEAR.get(c, c) for c in s if unicodedata.category(c)[0] in "LMN")
    return re.sub(r"(.)\1+", r"\1", s)


def words_of(text: str) -> list[str]:
    return [w for w in (re.sub(r"^[^\w\u0900-\u0963\u0966-\u097f]+|[^\w\u0900-\u0963\u0966-\u097f]+$", "", x) for x in re.split(r"[\s\u2026\u2014-]+|\.{2,}", text)) if near(w)]


def word_errors(text: str, heard: str) -> list[tuple[str, float]]:
    """Every word of the script, and how different the sound is at its place: 0 the same, 1 something else or nothing."""
    words = words_of(text)
    owner = [i for i, w in enumerate(words) for _ in near(spoken(w))]
    want, got = "".join(near(spoken(w)) for w in words), "".join(near(w) for w in spoken(heard).split())
    n, m = len(want), len(got)
    if not n:
        return []
    d = [list(range(m + 1))] + [[i] + [0] * m for i in range(1, n + 1)]
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            d[i][j] = min(d[i - 1][j - 1] + (want[i - 1] != got[j - 1]), d[i - 1][j] + 1, d[i][j - 1] + 1)
    bad, latin, i, j = [0.0] * len(words), [0] * len(words), n, m
    while i or j:
        k = owner[max(0, min(i, n) - 1)]
        if j and "a" <= got[j - 1] <= "z":
            latin[k] += 1
        if i and j and d[i][j] == d[i - 1][j - 1] + (want[i - 1] != got[j - 1]):
            bad[k] += want[i - 1] != got[j - 1]
            i, j = i - 1, j - 1
        elif i and d[i][j] == d[i - 1][j] + 1:
            bad[k] += 1
            i -= 1
        else:
            bad[k] += 0.5
            j -= 1
    # an English word that the recogniser wrote with English letters says nothing about the sound
    return [(w, 0.0 if latin[k] else min(1.0, bad[k] / max(1, owner.count(k)))) for k, w in enumerate(words)]


def words_off(text: str, heard: str) -> list[str]:
    """The words of the script that were not heard at their place. Very short words are left out: the recogniser loses them too often.
    Measured on 29 December 2026 with 17 clips of our three tools: 96 of 100 wrong words found, 2 of 192 right words named. In 84 lines of finished films: 5 of 371, all in one noisy home recording."""
    limit = 0.5 if len(near(spoken(text))) >= 8 else 0.75  # a line of one or two words is hard to understand for a computer
    return [w for w, e in word_errors(text, heard) if e > limit and len(near(spoken(w))) >= 3]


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
        print(json.dumps({"id": ln["id"], "error": round(min(1.0, distance(ref, hyp) / max(1, len(ref))), 2), "heard": heard, "off": words_off(ln["text"], heard)}, ensure_ascii=False), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
