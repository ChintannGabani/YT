// Loads a film script, its characters, voices and the channel settings into one resolved object.
import fs from 'node:fs';
import path from 'node:path';
import type { CharacterDNA, FilmSpec, Format, VoiceProfile } from './types.ts';
import { ROOT, StudioError, readJson } from './util.ts';

export interface Settings {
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
  look?: string;
}

export interface Film {
  name: string;
  dir: string;
  spec: FilmSpec;
  settings: Settings;
  format: Format;
  fps: number;
  cast: Record<string, CharacterDNA>;
  voiceOf: (who: string, override?: string | VoiceProfile) => VoiceProfile;
  pronunciation: Record<string, string>;
  paths: { build: string; cache: string; renders: string; export: string; reports: string; approvals: string; recorded: string; notes: string };
}

export const FILMS = path.join(ROOT, 'films');
export const filmDir = (name: string) => path.join(FILMS, name);

export function listFilms(): string[] {
  if (!fs.existsSync(FILMS)) return [];
  return fs.readdirSync(FILMS).filter(n => !n.startsWith('_') && fs.existsSync(path.join(FILMS, n, 'film.json'))).sort();
}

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

export function loadFilm(name: string, opts: { format?: Format } = {}): Film {
  const dir = filmDir(name);
  if (!fs.existsSync(path.join(dir, 'film.json'))) throw new StudioError(`No film called "${name}". Films: ${listFilms().join(', ') || 'none yet'}. Make one with: studio new ${name}`);
  const spec = readJson<FilmSpec>(path.join(dir, 'film.json'));
  const settings = loadSettings();
  const format: Format = opts.format ?? spec.format ?? 'wide';
  const fps = spec.fps ?? settings.fps[format];

  const cast: Record<string, CharacterDNA> = {};
  for (const [id, entry] of Object.entries(spec.cast ?? {})) {
    const base = entry.character ? loadCharacter(entry.character) : { ...DEFAULT_DNA };
    cast[id] = { ...base, ...(entry.dna ?? {}), hair: { ...base.hair, ...(entry.dna?.hair ?? {}) }, outfit: { ...base.outfit, ...(entry.dna?.outfit ?? {}) } } as CharacterDNA;
  }

  const named = readJson<Record<string, VoiceProfile | string>>(path.join(ROOT, 'settings', 'voices.json'));
  const lookup = (v: string | VoiceProfile, who: string): VoiceProfile => {
    if (typeof v !== 'string') return { engine: 'kokoro', speed: 1, pitch: 0, gain: 0, ...v };
    const p = named[v];
    if (!p || typeof p === 'string') throw new StudioError(`Voice "${v}" (for ${who}) is not in settings/voices.json.`);
    return { engine: 'kokoro', speed: 1, pitch: 0, gain: 0, ...p };
  };
  const voiceOf = (who: string, override?: string | VoiceProfile): VoiceProfile => {
    if (override) return lookup(override, who);
    const fromFilm = spec.voices?.[who];
    if (fromFilm) return lookup(fromFilm, who);
    const c = spec.cast?.[who];
    if (c?.voice) return lookup(c.voice, who);
    if (cast[who]?.voice) return lookup(cast[who].voice!, who);
    if (who === 'narrator') return lookup('narrator-male', who);
    const dna = cast[who];
    return lookup(dna?.age === 'child' ? 'boy' : dna?.age === 'elder' ? 'old-man' : 'man', who);
  };

  const pron = readJson<{ words: Record<string, string> }>(path.join(ROOT, 'settings', 'pronunciation.json')).words ?? {};
  const local = path.join(dir, 'pronunciation.json');
  const pronunciation = { ...pron, ...(fs.existsSync(local) ? readJson<{ words: Record<string, string> }>(local).words : {}) };

  // every line gets a stable id, so voice files, notes and anchors can point at it
  for (const scene of spec.scenes ?? []) for (const shot of scene.shots ?? []) (shot.lines ?? []).forEach((l, i) => { if (!l.id) l.id = `${shot.id}-${i + 1}`; });

  const p = (sub: string) => path.join(dir, sub);
  return {
    name, dir, spec, settings, format, fps, cast, voiceOf, pronunciation,
    paths: { build: p('build'), cache: p('cache'), renders: p('renders'), export: p('export'), reports: p('reports'), approvals: p('approvals'), recorded: p(path.join('voice', 'recorded')), notes: p('notes.jsonl') },
  };
}

/** The text the voice should read: the line's own "say", else the caption text with the pronunciation fixes applied. */
export function spokenText(film: Film, text: string, say?: string): string {
  if (say) return say;
  let out = text;
  for (const [word, fix] of Object.entries(film.pronunciation)) out = out.split(word).join(fix);
  return out;
}
