// Reading and saving texts. Before every change the old text is kept, so nothing that was written is ever lost.
import fs from 'node:fs/promises';
import { Versions } from './db.ts';
import { changed } from './live.ts';
import { extOf, kindOf } from './scan.ts';
import { Problem, fileIn, newId, resolveIn, sha, writeText } from './util.ts';
import type { TextFile } from '../shared/types.ts';

const words = (s: string) => (s.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).length, MAX = 3_000_000;
export async function keepVersion(place: string, rel: string, old: string, why: string) {
  const hash = sha(old), last = await Versions.findOne({ place, path: rel }).sort({ at: -1 }).lean(); if (!old.trim() || last?.hash === hash) return;
  await Versions.create({ _id: newId(), place, path: rel, at: new Date().toISOString(), size: Buffer.byteLength(old), words: words(old), why, hash, text: old }); changed('Versions');
}
export async function readText(place: string, rel: string): Promise<TextFile> {
  const f = await fileIn(place, rel); if (kindOf(f.rel) !== 'text') throw new Problem('This file is not a text.'); if (f.stat.size > MAX) throw new Problem('This text is too big for the page.');
  const s = await fs.readFile(f.abs, 'utf8'); return { place, path: f.rel, name: f.rel.split('/').at(-1)!, text: s, hash: sha(s), write: f.place.write || f.rel === 'engine/lessons.md', versions: await Versions.countDocuments({ place, path: f.rel }) };
}
export async function saveText(place: string, rel: string, s: string, hash: string | null, why = 'before you saved'): Promise<TextFile> {
  const f = resolveIn(place, rel, place === 'papers' && rel === 'engine/lessons.md' ? {} : { write: true }); if (!f.place.allow(f.rel) || kindOf(f.rel) !== 'text') throw new Problem('This file cannot be changed here.', 403); if (Buffer.byteLength(s) > MAX) throw new Problem('This text is too long.');
  if (extOf(f.rel) === 'json') try { JSON.parse(s.replace(/^\ufeff/, '')); } catch (e) { throw new Problem(`Not saved. The file would be broken: ${(e as Error).message}`, 422); }
  const old = await fs.readFile(f.abs, 'utf8').catch(() => null); if (old === null && hash !== null) throw new Problem('This file is not there any more.', 404);
  if (old !== null && sha(old) !== hash) throw new Problem('This text was changed somewhere else in the meantime. Copy your text, load the page again and put it in.', 409, { now: old }); if (old !== null && old !== s) await keepVersion(place, f.rel, old, why);
  if (old !== s) await writeText(f.abs, s); return readText(place, f.rel);
}
