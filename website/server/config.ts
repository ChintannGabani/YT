// Where everything is. Only this file knows the folders; all other files ask here.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseEnv } from 'node:util';

/** website/.env: own settings of this computer, for example another database. Git ignores it. It is not put into process.env, so the engine and Claude never get the password. */
const ENV_FILE = process.env.SUTRADHAR_ENV?.trim() || path.resolve(import.meta.dirname, '..', '.env'), own = (() => { try { return parseEnv(fs.readFileSync(ENV_FILE, 'utf8')); } catch { return {}; } })();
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

/** A stand-in for the voice helper (engine/voice/speak.py), for the tests. */
export const SPEAKER = env('SUTRADHAR_SPEAKER');
export const ELEVEN = (env('SUTRADHAR_ELEVENLABS') ?? 'https://api.elevenlabs.io').replace(/\/+$/, '');
/** Another connection for Claude Code than the one in engine/settings/voice-tools.json, for the tests. */
export const ELEVEN_MCP = env('SUTRADHAR_ELEVEN_MCP');
/** The key of ElevenLabs stays in this one place. No page, no log, no started program (engine, Claude) ever gets it. */
let key = env('ELEVENLABS_API_KEY') ?? ''; delete process.env.ELEVENLABS_API_KEY;
export const elevenKey = () => key;
/** Saves the key in website/.env and leaves every other line there as it is. An empty key takes the line away. */
export function saveElevenKey(k: string) {
  const old = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, 'utf8') : '', rows = old.split('\n').filter(l => !/^\s*(export\s+)?ELEVENLABS_API_KEY\s*=/.test(l)); while (rows.length && !rows.at(-1)!.trim()) rows.pop(); if (k) rows.push(`ELEVENLABS_API_KEY=${k}`);
  const tmp = `${ENV_FILE}.new`; fs.writeFileSync(tmp, rows.length ? rows.join('\n') + '\n' : '', { mode: 0o600 }); fs.renameSync(tmp, ENV_FILE); key = k;
}

/** The places that the Files page shows. "allow" says which files of a place may be seen at all. */
export interface Place { id: string; name: string; about: string; dir: string; write: boolean; allow: (rel: string) => boolean }
export const PLACES: Place[] = [
  { id: 'videos', name: 'Videos', about: 'Every channel and every video', dir: VIDEOS, write: true, allow: rel => !/^_bin(\/|$)/.test(rel) },
  { id: 'look', name: 'Channel look', about: 'People, things and places that the engine can draw', dir: SKILLS, write: false, allow: rel => /^[^/]+\/box\/samples\/[^/]+\.(png|jpe?g|webp)$/i.test(rel) },
  { id: 'papers', name: 'Papers', about: 'PDFs, guides and rules', dir: HOME, write: false, allow: rel => /^[^/]+\.(pdf|md)$/i.test(rel) || /^engine\/(docs\/[^/]+|lessons)\.md$/i.test(rel) },
  { id: 'voices', name: 'Voice tests', about: 'Voices that were tried out', dir: path.join(HOME, 'test-samples'), write: false, allow: rel => !/(^|\/)[._]/.test(rel) },
];
export const placeOf = (id: string) => PLACES.find(p => p.id === id);
