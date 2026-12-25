// Timing: everything on screen is placed on the narration's clock.
//   data/lines.json  { duration, lines: [{ i, text, start, end }] }   (voice.py, or estimate.py for captions-only)
//   data/words.json  [{ w, line, s, e }]   optional (word times, if you add them by hand): w(word) falls back to the line
// L(i) = line i start · Le(i) = line i end · At(i, f) = a fraction f through line i (language-neutral)
// Wd(word, line) = start of the first word in that line matching the prefix. word can be a list of candidates, one
// per language (Wd(['उठा', 'lift'], 20)); pass a fallback time as the 4th argument to never throw.
export const T = { dur: 0, lines: [], words: [] };
// letters + combining marks of any script (Devanagari vowel signs are marks), lower-case, NFC
export const norm = (w) => String(w).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}']+/gu, '');

export async function loadTiming() {
  const get = async (f) => { const r = await fetch(f, { cache: 'no-store' }); if (!r.ok) throw new Error(`missing ${f}: run voice.py (or estimate.py)`); return r.json(); };
  const lines = await get('data/lines.json');
  let words = []; try { words = await get('data/words.json'); } catch { /* optional: captions are timed by line */ }
  T.lines = lines.lines; T.words = words; T.dur = lines.duration;
  return T;
}
const line = (i) => { const l = T.lines[i]; if (!l) throw new Error(`no line ${i} (the script has ${T.lines.length})`); return l; };
export const L = (i) => line(i).start;
export const Le = (i) => line(i).end;
export const At = (i, f = 0) => { const l = line(i); return l.start + (l.end - l.start) * f; };
export function Wd(word, ln, which = 's', fallback) {
  for (const cand of Array.isArray(word) ? word : [word]) {
    const n = norm(cand); if (!n) continue;
    const hit = T.words.find((w) => (ln == null || w.line === ln) && norm(w.w).startsWith(n));
    if (hit) return hit[which];
  }
  if (fallback != null) return fallback;
  throw new Error(`word "${word}" not found${ln != null ? ` in line ${ln}` : ''}`);
}
export const lineWords = (i) => T.words.filter((w) => w.line === i);
