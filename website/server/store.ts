// The small files that the website itself writes next to the videos. They travel with the folders (also to the other computer);
// the database is always filled from them.
//   videos/<channel>/channel.json          name, colour, links of a channel
//   videos/<channel>/ideas.json            ideas of a channel          (videos/ideas.json: ideas without a channel)
//   videos/<channel>/<video>/video.json    step, dates, YouTube link, numbers, your yes
//   videos/<channel>/<video>/upload/       kit.json, youtube.txt, thumbnails
//   videos/<channel>/<video>/notes.jsonl   notes at a second (the same file that the engine uses)
import fs from 'node:fs/promises';
import path from 'node:path';
import { VIDEOS } from './config.ts';
import { Problem, isFolderName, readJson, writeJson, writeText } from './util.ts';
import type { Color, Format, Idea, Kit, Language, Numbers, Stage, YesStage } from '../shared/types.ts';

export interface ChannelMeta { name?: string; about?: string; color?: Color; language?: Language; format?: Format; handle?: string; url?: string; perWeek?: number; resting?: boolean; order?: number; logo?: string | null }
export interface VideoMeta { title?: string; stage?: Exclude<Stage, 'idea'>; aside?: boolean; planned?: string | null; published?: string | null; youtube?: string; memo?: string; cover?: { path: string; t: number | null } | null; yes?: Partial<Record<YesStage, { at: string; hash: string }>>; numbers?: Numbers[]; made?: string; parent?: string; /** Only when you asked for Shorts of this video. The engine reads it too (engine/src/takes.ts). */ shorts?: boolean }
export interface NoteLine { time: string; film: string; text: string; shot?: string; at?: number; done?: boolean }

export const videoDir = (id: string) => { const [c, s, more] = id.split('/'); if (!c || !s || more !== undefined || !isFolderName(c) || !isFolderName(s)) throw new Problem('This video does not exist.', 404); return path.join(VIDEOS, c, s); };
export const channelDir = (id: string) => { if (!isFolderName(id)) throw new Problem('This channel does not exist.', 404); return path.join(VIDEOS, id); };
const metaFile = (id: string) => path.join(videoDir(id), 'video.json'), kitFile = (id: string) => path.join(videoDir(id), 'upload', 'kit.json'), notesFile = (id: string) => path.join(videoDir(id), 'notes.jsonl');
const ideasFile = (channel: string) => (channel ? path.join(channelDir(channel), 'ideas.json') : path.join(VIDEOS, 'ideas.json'));

// one change after the other for the same file
const chain = new Map<string, Promise<unknown>>();
export function alone<T>(key: string, work: () => Promise<T>): Promise<T> {
  const next = (chain.get(key) ?? Promise.resolve()).catch(() => {}).then(work); chain.set(key, next);
  void next.catch(() => {}).then(() => { if (chain.get(key) === next) chain.delete(key); }); return next;
}
const clean = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '')) as T;

export const readMeta = async (id: string): Promise<VideoMeta> => (await readJson<VideoMeta>(metaFile(id)).catch(() => null)) ?? {};
export const patchMeta = (id: string, change: (m: VideoMeta) => VideoMeta) => alone(metaFile(id), async () => { const m = clean(change((await readJson<VideoMeta>(metaFile(id))) ?? {})); await writeJson(metaFile(id), m); return m; });

export const readChannelMeta = async (id: string): Promise<ChannelMeta> => (await readJson<ChannelMeta>(path.join(channelDir(id), 'channel.json')).catch(() => null)) ?? {};
export const patchChannel = (id: string, p: ChannelMeta) => alone(`channel:${id}`, async () => { const f = path.join(channelDir(id), 'channel.json'), m = clean({ ...((await readJson<ChannelMeta>(f)) ?? {}), ...p }); await writeJson(f, m); return m; });

export const readKit = (id: string) => readJson<Partial<Kit>>(kitFile(id)).catch(() => null);
/** Saves the texts for YouTube two times: for the website, and as a text file that anybody can open. */
export const writeKit = (id: string, kit: Kit) => alone(kitFile(id), async () => { await writeJson(kitFile(id), kit); await writeText(path.join(videoDir(id), 'upload', 'youtube.txt'), kitText(kit)); });
export const kitText = (k: Kit) => '\ufeff' + [`TITLE\n${k.title}`, `DESCRIPTION\n${fullDescription(k)}`, `TAGS\n${k.tags.join(', ')}`, ...(k.pinned ? [`FIRST COMMENT\n${k.pinned}`] : [])].join('\n\n') + '\n';
/** The hashtags stand at the end of the description, as YouTube expects them. */
export const fullDescription = (k: Pick<Kit, 'description' | 'hashtags'>) => [k.description.trim(), k.hashtags.map(h => `#${h}`).join(' ')].filter(Boolean).join('\n\n');

export async function readNotes(id: string): Promise<NoteLine[]> {
  const s = await fs.readFile(notesFile(id), 'utf8').catch(() => ''); return s.split('\n').filter(l => l.trim()).flatMap(l => { try { return [JSON.parse(l) as NoteLine]; } catch { return []; } });
}
export const changeNotes = (id: string, change: (n: NoteLine[]) => NoteLine[]) => alone(notesFile(id), async () => {
  const n = change(await readNotes(id)); if (n.length) await writeText(notesFile(id), n.map(x => JSON.stringify(x)).join('\n') + '\n'); else await fs.rm(notesFile(id), { force: true });
});

export const readIdeas = async (channel: string): Promise<Idea[]> => (await readJson<Idea[]>(ideasFile(channel)).catch(() => null)) ?? [];
export const changeIdeas = (channel: string, change: (n: Idea[]) => Idea[]) => alone(ideasFile(channel), async () => { const n = change((await readJson<Idea[]>(ideasFile(channel))) ?? []); await writeJson(ideasFile(channel), n); });
