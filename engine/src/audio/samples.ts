// Plays the real sounds in assets/sounds (made there by make.py, all public domain). A sound without files falls back to the maths version in sfx.ts.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { Bus, Out } from './synth.ts';
import { SR, db, filter, put } from './synth.ts';
import { findTool } from '../tools.ts';
import { ROOT, hashStr, readJson } from '../util.ts';

export interface Sample { note: string; loop: boolean; level?: number; files: { file: string; gain?: number; seconds: number }[]; source: string; license: string }
export const SOUNDS_DIR = path.join(ROOT, 'assets', 'sounds'), LIST = path.join(SOUNDS_DIR, 'sounds.json');
export const SAMPLES: Record<string, Sample> = fs.existsSync(LIST) ? readJson<Record<string, Sample>>(LIST) : {};

const cache = new Map<string, Float32Array>(), turn = new Map<string, number>();
let real = true;
/** "real" plays the recorded sounds, "made" the old ones made from maths. Also starts the takes again from the first, so every mix of a film is the same. */
export function useSounds(kind: 'real' | 'made' = 'real') { real = kind !== 'made'; turn.clear(); }
export const soundsAreReal = () => real;
/** The recorded version of a sound, or null when the maths version must play. */
export const sampleOf = (name: string): Sample | null => { const s = SAMPLES[name]; return s && real && s.files.every(f => fs.existsSync(path.join(SOUNDS_DIR, f.file))) ? s : null; };

function load(file: string, ch: 1 | 2): Float32Array {
  let x = cache.get(file); if (x) return x;
  const b = execFileSync(findTool('ffmpeg'), ['-v', 'error', '-nostdin', '-i', path.join(SOUNDS_DIR, file), '-f', 'f32le', '-ac', String(ch), '-ar', String(SR), '-'], { maxBuffer: 1 << 28, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3))); cache.set(file, x); return x;
}

/** far = 0..1: how far away it is. Far sounds lose their brightness, like in real life. */
export function playSample(name: string, s: Sample, o: Out, t: number, p: { gain?: number; pan?: number; send?: number; far?: number }) {
  // takes go round in turn, so the same footstep never plays twice in a row, and each one is a little faster or slower
  const k = turn.get(name) ?? hashStr(name) % s.files.length; turn.set(name, k + 1);
  const f = s.files[k % s.files.length], x = load(f.file, 1), rate = 1 + ((hashStr(name + t.toFixed(3)) % 1000) / 1000 - 0.5) * (name.startsWith('step-') ? 0.09 : 0.03), lp = p.far ? filter('lp', 6000 - 4200 * p.far, 0.6) : null;
  put(o, t, (x.length - 1) / rate / SR, q => { const i = q * SR * rate, j = Math.floor(i), v = j + 1 < x.length ? x[j] + (x[j + 1] - x[j]) * (i - j) : 0; return lp ? lp(v, 0) : v; }, { gain: db((p.gain ?? 0) + (f.gain ?? 0)), pan: p.pan, send: p.send });
}

/** A seamless background loop in stereo. */
export function sampleLoop(s: Sample): Bus {
  const x = load(s.files[0].file, 2), n = x.length >> 1, b: Bus = { L: new Float32Array(n), R: new Float32Array(n), n }; for (let i = 0; i < n; i++) { b.L[i] = x[i * 2]; b.R[i] = x[i * 2 + 1]; } return b;
}
