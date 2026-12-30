// Channels and ideas.
import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { SKILLS, VIDEOS } from '../config.ts';
import { Channels, Ideas, Notes, Videos, diary } from '../db.ts';
import { keepData, throwAway } from '../bin.ts';
import { scanAll, scanChannel, scanIdeas } from '../scan.ts';
import { changeIdeas, channelDir, patchChannel, type ChannelMeta } from '../store.ts';
import { Problem, exists, isFolderName, newId, number, one, readJson, slugify, text } from '../util.ts';
import { COLORS, IDEA_STATES, LANGUAGES, type BoxInfo, type Channel, type Idea, type Language } from '../../shared/types.ts';

export const channels = Router();
export async function allChannels(): Promise<Channel[]> {
  const [rows, videos, ideas, notes] = await Promise.all([Channels.find().sort({ resting: 1, order: 1, name: 1 }).lean(), Videos.find().select('channel stage size work').lean(), Ideas.find({ state: { $ne: 'used' } }).select('channel').lean(), Notes.find({ done: false }).select('channel').lean()]);
  return rows.map(c => { const v = videos.filter(x => x.channel === c._id); return { ...c, size: v.reduce((n, x) => n + x.size + x.work, 0), counts: { videos: v.length, ideas: ideas.filter(i => i.channel === c._id).length, ready: v.filter(x => x.stage === 'ready').length, uploaded: v.filter(x => x.stage === 'uploaded').length, notes: notes.filter(n => n.channel === c._id).length } }; });
}
const need = async (id: string) => { const c = (await allChannels()).find(x => x._id === id); if (!c) throw new Problem('This channel does not exist.', 404); return c; };
function read(b: Record<string, unknown>): ChannelMeta {
  const p: ChannelMeta = {}; if ('name' in b) { p.name = text(b.name, 80, 'The name').trim(); if (!p.name) throw new Problem('Give the channel a name.'); } if ('about' in b) p.about = text(b.about, 1000, 'The text');
  if ('color' in b) p.color = one(b.color, COLORS, 'The colour'); if ('language' in b) p.language = one(b.language, Object.keys(LANGUAGES) as Language[], 'The language'); if ('format' in b) p.format = one(b.format, ['wide', 'short'] as const, 'The shape');
  if ('handle' in b) { const h = text(b.handle, 60, 'The handle').trim().replace(/^@?/, '@'); p.handle = h === '@' ? '' : h; } if ('url' in b) { const u = text(b.url, 300, 'The link').trim(); if (u && !/^https:\/\/(www\.|m\.)?youtube\.com\//.test(u)) throw new Problem('The link must start with https://www.youtube.com/'); p.url = u; }
  if ('perWeek' in b) p.perWeek = number(b.perWeek, 'Videos in a week', 50) ?? 1; if ('resting' in b) p.resting = !!b.resting; if ('order' in b) p.order = number(b.order, 'The place in the list', 1000) ?? 100; return p;
}
channels.get('/', async (_q, r) => { r.json(await allChannels()); });
channels.post('/', async (q, r) => {
  const p = read({ ...q.body, name: q.body.name ?? '' }), id = q.body.id ? text(q.body.id, 64) : slugify(p.name!); if (!isFolderName(id)) throw new Problem('The folder name may only have small English letters, numbers and "-".'); if (await exists(path.join(VIDEOS, id)) || await Channels.exists({ _id: id })) throw new Problem(`There is already a channel in the folder "${id}".`, 409);
  await fs.mkdir(channelDir(id), { recursive: true }); await patchChannel(id, p); await scanChannel(id); await diary('new', `New channel: ${p.name}`); r.status(201).json(await need(id));
});
channels.patch('/:id', async (q, r) => { const id = q.params.id; await need(id); await fs.mkdir(channelDir(id), { recursive: true }); await patchChannel(id, read(q.body)); await scanChannel(id); r.json(await need(id)); });
channels.delete('/:id', async (q, r) => { const c = await need(q.params.id); if (!(await exists(channelDir(c._id)))) throw new Problem('This channel has no folder yet. It is shown because the engine has a skill for it.', 409); const item = await throwAway('channel', c._id, c.name); await scanAll(); await diary('bin', `Channel moved to the bin: ${c.name}`); r.json(item); });

/** The places that the engine can draw now. In the painted look a place is a drawing in code (box/paint/<name>.ts): its id and its name stand at the beginning of it. In the other looks it is a file with settings (box/places/<name>.json). */
async function placesOf(box: string, drawing?: string): Promise<BoxInfo['places']> {
  const folder = path.join(box, drawing === 'paint' ? 'paint' : 'places'), files = (await fs.readdir(folder).catch(() => [] as string[])).sort(), out: BoxInfo['places'] = [];
  for (const n of files) {
    if (drawing === 'paint') { const found = n.endsWith('.ts') ? /(\w+): PaintPlace = \{\s*name: '([^']+)'/.exec(await fs.readFile(path.join(folder, n), 'utf8')) : null; if (found) out.push({ id: found[1], name: found[2] }); continue; }
    if (!n.endsWith('.json')) continue; const p = await readJson<{ id?: string; name?: string; note?: string }>(path.join(folder, n)).catch(() => null), id = n.slice(0, -5); out.push({ id: p?.id ?? id, name: p?.name ?? p?.note ?? id });
  }
  return out;
}
/** What the engine knows about the channel: people, places, voices. Only read. */
channels.get('/:id/box', async (q, r) => {
  const id = q.params.id; await need(id); const dir = path.join(SKILLS, id, 'box'), f = await readJson<{ about?: string; drawing?: string; narrator?: string; voices?: Record<string, { voice?: string; speed?: number; pitch?: number }>; skin?: Record<string, string>; style?: { captions?: { color?: string; highlight?: string } } }>(path.join(dir, 'channel.json')); if (!f) { r.json(null); return; }
  type Who = { name?: string; note?: string; voice?: string; look?: { skin?: string; colors?: string[] } }; const people: BoxInfo['people'] = [], places = await placesOf(dir, f.drawing);
  for (const n of await fs.readdir(path.join(dir, 'people')).catch(() => [] as string[])) if (n.endsWith('.json')) for (const [k, w] of Object.entries((await readJson<Record<string, Who>>(path.join(dir, 'people', n)).catch(() => null)) ?? {})) if (w && typeof w === 'object') people.push({ id: k, name: w.name ?? k, note: w.note ?? '', voice: w.voice ?? '', colors: [w.look?.skin, ...(w.look?.colors ?? [])].filter((c): c is string => !!c && /^#[0-9a-f]{3,8}$/i.test(c)).slice(0, 4) });
  const out: BoxInfo = { about: f.about ?? '', drawing: f.drawing ?? '', narrator: f.narrator ?? '', captions: f.style?.captions ?? {}, skin: f.skin ?? {}, people, places, voices: Object.entries(f.voices ?? {}).map(([k, v]) => ({ id: k, voice: v.voice ?? '', speed: v.speed ?? 1, pitch: v.pitch ?? 0 })), samples: (await fs.readdir(path.join(dir, 'samples')).catch(() => [] as string[])).filter(n => /\.(png|jpe?g|webp)$/i.test(n)).map(n => `${id}/box/samples/${n}`) };
  r.json(out);
});

// ------------------------------------------------------------------ ideas
export const ideas = Router();
const place = async (c: unknown) => { const id = text(c, 64); if (id && !(await Channels.exists({ _id: id }))) throw new Problem('This channel does not exist.'); if (id) await fs.mkdir(channelDir(id), { recursive: true }); return id; };
const fields = (b: Record<string, unknown>): Partial<Idea> => ({
  ...('title' in b ? { title: text(b.title, 200, 'The idea').trim() } : {}), ...('hook' in b ? { hook: text(b.hook, 500, 'The first sentence') } : {}), ...('note' in b ? { note: text(b.note, 10_000, 'The note') } : {}),
  ...('stars' in b ? { stars: Math.round(number(b.stars, 'Stars', 5) ?? 0) } : {}), ...('state' in b ? { state: one(b.state, IDEA_STATES, 'The state') } : {}), ...('checked' in b ? { checked: !!b.checked } : {}),
});
ideas.get('/', async (_q, r) => { r.json(await Ideas.find().sort({ made: -1 }).lean()); });
ideas.post('/', async (q, r) => {
  const p = fields({ ...q.body, title: q.body.title ?? '' }), channel = await place(q.body.channel), now = new Date().toISOString(); if (!p.title) throw new Problem('Write the idea first.');
  const i: Idea = { _id: newId(), channel, hook: '', note: '', stars: 0, state: 'new', checked: false, video: null, made: now, changed: now, ...p, title: p.title }; await changeIdeas(channel, all => [i, ...all]); await scanIdeas(channel); r.status(201).json(i);
});
ideas.patch('/:id', async (q, r) => {
  const i = await Ideas.findById(q.params.id).lean(); if (!i) throw new Problem('This idea does not exist any more.', 404); const p = fields(q.body), to = 'channel' in q.body ? await place(q.body.channel) : i.channel, next: Idea = { ...i, ...p, channel: to, changed: new Date().toISOString() }; if (!next.title) throw new Problem('The idea needs a few words.');
  if (to !== i.channel) { await changeIdeas(i.channel, all => all.filter(x => x._id !== i._id)); await changeIdeas(to, all => [next, ...all]); await scanIdeas(i.channel); } else await changeIdeas(to, all => all.map(x => (x._id === i._id ? next : x))); await scanIdeas(to); r.json(next);
});
ideas.delete('/:id', async (q, r) => { const i = await Ideas.findById(q.params.id).lean(); if (!i) throw new Problem('This idea is gone already.', 404); const item = await keepData('idea', i.channel, i.title, i); await changeIdeas(i.channel, all => all.filter(x => x._id !== i._id)); await scanIdeas(i.channel); r.json(item); });
