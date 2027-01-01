// What people do without thinking: they rest on one leg and then on the other, blink, nod while somebody speaks, and press a word with hand, head and brows.
// Everything here is a pure function of time. So several programs can draw one film, and nothing jumps between two pictures.
// All of it is small on purpose: the user rejected bodies like rubber and heads that shake.
import { clamp, lerp, rnd, smooth } from '../../../src/util.ts';
import type { TimedLine } from '../../../src/types.ts';
import type { V3 } from '../kit.ts';

/** Grows softly from a to b and goes away softly from b to c. */
const bump = (u: number, a: number, b: number, c: number) => (u <= a || u >= c ? 0 : u < b ? smooth((u - a) / (b - a)) : 1 - smooth((u - b) / (c - b)));

// ------------------------------------------------------------------ standing
/** So long somebody rests on one leg, and so long the change to the other one takes, in seconds. */
const REST = 5.4,
  SHIFT = 1.2;

/** On which leg somebody stands: -1 = on the right one, 1 = on the left one, near 0 = on both. */
export function weightAt(T: number, seed: number): number {
  const time = T + seed * 1.37,
    i = Math.floor(time / REST),
    aim = (n: number) => (n % 2 ? 1 : -1) * (rnd(n * 3 + seed) < 0.22 ? 0.15 : 0.6 + 0.4 * rnd(n * 7 + seed)),
    from = (0.1 + 0.6 * rnd(i * 5 + seed)) * REST;
  return lerp(aim(i - 1), aim(i), smooth((time - i * REST - from) / SHIFT));
}

// ------------------------------------------------------------------ eyes
/** 1 = open, near 0 = shut. People blink at uneven times, now and then two times. */
export function blinkAt(T: number, seed: number): number {
  const every = 3.1 + (seed % 5) * 0.28,
    time = T + seed * 0.73,
    i = Math.floor(time / every),
    u = time - (i + 0.12 + 0.66 * rnd(i * 13 + seed)) * every,
    shut = (v: number) => bump(v, 0, 0.06, 0.18);
  return 1 - 0.95 * Math.max(shut(u), rnd(i * 17 + seed) < 0.2 ? shut(u - 0.3) : 0);
}

/** Eyes never rest on one point: they make small quick jumps. */
export function glanceAt(T: number, seed: number): [number, number] {
  const every = 1.7,
    time = T + seed * 0.41,
    i = Math.floor(time / every),
    at = (n: number): [number, number] => [(rnd(n * 11 + seed) - 0.5) * 0.16, (rnd(n * 19 + seed) - 0.5) * 0.1],
    k = smooth((time - i * every) / 0.07),
    [a, b] = [at(i - 1), at(i)];
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
}

// ------------------------------------------------------------------ speaking: which word is the strong one?
/** Small words carry no weight. */
const SMALL = new Set(
  'है हैं हो हूँ हूं था थी थे थीं का के की को ने से में पर तक और तो ही भी कि जो वो वह यह ये मैं हम तू तुम आप मेरा मेरी मेरे तेरा तेरी इस उस एक अब फिर जी गया गई गए रहा रही रहे कर'.split(' '),
);
/** These words are nearly always pressed. */
const HEAVY = new Set('नहीं मत कभी कौन किसने किसका क्यों कहाँ कब कैसे सिर्फ़ सिर्फ बस सब सारे कोई हर झूठ सच सबसे'.split(' '));
const bare = (w: string) => w.replace(/[।,!?…;:"'“”‘’.()—–-]/g, '');

interface Phrase {
  from: number;
  to: number;
  /** Seconds of silence after it. */ gap: number;
}
export interface Strong {
  /** Seconds of the line, and how strong: 0 to 1. */ t: number;
  force: number;
  word: string;
}
interface Speech {
  phrases: Phrase[];
  strong: Strong[];
}
const known = new WeakMap<TimedLine, Speech>();

/** Parts of a line between two breaths, and the one word of each part that is pressed (two in a long part). */
export function speechOf(line: TimedLine): Speech {
  const had = known.get(line);
  if (had) return had;
  const words = line.words,
    phrases: Phrase[] = [],
    strong: Strong[] = [],
    usual = words.reduce((s, w) => s + (w.end - w.start), 0) / Math.max(1, words.reduce((s, w) => s + bare(w.w).length, 0));
  let first = 0;
  words.forEach((w, i) => {
    const next = words[i + 1],
      gap = next ? next.start - w.end : 9;
    if (next && gap < 0.2 && !/[।,!?…;:—]["'”’]?$/.test(w.w)) return;
    phrases.push({ from: words[first].start, to: w.end, gap });
    const part = words.slice(first, i + 1),
      marks = part.map((q, n) => {
        const text = bare(q.w),
          long = (q.end - q.start) / Math.max(0.05, usual * Math.max(1, text.length));
        return { q, mark: Math.min(text.length, 7) * 0.1 + clamp(long - 1, -0.5, 0.8) * 0.5 + (SMALL.has(text) ? -1.2 : 0) + (HEAVY.has(text) ? 0.8 : 0) + (n >= part.length - 2 ? 0.2 : 0) };
      }),
      order = [...marks].sort((a, b) => b.mark - a.mark),
      loud = /!/.test(w.w) ? 0.25 : 0;
    for (const { q, mark } of order.slice(0, part.length > 6 ? 2 : 1))
      if (mark > -0.2) strong.push({ t: q.start, force: clamp(0.62 + (HEAVY.has(bare(q.w)) ? 0.25 : 0) + loud, 0, 1), word: bare(q.w) });
    first = i + 1;
  });
  // two strong words need time between them, else the person looks like a drummer
  const calm: Strong[] = [];
  for (const s of strong.sort((a, b) => a.t - b.t)) {
    const last = calm[calm.length - 1];
    if (!last || s.t - last.t >= 0.95) calm.push(s);
    else if (s.force > last.force) calm[calm.length - 1] = s;
  }
  const out = { phrases, strong: calm };
  known.set(line, out);
  return out;
}

/** Where the open hand is in the next part of a line: out, up and to the front, in metres for size 1. */
const PLACES: V3[] = [[0, 0, 0], [-0.045, 0.035, 0.015], [0.015, -0.035, 0.02], [-0.03, -0.012, 0.03]];

export interface Accent {
  /** The speaking hand: out, up, to the front. */ hand: V3;
  /** Degrees of the head: down, and to the side. */ nod: number;
  tilt: number;
  /** Brows up, 0 to 1. */ brows: number;
}
const NONE: Accent = { hand: [0, 0, 0], nod: 0, tilt: 0, brows: 0 };

/** Hand, head and brows of somebody who speaks. T = seconds of the film. */
export function accentAt(line: TimedLine | null | undefined, T: number, seed: number): Accent {
  if (!line) return NONE;
  const u = T - line.start,
    { phrases, strong } = speechOf(line),
    hand: V3 = [0, 0, 0];
  let nod = 0,
    brows = 0,
    tilt = 0;
  for (const s of strong) {
    const v = u - s.t;
    // the hand is lifted before the word, goes down with it and stays open for a moment
    hand[0] += 0.024 * s.force * bump(v, -0.06, 0.14, 0.85);
    hand[1] += s.force * (0.036 * bump(v, -0.4, -0.07, 0.12) - 0.014 * bump(v, 0, 0.14, 0.5));
    hand[2] += 0.02 * s.force * bump(v, -0.05, 0.14, 0.8);
    nod += 3.5 * s.force * Math.exp(-(((v - 0.09) / 0.19) ** 2));
    brows = Math.max(brows, s.force * bump(v, -0.16, 0.05, 0.6));
  }
  phrases.forEach((p, i) => {
    const k = smooth((u - p.from + 0.25) / 0.55) * (1 - smooth((u - p.to - Math.min(0.1, p.gap)) / 0.55)),
      q = PLACES[(i + seed) % PLACES.length];
    for (const n of [0, 1, 2] as const) hand[n] += q[n] * k;
    tilt += ((i + seed) % 2 ? 1.5 : -1.5) * k;
  });
  return { hand, nod, tilt, brows };
}

// ------------------------------------------------------------------ listening
/** Seconds of the line at which a listener nods: at the end of a part, not at every one. */
function nodsOf(line: TimedLine, seed: number): number[] {
  const out: number[] = [];
  speechOf(line).phrases.forEach((p, i) => {
    const t = p.to + 0.12 + 0.2 * rnd(seed + i);
    if (rnd(i * 23 + seed * 3) < (p.gap > 1 ? 0.75 : 0.5) && t - (out[out.length - 1] ?? -9) > 1.7) out.push(t);
  });
  return out;
}

/** Head (degrees down) and brows (0 to 1) of somebody who listens to this line. */
export function hearingAt(line: TimedLine | null | undefined, T: number, seed: number): { nod: number; brows: number } {
  if (!line) return { nod: 0, brows: 0 };
  const u = T - line.start;
  let nod = 0,
    brows = 0;
  nodsOf(line, seed).forEach((t, i) => (nod += 4.2 * bump(u, t, t + 0.27, t + 0.66) + ((i + seed) % 3 === 0 ? 2.2 * bump(u, t + 0.55, t + 0.78, t + 1.15) : 0)));
  for (const s of speechOf(line).strong) brows = Math.max(brows, 0.55 * s.force * bump(u - s.t, 0.2, 0.42, 1.1));
  return { nod, brows };
}
