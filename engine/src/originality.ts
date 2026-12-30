// Compares a film with every other film on the channel, so videos never become copies of each other.
import type { Film } from './film.ts';
import { filmDir, listFilms, loadFilm } from './film.ts';
import { hex } from './util.ts';

export interface Likeness { film: string; score: number; reasons: string[] }
const STOP = new Set('और का की के को में से है हैं था थी थे पर एक यह ये वह वो तो ही भी ने कि जो अपनी अपने अपना लेकर कर गया गई गए हो रहा रही रहे उस उसे उन्हें इस मैं तू तुम आप नहीं'.split(' '));
const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w && !STOP.has(w));
const grams = (w: string[], n: number) => { const m = new Map<string, number>(); for (let i = 0; i + n <= w.length; i++) { const g = w.slice(i, i + n).join(' '); m.set(g, (m.get(g) ?? 0) + 1); } return m; };
const cosine = (a: Map<string, number>, b: Map<string, number>) => { let d = 0, x = 0, y = 0; for (const [k, v] of a) { d += v * (b.get(k) ?? 0); x += v * v; } for (const v of b.values()) y += v * v; return x && y ? d / Math.sqrt(x * y) : 0; };
const overlap = (a: string[], b: string[]) => { const A = new Set(a), B = new Set(b); let n = 0; for (const x of A) if (B.has(x)) n++; return A.size && B.size ? n / Math.min(A.size, B.size) : 0; };

const lines = (f: Film) => f.spec.scenes.flatMap(s => s.shots.flatMap(x => (x.lines ?? []).map(l => l.text)));
const shotsOf = (f: Film) => f.spec.scenes.flatMap(s => s.shots.map(x => `${x.camera?.framing ?? 'wide'}:${x.camera?.move ?? 'drift'}`));
/** Longest common run of camera choices: catches films cut to the same pattern. */
function pattern(a: string[], b: string[]) { const t = Array.from({ length: b.length + 1 }, () => 0); for (const x of a) { let p = 0; for (let j = 1; j <= b.length; j++) { const q = t[j]; t[j] = x === b[j - 1] ? p + 1 : Math.max(t[j], t[j - 1]); p = q; } } return a.length && b.length ? t[b.length] / Math.max(a.length, b.length) : 0; }
const look = (c: Film['cast'][string]) => [...hex(c.outfit.main), ...hex(c.skin).map(v => v * 0.6), c.age === 'child' ? 0 : c.age === 'elder' ? 220 : 110];

export function compareFilms(a: Film, b: Film): Likeness {
  const A = words(lines(a).join(' ')), B = words(lines(b).join(' ')), reasons: string[] = [];
  const script = Math.max(cosine(grams(A, 1), grams(B, 1)) * 0.8, cosine(grams(A, 2), grams(B, 2)) * 1.6), idea = a.spec.logline && b.spec.logline ? overlap(words(a.spec.logline), words(b.spec.logline)) : 0, cut = pattern(shotsOf(a), shotsOf(b));
  const la = Object.values(a.cast), lb = Object.values(b.cast), twins = la.filter(x => lb.some(y => { const p = look(x), q = look(y); return Math.hypot(...p.map((v, i) => v - q[i])) < 28 && x.hair.style === y.hair.style && x.outfit.style === y.outfit.style; })).length, people = la.length && lb.length ? twins / Math.min(la.length, lb.length) : 0;
  const places = overlap(a.spec.scenes.map(s => `${s.place.type}|${s.place.time}|${s.place.weather ?? 'clear'}`), b.spec.scenes.map(s => `${s.place.type}|${s.place.time}|${s.place.weather ?? 'clear'}`)), end = overlap(words(lines(a).slice(-2).join(' ')), words(lines(b).slice(-2).join(' ')));
  if (script > 0.35) reasons.push(`the words are ${Math.round(Math.min(1, script) * 100)}% alike`); if (idea > 0.45) reasons.push('the story idea is very close'); if (people > 0.6) reasons.push(`${twins} character${twins > 1 ? 's look' : ' looks'} the same`); if (places > 0.7) reasons.push('same places, time and weather'); if (cut > 0.75 && shotsOf(a).length > 4) reasons.push('the camera follows the same pattern'); if (end > 0.6) reasons.push('the ending uses the same words');
  return { film: b.name, score: Math.min(1, 0.38 * Math.min(1, script) + 0.27 * idea + 0.13 * people + 0.1 * places + 0.07 * cut + 0.05 * end), reasons };
}
export function compareWithChannel(film: Film): Likeness[] { const me = filmDir(film.name); return listFilms().filter(n => filmDir(n) !== me).flatMap(n => { try { return [compareFilms(film, loadFilm(n))]; } catch { return []; } }).sort((x, y) => y.score - x.score); }
