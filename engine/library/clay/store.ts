// Keeps finished clay on the disk: a person takes seconds to build and is the same in every shot, so it is built once and read again.
// One file = a list of what is inside (JSON) and then the numbers. The name holds a mark of the code and of the look, so a change builds a new one.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Mat } from './shape.ts';

const KINDS = { f: Float32Array, u: Uint32Array, i: Int32Array, b: Uint8Array, w: Uint16Array } as const; type Kind = keyof typeof KINDS;
const kindOf = (v: unknown): Kind | null => (v instanceof Float32Array ? 'f' : v instanceof Uint32Array ? 'u' : v instanceof Int32Array ? 'i' : v instanceof Uint16Array ? 'w' : v instanceof Uint8Array ? 'b' : null);
const mats = new Map<string, Mat>();
/** The same material is one object everywhere, also after reading it from the disk. */
export const oneMat = (m: Mat): Mat => { const k = JSON.stringify(m), o = mats.get(k); if (o) return o; mats.set(k, m); return m; };
export function pack(value: unknown): Buffer {
  const parts: Buffer[] = []; let at = 0; const seen = new Map<ArrayBufferView, [string, number, number]>(), walk = (v: unknown): unknown => {
    if (v === null || typeof v !== 'object') return typeof v === 'function' ? undefined : v; const k = kindOf(v);
    if (k) { const a = v as Float32Array, old = seen.get(a); if (old) return { $: old }; const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), gap = (4 - (at % 4)) % 4; if (gap) { parts.push(Buffer.alloc(gap)); at += gap; } const here: [string, number, number] = [k, at, a.length]; parts.push(b); at += b.length; seen.set(a, here); return { $: here }; }
    if (Array.isArray(v)) return v.map(walk); return Object.fromEntries(Object.entries(v).map(([a, b]) => [a, walk(b)]).filter(([, b]) => b !== undefined));
  }, head = Buffer.from(JSON.stringify(walk(value))), pad = (4 - ((head.length + 8) % 4)) % 4, start = Buffer.alloc(8); start.writeUInt32LE(0x59414c43, 0); start.writeUInt32LE(head.length + pad, 4); return Buffer.concat([start, head, Buffer.alloc(pad, 32), ...parts]);
}
export function unpack<T>(b: Buffer): T {
  if (b.length < 8 || b.readUInt32LE(0) !== 0x59414c43) throw new Error('not a clay file'); const n = b.readUInt32LE(4), base = 8 + n, buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, walk = (v: unknown): unknown => { if (v === null || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(walk); const o = v as Record<string, unknown>; if (Array.isArray(o.$)) { const [k, at, len] = o.$ as [Kind, number, number]; return new KINDS[k](buf, base + at, len); } const out: Record<string, unknown> = {}; for (const [a, c] of Object.entries(o)) out[a] = a === 'mat' ? oneMat(walk(c) as Mat) : walk(c); return out; };
  return walk(JSON.parse(b.subarray(8, base).toString('utf8'))) as T;
}
const CODE = ['people.ts', 'sculpt.ts', 'shape.ts', 'surface.ts', 'toon.ts']; let code = '';
export class Store {
  private dir: string | null; private near = new Map<string, unknown>();
  constructor(dir: string | null) { this.dir = dir; if (dir) fs.mkdirSync(dir, { recursive: true }); code ||= CODE.map(f => fs.readFileSync(path.join(import.meta.dirname, f), 'utf8')).join(); }
  /** The thing from the memory, from the disk, or new. */
  get<T>(kind: string, key: unknown, make: () => T, after: (v: T) => T = v => v): T {
    const id = `${kind}-${crypto.createHash('sha1').update(code).update(JSON.stringify(key)).digest('hex').slice(0, 20)}`, had = this.near.get(id); if (had) return had as T; let v: T | null = null; const file = this.dir && path.join(this.dir, `${id}.clay`);
    if (file && fs.existsSync(file)) try { v = unpack<T>(fs.readFileSync(file)); fs.utimesSync(file, new Date(), new Date()); } catch { v = null; }     // a broken file is only built again
    if (!v) { v = make(); if (file) { const tmp = `${file}.${process.pid}`; fs.writeFileSync(tmp, pack(v)); fs.renameSync(tmp, file); } } v = after(v); this.near.set(id, v); return v;
  }
  /** Throws away what nobody used for some weeks, so that the folder does not grow for ever. */
  clean(days = 30) { if (!this.dir) return; const old = Date.now() - days * 864e5; for (const f of fs.readdirSync(this.dir)) if (f.endsWith('.clay')) { const p = path.join(this.dir, f); if (fs.statSync(p).mtimeMs < old) fs.unlinkSync(p); } }
}
