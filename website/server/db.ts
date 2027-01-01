// MongoDB. The folders hold the truth (videos, texts, ideas, notes); the database is the fast index over them
// and also keeps what has no folder: old versions of texts, the engine queue, the diary and the settings.
import mongoose, { Schema, model } from 'mongoose';
import { DB, withoutLogin } from './config.ts';
import { newId } from './util.ts';
import { changed } from './live.ts';
import type { Activity as ActivityT, Channel as ChannelT, FileInfo, Idea as IdeaT, Job as JobT, Note as NoteT, Settings as SettingsT, Task as TaskT, Video as VideoT } from '../shared/types.ts';

mongoose.set('strictQuery', true);      // values from the page are always turned into plain text or numbers first (util.ts), so they cannot carry query commands
const S = Schema.Types, own = { versionKey: false as const, minimize: false, autoIndex: false }, any = S.Mixed;

const channel = new Schema({ _id: String, name: String, about: String, color: String, language: String, format: String, handle: String, url: String, perWeek: Number, resting: Boolean, order: Number, box: Boolean, logo: String }, own);
const video = new Schema({
  _id: String, channel: { type: String, index: true }, slug: String, title: String, subtitle: String, logline: String, language: String, format: String,
  stage: { type: String, index: true }, byHand: Boolean, aside: Boolean, planned: { type: String, index: true }, published: String, youtube: String, memo: String, cover: any, main: any, renders: [any], duration: Number, has: any, oldFilm: Boolean, version: any,
  voices: any, scenes: Number, shots: Number, lines: Number, words: Number, scriptError: String, yes: any, kit: any, kitDone: Number, kitAll: Number, numbers: [any], runs: [any],
  notes: Number, notesOpen: Number, files: Number, size: Number, work: Number, changed: Number, made: Number, tale: any, parent: String, all: String,
}, own);
const idea = new Schema({ _id: String, channel: { type: String, index: true }, title: String, hook: String, note: String, stars: Number, state: String, checked: Boolean, video: String, made: String, changed: String, by: String }, own);
const note = new Schema({ _id: String, video: { type: String, index: true }, channel: String, title: String, time: String, at: Number, shot: String, text: String, done: Boolean }, own);
const file = new Schema({ _id: String, place: String, path: String, dir: String, name: String, ext: String, kind: String, role: String, channel: String, video: { type: String, index: true }, size: Number, mtime: Number, work: Boolean, media: any }, own);
file.index({ place: 1, dir: 1 }); file.index({ kind: 1, mtime: -1 });
const version = new Schema({ _id: String, place: String, path: String, at: String, size: Number, words: Number, why: String, hash: String, text: String }, own); version.index({ place: 1, path: 1, at: -1 });
const job = new Schema({ _id: String, action: String, video: String, channel: String, title: String, options: any, state: { type: String, index: true }, percent: Number, step: String, left: String, log: [String], made: String, started: String, ended: String, usual: Number, seen: Boolean }, own);
const task = new Schema({ _id: String, kind: String, video: { type: String, index: true }, channel: String, title: String, ask: String, state: { type: String, index: true }, step: String, log: [String], answer: String, made: String, started: String, ended: String, until: String, words: Number, weekFrom: Number, weekTo: Number, seen: Boolean, session: String, second: Boolean, model: String, marks: any, plan: any }, own);
const activity = new Schema({ _id: String, at: { type: String, index: true }, what: String, text: String, video: { type: String, index: true }, channel: String }, own);
const setting = new Schema({ _id: String, name: String, tagline: String, you: String, toured: Boolean, value: any }, own);

export type VideoRow = VideoT & { all: string };
export interface VersionRow { _id: string; place: string; path: string; at: string; size: number; words: number; why: string; hash: string; text: string }
type ChannelRow = Omit<ChannelT, 'counts' | 'size'>;
export const Channels = model<ChannelRow>('Channel', channel as unknown as Schema<ChannelRow>, 'channels');
export const Videos = model<VideoRow>('Video', video as unknown as Schema<VideoRow>, 'videos');
export const Ideas = model<IdeaT>('Idea', idea as unknown as Schema<IdeaT>, 'ideas');
export const Notes = model<NoteT>('Note', note as unknown as Schema<NoteT>, 'notes');
export const Files = model<FileInfo>('File', file as unknown as Schema<FileInfo>, 'files');
export const Versions = model<VersionRow>('Version', version as unknown as Schema<VersionRow>, 'versions');
export const Jobs = model<JobT>('Job', job as unknown as Schema<JobT>, 'jobs');
export const Tasks = model<TaskT>('Task', task as unknown as Schema<TaskT>, 'tasks');
export const Activities = model<ActivityT>('Activity', activity as unknown as Schema<ActivityT>, 'activity');
export const SettingRows = model<SettingsT & { _id: string; value?: unknown }>('Setting', setting as unknown as Schema<SettingsT & { _id: string; value?: unknown }>, 'settings');
const all = [Channels, Videos, Ideas, Notes, Files, Versions, Jobs, Tasks, Activities, SettingRows];

let lastError = '';
export const dbReady = () => mongoose.connection.readyState === 1;
export const dbText = () => (dbReady() ? 'connected' : lastError || 'not connected');
/** Tries to connect; the page shows a clear message while it does not work. */
export async function openDb(): Promise<boolean> {
  if (dbReady()) return true;
  try { await mongoose.connect(DB, { serverSelectionTimeoutMS: DB.startsWith('mongodb+srv:') ? 10_000 : 2500, maxPoolSize: 6 }); for (const m of all) await (m as typeof Channels).createIndexes(); lastError = ''; return true; }
  catch (e) { lastError = withoutLogin((e as Error).message.split('\n')[0]); await mongoose.disconnect().catch(() => {}); return false; }
}
export const closeDb = () => mongoose.disconnect();
export const collections = () => all.map(m => m.collection.name);
export const everything = async () => Object.fromEntries(await Promise.all(all.map(async m => [m.collection.name, await (m as typeof Channels).find().lean()])));

const plain: SettingsT = { name: 'Sutradhar', tagline: 'All your channels in one hand', you: '', toured: false };
export async function settings(): Promise<SettingsT> { const s = dbReady() ? await SettingRows.findById('site').lean() : null; return { name: s?.name || plain.name, tagline: s?.tagline ?? plain.tagline, you: s?.you ?? plain.you, toured: !!s?.toured }; }

/** Small things that the website remembers for itself: the chosen model, the last known limit, the phone password. */
export const recall = async <T>(id: string): Promise<T | null> => ((await SettingRows.findById(id).lean())?.value as T | undefined) ?? null;
export const remember = async (id: string, value: unknown) => { await SettingRows.updateOne({ _id: id }, { $set: { value } }, { upsert: true }); };

/** One line in the diary. */
export async function diary(what: string, text: string, video = '') {
  await Activities.create({ _id: newId(), at: new Date().toISOString(), what, text, video, channel: video.split('/')[0] ?? '' }); changed('Activity');
}
