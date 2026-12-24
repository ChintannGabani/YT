// The composer: writes and plays an original score for every scene. One theme per film, re-coloured by each scene's mood.
// It is written around the voice: the melody rests while people speak and answers them in the gaps.
import type { MusicSpec } from '../types.ts';
import type { Out } from './synth.ts';
import { TAU, clamp, filter, hz, modes, noiseGen, pinkGen, put, smooth } from './synth.ts';
import { hashStr, noise1, rng } from '../util.ts';

const KEYS: Record<string, number> = { C: 60, 'C#': 61, D: 62, 'D#': 63, E: 64, F: 65, 'F#': 66, G: 55, 'G#': 56, A: 57, 'A#': 58, B: 59 };
const SCALES: Record<string, number[]> = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], bhairav: [0, 1, 4, 5, 7, 8, 11], phrygian: [0, 1, 3, 5, 7, 8, 10] };
type Lead = 'piano' | 'flute' | 'santoor' | 'bells' | 'none'; type Comp = 'arp' | 'block' | 'ostinato' | 'slow' | 'none';
interface Mood { scale: string; prog: number[][]; tempo: number; lead: Lead; comp: Comp; bed: ('pad' | 'strings' | 'tanpura' | 'drone')[]; perc?: 'light' | 'pulse'; busy: number; level: number }
/** Chords are scale steps (0 = home). Each list is one eight-bar cycle. */
export const MUSIC_MOODS: Record<string, Mood> = {
  tender: { scale: 'major', prog: [[0], [5], [3], [4], [0], [5], [3], [4]], tempo: 1, lead: 'piano', comp: 'arp', bed: ['pad'], busy: 0.75, level: -25 },
  sad: { scale: 'minor', prog: [[0], [5], [2], [6], [0], [3], [5], [4]], tempo: 0.88, lead: 'piano', comp: 'slow', bed: ['pad'], busy: 0.55, level: -26 },
  hopeful: { scale: 'major', prog: [[0], [4], [5], [3], [0], [4], [3], [4]], tempo: 1.12, lead: 'flute', comp: 'arp', bed: ['strings', 'pad'], busy: 0.9, level: -24 },
  happy: { scale: 'major', prog: [[0], [3], [0], [4], [5], [3], [4], [0]], tempo: 1.45, lead: 'santoor', comp: 'arp', bed: ['pad'], perc: 'light', busy: 1, level: -25 },
  calm: { scale: 'dorian', prog: [[0], [0], [3], [0], [0], [6], [3], [0]], tempo: 0.85, lead: 'flute', comp: 'none', bed: ['tanpura'], busy: 0.6, level: -27 },
  mystery: { scale: 'bhairav', prog: [[0], [0], [1], [0], [0], [3], [1], [0]], tempo: 0.8, lead: 'bells', comp: 'none', bed: ['tanpura', 'drone'], busy: 0.45, level: -27 },
  tense: { scale: 'minor', prog: [[0], [0], [5], [5], [3], [3], [4], [4]], tempo: 1.3, lead: 'none', comp: 'ostinato', bed: ['strings'], perc: 'pulse', busy: 0.4, level: -25 },
  scary: { scale: 'phrygian', prog: [[0], [0], [1], [1], [0], [0], [1], [0]], tempo: 0.7, lead: 'none', comp: 'none', bed: ['drone'], perc: 'pulse', busy: 0.3, level: -26 },
};

interface NoteOpt { pan?: number; send?: number; dur?: number }
export function piano(o: Out, t0: number, midi: number, vel: number, { pan = 0, send = 0.4, dur = 3.2 }: NoteOpt = {}) {
  const f = hz(midi), list: [number, number, number][] = [], ns = noiseGen(Math.round(t0 * 1000) + midi);
  for (let k = 1; k <= 11; k++) { const fk = k * f * Math.sqrt(1 + 0.00035 * k * k); if (fk > 8500) break; const a = Math.pow(k, -1.45 - 1.0 * (1 - vel)) * (0.35 + Math.abs(Math.sin(Math.PI * k / 7.3))), d = 1.7 * Math.pow(220 / f, 0.35) / (1 + 0.45 * (k - 1)); for (const c of [-1.1, 1.2]) list.push([fk * Math.pow(2, c / 1200), a * 0.5, d]); }
  const m = modes(list), lp = filter('lp', 900); put(o, t0, dur, t => (m() * (1 - Math.exp(-t / 0.004)) + lp(ns(), t) * 0.3 * Math.exp(-t / 0.012)) * smooth((dur - t) / 0.5), { gain: 0.2 * vel, pan, send });
}
/** Bansuri-like flute: breath noise, slow vibrato that grows, small slides between notes. */
function flute(o: Out, t0: number, dur: number, midi: number, from: number | null, vel: number, { pan = 0.12, send = 0.5 }: NoteOpt = {}) {
  const f1 = hz(midi), f0 = from === null ? f1 * 0.97 : hz(from), n = pinkGen(Math.round(t0 * 977) + midi), bp = filter('bp', f1 * 2, 1.2), bp2 = filter('bp', 3300, 0.8); let ph = 0; const total = dur + 0.12;
  put(o, t0, total, t => {
    const f = (f0 + (f1 - f0) * smooth(t / 0.11)) * (1 + 0.0055 * Math.sin(TAU * 4.9 * t) * smooth((t - 0.25) / 0.5) + 0.0012 * noise1(t * 9, midi)); ph += TAU * f / 48000; const e = smooth(t / 0.09) * smooth((total - t) / 0.16) * (0.86 + 0.14 * Math.sin(TAU * 4.9 * t + 1)), x = n();
    return (Math.sin(ph) + 0.3 * Math.sin(2 * ph + 0.4) + 0.11 * Math.sin(3 * ph) + 0.03 * Math.sin(4 * ph) + bp(x, t) * 0.5 + bp2(x, t) * 0.1 * (1 + 2.5 * Math.exp(-t / 0.05))) * e;
  }, { gain: 0.085 * vel, pan, send });
}
const santoor = (o: Out, t0: number, midi: number, vel: number, { pan = 0, send = 0.4 }: NoteOpt = {}) => { const f = hz(midi), m = modes([[f, 1, 0.75], [f * 1.003, 0.7, 0.7], [f * 2.003, 0.5, 0.42], [f * 3.01, 0.3, 0.27], [f * 4.03, 0.18, 0.16], [f * 5.05, 0.1, 0.1]]); put(o, t0, 1.8, t => m() * (1 - Math.exp(-t / 0.0012)), { gain: 0.09 * vel, pan, send }); };
const bells = (o: Out, t0: number, midi: number, vel: number, { pan = 0, send = 0.6 }: NoteOpt = {}) => { const f = hz(midi), m = modes([[f, 1, 1.5], [f * 2.0, 0.3, 0.8], [f * 2.76, 0.42, 0.6], [f * 5.4, 0.16, 0.2]]); put(o, t0, 3.5, m, { gain: 0.075 * vel, pan, send }); };
function pad(o: Out, t0: number, dur: number, notes: number[], g: number, bright = 1.9) { const att = Math.min(1.1, dur * 0.35), rel = 1.2; for (const [i, m] of notes.entries()) for (const [cents, pan] of [[-6, -0.6], [5, 0.6]]) { const f = hz(m) * Math.pow(2, cents / 1200), w = TAU * f, ph = (i * 1.7 + cents) % TAU; put(o, t0, dur + rel, t => (Math.sin(w * t + ph) + Math.sin(2 * w * t + ph * 2) * Math.pow(2, -bright) + Math.sin(3 * w * t + ph) * Math.pow(3, -bright) + Math.sin(4 * w * t) * Math.pow(4, -bright)) * smooth(t / att) * smooth((dur + rel - t) / rel) * (1 + 0.1 * Math.sin(TAU * 0.35 * t + ph)), { gain: g * Math.pow(60 / Math.max(36, m), 0.45), pan, send: 0.45 }); } }
function strings(o: Out, t0: number, dur: number, notes: number[], g: number) { const att = Math.min(0.7, dur * 0.3), rel = 0.7; for (const [i, m] of notes.entries()) for (const [cents, pan] of [[-8, -0.5], [0, 0.1], [7, 0.55]]) { const f = hz(m) * Math.pow(2, cents / 1200), lp = filter('lp', t => 700 + 1100 * smooth(t / (dur * 0.6)), 0.6); let ph = (i * 0.37 + cents * 0.11 + 2) % 1; put(o, t0, dur + rel, t => { ph += f * (1 + 0.003 * Math.sin(TAU * 5.1 * t + i + cents)) / 48000; if (ph > 1) ph -= 1; return lp(ph * 2 - 1, t) * smooth(t / att) * smooth((dur + rel - t) / rel); }, { gain: g, pan, send: 0.5 }); } }
/** Tanpura: Pa Sa Sa Sa, plucked slowly, with the buzzing overtones opening up after each pluck. */
function tanpura(o: Out, t0: number, dur: number, root: number, g: number) { const notes = [root - 5, root, root, root - 12]; for (let t = 0, i = 0; t < dur; t += 1.15, i++) { const f = hz(notes[i % 4]), len = Math.min(4.4, dur - t + 1.5); put(o, t0 + t, len, x => { let v = 0; const open = 3 + 7 * smooth(x / 0.8) * Math.exp(-x / 2.6); for (let k = 1; k <= 14; k++) { const kf = f * k; if (kf > 6000) break; v += Math.sin(TAU * kf * x + k) * Math.exp(-Math.pow(k - open, 2) / 18) / Math.pow(k, 0.35); } return v * (1 - Math.exp(-x / 0.02)) * Math.exp(-x / 1.7) * smooth((len - x) / 0.6); }, { gain: g, pan: i % 2 ? 0.25 : -0.25, send: 0.35 }); } }
function drone(o: Out, t0: number, dur: number, root: number, g: number) { for (const [m, k, pan] of [[root - 24, 1, 0], [root - 24.12, 0.8, -0.4], [root - 17, 0.45, 0.4], [root - 11, 0.16, -0.7]] as [number, number, number][]) { const f = hz(m); put(o, t0, dur, t => (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 2.01 * t) + 0.16 * Math.sin(TAU * f * 3.02 * t)) * smooth(t / 2.5) * smooth((dur - t) / 2) * (0.75 + 0.25 * noise1(t * 0.4, m)), { gain: g * k, pan, send: 0.4 }); } }
const low = (o: Out, t0: number, g: number, f0 = 92, f1 = 48, d = 0.14) => { let ph = 0; put(o, t0, d * 5, t => { ph += TAU * (f1 + (f0 - f1) * Math.exp(-t / 0.03)) / 48000; return Math.sin(ph) * Math.exp(-t / d) * smooth(t / 0.003); }, { gain: g, send: 0.12 }); };
const tap = (o: Out, t0: number, g: number) => { const m = modes([[395, 1, 0.07], [792, 0.6, 0.05], [1190, 0.35, 0.03]]), n = noiseGen(Math.round(t0 * 1000)), lp = filter('lp', 3000); put(o, t0, 0.3, t => m() + lp(n(), t) * 0.35 * Math.exp(-t / 0.005), { gain: g, pan: 0.2, send: 0.15 }); };

const RHYTHMS: [number, number][][] = [[[0, 1.5], [1.5, 0.5], [2, 2]], [[0, 1], [1, 1], [2, 2]], [[0, 3], [3, 1]], [[0.5, 0.5], [1, 1], [2, 1], [3, 1]], [[0, 2], [2, 1], [3, 1]], [[1, 1], [2, 2]], [[0, 4]]];

export interface ScoreInput { o: Out; dur: number; mood: string; spec: MusicSpec; filmSeed: string; speech: [number, number][]; sceneIndex: number }
export function compose({ o, dur, mood, spec, filmSeed, speech, sceneIndex }: ScoreInput): number {
  const M = MUSIC_MOODS[mood] ?? MUSIC_MOODS.tender, root = KEYS[spec.key ?? ''] ?? 57 + hashStr(filmSeed) % 9, scale = SCALES[M.scale], beat0 = 60 / ((spec.tempo ?? 68) * M.tempo), bars = Math.max(1, Math.round(dur / (beat0 * 4))), bar = clamp(dur / bars, beat0 * 3.3, beat0 * 5), beat = bar / 4;
  const only = spec.instruments, use = (x: string) => !only || only.includes(x), want = (x: string) => !!only?.includes(x);
  let lead: Lead = M.lead; if (only) lead = (['flute', 'santoor', 'bells', 'piano'] as Lead[]).find(want) ?? 'none';
  const note = (deg: number, oct = 0) => root + 12 * (oct + Math.floor(deg / 7)) + scale[((deg % 7) + 7) % 7], chord = (i: number) => M.prog[i % M.prog.length][0], hum = rng(`${filmSeed}|play|${sceneIndex}`), j = () => (hum() - 0.5) * 0.024;
  // ---- the film's theme: same melody shape and rhythm in every scene, so the film feels composed
  const th = rng(`${filmSeed}|theme|${spec.seed ?? 0}`), pick = () => RHYTHMS[Math.floor(th() * RHYTHMS.length)], rA = pick(), rB = pick(), rC = RHYTHMS[2], shape = Array.from({ length: 24 }, () => th());
  const talking = (t: number, len = 0.2) => speech.some(([a, b]) => t + len > a - 0.15 && t < b + 0.1);
  // ---- beds
  for (let i = 0; i < bars; i++) {
    const t = i * bar, c = i === bars - 1 ? 0 : chord(i), tri = [note(c, -1), note(c + 2, -1), note(c + 4, -1)], v = [note(c, -2), ...tri.map(n => (n < root - 8 ? n + 12 : n))];
    if (M.bed.includes('pad') && use('pad')) pad(o, t, bar, v, 0.02);
    if (M.bed.includes('strings') && use('strings')) strings(o, t, bar, i < 1 ? v.slice(0, 2) : v, 0.0135);
  }
  if ((M.bed.includes('tanpura') && use('tanpura')) || want('tanpura')) tanpura(o, 0, dur, root - 12, 0.034);
  if (M.bed.includes('drone')) drone(o, 0, dur + 1.5, root, 0.085);
  // ---- accompaniment
  if (use('piano')) for (let i = 0; i < bars; i++) {
    const t = i * bar, c = i === bars - 1 ? 0 : chord(i), end = i === bars - 1, a = [note(c, -1), note(c + 4, -1), note(c, 0), note(c + 2, 0), note(c + 4, 0), note(c + 2, 0), note(c, 0), note(c + 4, -1)];
    if (end) { a.slice(0, 5).forEach((n, k) => piano(o, t + k * beat * 0.25 + j(), n, 0.3, { pan: -0.2 + k * 0.1, dur: 4 })); continue; }
    if (M.comp === 'arp') a.forEach((n, k) => { if (i === 0 && k > 3) return; if (k % 2 && hum() > M.busy) return; piano(o, t + k * beat / 2 + j(), n, (k ? 0.24 : 0.34) + hum() * 0.07, { pan: -0.35 + k * 0.08, dur: 2.4 }); });
    if (M.comp === 'slow') [0, 2, 4].forEach((k, q) => { if (q && hum() > M.busy + 0.25) return; piano(o, t + q * beat * 1.5 + j(), a[k], 0.3 + hum() * 0.06, { pan: -0.3 + q * 0.12, dur: 3.6 }); });
    if (M.comp === 'ostinato') for (let k = 0; k < 8; k++) piano(o, t + k * beat / 2 + j() * 0.4, note(c + [0, 4, 0, 2, 0, 4, 0, 5][k], -2), 0.26 + (k % 4 === 0 ? 0.12 : 0) + 0.1 * i / bars, { pan: -0.1, dur: 0.9, send: 0.25 });
  }
  if (M.perc === 'pulse') for (let t = 0; t < dur - 1; t += bar / (mood === 'tense' ? 2 : 1)) { low(o, t, 0.2); if (mood === 'scary') low(o, t + 0.27, 0.13); }
  if (M.perc === 'light') for (let i = 1; i < bars - 1; i++) for (let k = 0; k < 8; k++) { const t = i * bar + k * beat / 2 + j() * 0.5; if (k === 0 || k === 3 || k === 4) low(o, t, 0.13, 150, 82, 0.09); if (k % 2 || k === 6) tap(o, t, 0.05 + 0.03 * hum()); }
  // ---- melody: phrases A A B A, resting while people talk
  let from: number | null = null, prev = 4;
  if (lead !== 'none') for (let i = lead === 'bells' ? 0 : 1; i < bars; i++) {
    const part = Math.floor((i - 1) / 2) % 4, second = (i - 1) % 2 === 1, rhythm = i === bars - 1 ? RHYTHMS[6] : second ? rC : part === 2 ? rB : rA, c = i === bars - 1 ? 0 : chord(i);
    rhythm.forEach(([b, len], k) => {
      const t = i * bar + b * beat + j(), d = len * beat, s = shape[(k + (second ? 6 : 0) + (part === 2 ? 12 : 0)) % 24]; let deg = Math.round(prev + (s - 0.46) * 5);
      if (b === 0 || b === 2 || len >= 2) { const near = [c, c + 2, c + 4, c + 7, c + 9, c - 3].sort((x, y) => Math.abs(x - deg) - Math.abs(y - deg)); deg = near[0]; } deg = clamp(deg, 0, 9); prev = deg * 0.75 + 1;
      if (i === bars - 1) deg = 7;
      if (talking(t, Math.min(d, 0.8)) || (hum() > M.busy + 0.25 && len < 2)) { from = null; return; }
      const m = note(deg, lead === 'bells' ? 1 : 0), v = 0.5 + 0.12 * hum() + (b === 0 ? 0.06 : 0);
      if (lead === 'flute') { flute(o, t, d * 0.96, m, from, v * 1.35); from = m; } else if (lead === 'piano') piano(o, t, m + (m < 62 ? 12 : 0), v * 0.95, { pan: 0.12, dur: Math.max(2, d + 1.2) }); else if (lead === 'santoor') { santoor(o, t, m, v * 1.3, { pan: 0.15 }); if (len >= 2) for (let q = 1; q < 5; q++) santoor(o, t + q * beat / 4, m, v * (0.75 - q * 0.1), { pan: 0.15 }); } else bells(o, t, m, v, { pan: hum() - 0.5 });
    });
  }
  return M.level;
}
