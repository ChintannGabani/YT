// Opens the box of a channel: .claude/skills/<channel>/box. The engine is common; the box makes every channel look and sound different.
//   box/channel.json   name, drawing style, voices, words, colours, settings that are different from settings/style.json
//   box/pieces/*.ts    things (chairs, trees, cars), walls and clue pictures, drawn by code
//   box/places/*.json  places   |   box/people/*.json  people of the channel   |   box/samples, references: pictures to look at
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { in3D, type Drawing, type VoiceProfile } from './types.ts';
import type { Settings } from './film.ts';
import type { Piece } from '../library/map/kit.ts';
import type { WallPaint } from '../library/map/walls.ts';
import type { PlaceDef } from '../library/map/world.ts';
import type { Person } from '../library/map/scene.ts';
import type { Clue } from '../library/map/hud.ts';
import { ROOT, StudioError, didYouMean, hashSources, readJson, sha } from './util.ts';
import type { Fix } from './takes.ts';

export const SKILLS = path.join(ROOT, '..', '.claude', 'skills');
export interface ChannelFile {
  name: string; about?: string; drawing?: Drawing; language?: 'hi' | 'en'; format?: 'wide' | 'short'; story?: string;      // story = the usual kind of its stories (library/stories/story-craft.json)
  style?: Partial<Omit<Settings, 'captions'>> & { captions?: Partial<Settings['captions']> };   // what is different from settings/style.json
  voices?: Record<string, VoiceProfile>; narrator?: string;             // voices of this channel; narrator = the voice that tells the story
  pronunciation?: Record<string, Fix>; skin?: Record<string, string>; words?: Record<string, string>; music?: { mood?: string; tempo?: number; instruments?: string[]; volume?: number };
  air?: Record<string, number>;
  host?: string;                        // clay and toon drawing: the person who shows the acts and moods on the sample sheets
}
export interface Box { pieces: Record<string, Piece>; walls: Record<string, WallPaint>; clues: Record<string, Clue>; places: Record<string, PlaceDef>; people: Record<string, Person>; version: string; drawing?: Drawing }
export interface Channel extends ChannelFile { id: string; dir: string; hash: string; readonly box: Box }

/** These drawings take their people, places and things from the box of a channel. The others use the common library. */
export const usesBox = (d: Drawing) => d === 'map' || in3D(d);
export const listChannels = (): string[] => (fs.existsSync(SKILLS) ? fs.readdirSync(SKILLS).filter(n => fs.existsSync(path.join(SKILLS, n, 'box', 'channel.json'))).sort() : []);
const files = (dir: string, end: string) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(end)).sort() : []);
const open = new Map<string, Channel>(), need = createRequire(import.meta.url);

export function loadChannel(id: string): Channel {
  const known = open.get(id); if (known) return known; const dir = path.join(SKILLS, id, 'box'), file = path.join(dir, 'channel.json');
  if (!fs.existsSync(file)) throw new StudioError(`Channel "${id}" has no box (${path.join('.claude', 'skills', id, 'box', 'channel.json')}).${didYouMean(id, listChannels())} Channels: ${listChannels().join(', ') || 'none yet'}`);
  const def = readJson<ChannelFile>(file); let box: Box | null = null; const code = hashSources([path.join(dir, 'pieces')], ['.ts']);
  const c: Channel = { ...def, id, dir, hash: sha(code + JSON.stringify([def.skin, def.words, def.air])), get box() { return (box ??= readBox(dir, code, def.drawing)); } }; open.set(id, c); return c;
}
function readBox(dir: string, version: string, drawing?: Drawing): Box {
  const out: Box = { pieces: {}, walls: {}, clues: {}, places: {}, people: {}, version, drawing };
  for (const f of files(path.join(dir, 'pieces'), '.ts')) { const m = need(path.join(dir, 'pieces', f)) as { pieces?: Box['pieces']; walls?: Box['walls']; clues?: Box['clues'] }; Object.assign(out.pieces, m.pieces); Object.assign(out.walls, m.walls); Object.assign(out.clues, m.clues); }
  for (const f of files(path.join(dir, 'places'), '.json')) { const p = readJson<PlaceDef>(path.join(dir, 'places', f)); out.places[p.id ?? f.slice(0, -5)] = p; }
  for (const f of files(path.join(dir, 'people'), '.json')) { const q = readJson<Record<string, Person> | Person>(path.join(dir, 'people', f)); if ('look' in q && 'name' in q) out.people[f.slice(0, -5)] = q as Person; else Object.assign(out.people, q); }
  return out;
}
