// Small shared helpers: math, easing, seeded randomness, colours, hashing, files, logging.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const TAU = Math.PI * 2;

/** An error meant for the user: shown without a stack trace. */
export class StudioError extends Error {}

// ------------------------------------------------------------------ math and easing
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const prog = (x: number, a: number, b: number) => (b === a ? (x >= b ? 1 : 0) : clamp((x - a) / (b - a)));
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeIn = (t: number) => Math.pow(clamp(t), 3);
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
/** Overshoots a little before settling: gives gestures a lively, hand-animated snap. */
export const backOut = (t: number, k = 1.4) => { t = clamp(t) - 1; return 1 + (k + 1) * t * t * t + k * t * t; };

// ------------------------------------------------------------------ seeded randomness (same seed, same film)
export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** mulberry32: fast deterministic generator returning [0, 1). */
export function rng(seed: number | string): () => number {
  let a = (typeof seed === 'string' ? hashStr(seed) : seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Stateless hash of a number to [0, 1). */
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** Smooth value noise in [-1, 1]. */
export function noise1(x: number, seed = 0): number {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(rnd(i + seed * 57.31) * 2 - 1, rnd(i + 1 + seed * 57.31) * 2 - 1, u);
}
export const fbm = (x: number, seed = 0) => noise1(x, seed) * 0.62 + noise1(x * 2.13, seed + 9) * 0.27 + noise1(x * 4.37, seed + 17) * 0.11;

// ------------------------------------------------------------------ colours
export type RGB = [number, number, number];
export function hex(c: string | RGB): RGB {
  if (Array.isArray(c)) return c;
  const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(c); if (m) return [+m[1], +m[2], +m[3]];
  let s = c.replace('#', '');
  if (s.length === 3) s = s.split('').map(ch => ch + ch).join('');
  const n = parseInt(s, 16);
  if (s.length !== 6 || Number.isNaN(n)) throw new StudioError(`"${c}" is not a colour. Use a hex colour like "#c0504d".`);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const css = (c: string | RGB, a = 1) => {
  const [r, g, b] = hex(c);
  return `rgba(${Math.round(clamp(r, 0, 255))},${Math.round(clamp(g, 0, 255))},${Math.round(clamp(b, 0, 255))},${+a.toFixed(4)})`;
};
/** Multiply brightness (k < 1 darker, k > 1 lighter). */
export const shade = (c: string | RGB, k: number): RGB => { const [r, g, b] = hex(c); return [r * k, g * k, b * k]; };
export const mixc = (a: string | RGB, b: string | RGB, t: number): RGB => { const x = hex(a), y = hex(b); return [lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)]; };
/** Shade then format, the most common use. */
export const tone = (c: string | RGB, k = 1, a = 1) => css(shade(c, k), a);
export const mult = (a: string | RGB, b: string | RGB): RGB => { const x = hex(a), y = hex(b); return [x[0] * y[0] / 255, x[1] * y[1] / 255, x[2] * y[2] / 255]; };

// ------------------------------------------------------------------ hashing
export const sha = (data: string | Buffer) => createHash('sha1').update(data).digest('hex').slice(0, 16);
/** Hash of every source file under the given folders: any code change gives a new hash, so stale caches are never reused. */
export function hashSources(dirs: string[], exts = ['.ts', '.py', '.json']): string {
  const h = createHash('sha1');
  const walk = (d: string) => {
    if (!fs.existsSync(d)) return;
    if (fs.statSync(d).isFile()) { h.update(path.relative(ROOT, d)); h.update(fs.readFileSync(d)); return; }
    for (const name of fs.readdirSync(d).sort()) {
      const p = path.join(d, name), st = fs.statSync(p);
      if (st.isDirectory()) { if (!['node_modules', '.venv', '__pycache__', 'samples'].includes(name)) walk(p); }
      else if (exts.includes(path.extname(name))) { h.update(path.relative(ROOT, p)); h.update(fs.readFileSync(p)); }
    }
  };
  dirs.forEach(walk);
  return h.digest('hex').slice(0, 16);
}

// ------------------------------------------------------------------ files
export function readJson<T>(file: string): T {
  let text: string;
  try { text = fs.readFileSync(file, 'utf8'); } catch { throw new StudioError(`File not found: ${path.relative(ROOT, file)}`); }
  try { return JSON.parse(text.replace(/^﻿/, '')) as T; }
  catch (e) {
    const m = /position (\d+)/.exec(String(e)), pos = m ? +m[1] : -1;
    const line = pos >= 0 ? text.slice(0, pos).split('\n').length : 0;
    throw new StudioError(`${path.relative(ROOT, file)} is not valid JSON${line ? ` (look near line ${line})` : ''}: ${(e as Error).message}`);
  }
}
export function writeJson(file: string, data: unknown) { ensureDir(path.dirname(file)); fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n'); }
export function ensureDir(dir: string) { fs.mkdirSync(dir, { recursive: true }); return dir; }
/** Write to a temp file and rename, so a crash never leaves a half-written file that looks finished. */
export function writeAtomic(file: string, data: string | Buffer) { ensureDir(path.dirname(file)); const tmp = `${file}.tmp${process.pid}`; fs.writeFileSync(tmp, data); fs.renameSync(tmp, file); }
export const rel = (p: string) => path.relative(ROOT, p).replace(/\\/g, '/');

// ------------------------------------------------------------------ logging
const useColor = process.stdout.isTTY;
const paint = (code: number, s: string) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
export const log = {
  info: (s: string) => console.log(s),
  step: (s: string) => console.log(paint(36, '› ') + s),
  ok: (s: string) => console.log(paint(32, '✓ ') + s),
  warn: (s: string) => console.log(paint(33, '! ') + s),
  error: (s: string) => console.error(paint(31, '✗ ') + s),
  dim: (s: string) => console.log(paint(90, s)),
};
export const fmtTime = (sec: number) => { const m = Math.floor(sec / 60), s = sec - m * 60; return `${m}:${s.toFixed(1).padStart(4, '0')}`; };
export const fmtDur = (sec: number) => (sec < 60 ? `${sec.toFixed(1)} s` : `${Math.floor(sec / 60)} min ${Math.round(sec % 60)} s`);

/** Suggest the closest known name for a typo. */
export function didYouMean(word: string, options: string[]): string {
  let best = '', bestD = Infinity;
  for (const o of options) {
    const d = editDistance(word.toLowerCase(), o.toLowerCase());
    if (d < bestD) { bestD = d; best = o; }
  }
  return bestD <= Math.max(2, word.length / 3) ? ` Did you mean "${best}"?` : '';
}
export function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    prev = cur;
  }
  return prev[b.length];
}
