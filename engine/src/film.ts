// Loads a film script, its characters, voices and the channel settings into one resolved object.
import fs from 'node:fs';
import path from 'node:path';
import type { CharacterDNA, Drawing, FilmSpec, Format, VoiceProfile } from './types.ts';
import type { Person } from '../library/map/scene.ts';
import { giveFaces } from '../library/paint/comic/faces.ts';
import { SKILLS, loadChannel, usesBox, type Channel } from './channel.ts';
import { fixesOf, sayWords, type Fixes } from './takes.ts';
import { ROOT, StudioError, didYouMean, readJson } from './util.ts';

export interface Settings {
  drawing?: Drawing;
  mic?: 'plain' | 'close';     // how a voice is treated in the mix (src/audio/mic.ts)
  fps: { wide: number; short: number };
  loudness: number;
  animateOnTwos: boolean;
  grain: number;
  captions: { burn: boolean; style: 'line' | 'word'; size: number; color: string; highlight: string };
  linePause: number;
  shotLead: number;
  shotHold: number;
  musicVolume: number;
  duckDb: number;
  handheld: number;
  breaths: boolean;
  sounds?: 'real' | 'made';   // real recordings (default), or the older sounds made from maths
  life?: boolean;             // far sounds of the place now and then: a temple bell, a dog, a cow
  look?: string;
}

export interface Film {
  name: string;
  dir: string;
  spec: FilmSpec;
  settings: Settings;
  format: Format;
  drawing: Drawing;
  channel?: Channel;          // the box of the channel, when the film has one
  people: Record<string, Person>;   // map drawing: the cast with name and look
  tag: string;                // part of file names: "short", or "short-ink" for the ink drawing
  fps: number;
  cast: Record<string, CharacterDNA>;
  voiceOf: (who: string, override?: string | VoiceProfile) => VoiceProfile;
  pronunciation: Fixes;
  paths: { build: string; cache: string; renders: string; export: string; reports: string; approvals: string; recorded: string; notes: string };
}

/** All films live in YouT/videos/<group>/<film>. A group is a channel, or "stories" for the older story films. */
export const FILMS = process.env.STUDIO_VIDEOS ?? path.join(ROOT, '..', 'videos');   // tests use another folder
const folders = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('_') && !d.name.startsWith('.')).map(d => d.name).sort() : []);
export const filmGroups = () => folders(FILMS);
/** The folder of a film. "name" is enough; "group/name" is needed only when two groups have a film with the same name. A film that does not exist yet goes to "group". */
export function filmDir(name: string, group = 'stories'): string { if (name.includes('/')) return path.join(FILMS, ...name.split('/')); const hit = folders(FILMS).find(g => fs.existsSync(path.join(FILMS, g, name))); return path.join(FILMS, hit ?? group, name); }
export function listFilms(): string[] { return folders(FILMS).flatMap(g => folders(path.join(FILMS, g)).filter(n => fs.existsSync(path.join(FILMS, g, n, 'film.json')))).sort(); }

export function loadSettings(): Settings {
  return readJson<Settings>(path.join(ROOT, 'settings', 'style.json'));
}

const DEFAULT_DNA: CharacterDNA = {
  age: 'adult', build: 'average', skin: '#c98e62', face: 'oval',
  hair: { style: 'short', color: '#2b1d17' }, outfit: { style: 'shirt', main: '#6f8fbf', pants: '#4a4f63' }, feet: 'chappal',
};

export function loadCharacter(id: string): CharacterDNA {
  const file = path.join(ROOT, 'library', 'characters', `${id}.json`);
  if (!fs.existsSync(file)) {
    const known = fs.readdirSync(path.dirname(file)).filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''));
    throw new StudioError(`Character "${id}" not found in library/characters. Known: ${known.join(', ') || 'none yet'}.`);
  }
  return { ...DEFAULT_DNA, ...readJson<CharacterDNA>(file) };
}

export function loadFilm(name: string, opts: { format?: Format; drawing?: Drawing } = {}): Film {
  const dir = filmDir(name);
  if (!fs.existsSync(path.join(dir, 'film.json'))) throw new StudioError(`No film called "${name}". Films: ${listFilms().join(', ') || 'none yet'}. Make one with: studio new ${name}`);
  const spec = readJson<FilmSpec>(path.join(dir, 'film.json'));
  // the film uses the common settings, changed by the box of its channel
  const channel = spec.channel ? loadChannel(spec.channel, opts.drawing ?? spec.drawing) : undefined, common = loadSettings(), settings: Settings = channel?.style ? { ...common, ...channel.style, captions: { ...common.captions, ...channel.style.captions }, fps: { ...common.fps, ...channel.style.fps } } : common;
  const format: Format = opts.format ?? spec.format ?? channel?.format ?? 'wide';
  const own = spec.drawing ?? channel?.drawing ?? settings.drawing ?? 'soft', drawing = opts.drawing ?? own, tag = format + (drawing === 'ink' ? '-ink' : '');
  if (!['soft', 'ink', 'map', 'clay', 'toon', 'paint'].includes(drawing)) throw new StudioError(`"drawing" must be "soft", "ink", "map", "clay", "toon" or "paint", not "${drawing}".`);
  if (channel?.drawing && channel.drawing !== drawing && (usesBox(drawing) || usesBox(channel.drawing))) throw new StudioError(`The box of the channel "${spec.channel}" is made for the "${channel.drawing}" drawing, not for "${drawing}". Take "drawing" out of film.json.`);
  if (drawing !== own && (usesBox(drawing) || usesBox(own))) throw new StudioError(`"${name}" is written for the "${own}" drawing. Its people and places do not exist in "${drawing}".`);
  const fps = spec.fps ?? settings.fps[format];

  const cast: Record<string, CharacterDNA> = {};
  for (const [id, entry] of Object.entries(spec.cast ?? {})) {
    const base = entry.character ? loadCharacter(entry.character) : { ...DEFAULT_DNA };
    if (usesBox(drawing)) continue;
    cast[id] = { ...base, ...(entry.dna ?? {}), hair: { ...base.hair, ...(entry.dna?.hair ?? {}) }, outfit: { ...base.outfit, ...(entry.dna?.outfit ?? {}) } } as CharacterDNA;
  }

  const people: Record<string, Person> = {};
  if (usesBox(drawing)) for (const [id, entry] of Object.entries(spec.cast ?? {})) {
    const box = channel?.box.people ?? {}, base = entry.person ? box[entry.person] : undefined;
    if (entry.person && !base) throw new StudioError(`Person "${entry.person}" is not in the box of channel "${spec.channel}".${didYouMean(entry.person, Object.keys(box))} People: ${Object.keys(box).join(', ')}`);
    if (!base && !entry.look) throw new StudioError(`Cast "${id}": give "person" (from the box of the channel) or "look".`);
    const look = { outfit: 'kurta', ...base?.look, ...entry.look } as Person['look']; people[id] = { ...base, name: entry.name ?? base?.name ?? id, look: { ...look, name: entry.name ?? base?.name ?? id } };
  }

  if (channel?.people === 'comic') giveFaces(Object.values(people), Object.values(channel.box.people)); // nobody in a film has the face of somebody else

  const named = { ...readJson<Record<string, VoiceProfile | string>>(path.join(ROOT, 'settings', 'voices.json')), ...channel?.voices };
  const lookup = (v: string | VoiceProfile, who: string): VoiceProfile => {
    if (typeof v !== 'string') return { speed: 1, pitch: 0, gain: 0, ...v };
    const p = named[v];
    if (!p || typeof p === 'string') throw new StudioError(`Voice "${v}" (for ${who}) is not in settings/voices.json${channel ? ` or in the box of ${channel.id}` : ''}.`);
    return { speed: 1, pitch: 0, gain: 0, ...p };
  };
  const voiceOf = (who: string, override?: string | VoiceProfile): VoiceProfile => {
    if (override) return lookup(override, who);
    const fromFilm = spec.voices?.[who];
    if (fromFilm) return lookup(fromFilm, who);
    const c = spec.cast?.[who];
    if (c?.voice) return lookup(c.voice, who);
    if (cast[who]?.voice) return lookup(cast[who].voice!, who);
    if (people[who]?.voice) return lookup(people[who].voice!, who);
    if (who === 'narrator') return lookup(channel?.narrator ?? 'narrator-male', who);
    if (people[who]) { const l = people[who].look; return lookup(l.age === 'child' ? (l.sex === 'f' ? 'girl' : 'boy') : l.sex === 'f' ? (l.age === 'old' ? 'old-woman' : 'woman') : l.age === 'old' ? 'old-man' : 'man', who); }
    const dna = cast[who];
    return lookup(dna?.age === 'child' ? 'boy' : dna?.age === 'elder' ? 'old-man' : 'man', who);
  };

  const pronunciation = fixesOf(ROOT, SKILLS, dir);

  // every line gets a stable id, so voice files, notes and anchors can point at it
  for (const scene of spec.scenes ?? []) for (const shot of scene.shots ?? []) (shot.lines ?? []).forEach((l, i) => { if (!l.id) l.id = `${shot.id}-${i + 1}`; });

  const p = (sub: string) => path.join(dir, sub);
  return {
    name, dir, spec, settings, format, drawing, channel, people, tag, fps, cast, voiceOf, pronunciation,
    paths: { build: p('build'), cache: p('cache'), renders: p('renders'), export: p('export'), reports: p('reports'), approvals: p('approvals'), recorded: p(path.join('voice', 'recorded')), notes: p('notes.jsonl') },
  };
}

/** The text the voice should read: the line's own "say", else the caption text with the pronunciation fixes applied. */
export function spokenText(film: Film, text: string, say?: string): string {
  return say || sayWords(text, film.pronunciation);
}
