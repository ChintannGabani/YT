// Videos: list, one video, change, rename, copy, move, delete, script lines, upload texts, yes, notes, numbers.
import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { SKILLS, VIDEOS } from '../config.ts';
import { Activities, Files, Ideas, Notes, Versions, Videos, diary } from '../db.ts';
import { throwAway, keepData } from '../bin.ts';
import * as claude from '../claude.ts';
import * as jobs from '../jobs.ts';
import * as speaking from '../voices.ts';
import { frame } from '../media.ts';
import { scanChannel, scanIdeas, scanVideo, storiesOf, storyHash, type FilmFile } from '../scan.ts';
import { changeIdeas, changeNotes, patchMeta, readKit, videoDir, writeKit, type VideoMeta } from '../store.ts';
import { putIntoFilm, readBook } from '../../../engine/src/takes.ts';
import { changesInWords, changesOf, goBack, readVersions } from '../../../engine/src/versions.ts';
import { addClick, isTale, setShorts, writeYes } from '../tale.ts';
import { keepVersion } from '../texts.ts';
import { Problem, day, exists, freePath, isFolderName, list, locate, move, newId, number, one, readJson, sha, slugify, text, today, walk, writeText } from '../util.ts';
import { FOLDER_STAGES, LIMITS, UPLOAD_CHECKS, isMute, type FilmVersion, type Kit, type Numbers, type Script, type Timeline, type Video, type VideoPage, type YesStage } from '../../shared/types.ts';

export const videos = Router();
const idOf = (p: Record<string, string | string[]>) => `${p.channel}/${p.slug}`;
export async function need(id: string): Promise<Video & { all: string }> { videoDir(id); const v = await Videos.findById(id).lean(); if (!v) throw new Problem('This video does not exist any more.', 404); return v; }
/** The engine finds a film by its folder name alone, so a name may be used only once in all channels. */
export async function freeSlug(want: string): Promise<string> { let s = want, n = 2; while (await Videos.exists({ slug: s })) s = `${want.slice(0, 58)}-${n++}`; return s; }
const mustBeFree = async (slug: string) => { if (!isFolderName(slug)) throw new Problem('The folder name may only have small English letters, numbers and "-".'); const v = await Videos.findOne({ slug }).lean(); if (v) throw new Problem(`"${v.title}" already uses the folder name "${slug}". Choose another one.`, 409); };

videos.get('/', async (_q, r) => { const all = await Videos.find().select('-all').sort({ changed: -1 }).lean(); r.json(all); });

videos.post('/', async (q, r) => {
  const title = text(q.body.title, 200, 'The title').trim(), channel = text(q.body.channel, 64); if (!title) throw new Problem('Give the video a title.');
  if (!(await exists(path.join(VIDEOS, channel))) && !isFolderName(channel)) throw new Problem('Choose a channel.'); const slug = q.body.slug ? text(q.body.slug, 64) : await freeSlug(slugify(title)); await mustBeFree(slug);
  const id = `${channel}/${slug}`, story = text(q.body.story, 50_000), idea = text(q.body.idea, 60);
  await writeText(path.join(videoDir(id), 'story.md'), `# ${title}\n\n${story.trim() ? `${story.trim()}\n` : ''}`);
  await patchMeta(id, () => ({ made: new Date().toISOString(), planned: day(q.body.planned) })); if (idea) { const i = await Ideas.findById(idea).lean(); if (i) { await changeIdeas(i.channel, all => all.map(x => (x._id === idea ? { ...x, state: 'used', video: id, changed: new Date().toISOString() } : x))); await scanIdeas(i.channel); } }
  await scanChannel(channel); const v = await scanVideo(id); await diary('new', `New video: ${title}`, id); r.status(201).json(v);
});

videos.get('/:channel/:slug', async (q, r) => {
  const id = idOf(q.params), v = await need(id), files = await Files.find({ video: id }).sort({ mtime: -1 }).lean();
  const { all: _all, ...rest } = v, heard = await readJson<VideoPage['heard']>(path.join(videoDir(id), 'reports', 'listen.json')).catch(() => null);
  const page: VideoPage = { ...rest, stories: storiesOf(files.map(f => ({ rel: f.path.slice(id.length + 1) }))), pictures: files.filter(f => f.kind === 'image'), sounds: files.filter(f => f.kind === 'audio'), heard: Array.isArray(heard) ? heard : [], idea: await Ideas.findOne({ video: id }).lean() };
  r.json(page);
});

videos.patch('/:channel/:slug', async (q, r) => {
  const id = idOf(q.params), v = await need(id), b = q.body as Record<string, unknown>, p: VideoMeta = {};
  if ('title' in b) p.title = text(b.title, 200, 'The title').trim(); if ('memo' in b) p.memo = text(b.memo, 5000, 'The memo'); if ('aside' in b) p.aside = !!b.aside; if ('planned' in b) p.planned = day(b.planned); if ('published' in b) p.published = day(b.published);
  if ('stage' in b) p.stage = b.stage === null ? undefined : one(b.stage, FOLDER_STAGES, 'The step');
  if ('shorts' in b) { const on = b.shorts === true; claudeAway(id); noVoices(id); await setShorts(id, on); for (const s of await Videos.find({ parent: id }).select('_id').lean()) await scanVideo(s._id); if (v.tale) await claude.click(id, on ? 'asked for Shorts of this video' : 'wants no Shorts of this video'); await diary('step', on ? 'You want Shorts of this video' : 'No Shorts of this video', id); }
  if ('youtube' in b) { const u = text(b.youtube, 300, 'The link').trim(); if (u && !/^https:\/\/(www\.|m\.)?(youtube\.com\/(watch\?|shorts\/|live\/)|youtu\.be\/)/.test(u)) throw new Problem('This is not a link to a YouTube video.'); p.youtube = u; if (u && !v.published && !('published' in b)) p.published = today(); if (u) p.stage = 'uploaded'; }
  if ('cover' in b) { const c = b.cover as { path?: unknown; t?: unknown } | null; if (c === null) p.cover = null; else { const f = await Files.findOne({ place: 'videos', path: text(c.path, 400), kind: { $in: ['video', 'image'] } } as never).lean(); if (!f) throw new Problem('This picture does not exist.'); p.cover = { path: f.path, t: f.kind === 'video' ? number(c.t, 'The second') ?? 0 : null }; } }
  if ('numbers' in b) p.numbers = (Array.isArray(b.numbers) ? b.numbers : []).slice(0, 400).map((n: Record<string, unknown>): Numbers => ({ id: text(n.id, 40) || newId(), date: day(n.date) ?? today(), views: number(n.views, 'Views'), likes: number(n.likes, 'Likes'), comments: number(n.comments, 'Comments'), subs: number(n.subs, 'New subscribers'), hours: number(n.hours, 'Hours watched'), ctr: number(n.ctr, 'Clicks', 100), watched: number(n.watched, 'Part watched', 200) }));
  await patchMeta(id, m => ({ ...m, ...p, ...('stage' in p && p.stage === undefined ? { stage: undefined } : {}) })); const now = await scanVideo(id);
  if (p.stage && p.stage !== v.stage) await diary('step', `Step: ${v.stage} to ${p.stage}`, id); if ('title' in p && p.title && p.title !== v.title) await diary('name', `New name: ${p.title}`, id); if (p.planned && p.planned !== v.planned) await diary('date', `Planned for ${p.planned}`, id);
  if ('numbers' in p) await diary('numbers', 'Numbers from YouTube saved', id); r.json(now);
});

const claudeAway = (id: string) => { if (claude.worksOn(id)) throw new Problem('Claude is working on this video. Wait or stop it first.', 409); };
const noVoices = (id: string) => { if (speaking.reads(id)) throw new Problem('Claude is reading the script of this video for the voices. Wait a moment.', 409); if (speaking.working(id)) throw new Problem('Voices are being made for this video. Wait or stop it on the page "Voices" first.', 409); };
/** Gives a video a new folder (other name, other channel) and takes everything that belongs to it along. */
export async function moveVideo(id: string, to: string) {
  const [, oldSlug] = id.split('/'), [channel, slug] = to.split('/'), v = await need(id), from = videoDir(id), dest = videoDir(to); if (jobs.working()?.video === id) throw new Problem('The engine is working on this video. Wait or stop it first.', 409); claudeAway(id); noVoices(id);
  if (await exists(dest)) throw new Problem('There is already a folder with this name.', 409); await move(from, dest);
  if (slug !== oldSlug) for (const f of v.renders) if (f.name.startsWith(`${oldSlug}-`)) await move(path.join(dest, 'renders', f.name), path.join(dest, 'renders', slug + f.name.slice(oldSlug.length))).catch(() => {});     // the engine looks for <folder name>-wide-final.mp4
  const cover = v.cover?.path; await patchMeta(to, m => ({ ...m, ...(m.cover && cover ? { cover: { ...m.cover, path: m.cover.path.replace(`${id}/`, `${to}/`).replace(`/renders/${oldSlug}-`, `/renders/${slug}-`) } } : {}) }));
  await Versions.updateMany({ place: 'videos', path: { $regex: `^${id}/` } }, [{ $set: { path: { $concat: [to, { $substrCP: ['$path', id.length, 400] }] } } }] as never, { updatePipeline: true } as never); await Activities.updateMany({ video: id }, { video: to, channel });
  const i = await Ideas.findOne({ video: id }).lean(); if (i) { await changeIdeas(i.channel, all => all.map(x => (x._id === i._id ? { ...x, video: to } : x))); await scanIdeas(i.channel); }
  await claude.moved(id, to); for (const s of await Videos.find({ parent: id }).lean()) { await patchMeta(s._id, m => ({ ...m, parent: to })); await scanVideo(s._id); } await scanVideo(id); return scanVideo(to);
}
videos.post('/:channel/:slug/move', async (q, r) => {
  const id = idOf(q.params), [c, s] = id.split('/'), channel = q.body.channel ? text(q.body.channel, 64) : c, slug = q.body.slug ? text(q.body.slug, 64) : s; if (!isFolderName(channel)) throw new Problem('Choose a channel.'); if (slug !== s) await mustBeFree(slug);
  const v = channel === c && slug === s ? await need(id) : await moveVideo(id, `${channel}/${slug}`); if (`${channel}/${slug}` !== id) await diary('name', `Folder: ${id} to ${channel}/${slug}`, `${channel}/${slug}`); r.json(v);
});
/** A copy is a new video: it has its own conversation with Claude, no yes, no notes and no numbers from YouTube. */
const NOT_COPIED = /^(cache|build|renders|export|approvals|reports|numbers|versions|voice\/takes)(\/|$)|\.tmp$|^video\.json$|^notes\.jsonl$|^story\/(claude\.json|talk\.jsonl|yes\.json)$|^check\/people\.json$/;
videos.post('/:channel/:slug/copy', async (q, r) => {
  const id = idOf(q.params), v = await need(id), title = text(q.body.title, 200, 'The title').trim() || `${v.title} (copy)`, slug = await freeSlug(slugify(title)), to = `${v.channel}/${slug}`, dir = videoDir(id);
  for (const f of await walk(dir, rel => NOT_COPIED.test(rel))) { const dest = path.join(videoDir(to), f.rel); await fs.mkdir(path.dirname(dest), { recursive: true }); await fs.copyFile(path.join(dir, f.rel), dest); }
  await fs.mkdir(videoDir(to), { recursive: true }); await patchMeta(to, () => ({ title, made: new Date().toISOString() })); const n = await scanVideo(to); await diary('new', `Copy of "${v.title}"`, to); r.status(201).json(n);
});
videos.delete('/:channel/:slug', async (q, r) => {
  const id = idOf(q.params), v = await need(id); if (jobs.working()?.video === id) throw new Problem('The engine is working on this video. Stop it first.', 409); claudeAway(id); noVoices(id); await claude.forget(id);
  const item = await throwAway('video', id, v.title); await scanVideo(id); await diary('bin', `Moved to the bin: ${v.title}`, id); r.json(item);
});

// ------------------------------------------------------------------ script
const filmFile = (id: string) => path.join(videoDir(id), 'film.json');
async function timelines(id: string, names: Map<string, string>): Promise<Timeline[]> {
  const dir = path.join(videoDir(id), 'build'), files = (await fs.readdir(dir).catch(() => [] as string[])).filter(f => /^timeline-[\w-]+\.json$/.test(f)), out: Timeline[] = [];
  for (const f of files) {
    const t = await readJson<{ duration: number; shots: { id: string; start: number; dur: number; lines: { id: string; who: string; text: string; start: number; end: number }[] }[] }>(path.join(dir, f)).catch(() => null); if (!t?.shots) continue;
    out.push({ tag: f.slice(9, -5), duration: t.duration, shots: t.shots.map(s => ({ id: s.id, start: s.start, dur: s.dur })), lines: t.shots.flatMap(s => (s.lines ?? []).map(l => ({ id: l.id, who: l.who, name: names.get(l.who) ?? l.who, text: l.text, start: l.start, end: l.end, shot: s.id }))) });
  }
  return out;
}
const namesOf = (film: FilmFile | null) => new Map<string, string>([['narrator', 'Narrator'], ...Object.entries(film?.cast ?? {}).map(([k, c]) => [k, c.name ?? ((x: string) => x[0].toUpperCase() + x.slice(1))(c.person ?? k)] as [string, string])]);
videos.get('/:channel/:slug/timelines', async (q, r) => { const id = idOf(q.params); await need(id); r.json(await timelines(id, namesOf(await readJson<FilmFile>(filmFile(id)).catch(() => null)))); });
videos.get('/:channel/:slug/script', async (q, r) => {
  const id = idOf(q.params); await need(id); const raw = await fs.readFile(filmFile(id), 'utf8').catch(() => null); if (raw === null) { r.json(null); return; }
  let film: FilmFile | null = null, error: string | null = null; try { film = JSON.parse(raw.replace(/^\ufeff/, '')) as FilmFile; } catch (e) { error = (e as Error).message; }
  const names = namesOf(film), tl = (await timelines(id, names))[0], when = new Map(tl?.lines.map(l => [l.id, l])), shot = new Map(tl?.shots.map(s => [s.id, s]));
  const out: Script = { path: `${id}/film.json`, hash: sha(raw), title: film?.title ?? '', subtitle: film?.subtitle ?? '', logline: film?.logline ?? '', error, people: [...names].map(([k, name]) => ({ id: k, name })), scenes: (film?.scenes ?? []).map((s, si) => ({ id: s.id ?? String(si + 1), title: s.title ?? '', shots: (s.shots ?? []).map((x, xi) => ({ id: x.id ?? '', beat: x.beat ?? '', start: shot.get(x.id ?? '')?.start ?? null, dur: shot.get(x.id ?? '')?.dur ?? null, lines: (x.lines ?? []).map((l, li) => { const lid = l.id ?? `${x.id}-${li + 1}`, w = when.get(lid); return { id: lid, who: l.who ?? '', name: names.get(l.who ?? '') ?? l.who ?? '', text: l.text ?? '', at: ['scenes', si, 'shots', xi, 'lines', li, 'text'], start: w?.start ?? null, end: w?.end ?? null }; }) })) })) };
  r.json(out);
});
/** Changes one text in the script. Everything else in the file stays letter by letter as it was. */
videos.patch('/:channel/:slug/script', async (q, r) => {
  const id = idOf(q.params), file = filmFile(id), v = await need(id), at = q.body.at as (string | number)[], value = text(q.body.text, 2000, 'The line').trim(), raw = await fs.readFile(file, 'utf8').catch(() => { throw new Problem('This video has no script.', 404); });
  const okay = Array.isArray(at) && ((at.length === 1 && ['title', 'subtitle', 'logline'].includes(String(at[0]))) || (at.length === 7 && at[0] === 'scenes' && at[2] === 'shots' && at[4] === 'lines' && at[6] === 'text' && [1, 3, 5].every(i => Number.isInteger(at[i])))); if (!okay) throw new Problem('This part of the script cannot be changed here.');
  if (!value) throw new Problem('A line cannot be empty.'); if (q.body.hash !== sha(raw)) throw new Problem('The script was changed somewhere else in the meantime. The page shows the new version now, please make your change again.', 409);
  const [a, b] = locate(raw, at), old = JSON.parse(raw.slice(a, b)) as string; if (old === value) { r.json({ hash: sha(raw), lost: [] }); return; } await keepVersion('videos', `${id}/film.json`, raw, 'before a line was changed');
  const next = raw.slice(0, a) + JSON.stringify(value) + raw.slice(b); JSON.parse(next.replace(/^\ufeff/, '')); await writeText(file, next); await scanVideo(id);
  // moves in the picture are tied to spoken words ("n2:बत्ती"): say which ones lost their word
  const lineId = at.length === 7 ? ((JSON.parse(next.replace(/^\ufeff/, '')) as FilmFile).scenes?.[at[1] as number]?.shots?.[at[3] as number]?.lines?.[at[5] as number]?.id ?? '') : '', lost = lineId ? [...new Set([...next.matchAll(new RegExp(`"${lineId.replace(/[^\w-]/g, '')}:([^"+\\-]+)`, 'g'))].map(m => m[1].trim()).filter(w => !value.includes(w)))] : [];
  await diary('text', `Script changed: "${value.slice(0, 60)}${value.length > 60 ? '…' : ''}"`, v._id); r.json({ hash: sha(next), lost });
});

// ------------------------------------------------------------------ versions: every video that was made, and the way back
const KIND = { added: 'new', words: 'new words', voice: 'another voice', script: 'other picture', drawing: 'drawn better' } as const;
videos.get('/:channel/:slug/versions', async (q, r) => {
  const id = idOf(q.params); await need(id); const dir = videoDir(id), all = readVersions(dir), files = new Map((await Files.find({ video: id, kind: 'video' }).lean()).map(f => [f.path, f]));
  r.json(await Promise.all(all.map(async (v, i): Promise<FilmVersion> => {
    const p = `${id}/versions/v${v.n}/video.mp4`, f = files.get(p), st = await fs.stat(path.join(VIDEOS, p)).catch(() => null), names = namesOf(await readJson<FilmFile>(path.join(dir, 'versions', `v${v.n}`, 'film.json')).catch(() => null)), before = all[i - 1] ?? null, c = changesOf(before, v), at = new Map(v.shots.map(s => [s.id, s.start]));
    return { n: v.n, at: v.at, what: v.what, tag: v.tag, silent: v.silent, seconds: v.seconds, size: v.size, passed: v.passed, why: v.why, words: changesInWords(before, v), like: v.like ?? null, path: p, mtime: st?.mtimeMs ?? 0, media: f?.media ?? null, shots: v.shots.map(({ id: s, start, dur }) => ({ id: s, start, dur })), lines: v.lines.map(l => ({ ...l, name: names.get(l.who) ?? l.who })),
      changed: v.like ? [] : Object.entries(KIND).flatMap(([k, kind]) => c[k as keyof typeof KIND].map(s => ({ id: s, start: at.get(s) ?? 0, kind }))).sort((a, b) => a.start - b.start) };
  })));
});
/** Film, script and video become those of an older version again. It gets the next number, so the newer ones stay too. */
videos.post('/:channel/:slug/back', async (q, r) => {
  const id = idOf(q.params), v = await need(id), dir = videoDir(id), n = number(q.body.version, 'The version') ?? 0, all = readVersions(dir); if (jobs.working()?.video === id) throw new Problem('The engine is working on this video. Wait or stop it first.', 409); claudeAway(id); noVoices(id);
  if (!all.some(x => x.n === n)) throw new Problem('This version is not there any more.', 404); if (all.at(-1)!.n === n) throw new Problem('This is the newest version already.', 409);
  for (const f of ['film.json', 'story/script.md']) await keepVersion('videos', `${id}/${f}`, await fs.readFile(path.join(dir, f), 'utf8').catch(() => ''), `before going back to version ${n}`);
  const b = goBack(dir, n); if (Object.keys(readBook(dir).people).length) putIntoFilm(dir, SKILLS); if (v.tale) await addClick(id, `went back to version ${n} of the film. film.json and story/script.md are those of version ${n} again`); await scanVideo(id); await diary('film', `Back to version ${n}. It is version ${b.version.n} now`, id); r.json({ version: b.version.n });
});

// ------------------------------------------------------------------ texts for YouTube
videos.put('/:channel/:slug/kit', async (q, r) => {
  const id = idOf(q.params), v = await need(id), b = q.body as Record<string, unknown>, titles = list(b.titles, 20, 200, 'A title').map(t => t.trim()).filter(Boolean), title = text(b.title, 200, 'The title').trim(), hashtags = [...new Set(list(b.hashtags, 60, 80, 'A hashtag').map(h => h.replace(/^#+/, '').replace(/\s+/g, '')).filter(Boolean))];
  const thumbnail = b.thumbnail ? text(b.thumbnail, 300) : null; if (thumbnail && !(await Files.exists({ _id: `videos:${id}/${thumbnail}`, kind: 'image' }))) throw new Problem('This thumbnail does not exist any more.');
  const checks = Object.fromEntries(UPLOAD_CHECKS.map(c => [c.id, !!(b.checks as Record<string, unknown> | undefined)?.[c.id]])), kit: Kit = { title, titles: title && !titles.includes(title) ? [title, ...titles] : titles, description: text(b.description, LIMITS.description * 2, 'The description'), hashtags, tags: [...new Set(list(b.tags, 100, 100, 'A tag').map(t => t.trim()).filter(Boolean))], thumbnail, pinned: text(b.pinned, 5000, 'The first comment'), checks, saved: new Date().toISOString() };
  const before = await readKit(id); await writeKit(id, kit); const now = await scanVideo(id); if (!before) await diary('upload', 'Upload texts started', id); else if (now && now.kitDone === now.kitAll && v.kitDone !== v.kitAll) await diary('upload', 'Everything for the upload is ready', id); r.json(now);
});
/** Takes one picture out of a video, in full size: as a thumbnail or as the cover here. */
videos.post('/:channel/:slug/frame', async (q, r) => {
  const id = idOf(q.params), v = await need(id), src = text(q.body.path, 400), at = number(q.body.at, 'The second') ?? 0; if (!v.renders.some(x => x.path === src)) throw new Problem('This video file does not exist any more.');
  const s = Math.floor(at), out = await freePath(path.join(videoDir(id), 'upload', 'thumbnails', `from-video-${Math.floor(s / 60)}m${String(s % 60).padStart(2, '0')}s.jpg`)); await frame(path.join(VIDEOS, src), at, out); const rel = `upload/thumbnails/${path.basename(out)}`; await scanVideo(id);
  const kit = await readKit(id); if (q.body.use || !v.kit.thumbnail) { await writeKit(id, { ...v.kit, ...kit, thumbnail: rel } as Kit); await scanVideo(id); } r.status(201).json({ thumbnail: rel });
});

// ------------------------------------------------------------------ your yes
videos.post('/:channel/:slug/yes', async (q, r) => {
  const id = idOf(q.params), v = await need(id), stage = one<YesStage>(q.body.stage, ['story', 'preview', 'final'], 'The step'), dir = videoDir(id);
  const tale = await isTale(id), own = stage === 'story' && tale; if (own && q.body.yes !== false && !(await fs.readFile(path.join(dir, 'story', 'script.md'), 'utf8').catch(() => '')).trim()) throw new Problem('There is no script to say yes to.', 409);
  if (stage === 'preview' && q.body.yes !== false && isMute(v.renders.find(x => x.what === 'preview'))) throw new Problem('This preview has no voice yet, so it cannot have your yes. First the voices, then a preview with voice.', 409);
  if (tale) await addClick(id, q.body.yes === false ? `took back the yes to the ${stage}` : `said YES to the ${stage}`);
  if (own) { await writeYes(id, q.body.yes !== false); if (q.body.yes === false) await fs.rm(path.join(dir, 'approvals', 'story.json'), { force: true }); await scanVideo(id); await diary('yes', q.body.yes === false ? 'You took back the yes to the story' : 'You said yes to the story', id); r.json({ job: null }); return; }
  if (q.body.yes === false) {
    for (const f of await fs.readdir(path.join(dir, 'approvals')).catch(() => [] as string[])) if (stage === 'story' ? f === 'story.json' : f.startsWith(`${stage}-`)) await fs.rm(path.join(dir, 'approvals', f), { force: true });
    await patchMeta(id, m => { const yes = { ...m.yes }; delete yes[stage]; return { ...m, yes: Object.keys(yes).length ? yes : undefined }; }); await scanVideo(id); await diary('yes', `You took back the yes to the ${stage}`, id); r.json({ job: null }); return;
  }
  if (v.has.script) { r.json({ job: await jobs.add('approve', { video: id }, { stage }) }); return; }
  const file = stage === 'story' ? storiesOf((await walk(dir)).filter(f => !/^(cache|build)\//.test(f.rel)))[0] : null, made = v.renders.find(x => x.what === stage)?.mtime; if (stage === 'story' ? !file : !made) throw new Problem(`There is no ${stage} to say yes to.`, 409);
  const hash = file ? storyHash(await fs.readFile(path.join(dir, file), 'utf8')) : String(made); await patchMeta(id, m => ({ ...m, yes: { ...m.yes, [stage]: { at: new Date().toISOString(), hash } } })); await scanVideo(id); await diary('yes', `You said yes to the ${stage}`, id); r.json({ job: null });
});

// ------------------------------------------------------------------ notes
videos.post('/:channel/:slug/notes', async (q, r) => {
  const id = idOf(q.params), v = await need(id), t = text(q.body.text, 3000, 'The note').trim(); if (!t) throw new Problem('Write something first.'); const at = number(q.body.at, 'The second'), shot = text(q.body.shot, 40);
  await changeNotes(id, n => [...n, { time: new Date().toISOString(), film: v.slug, ...(shot ? { shot } : {}), ...(at !== null ? { at: Math.round(at * 10) / 10 } : {}), text: t }]); await scanVideo(id); r.status(201).json({ ok: true });
});
videos.patch('/:channel/:slug/notes/:time', async (q, r) => {
  const id = idOf(q.params); await need(id); const t = 'text' in q.body ? text(q.body.text, 3000, 'The note').trim() : null; if (t === '') throw new Problem('A note cannot be empty.');
  await changeNotes(id, n => n.map(x => (x.time === q.params.time ? { ...x, ...(t ? { text: t } : {}), ...('done' in q.body ? { done: !!q.body.done } : {}) } : x))); await scanVideo(id); r.json({ ok: true });
});
videos.delete('/:channel/:slug/notes/:time', async (q, r) => {
  const id = idOf(q.params), n = await Notes.findById(`${id}#${q.params.time}`).lean(); if (!n) throw new Problem('This note is gone already.', 404); let line: unknown = null;
  await changeNotes(id, all => all.filter(x => { if (x.time === q.params.time) { line = x; return false; } return true; })); const item = await keepData('note', id, n.text.slice(0, 80), line); await scanVideo(id); r.json(item);
});
videos.get('/:channel/:slug/files', async (q, r) => { const id = idOf(q.params); await need(id); r.json({ files: await Files.find({ video: id }).sort({ mtime: -1 }).lean() }); });
videos.get('/:channel/:slug/activity', async (q, r) => r.json(await Activities.find({ video: idOf(q.params) }).sort({ at: -1 }).limit(100).lean()));
