// Opens the box of a channel: .claude/skills/<channel>/box. The engine is common; the box makes every channel look and sound different.
//   box/channel.json   name, drawing style, voices, words, colours, settings that are different from settings/style.json
//   box/pieces/*.ts    things (chairs, trees, cars), walls and clue pictures, drawn by code
//   box/places/*.json  places   |   box/people/*.json  people of the channel   |   box/samples, references: pictures to look at
//   box/paint/*.ts     places of the painted look: every place is one file that paints itself. A box of the map drawing can have them too, for near scenes (src/near.ts)
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { ownWorld, type Drawing, type VoiceProfile } from './types.ts';
import type { Settings } from './film.ts';
import type { Piece } from '../library/map/kit.ts';
import { nearLook } from '../library/map/near-look.ts';
import type { WallPaint } from '../library/map/walls.ts';
import type { PlaceDef } from '../library/map/world.ts';
import type { Person } from '../library/map/scene.ts';
import type { Clue } from '../library/map/hud.ts';
import type { PaintPlace } from '../library/paint/place.ts';
import { ROOT, StudioError, didYouMean, hashSources, readJson, sha } from './util.ts';
import type { Fix } from './takes.ts';

export const SKILLS = path.join(ROOT, '..', '.claude', 'skills');
export interface ChannelFile {
  name: string; about?: string; drawing?: Drawing; older?: Drawing[]; language?: 'hi' | 'en'; format?: 'wide' | 'short'; story?: string;      // story = the usual kind of its stories (library/stories/story-craft.json)
  style?: Partial<Omit<Settings, 'captions'>> & { captions?: Partial<Settings['captions']> };   // what is different from settings/style.json
  voices?: Record<string, VoiceProfile>; narrator?: string;             // voices of this channel; narrator = the voice that tells the story
  pronunciation?: Record<string, Fix>; skin?: Record<string, string>; words?: Record<string, string>; music?: { mood?: string; tempo?: number; instruments?: string[]; volume?: number };
  air?: Record<string, number>;
  people?: 'comic';                     // near scenes of a map channel: people with real proportions and calm hand-set poses (library/paint/comic)
  host?: string;                        // clay, toon and paint drawing: the person who shows the acts and moods on the sample sheets
}
export interface Box { pieces: Record<string, Piece>; walls: Record<string, WallPaint>; clues: Record<string, Clue>; places: Record<string, PlaceDef>; people: Record<string, Person>; version: string; drawing?: Drawing; /** Painted places, and a mark of the code of each one. */ paint: Record<string, PaintPlace>; marks: Record<string, string> }
export interface Channel extends ChannelFile { id: string; dir: string; hash: string; readonly box: Box }

/** These drawings take their people, places and things from the box of a channel. The others use the common library. */
export const usesBox = (d: Drawing) => d === 'map' || ownWorld(d);
export const listChannels = (): string[] => (fs.existsSync(SKILLS) ? fs.readdirSync(SKILLS).filter(n => fs.existsSync(path.join(SKILLS, n, 'box', 'channel.json'))).sort() : []);
const files = (dir: string, end: string) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(end)).sort() : []);
const open = new Map<string, Channel>(), need = createRequire(import.meta.url);

/** Opens a channel. "drawing": a film may ask for an older drawing that the box still has ("older" in channel.json). */
export function loadChannel(id: string, drawing?: Drawing): Channel {
  const key = `${id}|${drawing ?? ''}`, known = open.get(key); if (known) return known; const dir = path.join(SKILLS, id, 'box'), file = path.join(dir, 'channel.json');
  if (!fs.existsSync(file)) throw new StudioError(`Channel "${id}" has no box (${path.join('.claude', 'skills', id, 'box', 'channel.json')}).${didYouMean(id, listChannels())} Channels: ${listChannels().join(', ') || 'none yet'}`);
  const def = readJson<ChannelFile>(file), look = drawing && def.older?.includes(drawing) ? drawing : def.drawing; let box: Box | null = null; const code = hashSources([path.join(dir, look === 'paint' ? 'paint' : 'pieces')], ['.ts']);
  const c: Channel = { ...def, drawing: look, id, dir, hash: sha(code + JSON.stringify([def.skin, def.words, def.air, ...(def.people ? [def.people] : [])])), get box() { return (box ??= readBox(dir, code, look, def.people)); } }; open.set(key, c); return c;
}
function readBox(dir: string, version: string, drawing?: Drawing, style?: ChannelFile['people']): Box {
  const out: Box = { pieces: {}, walls: {}, clues: {}, places: {}, people: {}, version, drawing, paint: {}, marks: {} }, painted = drawing === 'paint';
  // every drawing opens only its own things: the painted look its painted places, the others their pieces. The map opens both: it can have near scenes
  if (painted || drawing === 'map') {
    const from = path.join(dir, 'paint'), code = files(from, '.ts').map(f => ({ text: fs.readFileSync(path.join(from, f), 'utf8'), places: (need(path.join(from, f)) as { places?: Box['paint'] }).places }));
    // a place is painted again when its own file or a helper file changes, not when another place changes
    const helpers = code.filter(q => !q.places).map(q => q.text).join('');
    for (const q of code) for (const id of Object.keys(q.places ?? {})) { out.paint[id] = q.places![id]; out.marks[id] = sha(q.text + helpers); }
  }
  if (!painted) for (const f of files(path.join(dir, 'pieces'), '.ts')) { const m = need(path.join(dir, 'pieces', f)) as { pieces?: Box['pieces']; walls?: Box['walls']; clues?: Box['clues'] }; Object.assign(out.pieces, m.pieces); Object.assign(out.walls, m.walls); Object.assign(out.clues, m.clues); }
  if (!painted) for (const f of files(path.join(dir, 'places'), '.json')) { const p = readJson<PlaceDef>(path.join(dir, 'places', f)); out.places[p.id ?? f.slice(0, -5)] = p; }
  for (const f of files(path.join(dir, 'people'), '.json')) { const q = readJson<Record<string, Person> | Person>(path.join(dir, 'people', f)); if ('look' in q && 'name' in q) out.people[f.slice(0, -5)] = q as Person; else Object.assign(out.people, q); }
  if (painted) out.people = paintedLooks(out.people, style);
  return out;
}
/** A person can look a little different in the painted look: "paint": { "look": { ... } } in box/people. A channel with comic people makes the rest of it from the look on the map. */
export const paintedLooks = (people: Record<string, Person>, style?: ChannelFile['people']): Record<string, Person> => Object.fromEntries(Object.entries(people as Record<string, Person & { paint?: { look?: Partial<Person['look']> } }>).map(([id, q]) => [id, q.paint?.look || style ? { ...q, look: { ...q.look, ...(style === 'comic' && q.look ? nearLook(q.look) : {}), ...q.paint?.look, ...(style === 'comic' ? { comic: true } : {}) } as Person['look'] } : q]));
/** A near scene of a map film: its place is painted, so people are seen at eye level (src/near.ts). */
export const isNear = (channel: Channel | undefined, drawing: Drawing, place: string): boolean => drawing === 'map' && !!channel?.box.paint[place];
