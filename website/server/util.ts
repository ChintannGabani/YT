// Small helpers: errors for the page, safe names and paths, reading and writing files.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { placeOf, type Place } from './config.ts';

/** An error with a message that the user may read. */
export class Problem extends Error {
  status: number; extra?: object;
  constructor(message: string, status = 400, extra?: object) { super(message); this.status = status; this.extra = extra; }
}

export const sha = (s: string | Buffer, n = 16) => crypto.createHash('sha1').update(s).digest('hex').slice(0, n);
export const newId = () => Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
export const wait = (ms: number) => new Promise<void>(ok => setTimeout(ok, ms));
export const slash = (p: string) => p.replace(/\\/g, '/');
export const exists = (p: string) => fs.access(p).then(() => true, () => false);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ------------------------------------------------------------------ values from the page
export const text = (v: unknown, max = 200, what = 'This text'): string => {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string' && typeof v !== 'number') throw new Problem(`${what} must be text.`);
  const s = String(v).replace(/\u0000/g, ''); if (s.length > max) throw new Problem(`${what} is too long (${s.length} letters, at most ${max}).`); return s;
};
export const one = <T extends string>(v: unknown, list: readonly T[], what: string): T => { if (!list.includes(v as T)) throw new Problem(`${what} must be one of: ${list.join(', ')}.`); return v as T; };
export const list = (v: unknown, maxItems: number, maxLength: number, what: string): string[] => { if (v === undefined || v === null) return []; if (!Array.isArray(v) || v.length > maxItems) throw new Problem(`${what}: at most ${maxItems}.`); return v.map(x => text(x, maxLength, what)); };
export const day = (v: unknown): string | null => { if (v === null || v === undefined || v === '') return null; const s = text(v, 10, 'The date'); if (!/^\d{4}-\d\d-\d\d$/.test(s) || Number.isNaN(Date.parse(s))) throw new Problem('The date must look like 2027-01-31.'); return s; };
export const number = (v: unknown, what: string, max = 1e12): number | null => { if (v === null || v === undefined || v === '') return null; const n = Number(v); if (!Number.isFinite(n) || n < 0 || n > max) throw new Problem(`${what} must be a number from 0 to ${max}.`); return n; };
export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ------------------------------------------------------------------ names
export const isFolderName = (s: string) => /^[a-z0-9][a-z0-9-]{0,63}$/.test(s);
/** A name for a normal file or folder that Windows accepts. */
export function fileName(v: unknown): string {
  const s = text(v, 150, 'The name').normalize('NFC').trim();
  if (!s || s === '.' || s === '..' || /[<>:"/\\|?*\u0000-\u001f]/.test(s) || /[. ]$/.test(s)) throw new Problem('This name does not work on Windows. Do not use < > : " / \\ | ? * and do not end with a dot.');
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s)) throw new Problem(`Windows keeps the name "${s}" for itself. Choose another one.`);
  return s;
}
const LETTERS: Record<string, string> = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' };
const VOWELS: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऋ: 'ri', ऑ: 'o', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ृ': 'ri', 'ॉ': 'o', 'ं': 'n', 'ँ': 'n', 'ः': 'h' };
const DOTTED: Record<string, string> = { ज: 'z', फ: 'f', ड: 'd', ढ: 'dh', क: 'q', ख: 'kh', ग: 'g' };
/** Makes a folder name from a title, also from a Hindi one: "लिफ़्ट में चार" becomes "lift-men-char". */
export function slugify(title: string): string {
  const s = [...title.normalize('NFC')]; let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (LETTERS[c]) {
      let l = LETTERS[c]; if (s[i + 1] === '़') { l = DOTTED[c] ?? l; i++; }
      const next = s[i + 1]; out += l;
      if (next === '्') { i++; continue; }
      if (next && LETTERS[next]) out += 'a';       // the "a" that is spoken between two consonants
      else if (next === 'ं' || next === 'ँ') out += 'a';
    } else if (VOWELS[c]) out += VOWELS[c];
    else if (c >= '०' && c <= '९') out += String(c.charCodeAt(0) - 0x966);
    else out += c;
  }
  return out.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '') || `video-${today()}`;
}

// ------------------------------------------------------------------ paths
/** Turns "place + path" from the page into a real path, and never leaves the folder of that place. */
export function resolveIn(placeId: string, rel: string, need: { write?: boolean } = {}): { place: Place; abs: string; rel: string } {
  const place = placeOf(placeId); if (!place) throw new Problem('This place does not exist.', 404);
  if (rel.includes('\u0000')) throw new Problem('This path is not allowed.', 403);
  const abs = path.resolve(place.dir, rel || '.'), back = slash(path.relative(place.dir, abs));
  if (back.startsWith('..') || path.isAbsolute(back) || /:/.test(back)) throw new Problem('This path is not allowed.', 403);
  if (need.write && !place.write) throw new Problem(`"${place.name}" can only be read here.`, 403);
  return { place, abs, rel: back };
}
/** The same for one file that must exist and that the place may show. */
export async function fileIn(placeId: string, rel: string, need: { write?: boolean } = {}) {
  const r = resolveIn(placeId, rel, need); if (!r.place.allow(r.rel)) throw new Problem('This file is not shown here.', 403);
  const st = await fs.lstat(r.abs).catch(() => null); if (!st || !st.isFile()) throw new Problem('This file is not there any more.', 404);
  return { ...r, stat: st };
}

// ------------------------------------------------------------------ files
export async function readJson<T>(file: string): Promise<T | null> {
  let s: string; try { s = await fs.readFile(file, 'utf8'); } catch { return null; }
  try { return JSON.parse(s.replace(/^\ufeff/, '')) as T; } catch (e) { throw new Problem(`${path.basename(file)} has a mistake: ${(e as Error).message}`, 422); }
}
/** What this website has open itself: a video that plays, a picture that is being made. Windows does not move a folder while a file in it is open, so these are let go first. */
const held = new Set<{ file: string; letGo: () => void }>(), moving = new Set<string>(), key = (p: string) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p)), inside = (file: string, dir: string) => file === dir || file.startsWith(dir + path.sep);
/** Says that a file is open. Gives back the function that says "not any more". */
export function hold(file: string, letGo: () => void): () => void { const h = { file: key(file), letGo }; held.add(h); return () => { held.delete(h); }; }
export const isMoving = (file: string) => { const k = key(file); for (const d of moving) if (inside(k, d)) return true; return false; };
/** Moves a file or folder. Windows says "busy" for a moment when a player or virus scanner has it open, so it tries again. */
export async function move(from: string, to: string) {
  await fs.mkdir(path.dirname(to), { recursive: true }); const me = key(from);
  try {
    for (let i = 0; ; i++) {
      try { await fs.rename(from, to); return; } catch (e) {
        const code = (e as NodeJS.ErrnoException).code ?? '';
        if (code === 'EXDEV') { await fs.cp(from, to, { recursive: true, errorOnExist: true, force: false }); await fs.rm(from, { recursive: true, force: true }); return; }
        if (!['EPERM', 'EBUSY', 'EACCES'].includes(code)) throw e;
        if (i >= 7) throw new Problem(`"${path.basename(from)}" is open in another program. Close the program and try again.`, 409);
        moving.add(me); for (const h of [...held]) if (inside(h.file, me)) h.letGo();
        await wait(100 * (i + 1));
      }
    }
  } finally { moving.delete(me); }
}
/** Writes to a second file first and then changes the name, so a crash never leaves half a file. */
export async function writeText(file: string, s: string) {
  await fs.mkdir(path.dirname(file), { recursive: true }); const tmp = `${file}.${newId()}.tmp`;
  await fs.writeFile(tmp, s, 'utf8'); try { await move(tmp, file); } catch (e) { await fs.rm(tmp, { force: true }); throw e; }
}
export const writeJson = (file: string, v: unknown) => writeText(file, JSON.stringify(v, null, 2) + '\n');
/** A free name: "photo.jpg", then "photo-2.jpg". */
export async function freePath(p: string): Promise<string> {
  if (!(await exists(p))) return p; const e = path.extname(p), b = p.slice(0, p.length - e.length); let n = 2; while (await exists(`${b}-${n}${e}`)) n++; return `${b}-${n}${e}`;
}
export interface Walked { rel: string; size: number; mtime: number }
export async function walk(dir: string, skip: (rel: string) => boolean = () => false, base = ''): Promise<Walked[]> {
  const out: Walked[] = []; const items = await fs.readdir(path.join(dir, base), { withFileTypes: true }).catch(() => []);
  for (const d of items) {
    const rel = base ? `${base}/${d.name}` : d.name; if (d.isSymbolicLink() || skip(rel)) continue;
    if (d.isDirectory()) out.push(...await walk(dir, skip, rel));
    else if (d.isFile()) { const st = await fs.stat(path.join(dir, rel)).catch(() => null); if (st) out.push({ rel, size: st.size, mtime: Math.round(st.mtimeMs) }); }
  }
  return out;
}

/** Finds where one value stands in a JSON text, so a single line can be changed without touching the rest of the file. */
export function locate(s: string, want: (string | number)[]): [number, number] {
  let i = 0, hit: [number, number] | null = null;
  const ws = () => { while (i < s.length && /\s/.test(s[i])) i++; };
  const str = () => { const a = i++; while (s[i] !== '"') i += s[i] === '\\' ? 2 : 1; i++; return JSON.parse(s.slice(a, i)) as string; };
  const value = (depth: number, on: boolean) => {
    ws(); const a = i;
    if (s[i] === '{') { i++; ws(); while (s[i] !== '}') { ws(); const k = str(); ws(); i++; value(depth + 1, on && want[depth] === k); ws(); if (s[i] === ',') { i++; ws(); } } i++; }
    else if (s[i] === '[') { i++; ws(); let n = 0; while (s[i] !== ']') { value(depth + 1, on && want[depth] === n); n++; ws(); if (s[i] === ',') { i++; ws(); } } i++; }
    else if (s[i] === '"') str(); else while (i < s.length && !/[\s,\]}]/.test(s[i])) i++;
    if (on && depth === want.length) hit = [a, i];
  };
  value(0, true); if (!hit) throw new Problem('This line is not in the script any more. Load the page again.', 409); return hit;
}

/** The same content always gives the same text, whatever the order of the fields is. */
export const stable = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x as object).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
export const same = (a: unknown, b: unknown) => stable(a) === stable(b);
