// Files: look into folders, find, upload, rename, move, copy, delete, open in Windows; pictures, sound curves and playing with "jump to any second".
import express, { Router, type Request, type Response } from 'express';
import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { PLACES, VIDEOS, placeOf } from '../config.ts';
import { Files, Versions, Videos, Channels, diary } from '../db.ts';
import { throwAway } from '../bin.ts';
import { peaks, probe, strip, thumb } from '../media.ts';
import { extOf, isWork, kindOf, scanChannel, scanPlace, scanVideo } from '../scan.ts';
import { patchChannel } from '../store.ts';
import { readText, saveText } from '../texts.ts';
import { Problem, escapeRegex, exists, fileIn, fileName, freePath, hold, isFolderName, isMoving, move, newId, number, one, resolveIn, text } from '../util.ts';
import type { FileInfo, FilePage, FolderInfo, Kind } from '../../shared/types.ts';

export const files = Router(), json = express.json({ limit: '4mb' });
files.use((q, r, next) => (q.path === '/upload' || q.path.startsWith('/channel-logo/') ? next() : json(q, r, next)));      // an upload is a stream and must not be read as JSON
const ask = (q: Request, k: string, max = 400) => text(q.query[k], max);
const rest = (q: Request) => { const p = (q.params as Record<string, unknown>).path; return Array.isArray(p) ? p.join('/') : String(p ?? ''); };
/** The video folder that a path belongs to, so that only this one is read again. */
const videoOf = (rel: string) => { const s = rel.split('/'); return s.length >= 2 && isFolderName(s[0]) && isFolderName(s[1]) ? `${s[0]}/${s[1]}` : ''; };
const again = async (...rels: string[]) => { for (const v of new Set(rels.map(videoOf))) if (v) await scanVideo(v); };
/** Channel and video folders are changed on their own pages, because more belongs to them than a name. */
const notAVideo = (rel: string) => { if (rel.split('/').length <= 2 && !/\.\w+$/.test(rel)) throw new Problem('This is the folder of a whole channel or video. Rename, move or delete it on its own page.', 409); };

files.get('/places', (_q, r) => { r.json(PLACES.map(({ id, name, about, write }) => ({ id, name, about, write }))); });

/** One folder, read from the disk at this moment. */
files.get('/folder', async (q, r) => {
  const at = resolveIn(ask(q, 'place', 20), ask(q, 'dir')), { place, rel } = at, flat = place.id !== 'videos';
  if (flat) { await scanPlace(place); const all = await Files.find({ place: place.id }).sort({ dir: 1, name: 1 }).lean(); const page: FilePage = { place: place.id, dir: '', write: false, folders: [], files: all, total: all.length }; r.json(page); return; }
  const items = await fs.readdir(at.abs, { withFileTypes: true }).catch(() => { throw new Problem('This folder is not there any more.', 404); }), known = new Map((await Files.find({ place: 'videos', dir: rel }).lean()).map(f => [f._id, f])), folders: FolderInfo[] = [], list: FileInfo[] = [], seg = rel ? rel.split('/') : [];
  for (const d of items) {
    const p = rel ? `${rel}/${d.name}` : d.name; if (d.isSymbolicLink() || d.name.endsWith('.tmp') || (!rel && d.name.startsWith('_'))) continue;
    if (d.isDirectory()) {
      const inside = p.split('/').slice(2).join('/'), work = isWork(inside), sum = work ? null : (await Files.aggregate<{ n: number; size: number }>([{ $match: { place: 'videos', path: { $regex: `^${escapeRegex(p)}/` } } }, { $group: { _id: null, n: { $sum: 1 }, size: { $sum: '$size' } } }]))[0], kind = seg.length === 0 ? 'channel' as const : seg.length === 1 ? 'video' as const : 'folder' as const;
      const title = kind === 'channel' ? (await Channels.findById(p).lean())?.name ?? '' : kind === 'video' ? (await Videos.findById(p).lean())?.title ?? '' : ''; folders.push({ name: d.name, path: p, files: sum?.n ?? 0, size: sum?.size ?? 0, title, kind });
    } else if (d.isFile()) {
      const hit = known.get(`videos:${p}`); if (hit) { list.push(hit); continue; } const st = await fs.stat(path.join(at.abs, d.name)).catch(() => null); if (!st) continue;
      list.push({ _id: `videos:${p}`, place: 'videos', path: p, dir: rel, name: d.name, ext: extOf(d.name), kind: kindOf(d.name), role: '', channel: seg[0] ?? '', video: videoOf(p), size: st.size, mtime: Math.round(st.mtimeMs), work: isWork(p.split('/').slice(2).join('/')), media: null });
    }
  }
  const page: FilePage = { place: 'videos', dir: rel, write: true, folders: folders.sort((a, b) => a.name.localeCompare(b.name)), files: list.sort((a, b) => a.name.localeCompare(b.name)), total: list.length }; r.json(page);
});

/** All files of one kind, over all folders. */
files.get('/library', async (q, r) => {
  const f: Record<string, unknown> = { work: false }, kind = ask(q, 'kind', 10), search = ask(q, 'q', 100).trim(), skip = number(ask(q, 'skip', 9), 'skip') ?? 0, sort = ask(q, 'sort', 10) || 'new';
  if (kind) f.kind = one<Kind>(kind, ['video', 'audio', 'image', 'text', 'pdf', 'other'], 'The kind'); if (ask(q, 'place', 20)) f.place = ask(q, 'place', 20); if (ask(q, 'channel', 64)) f.channel = ask(q, 'channel', 64); if (search) f.$or = ['name', 'path', 'role'].map(k => ({ [k]: { $regex: escapeRegex(search), $options: 'i' } }));
  f.role = { $nin: ['website data', 'report'] }; const total = await Files.countDocuments(f), rows = await Files.find(f).sort(sort === 'name' ? { name: 1 } : sort === 'big' ? { size: -1 } : sort === 'long' ? { 'media.duration': -1 } : { mtime: -1 }).skip(skip).limit(60).lean(); r.json({ files: rows, total });
});

// ------------------------------------------------------------------ changing files
const target = async (rel: string) => { const f = resolveIn('videos', rel, { write: true }); if (!f.rel || !f.place.allow(f.rel) || !(await exists(f.abs))) throw new Problem('This is not there any more.', 404); return f; };
files.post('/new-folder', async (q, r) => { const at = resolveIn('videos', text(q.body.dir, 400), { write: true }); if (at.rel.split('/').length < 2) throw new Problem('Make a new channel or a new video with the "New" button. A folder can be made inside a video.', 409); const p = path.join(at.abs, fileName(q.body.name)); if (await exists(p)) throw new Problem('This name is taken.', 409); await fs.mkdir(p, { recursive: true }); r.status(201).json({ ok: true }); });
files.post('/rename', async (q, r) => {
  const f = await target(text(q.body.path, 400)); notAVideo(f.rel); const name = fileName(q.body.name), to = path.join(path.dirname(f.abs), name), rel = path.posix.join(path.posix.dirname(f.rel), name); if (rel === f.rel) { r.json({ path: rel }); return; }
  if ((await exists(to)) && to.toLowerCase() !== f.abs.toLowerCase()) throw new Problem(`"${name}" exists already.`, 409); await move(f.abs, to); await Versions.updateMany({ place: 'videos', path: f.rel }, { path: rel }); await again(f.rel, rel); await diary('file', `Renamed: ${path.posix.basename(f.rel)} to ${name}`, videoOf(rel)); r.json({ path: rel });
});
const many = (v: unknown) => { if (!Array.isArray(v) || !v.length || v.length > 500) throw new Problem('Choose some files first.'); return v.map(x => text(x, 400)); };
files.post('/move', async (q, r) => {
  const to = resolveIn('videos', text(q.body.dir, 400), { write: true }), out: string[] = [], from = many(q.body.paths), copy = !!q.body.copy; if (to.rel.split('/').length < 2 || !videoOf(to.rel) || !(await exists(path.join(VIDEOS, videoOf(to.rel))))) throw new Problem('Choose a folder inside a video.'); await fs.mkdir(to.abs, { recursive: true });
  for (const p of from) { const f = await target(p); notAVideo(f.rel); if (`${to.rel}/`.startsWith(`${f.rel}/`)) throw new Problem('A folder cannot go into itself.'); if (!copy && path.dirname(f.abs) === to.abs) continue; const dest = await freePath(path.join(to.abs, path.basename(f.abs))); if (copy) await fs.cp(f.abs, dest, { recursive: true }); else await move(f.abs, dest); out.push(path.basename(dest)); }
  await again(...from, `${to.rel}/x`); r.json({ moved: out.length });
});
files.post('/delete', async (q, r) => {
  const items = []; const paths = many(q.body.paths); for (const p of paths) { const f = await target(p); notAVideo(f.rel); items.push(await throwAway((await fs.stat(f.abs)).isDirectory() ? 'folder' : 'file', f.rel, path.basename(f.abs))); }
  await again(...paths); await diary('bin', items.length === 1 ? `Moved to the bin: ${items[0].name}` : `${items.length} files moved to the bin`, videoOf(paths[0])); r.json(items);
});
/** A file from this computer, sent as it is. It gets its real name only when it is complete. */
files.put('/upload', async (q, r) => {
  const dir = resolveIn('videos', ask(q, 'dir'), { write: true }); if (dir.rel.split('/').length < 2 || !(await exists(path.join(VIDEOS, videoOf(dir.rel))))) throw new Problem('Files belong to a video. Open a video first.', 409); if (kindOf(ask(q, 'name', 150)) === 'other') throw new Problem('Only videos, sounds, pictures, texts and PDFs can be added.', 415);
  await fs.mkdir(dir.abs, { recursive: true }); const to = await freePath(path.join(dir.abs, fileName(ask(q, 'name', 150)))), tmp = `${to}.${newId()}.tmp`, want = Number(q.headers['content-length'] ?? -1);
  try { await pipeline(q, createWriteStream(tmp)); const got = (await fs.stat(tmp)).size; if (want >= 0 && got !== want) throw new Problem('The file did not arrive completely. Try again.'); await move(tmp, to); } catch (e) { await fs.rm(tmp, { force: true }); throw e; }
  const rel = `${dir.rel}/${path.basename(to)}`; await again(rel); await diary('file', `Added: ${path.basename(to)}`, videoOf(rel)); r.status(201).json({ path: rel, name: path.basename(to) });
});
/** The round picture of a channel: videos/<channel>/logo.png */
files.put('/channel-logo/:id', async (q, r) => {
  const id = text(q.params.id, 64), end = extOf(ask(q, 'name', 150)); if (!isFolderName(id) || !(await Channels.exists({ _id: id }))) throw new Problem('This channel does not exist.', 404); if (!['png', 'jpg', 'jpeg', 'webp'].includes(end)) throw new Problem('The picture must be PNG, JPG or WEBP.', 415); if (Number(q.headers['content-length'] ?? 0) > 20e6) throw new Problem('This picture is too big (at most 20 MB).', 413);
  const dir = path.join(VIDEOS, id), name = `logo-${Date.now().toString(36)}.${end}`, tmp = path.join(dir, `${name}.tmp`); await fs.mkdir(dir, { recursive: true });
  try { await pipeline(q, createWriteStream(tmp)); await thumb(tmp, 160, null); await move(tmp, path.join(dir, name)); } catch (e) { await fs.rm(tmp, { force: true }); throw e; }
  const old = (await Channels.findById(id).lean())?.logo; await patchChannel(id, { logo: `${id}/${name}` }); if (old?.startsWith(`${id}/logo-`)) await fs.rm(path.join(VIDEOS, old), { force: true }); await scanChannel(id); r.status(201).json({ logo: `${id}/${name}` });
});
/** Shows a file or folder in the file window of this computer (on Linux and Mac: the folder it is in). */
files.post('/show', async (q, r) => {
  const f = resolveIn(text(q.body.place, 20) || 'videos', text(q.body.path, 400)); if (!(await exists(f.abs))) throw new Problem('This is not there any more.', 404); const dir = (await fs.stat(f.abs)).isDirectory();
  const p = process.platform === 'win32' ? spawn('explorer.exe', [dir ? `"${f.abs}"` : `/select,"${f.abs}"`], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true }) : spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [dir ? f.abs : path.dirname(f.abs)], { detached: true, stdio: 'ignore' });
  await new Promise<void>((ok, no) => { p.once('spawn', ok); p.once('error', () => no(new Problem('This computer has no program to show folders.', 500))); }); p.unref(); r.json({ ok: true, path: f.abs });
});

// ------------------------------------------------------------------ texts
files.get('/text', async (q, r) => { r.json(await readText(ask(q, 'place', 20), ask(q, 'path'))); });
files.put('/text', async (q, r) => { const place = text(q.body.place, 20), p = text(q.body.path, 400), t = await saveText(place, p, text(q.body.text, 3_000_000, 'The text'), q.body.hash === null ? null : text(q.body.hash, 40), q.body.why ? text(q.body.why, 80) : undefined); if (place === 'videos') { await again(p); await diary('text', `Text saved: ${t.name}`, videoOf(p)); } r.json(t); });
files.get('/versions', async (q, r) => { r.json(await Versions.find({ place: ask(q, 'place', 20), path: ask(q, 'path') }).select('-text -hash').sort({ at: -1 }).limit(200).lean()); });
files.get('/versions/:id', async (q, r) => { const v = await Versions.findById(q.params.id).lean(); if (!v) throw new Problem('This version does not exist any more.', 404); r.json(v); });

// ------------------------------------------------------------------ looking and listening
const forever = (r: Response) => r.setHeader('cache-control', 'private, max-age=31536000, immutable');
files.get('/picture/:place/*path', async (q, r) => {
  const f = await fileIn(String(q.params.place), rest(q)), w = [96, 160, 320, 480, 640, 960, 1280, 1920].find(x => x >= Number(q.query.w ?? 480)) ?? 1920, k = kindOf(f.rel); if (k !== 'image' && k !== 'video') throw new Problem('This file has no picture.', 415);
  const p = await thumb(f.abs, w, k === 'video' ? Math.min(100_000, Math.max(0, Number(q.query.t ?? 1) || 0)) : null); forever(r); r.type('jpg').sendFile(p, { dotfiles: 'allow', cacheControl: false });
});
/** The first lines of a text, for its small picture. */
files.get('/peek/:place/*path', async (q, r) => { const f = await fileIn(String(q.params.place), rest(q)); if (kindOf(f.rel) !== 'text') throw new Problem('This is not a text.', 415); const h = await fs.open(f.abs, 'r'); try { const b = Buffer.alloc(1400), { bytesRead } = await h.read(b, 0, 1400, 0); forever(r); r.type('text/plain; charset=utf-8').send(b.subarray(0, bytesRead).toString('utf8').replace(/^\uFEFF/, '').replace(/\uFFFD+$/, '')); } finally { await h.close(); } });
files.get('/sound/:place/*path', async (q, r) => { const f = await fileIn(String(q.params.place), rest(q)); if (!['audio', 'video'].includes(kindOf(f.rel))) throw new Problem('This file has no sound.', 415); const p = await peaks(f.abs); forever(r); r.json(p); });
const stripOf = async (q: Request) => { const f = await fileIn(String(q.params.place), rest(q)); if (kindOf(f.rel) !== 'video') throw new Problem('This is not a video.', 415); const row = await Files.findById(`${f.place.id}:${f.rel}`).lean(); return strip(f.abs, row?.media ?? await probe(f.abs)); };
files.get('/strip-info/:place/*path', async (q, r) => { const s = await stripOf(q); forever(r); r.json(s.info); });
files.get('/strip/:place/*path', async (q, r) => { const s = await stripOf(q); forever(r); r.type('jpg').sendFile(s.file, { dotfiles: 'allow', cacheControl: false }); });

const TYPES: Record<string, string> = { md: 'text/plain; charset=utf-8', txt: 'text/plain; charset=utf-8', jsonl: 'text/plain; charset=utf-8', srt: 'text/plain; charset=utf-8', csv: 'text/plain; charset=utf-8', json: 'application/json; charset=utf-8', vtt: 'text/vtt; charset=utf-8', pdf: 'application/pdf', mkv: 'video/x-matroska', m4a: 'audio/mp4' };
/** The file itself. The player may ask for any part of it, that is how jumping in a video works. */
export async function media(q: Request, r: Response) {
  const f = await fileIn(String(q.params.place), rest(q)), e = extOf(f.rel), show = kindOf(f.rel) !== 'other'; if (isMoving(f.abs)) throw new Problem('This file is being moved.', 409); r.once('close', hold(f.abs, () => { r.destroy(); })); r.setHeader('x-content-type-options', 'nosniff'); if (!show) r.setHeader('content-security-policy', 'sandbox');
  if (q.query.save || !show) r.attachment(path.basename(f.abs)); if (TYPES[e]) r.type(TYPES[e]); r.setHeader('cache-control', 'no-cache'); r.sendFile(f.abs, { dotfiles: 'allow', cacheControl: false, headers: TYPES[e] ? { 'content-type': TYPES[e] } : {} }, err => { if (err && !r.headersSent) r.status(404).end(); });
}
export const placeName = (id: string) => placeOf(id)?.name ?? id;
