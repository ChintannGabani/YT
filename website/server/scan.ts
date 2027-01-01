// Reads the folders and fills the database. The folders are always right; the database can be thrown away and made again.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { PLACES, SKILLS, VIDEOS, type Place } from './config.ts';
import { Channels, Files, Ideas, Notes, Videos, dbReady, type VideoRow } from './db.ts';
import { changed } from './live.ts';
import { probe, thumb } from './media.ts';
import { alone, readChannelMeta, readIdeas, readKit, readMeta, readNotes, videoDir } from './store.ts';
import { parentOf, readYes, shortsOn, taleInfo } from './tale.ts';
import { exists, isFolderName, readJson, same, sha, walk, type Walked } from './util.ts';
import { filmIsOld, voiceCount } from '../../engine/src/takes.ts';
import { versionNow } from '../../engine/src/versions.ts';
import { COLORS, LIMITS, UPLOAD_CHECKS, type Channel, type FileInfo, type Format, type Kind, type Kit, type Media, type Quality, type Render, type Run, type Video, type Yes, type YesStage } from '../shared/types.ts';

// ------------------------------------------------------------------ what a file is
const KINDS: Record<string, Kind> = Object.fromEntries((Object.entries({ video: 'mp4 mov webm mkv m4v', audio: 'mp3 wav m4a aac ogg flac opus', image: 'png jpg jpeg webp gif avif bmp', text: 'md txt json jsonl srt vtt csv', pdf: 'pdf' }) as [Kind, string][]).flatMap(([k, l]) => l.split(' ').map(e => [e, k])));
export const extOf = (name: string) => path.extname(name).slice(1).toLowerCase();
export const kindOf = (name: string): Kind => (/\.(m4a|mp3|aac)\.mp4$/i.test(name) ? 'audio' : KINDS[extOf(name)] ?? 'other');
export const isWork = (inside: string) => /^(cache|build)(\/|$)/.test(inside);
/** Tries of voices: they are on the page "Voices" and not in the lists of files. */
export const isTry = (inside: string) => /^voice\/takes(\/|$)/.test(inside);
/** The page "Voices" wants to know when something in the voice folder changes (server/voices.ts). */
export const ears: { voice: (id: string) => void } = { voice: () => {} };
/** What a file inside a video folder is for, in words. */
function roleOf(p: string): string {
  if (p === 'film.json') return 'script'; if (p === 'video.json' || p === 'upload/kit.json') return 'website data'; if (p === 'notes.jsonl') return 'notes';
  if (/^upload\/thumbnails\//.test(p)) return 'thumbnail'; if (/^upload\/subtitles\//.test(p) || /\.srt$|\.vtt$/i.test(p)) return 'subtitles'; if (p.startsWith('upload/')) return 'upload';
  if (p.startsWith('versions/')) return /\.mp4$/i.test(p) ? 'older version' : 'work file'; if (/^renders\/[^/]*-final(-\d+)?\.\w+$/.test(p)) return 'final video'; if (/^renders\/.*preview.*\.(mp4|mov|webm)$/i.test(p)) return 'preview'; if (/^renders\/stills/.test(p)) return 'pictures of all shots'; if (/^renders\/.*\.(jpe?g|png|webp)$/i.test(p)) return 'picture';
  if (p.startsWith('export/')) return 'upload folder'; if (p.startsWith('voice/recorded/')) return 'recorded voice'; if (p.startsWith('voice/')) return 'voice source'; if (p.startsWith('reports/') || p.startsWith('approvals/')) return 'report'; if (isWork(p)) return 'work file';
  if (/\.(md|txt)$/i.test(p)) return 'story'; return '';
}
function fileRow(place: string, rel: string, w: { size: number; mtime: number }): FileInfo {
  const name = path.posix.basename(rel), seg = rel.split('/'), inVideo = place === 'videos' && seg.length > 2, inside = seg.slice(2).join('/');
  return { _id: `${place}:${rel}`, place, path: rel, dir: seg.slice(0, -1).join('/'), name, ext: extOf(name), kind: kindOf(name), role: inVideo ? roleOf(inside) : '', channel: place === 'videos' ? (seg.length > 1 ? seg[0] : '') : place === 'look' ? seg[0] : '', video: inVideo ? `${seg[0]}/${seg[1]}` : '', size: w.size, mtime: w.mtime, work: inVideo && isWork(inside), media: null };
}

// ------------------------------------------------------------------ length and size of videos, sounds and pictures
const toProbe = new Map<string, { abs: string; id: string }>(); let probing = false;
async function probeAll() {
  if (probing) return; probing = true; const touched = new Set<string>();
  try {
    for (const [key, x] of toProbe) {
      toProbe.delete(key); const media = await probe(x.abs).catch((): Media => ({ duration: 0, width: 0, height: 0, fps: 0, audio: false, video: false, codec: '?' }));
      const row = await Files.findById(x.id).lean(); if (!row) continue;
      await Files.updateOne({ _id: x.id }, { media, ...(row.kind === 'video' && !media.video && media.audio ? { kind: 'audio' } : {}) }); if (row.video) touched.add(row.video);
    }
  } finally { probing = false; }
  if (touched.size) { for (const v of touched) await scanVideo(v); } changed('Files'); if (toProbe.size) void probeAll();
}

/** Brings the list of files of one folder in the database up to date. */
async function saveFiles(filter: Record<string, unknown>, rows: FileInfo[], root: string) {
  const old = new Map((await Files.find(filter).lean()).map(f => [f._id, f])); let news = false;
  const ops: Parameters<typeof Files.bulkWrite>[0] = [];
  for (const r of rows) {
    const o = old.get(r._id); old.delete(r._id);
    if (o && o.size === r.size && o.mtime === r.mtime) { r.media = o.media; r.kind = o.kind; if (o.role === r.role) { if (!o.media && ['video', 'audio', 'image'].includes(r.kind)) toProbe.set(r._id, { abs: path.join(root, r.path), id: r._id }); continue; } }
    if (['video', 'audio', 'image'].includes(r.kind) && !r.media) toProbe.set(r._id, { abs: path.join(root, r.path), id: r._id });
    ops.push({ replaceOne: { filter: { _id: r._id }, replacement: r, upsert: true } }); news = true;
  }
  if (old.size) { ops.push({ deleteMany: { filter: { _id: { $in: [...old.keys()] } } } } as never); news = true; }
  if (ops.length) await Files.bulkWrite(ops, { ordered: false }); if (toProbe.size) void probeAll(); return news;
}

// ------------------------------------------------------------------ one video
interface Shot { id?: string; beat?: string; lines?: { id?: string; who?: string; text?: string }[] }
export interface FilmFile { title?: string; subtitle?: string; logline?: string; language?: string; format?: Format; channel?: string; cast?: Record<string, { name?: string; person?: string }>; scenes?: { id?: string; title?: string; shots?: Shot[] }[]; youtube?: { title?: string; description?: string; tags?: string[] } }
const wordsOf = (s: string) => (s.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).length;
export const storyHash = (s: string) => sha(s.replace(/\s+/g, ' ').trim());
/** The story texts of a video, the main one first. */
export const storiesOf = (files: { rel: string }[]) => files.map(f => f.rel).filter(p => /^([^/]+|story\/[^/]+)\.(md|txt)$/i.test(p)).sort((a, b) => rank(b) - rank(a) || a.localeCompare(b));
const rank = (p: string) => (p === 'story/script.md' ? 3 : p === 'story/shorts.md' ? 2 : /^(story|case)\.md$/i.test(p) ? 1 : 0);

export function makeKit(saved: Partial<Kit> | null, film: FilmFile | null, title: string): Kit {
  const y = film?.youtube, t = saved?.title ?? y?.title ?? film?.title ?? title;
  return { title: t, titles: saved?.titles?.length ? saved.titles : t ? [t] : [], description: saved?.description ?? y?.description ?? '', hashtags: saved?.hashtags ?? [], tags: saved?.tags ?? y?.tags ?? [], thumbnail: saved?.thumbnail ?? null, pinned: saved?.pinned ?? '', checks: saved?.checks ?? {}, saved: saved?.saved ?? null };
}
const versioned = (files: { rel: string }[]) => files.some(f => f.rel.startsWith('versions/'));
const kitParts = (k: Kit) => [k.title.trim().length > 0 && k.title.length <= LIMITS.title, k.description.trim().length > 0, k.hashtags.length > 0, k.tags.length > 0, !!k.thumbnail, ...UPLOAD_CHECKS.map(c => !!k.checks[c.id])];

export const scanVideo = (id: string) => alone(`scan:${id}`, () => readVideo(id));
async function readVideo(id: string): Promise<VideoRow | null> {
  if (!dbReady()) return null; const dir = videoDir(id), [channel, slug] = id.split('/'), st = await fsp.stat(dir).catch(() => null);
  if (!st?.isDirectory()) { const gone = await Videos.deleteOne({ _id: id }); await Files.deleteMany({ video: id }); await Notes.deleteMany({ video: id }); if (gone.deletedCount) changed('Videos', 'Home', 'Channels', 'Files', 'Notes'); return null; }
  const all = await walk(dir, rel => rel.endsWith('.tmp')), shown = all.filter(f => !isWork(f.rel) && !isTry(f.rel)), has = (re: RegExp) => shown.some(f => re.test(f.rel)), when = (rel: string) => shown.find(f => f.rel === rel)?.mtime ?? 0;
  const rows = shown.map(f => fileRow('videos', `${id}/${f.rel}`, f)), filesNew = await saveFiles({ video: id }, rows, VIDEOS), meta = await readMeta(id);

  let film: FilmFile | null = null, scriptError: string | null = null;
  try { film = await readJson<FilmFile>(path.join(dir, 'film.json')); } catch (e) { scriptError = (e as Error).message; }
  const stories = storiesOf(shown), story = stories.length ? await fsp.readFile(path.join(dir, stories[0]), 'utf8').catch(() => '') : '', heading = /^#\s+(.+)$/m.exec(story)?.[1]?.trim();
  const shots = (film?.scenes ?? []).flatMap(s => s.shots ?? []), lines = shots.flatMap(s => s.lines ?? []);

  // the videos that were made, with the quality report of each one
  const reports = new Map<string, Quality>(); for (const f of shown) if (/^reports\/qc-.*\.json$/.test(f.rel)) { const q = await readJson<Quality & { file: string }>(path.join(dir, f.rel)).catch(() => null); if (q?.file) reports.set(q.file, { passed: q.passed, time: q.time, checks: q.checks ?? [] }); }
  const renders: Render[] = rows.filter(r => r.kind === 'video' && r.path.startsWith(`${id}/renders/`) && !r.name.includes('.part.')).map(r => ({
    path: r.path, name: r.name, what: (/-final(-\d+)?\.\w+$/.test(r.name) ? 'final' : /preview/i.test(r.name) ? 'preview' : 'other') as Render['what'], tag: /-((?:wide|short)(?:-ink)?)-/.exec(r.name)?.[1] ?? '', size: r.size, mtime: r.mtime, media: r.media, quality: reports.get(r.name) ?? null,
  })).sort((a, b) => b.mtime - a.mtime);
  const newest = (w: Render['what']) => renders.find(r => r.what === w) ?? null, made = newest('final'), preview = newest('preview'), version = film || versioned(shown) ? versionNow(dir, SKILLS) : null, final = made && preview && version && preview.mtime > made.mtime + 1000 ? null : made, main = final ?? preview ?? renders[0] ?? null;      // a preview that is newer than the final is the film of today
  const runs = (await fsp.readFile(path.join(dir, 'reports', 'history.jsonl'), 'utf8').catch(() => '')).split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l) as Run]; } catch { return []; } });

  // your yes: from the engine when there is a script, else from the website
  const yes = {} as Video['yes'];
  for (const s of ['story', 'preview', 'final'] as YesStage[]) {
    const f = shown.filter(x => (s === 'story' ? x.rel === 'approvals/story.json' : x.rel.startsWith(`approvals/${s}-`))).sort((a, b) => b.mtime - a.mtime)[0], a = f ? await readJson<{ time: string }>(path.join(dir, f.rel)).catch(() => null) : null, own = meta.yes?.[s];
    let state: Yes = 'no', at: string | null = null;
    if (a) { at = a.time; const since = s === 'story' ? when('film.json') : (s === 'final' ? made : preview)?.mtime ?? 0; state = (s === 'final' && made && !final) || since > Date.parse(a.time) + 1500 ? 'changed' : 'yes'; }
    else if (own) { at = own.at; state = own.hash === (s === 'story' ? storyHash(story) : String((s === 'final' ? final : preview)?.mtime ?? '')) ? 'yes' : 'changed'; }
    yes[s] = { state, at };
  }
  const tale = await taleInfo(id), agreed = tale ? await readYes(id) : null; if (tale) yes.story = agreed ?? { state: 'no', at: null };      // the story engine keeps the yes next to the script

  const title = meta.title || film?.title || heading || slug.replace(/-/g, ' '), kit = makeKit(await readKit(id), film, title), parts = kitParts(kit), uploaded = !!meta.youtube || !!meta.published;
  const stills = rows.filter(r => /\/renders\/stills/.test(r.path)), look = rows.find(r => /\/renders\/look/.test(r.path)), auto: Video['stage'] = uploaded ? 'uploaded' : final ? 'ready' : film && (stills.length || renders.length) ? 'film' : 'story';
  const thumb = kit.thumbnail && shown.some(f => f.rel === kit.thumbnail) ? { path: `${id}/${kit.thumbnail}`, t: null } : null; if (!thumb) kit.thumbnail = null;
  const mark = meta.cover && await exists(path.join(VIDEOS, meta.cover.path)) ? meta.cover : null, length = main?.media?.duration || runs.at(-1)?.seconds || null;
  const cover = thumb ?? mark ?? (main ? { path: main.path, t: Math.round((length ?? 10) * 0.35 * 10) / 10 } : look ? { path: look.path, t: null } : stills[0] ? { path: stills[0].path, t: null } : null);
  const notes = await readNotes(id); await syncNotes(id, title, notes); const parent = await parentOf(id), sleeps = !!parent && !main && !uploaded && !shortsOn(parent);      // the script of a Short, and nobody asks for Shorts of its long video: put aside until then
  const row: VideoRow = {
    _id: id, channel, slug, title, subtitle: film?.subtitle ?? '', logline: film?.logline ?? '', language: film?.language ?? '', format: film?.format ?? (main?.media && main.media.height > main.media.width ? 'short' : 'wide'),
    stage: meta.stage ?? auto, byHand: !!meta.stage, aside: meta.aside ?? sleeps, planned: meta.planned ?? null, published: meta.published ?? null, youtube: meta.youtube ?? '', memo: meta.memo ?? '', cover, main, renders, duration: length,
    has: { story: stories.length > 0, script: !!film || !!scriptError, stills: stills.length > 0, preview: !!preview, final: !!final, upload: has(/^export\//), voice: has(/^voice\/recorded\/.+\.(wav|flac|mp3|ogg)$/i) }, voices: film || tale ? voiceCount(dir, SKILLS) : null, oldFilm: !!film && filmIsOld(dir, SKILLS), version,
    scenes: film?.scenes?.length ?? 0, shots: shots.length, lines: lines.length, words: film ? lines.reduce((n, l) => n + wordsOf(l.text ?? ''), 0) : wordsOf(story), scriptError,
    yes, kit, kitDone: parts.filter(Boolean).length, kitAll: parts.length, numbers: [...(meta.numbers ?? [])].sort((a, b) => a.date.localeCompare(b.date)), runs,
    notes: notes.length, notesOpen: notes.filter(n => !n.done).length, files: rows.length, size: shown.reduce((n, f) => n + (version && f.rel === `versions/v${version.n}/video.mp4` ? 0 : f.size), 0), work: all.reduce((n, f) => n + (isWork(f.rel) ? f.size : 0), 0),
    changed: Math.max(st.birthtimeMs, ...shown.map(f => f.mtime)), made: meta.made ? Date.parse(meta.made) : Math.round(st.birthtimeMs), tale, parent, all: [title, film?.title, film?.subtitle, film?.logline, slug, ...lines.map(l => l.text), story].filter(Boolean).join('\n').slice(0, 80_000),
  };
  const old = await Videos.findById(id).lean(); if (old && same(old, row)) { if (filesNew) changed('Files'); return row; }
  await Videos.replaceOne({ _id: id }, row, { upsert: true }); changed('Videos', 'Home', 'Channels', 'Files'); return row;
}
async function syncNotes(id: string, title: string, notes: Awaited<ReturnType<typeof readNotes>>) {
  const rows = notes.map(n => ({ _id: `${id}#${n.time}`, video: id, channel: id.split('/')[0], title, time: n.time, at: n.at ?? null, shot: n.shot ?? '', text: n.text, done: !!n.done })), old = await Notes.find({ video: id }).sort({ time: 1 }).lean();
  if (same(old, rows)) return; await Notes.deleteMany({ video: id }); if (rows.length) await Notes.insertMany(rows); changed('Notes');
}

// ------------------------------------------------------------------ channels and ideas
const folders = async (dir: string) => (await fsp.readdir(dir, { withFileTypes: true }).catch(() => [])).filter(d => d.isDirectory() && isFolderName(d.name)).map(d => d.name).sort();
const boxFile = (id: string) => path.join(SKILLS, id, 'box', 'channel.json');
export async function scanChannel(id: string): Promise<void> {
  const inVideos = await exists(path.join(VIDEOS, id)), box = await readJson<{ name?: string; about?: string; language?: string; format?: Format }>(boxFile(id)).catch(() => null);
  if (!inVideos && !box) { const g = await Channels.deleteOne({ _id: id }); await Ideas.deleteMany({ channel: id }); if (g.deletedCount) changed('Channels', 'Home', 'Ideas'); return; }
  const m = await readChannelMeta(id), old = await Channels.findById(id).lean(), used = new Set((await Channels.find({ _id: { $ne: id } }).select('color').lean()).map(c => c.color));
  const row = { _id: id, name: m.name || box?.name || id.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()), about: m.about ?? box?.about ?? '', color: m.color ?? old?.color ?? COLORS.find(c => !used.has(c)) ?? 'blue', language: (m.language ?? box?.language ?? 'hi') as Channel['language'], format: m.format ?? box?.format ?? 'wide', handle: m.handle ?? '', url: m.url ?? '', perWeek: m.perWeek ?? 1, resting: !!m.resting, order: m.order ?? 100, box: !!box, logo: m.logo ?? null };
  if (!same(old, row)) { await Channels.replaceOne({ _id: id }, row, { upsert: true }); changed('Channels', 'Home'); } await scanIdeas(id);
}
export async function scanIdeas(channel: string) {
  const rows = (await readIdeas(channel)).filter(i => i._id && i.title).map(i => ({ _id: i._id, channel, title: i.title, hook: i.hook ?? '', note: i.note ?? '', stars: i.stars ?? 0, state: i.state ?? 'new', checked: !!i.checked, video: i.video ?? null, made: i.made, changed: i.changed, ...(i.by ? { by: i.by } : {}) })), sort = (a: { _id: string }, b: { _id: string }) => (a._id < b._id ? -1 : 1), old = await Ideas.find({ channel }).lean();
  if (same([...rows].sort(sort), [...old].sort(sort))) return; await Ideas.deleteMany({ channel }); if (rows.length) await Ideas.insertMany(rows); changed('Ideas', 'Home', 'Channels');
}

/** The places that are only read: channel pictures, papers, voice tests. */
export async function scanPlace(p: Place) {
  const deep = p.id === 'papers' ? [...(await fsp.readdir(p.dir, { withFileTypes: true }).catch(() => [])).filter(d => d.isFile()).map(d => d.name), ...(await fsp.readdir(path.join(p.dir, 'engine', 'docs')).catch(() => [])).map(n => `engine/docs/${n}`), 'engine/lessons.md'] : null;
  const found: Walked[] = deep ? (await Promise.all(deep.map(async rel => { const s = await fsp.stat(path.join(p.dir, rel)).catch(() => null); return s?.isFile() ? { rel, size: s.size, mtime: Math.round(s.mtimeMs) } : null; }))).filter(x => x !== null) : await walk(p.dir, rel => /node_modules|\.venv/.test(rel));
  if (await saveFiles({ place: p.id }, found.filter(f => p.allow(f.rel)).map(f => fileRow(p.id, f.rel, f)), p.dir)) changed('Files');
}

let readOnce = false;
/** Right after the start videos can still be missing in the lists. */
export const stillReading = () => !readOnce;
export async function scanAll() {
  await fsp.mkdir(VIDEOS, { recursive: true }); const channels = await folders(VIDEOS), boxes: string[] = []; for (const s of await folders(SKILLS)) if (await exists(boxFile(s))) boxes.push(s);
  const ids = [...new Set([...channels, ...boxes])], videos = (await Promise.all(channels.map(async c => (await folders(path.join(VIDEOS, c))).map(v => `${c}/${v}`)))).flat();
  for (const c of await Channels.find().select('_id').lean()) if (!ids.includes(c._id)) await scanChannel(c._id);
  for (const v of await Videos.find().select('_id').lean()) if (!videos.includes(v._id)) await scanVideo(v._id);
  for (const c of ids) await scanChannel(c); await scanIdeas(''); for (const v of videos) await scanVideo(v); for (const p of PLACES) if (p.id !== 'videos') await scanPlace(p); readOnce = true;
}

/** Makes the pictures of all videos in quiet moments, so the pages are complete at once. */
export async function warm() {
  for (const v of await Videos.find().sort({ changed: -1 }).select('cover main').lean()) for (const [c, sizes] of [[v.cover, [160, 480, 640]], [v.main && { path: v.main.path, t: Math.round((v.main.media?.duration ?? 3) * 0.35 * 10) / 10 }, [1280]]] as const) if (c) for (const w of sizes) await thumb(path.join(VIDEOS, c.path), w, c.t ?? null).catch(() => {});
}

// ------------------------------------------------------------------ watching: a change by Claude, the engine or by hand shows up at once
const due = new Map<string, NodeJS.Timeout>();
const soon = (key: string, work: () => Promise<unknown>, ms = 350) => { const t = due.get(key); if (t) clearTimeout(t); due.set(key, setTimeout(() => { due.delete(key); work().catch(e => console.error(`! ${key}: ${(e as Error).message}`)); }, ms)); };
let watcher: fs.FSWatcher | null = null;
export function watch() {
  watcher?.close(); fs.mkdirSync(VIDEOS, { recursive: true });
  watcher = fs.watch(VIDEOS, { recursive: true }, (_event, name) => {
    if (!name || !dbReady()) return; const seg = String(name).replace(/\\/g, '/').split('/'); if (seg.at(-1)!.endsWith('.tmp')) return;
    if (seg[0] === '_bin') { changed('Bin'); return; } if (seg.length === 1) { if (seg[0] === 'ideas.json') soon('ideas', () => scanIdeas('')); else if (isFolderName(seg[0])) soon('all', scanAll, 700); return; }
    if (!isFolderName(seg[0])) return; if (seg.length === 2 && /\.json$/.test(seg[1])) { soon(`channel ${seg[0]}`, () => scanChannel(seg[0])); return; }
    if (!isFolderName(seg[1]) || (seg.length > 2 && isWork(seg.slice(2).join('/')))) return; if (isTry(seg.slice(2).join('/'))) { if (seg[4] === 'takes.jsonl') ears.voice(`${seg[0]}/${seg[1]}`); return; } soon(`video ${seg[0]}/${seg[1]}`, () => scanVideo(`${seg[0]}/${seg[1]}`)); if (/^(story|check|numbers)$/.test(seg[2] ?? '')) changed('Tales'); if (/^(story|film\.json|voice|pronunciation\.json)$/.test(seg[2] ?? '')) changed('Voices');
  });
  watcher.on('error', e => console.error(`! watching the videos folder stopped: ${e.message}`));
}
export const unwatch = () => { watcher?.close(); for (const t of due.values()) clearTimeout(t); due.clear(); };
