// Sound effects and background sounds, all made from maths: no samples, nothing to license.
// Add a new effect to SFX (one-shot) or AMBIENCE (continuous) and scripts can use it by name.
import type { Bus, Out } from './synth.ts';
import { TAU, clamp, db, filter, loopBus, modes, noiseGen, pinkGen, put, smooth } from './synth.ts';
import { fbm, hashStr, rng } from '../util.ts';

export interface SfxCtx { o: Out; t: number; gain: number; pan: number; send: number; seed: number }
type Fx = { note: string; make: (x: SfxCtx) => void };

const hit = (x: SfxCtx, dt: number, dur: number, fn: (t: number) => number, g = 1, pan = 0) => put(x.o, x.t + dt, dur, fn, { gain: x.gain * g, pan: clamp(x.pan + pan, -1, 1), send: x.send });
const burst = (x: SfxCtx, dt: number, dur: number, type: 'lp' | 'bp' | 'hp', f: number | ((t: number) => number), q: number, env: (t: number) => number, g: number) => { const n = noiseGen(x.seed + dt * 1000), a = filter(type, f, q); hit(x, dt, dur, t => a(n(), t) * env(t), g); };
const thump = (x: SfxCtx, dt: number, f0: number, f1: number, d: number, g: number) => { let ph = 0; hit(x, dt, d * 5, t => { ph += TAU * (f1 + (f0 - f1) * Math.exp(-t / 0.025)) / 48000; return Math.sin(ph) * Math.exp(-t / d) * smooth(t / 0.002); }, g); };

export const SFX: Record<string, Fx> = {
  'step-mud': { note: 'footstep on a mud road', make: x => { thump(x, 0, 120, 62, 0.035, 0.32); burst(x, 0, 0.16, 'lp', 900, 0.7, t => Math.exp(-t / 0.03), 0.3); burst(x, 0.05, 0.12, 'bp', 1900, 0.8, t => smooth(t / 0.02) * Math.exp(-t / 0.03), 0.07); } },
  'step-wet': { note: 'footstep in the wet', make: x => { thump(x, 0, 110, 58, 0.035, 0.28); burst(x, 0, 0.2, 'bp', t => 900 + 2600 * smooth(t / 0.1), 1.1, t => smooth(t / 0.008) * Math.exp(-t / 0.05), 0.34); const r = rng(x.seed); for (let i = 0; i < 4; i++) { const f = 900 + r() * 1500, d = 0.03 + r() * 0.11; hit(x, d, 0.05, t => Math.sin(TAU * f * (1 + t * 9) * t) * Math.exp(-t / 0.011), 0.045); } } },
  'step-grass': { note: 'footstep on grass', make: x => { thump(x, 0, 90, 55, 0.03, 0.16); burst(x, 0, 0.22, 'bp', 3200, 0.6, t => smooth(t / 0.03) * Math.exp(-t / 0.055), 0.14); } },
  'step-stone': { note: 'footstep on a hard floor', make: x => { thump(x, 0, 170, 95, 0.02, 0.24); burst(x, 0, 0.07, 'bp', 1500, 1, t => Math.exp(-t / 0.012), 0.3); burst(x, 0.045, 0.06, 'bp', 2300, 1.2, t => Math.exp(-t / 0.01), 0.1); } },
  cloth: { note: 'clothes moving', make: x => burst(x, 0, 0.42, 'bp', t => 1500 + 1700 * Math.sin(t * 7), 0.6, t => Math.pow(Math.sin(Math.PI * clamp(t / 0.42)), 2) * (0.6 + 0.4 * Math.sin(t * 61)), 0.06) },
  clap: { note: 'hands clapping', make: x => { for (let i = 0; i < 4; i++) burst(x, i * 0.31, 0.09, 'bp', 1300 + i * 60, 1.1, t => Math.exp(-t / 0.013), 0.42); } },
  sigh: { note: 'a breath out', make: x => { const n = pinkGen(x.seed), a = filter('bp', t => 1300 - 750 * t, 1.1), b = filter('bp', 2500, 1.4); hit(x, 0.15, 0.95, t => { const v = n(); return (a(v, t) + 0.35 * b(v, t)) * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t / 0.95), 0.6)), 1.6); }, 0.2); } },
  breath: { note: 'a small breath in before speaking', make: x => { const n = pinkGen(x.seed), a = filter('bp', t => 1500 + 1500 * t / 0.3, 1.0); hit(x, 0, 0.32, t => a(n(), t) * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t / 0.32), 1.5)), 1.4), 0.11); } },
  'door-open': { note: 'wooden door opening', make: x => { hit(x, 0, 0.12, modes([[1890, 0.5, 0.02], [3120, 0.35, 0.014]]), 0.3); let ph = 0; const f = filter('bp', 900, 1.5); hit(x, 0.12, 1.1, t => { ph += (150 + 95 * fbm(t * 5, 3) + 60 * t) / 48000; const s = (ph % 1) < 0.12 ? 1 : 0; return f(s, t) * Math.sin(Math.PI * clamp(t / 1.1)) * (0.6 + 0.4 * fbm(t * 9, 5)); }, 0.55); } },
  'door-close': { note: 'wooden door closing', make: x => { thump(x, 0, 130, 58, 0.09, 0.6); hit(x, 0, 0.6, modes([[116, 1, 0.12], [183, 0.7, 0.1], [267, 0.5, 0.07], [655, 0.25, 0.03]]), 0.45); burst(x, 0, 0.15, 'lp', 2200, 0.7, t => Math.exp(-t / 0.02), 0.45); } },
  'door-knock': { note: 'three knocks on a door', make: x => { for (let i = 0; i < 3; i++) { hit(x, i * 0.27, 0.4, modes([[196, 1, 0.055], [318, 0.8, 0.045], [487, 0.5, 0.035], [1460, 0.2, 0.012]]), 0.42 - i * 0.03); burst(x, i * 0.27, 0.03, 'lp', 2600, 0.7, t => Math.exp(-t / 0.004), 0.28); } } },
  'temple-bell': { note: 'temple bell, long ring', make: x => { const f = 392; hit(x, 0, 6, modes([[f * 0.5, 0.4, 2.6], [f, 1, 2.2], [f * 1.19, 0.6, 1.6], [f * 1.5, 0.4, 1.2], [f * 2.02, 0.6, 1.0], [f * 2.74, 0.35, 0.7], [f * 3.76, 0.2, 0.4], [f * 5.4, 0.12, 0.2]]), 0.2); } },
  'cycle-bell': { note: 'bicycle bell', make: x => { for (let i = 0; i < 7; i++) hit(x, i * 0.062, 1.1, modes([[2150, 1, 0.35], [2168, 0.8, 0.33], [4480, 0.5, 0.18], [6900, 0.25, 0.09]]), 0.055 * (1 - i * 0.06)); } },
  thunder: { note: 'thunder rolling away', make: x => { const n = pinkGen(x.seed), a = filter('lp', t => 130 + 1500 * Math.exp(-t / 0.35), 0.7), b = filter('lp', 260, 0.7); hit(x, 0, 5, t => { const v = n(); return (a(v, t) * Math.exp(-t / 0.55) * 1.3 + b(v, t) * (0.55 + 0.6 * fbm(t * 2.6, x.seed % 97)) * Math.exp(-t / 1.7)) * smooth(t / 0.03) * smooth((5 - t) / 1.2); }, 1.7); } },
  whoosh: { note: 'fast air movement', make: x => burst(x, 0, 0.5, 'bp', t => 400 + 2600 * Math.sin(Math.PI * clamp(t / 0.5)), 1.1, t => Math.pow(Math.sin(Math.PI * clamp(t / 0.5)), 2), 0.35) },
  splash: { note: 'splash in a puddle', make: x => { burst(x, 0, 0.5, 'bp', t => 700 + 2800 * smooth(t / 0.14), 0.7, t => smooth(t / 0.01) * Math.exp(-t / 0.1), 0.55); const r = rng(x.seed); for (let i = 0; i < 10; i++) { const f = 700 + r() * 1900; hit(x, 0.06 + r() * 0.35, 0.05, t => Math.sin(TAU * f * (1 + t * 8) * t) * Math.exp(-t / 0.012), 0.06, r() - 0.5); } } },
  'umbrella-open': { note: 'umbrella opening', make: x => { burst(x, 0, 0.16, 'bp', t => 500 + 5000 * t, 0.8, t => Math.pow(clamp(t / 0.15), 2), 0.3); thump(x, 0.15, 260, 110, 0.03, 0.4); burst(x, 0.15, 0.12, 'bp', 1800, 0.7, t => Math.exp(-t / 0.022), 0.5); } },
  paper: { note: 'paper or a letter opening', make: x => { const r = rng(x.seed); for (let i = 0; i < 9; i++) burst(x, i * 0.055 + r() * 0.03, 0.07, 'hp', 2600 + r() * 2200, 0.8, t => smooth(t / 0.01) * Math.exp(-t / 0.016), 0.12 + r() * 0.08); } },
  'cup-clink': { note: 'glass or steel cup put down', make: x => { hit(x, 0, 0.6, modes([[2280, 1, 0.09], [3640, 0.6, 0.06], [5510, 0.35, 0.04], [7900, 0.2, 0.02]]), 0.13); thump(x, 0, 210, 140, 0.02, 0.2); } },
  switch: { note: 'electric switch', make: x => { hit(x, 0, 0.05, modes([[2350, 1, 0.006], [3580, 0.6, 0.005], [1180, 0.5, 0.009]]), 0.35); hit(x, 0.018, 0.05, modes([[1720, 1, 0.007], [2660, 0.5, 0.005]]), 0.22); } },
  phone: { note: 'phone ringing (our own simple tone)', make: x => { for (let i = 0; i < 2; i++) for (const [k, f] of [[0, 784], [0.14, 988], [0.28, 1175], [0.42, 988]]) hit(x, i * 0.9 + k, 0.16, t => (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2 * t)) * smooth(t / 0.006) * smooth((0.16 - t) / 0.05), 0.1); } },
  heartbeat: { note: 'heart beating (about 4 seconds)', make: x => { for (let i = 0; i < 5; i++) { thump(x, i * 0.86, 85, 46, 0.07, 0.75); thump(x, i * 0.86 + 0.24, 75, 42, 0.06, 0.5); } } },
  dog: { note: 'dog barking far away', make: x => { const r = rng(x.seed); for (let i = 0; i < 3; i++) { let ph = 0; const a = filter('bp', 850, 1.6), b = filter('bp', 1500, 2), n = noiseGen(x.seed + i), k = 1 + r() * 0.1; hit(x, i * 0.42 + r() * 0.1, 0.2, t => { ph += (430 * k + 230 * Math.sin(Math.PI * clamp(t / 0.16))) / 48000; const v = ((ph % 1) * 2 - 1) * 0.8 + n() * 0.4; return (a(v, t) + b(v, t) * 0.7) * Math.pow(Math.sin(Math.PI * clamp(t / 0.2)), 0.7); }, 0.3); } } },
  owl: { note: 'owl at night', make: x => { for (const [d, l] of [[0, 0.32], [0.55, 0.16], [0.78, 0.5]]) hit(x, d, l, t => Math.sin(TAU * (372 - 18 * t / l) * t) * Math.pow(Math.sin(Math.PI * clamp(t / l)), 0.8) * (1 + 0.08 * Math.sin(TAU * 14 * t)), 0.13); } },
  chime: { note: 'small sparkle, for magic or an idea', make: x => { [84, 88, 91, 96].forEach((m, i) => { const f = 440 * Math.pow(2, (m - 69) / 12); hit(x, i * 0.075, 1.6, modes([[f, 1, 0.5], [f * 2.76, 0.4, 0.22], [f * 5.4, 0.15, 0.09]]), 0.055); }); } },
};

const chirp = (o: Out, t0: number, r: () => number, g: number, pan: number) => { const f = 2600 + r() * 2200, n = 2 + Math.floor(r() * 5), up = r() > 0.5 ? 1 : -1, step = 0.09 + r() * 0.07; for (let i = 0; i < n; i++) { const d = 0.05 + r() * 0.05, ff = f * (1 + (r() - 0.5) * 0.16); put(o, t0 + i * step, d, t => Math.sin(TAU * (ff + up * 900 * t / d) * t) * Math.pow(Math.sin(Math.PI * clamp(t / d)), 2), { gain: g, pan, send: 0 }); } };
const crickets = (g: number) => (o: Out, total: number) => { for (let k = 0; k < 4; k++) { const f = 4050 + k * 260, rate = 2.1 + k * 0.37, ph = k * 0.23, pan = -0.75 + k * 0.5; put(o, 0, total, t => { const c = (t * rate + ph) % 1, gate = c < 0.42 ? Math.pow(Math.sin(Math.PI * c / 0.42), 0.6) : 0; return gate ? Math.sin(TAU * f * t) * gate * (0.5 + 0.5 * Math.sin(TAU * 31 * t)) * (0.6 + 0.4 * fbm(t * 0.3, k)) : 0; }, { gain: g * (1 - k * 0.15), pan, send: 0 }); } };
const windFill = (g: number, seed: number, lo = 260, hi = 620) => (o: Out, total: number) => { for (const pan of [-0.6, 0.6]) { const n = pinkGen(seed + pan * 10), f = (t: number) => lo + (hi - lo) * (0.5 + 0.5 * fbm(t * 0.35, seed + pan)), a = filter('bp', f, 0.9), b = filter('lp', 1400); put(o, 0, total, t => b(a(n(), t), t) * (0.5 + 0.5 * fbm(t * 0.28, seed + 4 + pan)), { gain: g, pan, send: 0 }); } };
const rainFill = (g: number, bright: number, drops: number, seed: number) => (o: Out, total: number) => {
  for (const pan of [-0.7, 0.7]) { const n = noiseGen(seed + pan * 10), a = filter('hp', 500), b = filter('lp', bright), c = filter('lp', bright * 1.4), p = pinkGen(seed + 5 + pan * 10), low = filter('lp', 420); put(o, 0, total, t => { const v = n(); return (c(b(a(v, t), t), t) * 0.42 + low(p(), t) * 0.5) * (0.86 + 0.14 * fbm(t * 0.5, seed + pan)); }, { gain: g, pan, send: 0 }); }
  const r = rng(seed); for (let i = 0; i < total * drops; i++) { const f = 700 + Math.pow(r(), 2) * 3600, d = 0.02 + r() * 0.03; put(o, r() * (total - 0.1), d, t => Math.sin(TAU * f * (1 + t * 7) * t) * Math.exp(-t / (d * 0.3)), { gain: g * (0.05 + 0.32 * Math.pow(r(), 3)), pan: r() * 1.8 - 0.9, send: 0 }); }
};

export const AMBIENCE: Record<string, { note: string; level: number; fill: (o: Out, total: number) => void }> = {
  rain: { note: 'steady rain outside', level: -35, fill: rainFill(0.5, 5200, 34, 11) },
  'rain-heavy': { note: 'heavy storm rain', level: -31, fill: rainFill(0.75, 6800, 60, 12) },
  'rain-indoor': { note: 'rain heard from inside', level: -40, fill: rainFill(0.45, 1100, 10, 13) },
  wind: { note: 'strong wind', level: -36, fill: windFill(1.7, 21, 240, 900) },
  'wind-soft': { note: 'light breeze', level: -44, fill: windFill(1.2, 22) },
  crickets: { note: 'night crickets', level: -40, fill: crickets(0.05) },
  'crickets-far': { note: 'crickets from inside a room', level: -46, fill: crickets(0.03) },
  birds: { note: 'morning birds', level: -39, fill: (o, total) => { const r = rng(31); for (let t = 0.5; t < total - 1; t += 0.7 + r() * 2.2) chirp(o, t, r, 0.035 + r() * 0.05, r() * 1.8 - 0.9); } },
  'birds-far': { note: 'birds from inside a room', level: -46, fill: (o, total) => { const r = rng(32); for (let t = 0.5; t < total - 1; t += 1.6 + r() * 3) chirp(o, t, r, 0.03, r() * 1.4 - 0.7); } },
  room: { note: 'quiet room tone', level: -56, fill: (o, total) => { for (const pan of [-0.5, 0.5]) { const n = pinkGen(41 + pan), a = filter('lp', 480); put(o, 0, total, t => a(n(), t), { gain: 0.6, pan, send: 0 }); } } },
  river: { note: 'river or stream', level: -37, fill: (o, total) => { for (const pan of [-0.6, 0.6]) { const n = pinkGen(51 + pan), a = filter('bp', t => 700 + 420 * fbm(t * 1.7, 5 + pan), 0.6); put(o, 0, total, t => a(n(), t) * (0.75 + 0.25 * fbm(t * 2.3, 6 + pan)), { gain: 1.2, pan, send: 0 }); } } },
  fire: { note: 'small fire crackling', level: -38, fill: (o, total) => { const r = rng(61), n = pinkGen(62), a = filter('lp', 500); put(o, 0, total, t => a(n(), t) * (0.7 + 0.3 * fbm(t * 3, 7)), { gain: 0.6, send: 0 }); for (let i = 0; i < total * 9; i++) { const nn = noiseGen(i + 63), f = filter('bp', 1500 + r() * 3500, 1.4), d = 0.004 + r() * 0.012; put(o, r() * (total - 0.1), d * 5, t => f(nn(), t) * Math.exp(-t / d), { gain: 0.1 + 0.6 * Math.pow(r(), 4), pan: r() - 0.5, send: 0 }); } } },
};

const loops = new Map<string, Bus>();
/** A 24 second seamless loop of a background sound, levelled so AMBIENCE[name].level is its real loudness (RMS dBFS). */
export function ambienceLoop(name: string): Bus {
  let b = loops.get(name); if (b) return b; const a = AMBIENCE[name]; b = loopBus(24, a.fill); let s = 0; for (let i = 0; i < b.n; i++) s += b.L[i] * b.L[i] + b.R[i] * b.R[i];
  const k = db(a.level) / Math.max(1e-6, Math.sqrt(s / (2 * b.n))); for (let i = 0; i < b.n; i++) { b.L[i] *= k; b.R[i] *= k; } loops.set(name, b); return b;
}
export function playSfx(name: string, o: Out, t: number, p: { gain?: number; pan?: number; send?: number } = {}) { const f = SFX[name]; if (f) f.make({ o, t, gain: db(p.gain ?? 0), pan: p.pan ?? 0, send: p.send ?? 0.15, seed: hashStr(name + t.toFixed(3)) % 100000 }); }
