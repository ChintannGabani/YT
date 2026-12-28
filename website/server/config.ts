// Where everything is. Only this file knows the folders; all other files ask here.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseEnv } from 'node:util';

/** website/.env: own settings of this computer, for example another database. Git ignores it. It is not put into process.env, so the engine and Claude never get the password. */
const own = (() => { try { return parseEnv(fs.readFileSync(path.resolve(import.meta.dirname, '..', '.env'), 'utf8')); } catch { return {}; } })();
const env = (k: string) => process.env[k]?.trim() || own[k]?.trim() || undefined;

export const SITE = path.resolve(import.meta.dirname, '..');
/** The main folder (YouT). The tests give another one, so they never touch real videos. */
export const HOME = path.resolve(env('SUTRADHAR_HOME') ?? path.join(SITE, '..'));
export const VIDEOS = path.join(HOME, 'videos');
export const BIN = path.join(VIDEOS, '_bin');
export const SKILLS = path.join(HOME, '.claude', 'skills');
export const ENGINE = path.resolve(env('SUTRADHAR_ENGINE') ?? path.join(HOME, 'engine'));
export const RULES = path.join(ENGINE, 'lessons.md');
/** Small pictures and sound curves. Can be deleted at any time, they are made again. */
export const CACHE = path.resolve(env('SUTRADHAR_CACHE') ?? path.join(SITE, '.cache'));
export const CLIENT = path.join(SITE, 'dist');
/** The folder in which Claude works. The same one that is open in VS Code, so a session of the website can be opened there too. */
export const DESK = path.resolve(env('SUTRADHAR_DESK') ?? path.join(HOME, '..'));
/** The claude program. The tests give a stand-in. */
export const CLAUDE = env('SUTRADHAR_CLAUDE');
export const CLAUDE_HOME = path.resolve(env('SUTRADHAR_CLAUDE_HOME') ?? path.join(os.homedir(), '.claude'));
export const PHONE_PORT = Number(env('SUTRADHAR_PHONE_PORT') ?? 4410);
export const PORT = Number(env('SUTRADHAR_PORT') ?? 4400);
export const DB = env('SUTRADHAR_DB') ?? 'mongodb://127.0.0.1:27017/sutradhar';
/** The same address without name and password. Only this one may be shown on a page or in a message. */
export const withoutLogin = (s: string) => s.replace(/(mongodb(?:\+srv)?:\/\/)[^/]*@/g, '$1');
export const DB_SHOWN = withoutLogin(DB);

/** The places that the Files page shows. "allow" says which files of a place may be seen at all. */
export interface Place { id: string; name: string; about: string; dir: string; write: boolean; allow: (rel: string) => boolean }
export const PLACES: Place[] = [
  { id: 'videos', name: 'Videos', about: 'Every channel and every video', dir: VIDEOS, write: true, allow: rel => !/^_bin(\/|$)/.test(rel) },
  { id: 'look', name: 'Channel look', about: 'People, things and places that the engine can draw', dir: SKILLS, write: false, allow: rel => /^[^/]+\/box\/samples\/[^/]+\.(png|jpe?g|webp)$/i.test(rel) },
  { id: 'papers', name: 'Papers', about: 'PDFs, guides and rules', dir: HOME, write: false, allow: rel => /^[^/]+\.(pdf|md)$/i.test(rel) || /^engine\/(docs\/[^/]+|lessons)\.md$/i.test(rel) },
  { id: 'voices', name: 'Voice tests', about: 'Voices that were tried out', dir: path.join(HOME, 'test-samples'), write: false, allow: rel => !/(^|\/)[._]/.test(rel) },
];
export const placeOf = (id: string) => PLACES.find(p => p.id === id);
