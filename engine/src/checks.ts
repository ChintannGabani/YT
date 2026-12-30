// Reads a film script and finds mistakes before any time is spent on voice or drawing.
// "error" stops the work; "warn" is advice about story, pace or YouTube.
import fs from 'node:fs';
import path from 'node:path';
import type { Film } from './film.ts';
import { recordingFor } from './voice.ts';
import { buildTimeline, estimateLine } from './timeline.ts';
import { checkMap } from '../library/map/check.ts';
import { checkClay } from '../library/clay/check.ts';
import { checkPaint } from '../library/paint/check.ts';
import { usesBox } from './channel.ts';
import { hasNear, partOf } from './near.ts';
import { in3D, type ActionSpec, type SceneSpec, type ShotSpec, type Timeline } from './types.ts';
import { GESTURES, MOODS, POSE_NAMES } from '../library/characters/acting.ts';
import { FACES, FACIAL_HAIR, HAIR_STYLES, OUTFIT_STYLES, PATTERNS } from '../library/characters/draw.ts';
import { LOOKS } from '../library/looks.ts';
import { BEATS, storyReport } from './story.ts';
import { PROPS, WORN } from '../library/props/index.ts';
import { PLACES, TIME_NAMES, WEATHER_NAMES } from '../library/places/index.ts';
import { INK_PLACES } from '../library/ink/places.ts';
import { AMBIENCE, SFX } from './audio/sfx.ts';
import { MUSIC_MOODS } from './audio/music.ts';
import { ROOT, StudioError, didYouMean, readJson } from './util.ts';

export interface Issue { level: 'error' | 'warn'; where: string; text: string; rights?: boolean }
export const FRAMINGS = ['wide', 'full', 'medium', 'close', 'extreme'], MOVES = ['static', 'push-in', 'pull-out', 'pan-left', 'pan-right', 'tilt-up', 'tilt-down', 'drift', 'follow'];
export const ACTOR_ACTIONS = ['walk', 'run', 'enter', 'exit', 'turn', 'sit', 'stand', 'kneel', 'look', 'mood', 'pose', 'hold', 'drop', 'give', 'show', 'hide'], STAGE_ACTIONS = ['sfx', 'shake', 'lightning', 'lights', 'music', 'card'], CARD_STYLES = ['word', 'number', 'place', 'question', 'letter'];
const SPEC_KEYS: Record<string, string[]> = {
  shot: ['id', 'seconds', 'lead', 'hold', 'camera', 'actors', 'lines', 'actions', 'transition', 'captions', 'note', 'beat'], line: ['id', 'who', 'text', 'say', 'pause', 'mood', 'gesture', 'voice', 'whisper'],
  action: ['at', 'who', 'do', 'to', 'z', 'dur', 'prop', 'hand', 'name', 'gain', 'from', 'value', 'text', 'sub', 'style', 'y'], actor: ['who', 'x', 'z', 'facing', 'turn', 'pose', 'seat', 'mood', 'hold', 'holdNear', 'hidden'], camera: ['framing', 'focus', 'move', 'amount', 'handheld', 'dof'], scene: ['id', 'title', 'place', 'mood', 'look', 'ambience', 'music', 'shots'],
};

export function checkFilm(film: Film): Issue[] {
  const out: Issue[] = [], { spec } = film, err = (where: string, text: string) => out.push({ level: 'error', where, text }), warn = (where: string, text: string) => out.push({ level: 'warn', where, text });
  const known = (where: string, what: string, v: unknown, list: string[]) => { if (v !== undefined && !list.includes(String(v))) err(where, `${what} "${v}" does not exist.${didYouMean(String(v), list)} Choices: ${list.join(', ')}`); };
  const keys = (where: string, o: object, kind: string) => { for (const k of Object.keys(o)) if (!SPEC_KEYS[kind].includes(k) && !k.startsWith('_')) err(where, `"${k}" is not a known setting here.${didYouMean(k, SPEC_KEYS[kind])}`); };
  if (!spec.title) err('film', 'The film needs a "title".');
  if (!spec.scenes?.length) { err('film', 'The film has no scenes.'); return out; }
  if (!spec.logline) warn('film', 'Add a "logline" (one sentence about the story). The originality check compares it with your other films.');
  for (const [id, dna] of Object.entries(film.cast)) {
    known(`cast "${id}"`, 'Outfit', dna.outfit.style, OUTFIT_STYLES); known(`cast "${id}"`, 'Hair style', dna.hair.style, HAIR_STYLES); known(`cast "${id}"`, 'Age', dna.age, ['child', 'adult', 'elder']);
    for (const [k, v] of Object.entries({ skin: dna.skin, hair: dna.hair.color, main: dna.outfit.main, second: dna.outfit.second, pants: dna.outfit.pants })) if (v !== undefined && !/^#[0-9a-f]{6}$/i.test(v)) err(`cast "${id}"`, `Colour "${k}": "${v}" must look like #c0504d.`);
  }
  known('film', 'Sounds', spec.sounds, ['real', 'made']); known('film', 'Look', spec.look, Object.keys(LOOKS)); known('settings/style.json', 'Look', film.settings.look, Object.keys(LOOKS));
  for (const [id, dna] of Object.entries(film.cast)) { for (const x of dna.extras ?? []) known(`cast "${id}"`, 'Worn thing', x, WORN); known(`cast "${id}"`, 'Facial hair', dna.facialHair, FACIAL_HAIR); known(`cast "${id}"`, 'Pattern', dna.outfit.pattern, PATTERNS); known(`cast "${id}"`, 'Face', dna.face, FACES); if (dna.accent !== undefined && !/^#[0-9a-f]{6}$/i.test(dna.accent)) err(`cast "${id}"`, `Colour "accent": "${dna.accent}" must look like #c0504d.`); }
  const map = usesBox(film.drawing), ids = new Set<string>(), lineIds = new Set<string>(), cast = Object.keys(map ? film.people : film.cast); let narr = 0, talk = 0, sameFraming = 0, lastFraming = '';
  spec.scenes.forEach((sc: SceneSpec, si) => {
    const sw = `scene "${sc.id ?? si + 1}"`; if (!sc.id) err(sw, 'Every scene needs an "id".'); if (!map) keys(sw, sc, 'scene');
    if (!sc.place?.type) { err(sw, 'The scene needs a "place" with a "type".'); return; }
    if (!map) { known(sw, 'Place', sc.place.type, Object.keys(PLACES)); known(sw, 'Time', sc.place.time, TIME_NAMES); known(sw, 'Weather', sc.place.weather, WEATHER_NAMES); } known(sw, 'Scene mood', sc.mood, Object.keys(MUSIC_MOODS)); known(sw, 'Look', sc.look, Object.keys(LOOKS)); if (typeof sc.music === 'string') known(sw, 'Music mood', sc.music, Object.keys(MUSIC_MOODS));
    if (Array.isArray(sc.ambience)) for (const a of sc.ambience) known(sw, 'Background sound', a, Object.keys(AMBIENCE));
    if (film.drawing === 'ink' && PLACES[sc.place.type] && !INK_PLACES[sc.place.type]) err(sw, `The ink style has no "${sc.place.type}" yet. It has: ${Object.keys(INK_PLACES).join(', ')}. Use one of these, or --drawing soft, or ask Claude to draw this place in ink.`);
    const opts = PLACES[sc.place.type]?.options; if (opts && !map) for (const k of Object.keys(sc.place)) if (!['type', 'time', 'weather', 'seed', ...opts].includes(k)) err(sw, `Place option "${k}" is not used by "${sc.place.type}".${didYouMean(k, opts)} Options: ${opts.join(', ')}`);
    if (!sc.shots?.length) err(sw, 'The scene has no shots.');
    const seen = new Set<string>();
    (sc.shots ?? []).forEach((sh: ShotSpec, k) => {
      const w = `${sw} › shot "${sh.id ?? k + 1}"`; if (!map) keys(w, sh, 'shot');
      if (!sh.id) err(w, 'Every shot needs an "id".'); else if (!/^[\w-]+$/.test(sh.id)) err(w, 'Shot ids can use only letters, numbers, - and _.'); else if (ids.has(sh.id)) err(w, 'This shot id is used twice.'); ids.add(sh.id);
      const cam = sh.camera ?? {}; if (!map) { keys(`${w} › camera`, cam, 'camera'); known(w, 'Framing', cam.framing, FRAMINGS); known(w, 'Camera move', cam.move, MOVES); } known(w, 'Transition', sh.transition, ['cut', 'fade', 'dissolve']); known(w, 'Beat', sh.beat, BEATS);
      const actors = (sh.actors ?? []).map(a => a.who); actors.forEach(a => seen.add(a));
      for (const f of typeof cam.focus === 'string' ? [cam.focus] : Array.isArray(cam.focus) ? cam.focus : []) if (!actors.includes(f)) err(w, `The camera looks at "${f}", but "${f}" is not in this shot's actors.`);
      if (['full', 'medium', 'close', 'extreme'].includes(cam.framing ?? '') && !actors.length && !cam.focus) warn(w, `A "${cam.framing}" shot with nobody in it. Give the camera a focus point.`);
      if (new Set(actors).size !== actors.length) err(w, 'The same actor is listed twice.');
      if (!map) for (const a of sh.actors ?? []) { const aw = `${w} › actor "${a.who}"`; keys(aw, a, 'actor'); if (!cast.includes(a.who)) err(aw, `Not in the cast.${didYouMean(a.who, cast)}`); known(aw, 'Mood', a.mood, Object.keys(MOODS)); known(aw, 'Pose', a.pose, POSE_NAMES); known(aw, 'Prop', a.hold ?? undefined, Object.keys(PROPS)); known(aw, 'Prop', a.holdNear ?? undefined, Object.keys(PROPS)); }
      (sh.lines ?? []).forEach((l, i) => {
        const lw = `${w} › line ${i + 1}`; keys(lw, l, 'line'); if (!l.text?.trim()) { err(lw, 'The line has no text.'); return; }
        if (lineIds.has(l.id!)) err(lw, `Line id "${l.id}" is used twice.`); lineIds.add(l.id!);
        if (l.who !== 'narrator' && !cast.includes(l.who)) err(lw, `Speaker "${l.who}" is not in the cast.${didYouMean(l.who, [...cast, 'narrator'])}`); else if (!map && l.who !== 'narrator' && !actors.includes(l.who)) warn(lw, `"${l.who}" speaks but is not in the picture (fine for a voice from outside).`);
        if (!map) { known(lw, 'Mood', l.mood, Object.keys(MOODS)); known(lw, 'Gesture', l.gesture, Object.keys(GESTURES)); } try { film.voiceOf(l.who, l.voice); } catch (e) { err(lw, (e as Error).message); }
        if (/^\[.*\]$/.test(l.text.trim())) warn(lw, 'This is still a hint in [ ]. Write the real words of your story.');
        const say = l.say ?? l.text; if (!recordingFor(film, l.id!) && spec.language === 'hi' && /[A-Za-z]{2,}|[0-9०-९]/.test(say)) warn(lw, `English letters or digits in "${say.match(/[A-Za-z]{2,}|[0-9०-९][0-9०-९.,:]*/)![0]}": the Hindi voice may say it wrongly. Write it the way it is spoken, in Hindi letters, or put the sound in "say".`);
        if (l.whisper !== undefined && typeof l.whisper !== 'boolean') err(lw, '"whisper" must be true or false.');
        if (l.text.length > 170) warn(lw, `Very long line (${l.text.length} letters). Split it: short lines sound more natural.`);
        const d = estimateLine(l.text).duration; if (l.who === 'narrator') narr += d; else talk += d;
      });
      if (map) { for (const a of sh.actions ?? []) if (a.do === 'sfx') known(w, 'Sound', a.name ?? '(none)', Object.keys(SFX)); return; }
      (sh.actions ?? []).forEach((a: ActionSpec, i) => checkAction(a, `${w} › action ${i + 1} (${a.do})`, actors, cast, err, known, keys));
      if (cam.framing === lastFraming) sameFraming++; else sameFraming = 0; lastFraming = cam.framing ?? 'wide'; if (sameFraming === 3) warn(w, `Four "${lastFraming}" shots in a row. Change the camera to keep it alive.`);
    });
  });
  if (map) { let tl = null; try { if (!out.some(i => i.level === 'error')) tl = buildTimeline(film, null, false); } catch (e) { if (e instanceof StudioError) err('timing', e.message); else throw e; } if (hasNear(film)) for (const near of [false, true]) { const part = partOf(film, tl ?? ({ shots: [] } as unknown as Timeline), near); (near ? checkPaint : checkMap)(part.film, tl && part.tl, err, warn); }
    else (film.drawing === 'paint' ? checkPaint : in3D(film.drawing) ? checkClay : checkMap)(film, tl, err, warn); }
  if (out.some(i => i.level === 'error')) return out;
  // ---- timing (needs a valid script)
  try {
    const tl = buildTimeline(film, null, false);
    for (const s of tl.shots) {
      const w = `shot "${s.id}"`; for (const a of s.actions) if (a.t > s.dur + 0.05) warn(w, `"${a.do}" starts at ${a.t.toFixed(1)} s, after the shot ends (${s.dur.toFixed(1)} s), so nobody will see it.`); else if (a.t < -0.01) warn(w, `"${a.do}" starts before the shot begins.`);
      const life = s.actions.length + s.lines.length + (['static', undefined].includes(s.spec.camera?.move) ? 0 : 1); if (s.dur > 9 && life < 2) warn(w, `${s.dur.toFixed(0)} seconds with almost nothing happening. Add an action, a line or a cut.`); if (s.dur > 20) warn(w, `${s.dur.toFixed(0)} seconds is a long time without a cut. Split it into two or three shots.`);
    }
    spec.scenes.forEach((sc, i) => { const d = tl.shots.filter(s => s.scene === i).reduce((s, x) => s + x.dur, 0); if (d > 200) warn(`scene "${sc.id}"`, `About ${Math.round(d / 60)} minutes in one scene. Split it into two scenes (the place can be the same): mixing the sound of very long scenes needs a lot of memory.`); });
    if (tl.format === 'short' && tl.duration > 180) warn('film', `About ${tl.duration.toFixed(0)} s. YouTube Shorts can be at most 3 minutes.`);
    if (tl.duration > 20 && tl.shots.length > 3) { const r = storyReport(film, tl), weak = r.points.filter(p => !p.ok).sort((a, b) => (b.of - b.got) - (a.of - a.got)); if (r.score < 80) warn('story', `Story shape ${r.score} of 100. ${weak.slice(0, 2).map(p => p.tip).join(' ')} See everything: studio story ${film.name}`); }
    if (!map && narr > 3 * (talk + 4) && tl.duration > 60) warn('film', 'The narrator does nearly all the talking. Let characters act and speak: it feels more human.');
  } catch (e) { if (e instanceof StudioError) err('timing', e.message); else throw e; }
  if (typeof spec.titleCard === 'object' && spec.titleCard.shot && !ids.has(spec.titleCard.shot)) err('titleCard', `Shot "${spec.titleCard.shot}" does not exist.${didYouMean(spec.titleCard.shot, [...ids])}`); if (spec.endCard && !spec.endCard.text?.trim()) err('endCard', 'The end card needs a "text".');
  const th = spec.thumbnail; if (th && !ids.has(th.shot)) err('thumbnail', `Shot "${th.shot}" does not exist.`);
  out.push(...checkRights(film)); return out;
}

function checkAction(a: ActionSpec, w: string, actors: string[], cast: string[], err: (w: string, t: string) => void, known: (w: string, a: string, v: unknown, l: string[]) => void, keys: (w: string, o: object, k: string) => void) {
  keys(w, a, 'action'); const all = [...ACTOR_ACTIONS, ...STAGE_ACTIONS, ...Object.keys(GESTURES)]; if (!all.includes(a.do)) { err(w, `Unknown action.${didYouMean(String(a.do), all)} Choices: ${all.join(', ')}`); return; }
  if (a.at === undefined) err(w, 'The action needs "at" (when it happens).');
  if (!STAGE_ACTIONS.includes(a.do)) { if (!a.who) err(w, 'Say who does it: "who".'); else if (!cast.includes(a.who)) err(w, `"${a.who}" is not in the cast.${didYouMean(a.who, cast)}`); else if (!actors.includes(a.who)) err(w, `"${a.who}" is not in this shot's actors.`); }
  if (['walk', 'run'].includes(a.do) && typeof a.to !== 'number') err(w, '"to" must be a place on the stage from 0 (left) to 1 (right).');
  if (['hold'].includes(a.do) || (a.do === 'give' && a.prop)) known(w, 'Prop', a.prop, Object.keys(PROPS)); if (a.do === 'hold' && !a.prop) err(w, 'Say which prop: "prop".');
  if (a.do === 'hug' && a.to !== undefined && (!actors.includes(String(a.to)) || a.to === a.who)) err(w, '"to" must be the other person of the hug, an actor in this shot.');
  if (a.do === 'give' && !actors.includes(String(a.to))) err(w, '"to" must be an actor in this shot.');
  if (a.do === 'card') { if (!a.text?.trim()) err(w, 'The card needs a "text".'); else if (a.text.length > 34) err(w, 'The card is too long to read. Use at most 34 letters.'); known(w, 'Card style', a.style, CARD_STYLES); }
  if (a.do === 'mood') known(w, 'Mood', a.name ?? a.to, Object.keys(MOODS)); if (a.do === 'pose') known(w, 'Pose', a.name, POSE_NAMES); if (a.do === 'sfx') known(w, 'Sound', a.name ?? '(none)', Object.keys(SFX));
  if (a.do === 'look' && typeof a.to === 'string' && ![...actors, 'up', 'down', 'camera', 'away', 'ahead', 'none'].includes(a.to)) err(w, `Cannot look at "${a.to}". Use an actor in the shot, up, down, camera, away, ahead or a number.`);
}

const MEDIA = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp3', '.wav', '.ogg', '.flac', '.m4a', '.mp4', '.mov', '.webm', '.ttf', '.otf'];
/** Copyright guard: every outside file needs a rights entry, and names owned by others are stopped. */
export function checkRights(film: Film): Issue[] {
  const out: Issue[] = [], { spec } = film, rights = [...(spec.rights ?? []), ...(readJson<{ files: { file: string; commercial: boolean; license: string; source: string }[] }>(path.join(ROOT, 'settings', 'rights.json')).files)];
  const need = (file: string, shown: string) => { const r = rights.find(x => x.file === shown); if (!r) out.push({ level: 'error', rights: true, where: `rights: ${shown}`, text: 'No rights entry. Add where it came from and its licence to "rights" in film.json, or remove the file.' }); else if (!r.commercial) out.push({ level: 'error', rights: true, where: `rights: ${shown}`, text: 'The licence does not allow commercial use, so it cannot go on a channel that earns money.' }); else if (!r.license || !r.source) out.push({ level: 'error', rights: true, where: `rights: ${shown}`, text: 'Write both "license" and "source".' }); if (!fs.existsSync(file)) out.push({ level: 'error', where: `rights: ${shown}`, text: 'The file is missing.' }); };
  if (spec.music && spec.music.file) need(path.join(film.dir, spec.music.file), spec.music.file);
  const dir = path.join(film.dir, 'assets'); if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir, { recursive: true }) as string[]) if (MEDIA.includes(path.extname(f).toLowerCase())) { const shown = `assets/${f.replace(/\\/g, '/')}`; if (!(spec.music && spec.music.file === shown)) need(path.join(dir, f), shown); }
  const fonts = path.join(ROOT, 'assets', 'fonts'); for (const f of fs.readdirSync(fonts)) if (/\.(ttf|otf)$/i.test(f) && !rights.some(r => r.file === `assets/fonts/${f}` && r.commercial)) out.push({ level: 'error', rights: true, where: `rights: assets/fonts/${f}`, text: 'This font has no entry in settings/rights.json.' });
  const B = readJson<{ characters: string[]; brands: string[]; risky: Record<string, string> }>(path.join(ROOT, 'settings', 'blocked-names.json'));
  const text = [spec.title, spec.subtitle, spec.logline, spec.youtube?.title, spec.youtube?.description, ...(spec.youtube?.tags ?? []), spec.thumbnail?.text, ...Object.values(film.cast).map(c => c.name), spec.endCard?.text, spec.endCard?.sub, ...spec.scenes.flatMap(s => [s.place?.sign, s.place?.name, s.place?.board, ...(Array.isArray(s.place?.shops) ? s.place.shops : [])].map(x => (x === undefined ? '' : String(x)))), ...spec.scenes.flatMap(s => (s.shots ?? []).flatMap(x => [...(x.lines ?? []).map(l => l.text), ...(x.actions ?? []).flatMap(a => [a.text, a.sub])]))].filter(Boolean).join(' \n ').toLowerCase();
  const has = (n: string) => new RegExp(`(^|[^\\p{L}\\p{M}])${n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{M}])`, 'u').test(text);
  for (const n of B.characters) if (has(n)) out.push({ level: 'error', rights: true, where: 'copyright', text: `"${n}" is a character or film owned by someone else. Use your own name.` });
  for (const n of B.brands) if (has(n)) out.push({ level: 'error', rights: true, where: 'trademark', text: `"${n}" is a brand name. Use a made-up name.` });
  const risky = new Set(Object.entries(B.risky).filter(([k]) => has(k)).map(([, v]) => v)); if (risky.size) out.push({ level: 'warn', where: 'YouTube', text: `The script touches: ${[...risky].join(', ')}. That can limit ads. Handle it gently, and keep it out of the title and thumbnail.` });
  return out;
}
