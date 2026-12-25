// Sound building blocks: buses, filters, ringing modes, reverb, WAV files. Everything we hear except the voice starts here.
import fs from 'node:fs';
import { TAU, clamp, hashStr, rng, smooth } from '../util.ts';

export const SR = 48000;
export interface Bus { L: Float32Array; R: Float32Array; n: number }
export const makeBus = (seconds: number): Bus => { const n = Math.ceil(seconds * SR); return { L: new Float32Array(n), R: new Float32Array(n), n }; };
export const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
export const db = (x: number) => Math.pow(10, x / 20);
export interface Out { dry: Bus; wet: Bus }                      // wet feeds the reverb
export interface Place3 { gain?: number; pan?: number; send?: number }

/** Adds a sound to the mix: fn(t) gives one mono sample at t seconds after t0. */
export function put(o: Out, t0: number, dur: number, fn: (t: number) => number, p: Place3 = {}) {
  const g = p.gain ?? 1, pan = clamp(p.pan ?? 0, -1, 1), send = p.send ?? 0.15, gl = g * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = g * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2;
  const s0 = Math.round(t0 * SR), n = Math.round(dur * SR), { dry, wet } = o;
  for (let i = 0; i < n; i++) { const v = fn(i / SR), k = s0 + i; if (k < 0) continue; if (k >= dry.n) break; dry.L[k] += v * gl; dry.R[k] += v * gr; if (send) { wet.L[k] += v * gl * send; wet.R[k] += v * gr * send; } }
}

export function filter(type: 'lp' | 'hp' | 'bp', f0: number | ((t: number) => number), q = 0.7): (x: number, t: number) => number {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0, n = 0; const fixed = typeof f0 === 'number';
  return (x, t) => {
    if (n === 0 || (!fixed && n % 32 === 0)) {
      const w = TAU * clamp(fixed ? f0 : f0(t), 20, SR * 0.45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
      if (type === 'lp') { b0 = b2 = (1 - c) / 2 / a0; b1 = (1 - c) / a0; } else if (type === 'hp') { b0 = b2 = (1 + c) / 2 / a0; b1 = -(1 + c) / a0; } else { b0 = al / a0; b1 = 0; b2 = -b0; }
      a1 = -2 * c / a0; a2 = (1 - al) / a0;
    }
    n++; const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y;
  };
}
/** Peaking or shelf EQ for finished audio. */
export function eq(type: 'peak' | 'high', f: number, gainDb: number, q = 0.8): (x: number) => number {
  const A = Math.pow(10, gainDb / 40), w = TAU * f / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q); let b0, b1, b2, a0, a1, a2;
  if (type === 'peak') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
  else { const r = 2 * Math.sqrt(A) * al; b0 = A * (A + 1 + (A - 1) * c + r); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - r); a0 = A + 1 - (A - 1) * c + r; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - r; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => { const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}

/** Ringing modes, struck once: [frequency, level, decay seconds]. Good for piano, bells, wood, clay, metal. */
export function modes(list: [number, number, number][]): () => number {
  const st = list.filter(([f]) => f < SR * 0.45).map(([f, a, d]) => { const w = TAU * f / SR, r = Math.exp(-1 / (d * SR)); return { c: 2 * r * Math.cos(w), r2: r * r, y1: a * Math.sin(w), y2: 0 }; });
  return () => { let v = 0; for (const s of st) { v += s.y1; const y = s.c * s.y1 - s.r2 * s.y2; s.y2 = s.y1; s.y1 = y; } return v; };
}
export const noiseGen = (seed: number | string) => { const r = rng(typeof seed === 'string' ? hashStr(seed) : seed); return () => r() * 2 - 1; };
/** Softer noise (less hiss), closer to wind and rain. */
export function pinkGen(seed: number | string) { const w = noiseGen(seed); let a = 0, b = 0, c = 0; return () => { const x = w(); a = 0.99765 * a + x * 0.099046; b = 0.963 * b + x * 0.2965164; c = 0.57 * c + x * 1.0526913; return (a + b + c + x * 0.1848) * 0.2; }; }

/** A room: eight damped delay lines feeding each other. size 1 = small hall, 0.4 = living room. */
export function reverb(wet: Bus, out: Bus, size = 1, seconds = 1.8, level = 1) {
  const base = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map(d => Math.max(64, Math.round(d * 1.6 * size))), N = base.length, buf = base.map(d => new Float32Array(d)), pos = new Int32Array(N), lp = new Float32Array(N), g = base.map(d => Math.pow(10, -3 * d / SR / seconds)), v = new Float32Array(N), pre = Math.round(0.018 * SR);
  const hpL = filter('hp', 180), hpR = filter('hp', 180);
  for (let i = 0; i < out.n; i++) {
    const inL = i >= pre && i - pre < wet.n ? hpL(wet.L[i - pre], 0) : hpL(0, 0), inR = i >= pre && i - pre < wet.n ? hpR(wet.R[i - pre], 0) : hpR(0, 0); let sum = 0;
    for (let k = 0; k < N; k++) { v[k] = buf[k][pos[k]]; lp[k] += 0.42 * (v[k] - lp[k]); v[k] = lp[k]; sum += v[k]; }
    sum *= 2 / N; let l = 0, r = 0;
    for (let k = 0; k < N; k++) { buf[k][pos[k]] = (v[k] - sum) * g[k] + (k % 2 ? inR : inL) * 0.5; if (++pos[k] >= base[k]) pos[k] = 0; if (k % 2) r += v[k] * (k % 4 === 1 ? 1 : -1); else l += v[k] * (k % 4 === 0 ? 1 : -1); }
    out.L[i] += l * level * 0.7; out.R[i] += r * level * 0.7;
  }
}

/** A sound that can repeat without a seam: the end fades into the beginning. */
export function loopBus(seconds: number, fill: (o: Out, total: number) => void, fade = 1.5): Bus {
  const long = makeBus(seconds + fade), none = makeBus(0.01); fill({ dry: long, wet: none }, seconds + fade); const n = Math.round(seconds * SR), f = Math.round(fade * SR), out: Bus = { L: long.L.slice(0, n), R: long.R.slice(0, n), n };
  for (let i = 0; i < f; i++) { const a = Math.sqrt(i / f), b = Math.sqrt(1 - i / f); out.L[i] = long.L[i] * a + long.L[n + i] * b; out.R[i] = long.R[i] * a + long.R[n + i] * b; }
  return out;
}

// ------------------------------------------------------------------ WAV files
export function readWav(file: string): Float32Array {      // 16-bit or float, mixed to mono; our voice files are 48 kHz mono
  const b = fs.readFileSync(file); let p = 12, fmt = 1, ch = 1, bits = 16, rate = SR;
  while (p < b.length - 8) {
    const id = b.toString('latin1', p, p + 4), len = b.readUInt32LE(p + 4), q = p + 8;
    if (id === 'fmt ') { fmt = b.readUInt16LE(q); ch = b.readUInt16LE(q + 2); rate = b.readUInt32LE(q + 4); bits = b.readUInt16LE(q + 14); }
    if (id === 'data') { if (rate !== SR) throw new Error(`${file} is ${rate} Hz, expected ${SR}`); const by = bits / 8, n = Math.floor(Math.min(len, b.length - q) / by / ch), out = new Float32Array(n); for (let i = 0; i < n; i++) { let v = 0; for (let c = 0; c < ch; c++) { const o = q + (i * ch + c) * by; v += fmt === 3 ? b.readFloatLE(o) : bits === 16 ? b.readInt16LE(o) / 32768 : b.readIntLE(o, 3) / 8388608; } out[i] = v / ch; } return out; }
    p = q + len + (len & 1);
  }
  throw new Error(`${file} has no audio data`);
}
/** Writes a long stereo WAV piece by piece, so a 20 minute film never has to fit in memory at once. */
export class WavWriter {
  private fd: number; private bytes = 0;
  constructor(file: string) { this.fd = fs.openSync(file, 'w'); fs.writeSync(this.fd, Buffer.alloc(44)); }
  write(L: Float32Array, R: Float32Array, n: number) { const step = 1 << 16; for (let s = 0; s < n; s += step) { const m = Math.min(step, n - s), b = Buffer.allocUnsafe(m * 8); for (let i = 0; i < m; i++) { b.writeFloatLE(L[s + i], i * 8); b.writeFloatLE(R[s + i], i * 8 + 4); } fs.writeSync(this.fd, b); this.bytes += b.length; } }
  close() { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + this.bytes, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(this.bytes, 40); fs.writeSync(this.fd, h, 0, 44, 0); fs.closeSync(this.fd); }
}
export { smooth, clamp, TAU };
