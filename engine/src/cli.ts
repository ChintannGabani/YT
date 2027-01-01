// The "studio" command. Run "studio help" for the list.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Film } from './film.ts';
import { filmDir, listFilms, loadCharacter, loadFilm } from './film.ts';
import { in3D, type Drawing, type Format, type Quality, type Timeline } from './types.ts';
import { SKILLS, listChannels, loadChannel, usesBox, type Channel } from './channel.ts';
import { DRAWINGS, makeRenderer } from './drawing.ts';
import { MAP_ACTIONS, PERSON_ACTIONS } from '../library/map/check.ts';
import { CAMERA_MOVES, SIZES } from '../library/map/scene.ts';
import { ACTS, HAIRS, HOLDS, OUTFITS } from '../library/map/dolls.ts';
import { drawSamples } from '../library/map/samples.ts';
import { CLAY_LISTS, clayTemplate } from '../library/clay/help.ts';
import { drawClaySamples } from '../library/clay/samples.ts';
import { PAINT_LISTS, paintTemplate } from '../library/paint/help.ts';
import { cleanStore } from '../library/paint/place.ts';
import { drawComicSamples, drawFaceSamples, drawTurnSamples, drawPaintSamples } from '../library/paint/samples.ts';
import { buildTimeline } from './timeline.ts';
import { cachedVoices, makeVoices, mouthSource } from './voice.ts';
import { buildAudio, type AudioReport } from './audio/mix.ts';
import { cleanCache, renderVideo } from './render.ts';
import { SHAPES, filmFromShape } from '../library/stories/shapes.ts';
import { BEATS, storyReport } from './story.ts';
import { LOOKS } from '../library/looks.ts';
import { checkPictures } from './pictures.ts';
import { ACTOR_ACTIONS, CARD_STYLES, FRAMINGS, MOVES, STAGE_ACTIONS, checkFilm, checkRights, type Issue } from './checks.ts';
import { compareWithChannel } from './originality.ts';
import { inspect, lastQc, listen, printReport } from './qc.ts';
import { changesInWords, changesOf, goBack, keepVersion, readVersions, versionNow } from './versions.ts';
import { putIntoFilm, readBook } from './takes.ts';
import { STAGES, addNote, approval, approve, exportFilm, readNotes, type Stage } from './publish.ts';
import { startReview } from './review.ts';
import { makePuppets } from './frame.ts';
import { newCanvas } from './draw.ts';
import { loadFonts } from './text.ts';
import { actorFrame, planShot } from './motion.ts';
import { GESTURES, MOODS, POSE_NAMES } from '../library/characters/acting.ts';
import { HAIR_STYLES, OUTFIT_STYLES, drawCharacter } from '../library/characters/draw.ts';
import { PROPS, WORN } from '../library/props/index.ts';
import { PLACES, TIME_NAMES, WEATHER_NAMES } from '../library/places/index.ts';
import { AMBIENCE, SFX } from './audio/sfx.ts';
import { MUSIC_MOODS } from './audio/music.ts';
import { findTool, pythonPath } from './tools.ts';
import { write } from './tale/index.ts';
import { VOICE_TOOLS, missingFiles, readTools } from './takes.ts';
import { voiceCommand } from './voice-command.ts';
import { ROOT, StudioError, didYouMean, ensureDir, fmtDur, fmtTime, log, readJson, rel, writeJson } from './util.ts';

const HELP = `studio <command> [film] [options]

  START
    doctor                     check that this computer has everything
    new <film>                 make a new film folder with a small working script
      options:  --title "नाम"   --format wide|short   --shape kindness (see: studio show shapes)   --channel raaz-ka-naksha
    list                       show your films and channels
    show <what>                list what scripts can use: characters, moods, gestures, poses, props, places, sounds, music, camera, voices, looks
    show <what> --channel <c>  the same for the box of a channel: things, places, spots, people, clues, acts, outfits, actions, camera, voices
    character <id>             draw a character in every mood (picture)
    samples <channel> [what]   draw the box of a channel as pictures: people, acts, outfits, clues, things, places

  WRITE (the story engine, before there is a film)
    write <step> <video>       story card, titles, question map, script, fresh viewers, report. See: studio write help

  MAKE
    check <film>               find mistakes in the script, copyright names, and likeness to older films
    story <film>               the shape of the story: hook, question, turns, answer, pace
    stills <film>              one picture per shot, very fast, no voice needed
    preview <film>             voice, music and a small quick video
    final <film>               full quality video, then inspected
      options:  --why "what is new" (kept with the version)   --format wide|short   --shot s3,s4   --draft (no voice)   --large (as big as the final film)   --drawing soft|ink (map, clay, toon and paint come from the channel)

  VERSIONS (every full preview and final is kept as version 1, 2, 3; only on this computer)
    versions <film>            all versions and what changed.   versions <film> 1 3: the difference of two, shot by shot
    back <film> <version>      film, script and video become those of this version again (as a new version, nothing is lost)

  VOICE (the page "Voices" of the website does the same)
    voice <video>              every line: its name, who speaks, the feeling, and which sound is chosen
    voice <video> add <line> <file> --tool elevenlabs --id <voice> --name "Viraj" [--credits 29]     keep a sound that was made somewhere else
    voice <video> use          put the chosen sounds into the film
    voice <video> feelings     Claude reads the script and gives every line its feeling (--all: again for all lines, never the user's own choices)
    voice <video> word <word> <how it sounds>     a hard word, for every video (--here: only this one, --tool libra: only this tool, --away, --right: it sounds fine)
    voice <video> words        the saved hard words, and the ones that the computer did not understand
      options:  --tool libra|maya|elevenlabs (what this tool would get)   --missing (only lines without a sound)   --json

  DECIDE
    review <film>              open the film in your browser and write notes on it
    note <film> "text"         save a note        [--shot s3] [--always = remember for every film]
    listen <film>              speech recognition finds lines that are hard to understand
    approve <film> story|preview|final
    export <film>              upload folder: video, subtitles, thumbnail, title text, rights list
    clean <film>               delete old cached shots
`;

const VALUED = ['format', 'drawing', 'channel', 'shot', 'title', 'at', 'port', 'shape', 'source', 'link', 'genre', 'tool', 'id', 'name', 'credits', 'find', 'why'], FLAGS = ['draft', 'large', 'always', 'help', 'missing', 'json', 'all', 'anyway'];
function parse(argv: string[]) {
  const pos: string[] = [], opt: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (!a.startsWith('--')) { pos.push(a); continue; } const [k, inline] = a.slice(2).split(/=(.*)/s); if (FLAGS.includes(k)) opt[k] = true; else if (VALUED.includes(k)) { const v = inline ?? argv[++i]; if (v === undefined) throw new StudioError(`--${k} needs a value.`); opt[k] = v; } else throw new StudioError(`Unknown option --${k}.${didYouMean(k, [...VALUED, ...FLAGS])}`); }
  return { pos, opt };
}
const { pos, opt } = parse(process.argv.slice(2)), [cmd = 'help', name = '', ...rest] = pos;
const format = (() => { const f = opt.format; if (f !== undefined && f !== 'wide' && f !== 'short') throw new StudioError('--format must be wide or short.'); return f as Format | undefined; });

const drawing = (() => { const d = opt.drawing; if (d !== undefined && !Object.keys(DRAWINGS).includes(String(d))) throw new StudioError(`--drawing must be ${Object.keys(DRAWINGS).join(', ')}.`); return d as Drawing | undefined; });
function film(): Film { if (!name) throw new StudioError(`Which film? Films: ${listFilms().join(', ') || 'none yet'}`); return loadFilm(name, { format: format(), drawing: drawing() }); }
function report(issues: Issue[]): boolean { for (const i of issues) (i.level === 'error' ? log.error : log.warn)(`${i.where}: ${i.text}`); return !issues.some(i => i.level === 'error'); }
function mustPass(f: Film) { if (!report(checkFilm(f).filter(i => i.level === 'error' && !i.rights))) throw new StudioError('Fix the script first. Nothing was made.'); }
/** Looks at every picture for mistakes that a viewer would see. Advice, it stops nothing. */
function pictures(f: Film, tl = buildTimeline(f, cachedVoices(f), false), only?: string[]) { if (usesBox(f.drawing)) { log.ok(`Pictures: looked at every shot of the ${f.drawing === 'map' ? 'map' : f.drawing === 'toon' ? 'cartoon world' : f.drawing === 'paint' ? 'painted world' : 'clay world'}`); return; } const all = checkPictures(f, tl, only); for (const p of all) log.warn(`shot "${p.shot}" at ${p.at.toFixed(1)} s: ${p.text}`); if (!all.length) log.ok('Pictures: no cut heads, no words on faces, no jumping arms, feet on the floor'); }
function likeness(f: Film): number { const all = compareWithChannel(f); if (!all.length) { log.ok('Original: no other films to compare with yet'); return 0; } const top = all[0], p = Math.round(top.score * 100); (top.score > 0.5 ? log.error : top.score > 0.32 ? log.warn : log.ok)(`Original: closest film is "${top.film}", ${p}% alike${top.reasons.length ? ` (${top.reasons.join('; ')})` : ''}`); return top.score; }

function history(f: Film, e: object) { ensureDir(f.paths.reports); fs.appendFileSync(path.join(f.paths.reports, 'history.jsonl'), JSON.stringify({ time: new Date().toISOString(), ...e }) + '\n'); }

async function make(quality: Quality) {
  const f = film(), only = typeof opt.shot === 'string' ? opt.shot.split(',') : undefined, draft = !!opt.draft; mustPass(f); if (quality === 'final' && draft) throw new StudioError('A final video needs the real voice. Leave out --draft. To see the pictures in full size: studio preview <film> --draft --large');
  const size: Quality = opt.large ? 'final' : quality;   // a preview is small, so that it is made fast
  const t0 = Date.now(), voices = draft ? null : await makeVoices(f), tl = buildTimeline(f, voices), audio: AudioReport = await buildAudio(f, tl), out = path.join(f.paths.renders, `${path.basename(f.dir)}-${f.tag}-${quality}${only ? `-${only.join('-')}` : ''}.mp4`);
  const r = await renderVideo(f, tl, size, audio.file, out, only); log.ok(`Video: ${rel(r.file)}  (${fmtDur(tl.duration)}, made in ${fmtDur((Date.now() - t0) / 1000)})`);
  if (only) return; const q = await inspect(f, tl, r.file, quality, audio, size), bad = q.checks.filter(c => !c.ok); if (bad.length) printReport({ ...q, checks: bad }); (q.passed ? log.ok : log.error)(q.passed ? `Quality check passed (${q.checks.length - bad.length} of ${q.checks.length} clean)` : 'Quality check failed');
  history(f, { quality, format: tl.format, seconds: tl.duration, took: Math.round((Date.now() - t0) / 1000), drawn: r.drawn, reused: r.reused, passed: q.passed, loudness: audio.loudness, clarity: audio.clarity }); if (!q.passed) process.exitCode = 1;
  try { const v = keepVersion(f, tl, r.file, SKILLS, { what: quality, passed: q.passed, why: typeof opt.why === 'string' ? opt.why : '', work: process.env.STUDIO_WORK }); log.ok(v.state === 'same' ? `Version ${v.n}: nothing changed, so there is no new version` : `Version ${v.n}${v.state === 'again' ? ' (made again)' : ''}: ${v.words}`); } catch (e) { log.warn(`The video is there, but it could not be kept as a version: ${(e as Error).message}`); }
}
/** studio versions <film>, and studio versions <film> 1 3 for the difference of two. */
function versions() {
  const f = film(), all = readVersions(f.dir); if (!all.length) { log.info('No versions yet. Every full preview and every final becomes one.'); return; } const pick = rest.map(Number).map(n => { const v = all.find(x => x.n === n); if (!v) throw new StudioError(`There is no version ${n}. Versions: ${all.map(x => x.n).join(', ')}`); return v; });
  if (pick.length === 2) { const [a, b] = pick, c = changesOf(a, b), at = (v: typeof a, id: string) => { const s = v.shots.find(x => x.id === id); return s ? `${fmtTime(s.start)} ${id}` : id; }; log.info(`  From version ${a.n} to ${b.n}: ${changesInWords(a, b)}`); for (const [what, ids, v] of [['new', c.added, b], ['taken out', c.gone, a], ['new words', c.words, b], ['another voice', c.voice, b], ['other pictures', c.script, b], ['drawn in a better way', c.drawing, b]] as const) if (ids.length) log.info(`    ${what}: ${ids.slice(0, 40).map(id => at(v, id)).join(', ')}${ids.length > 40 ? ` and ${ids.length - 40} more` : ''}`); return; }
  all.forEach((v, i) => log.info(`  version ${String(v.n).padEnd(3)} ${new Date(v.at).toLocaleString('sv').slice(0, 16)}  ${v.what}${v.silent ? ', silent' : ''}, ${fmtDur(v.seconds)}, ${(v.size / 1e6).toFixed(0)} MB   ${v.why || changesInWords(all[i - 1] ?? null, v)}`)); const now = versionNow(f.dir, SKILLS)!; if (now.script || now.film || now.voices) log.info(`\n  Newer than version ${now.n}: ${[now.script && 'the script', now.film && 'film.json', now.voices && 'the voices'].filter(Boolean).join(', ')}`);
}

function tileStills(f: Film, tl: Timeline, only?: string[]): string {
  const r = makeRenderer(f, tl, 'preview', mouthSource()), list = tl.shots.filter(s => !only || only.includes(s.id)); if (!list.length) throw new StudioError(`No such shot. Shots: ${tl.shots.map(s => s.id).join(', ')}`);
  const per = only ? 6 : 1, n = list.length * per, cols = tl.format === 'short' ? 6 : only ? 2 : n > 12 ? 4 : 3, k = tl.format === 'short' ? 0.55 : only ? 1 : 0.66, w = Math.round(r.W * k), h = Math.round(r.H * k), pad = 30, cv = newCanvas(cols * w, Math.ceil(n / cols) * (h + pad)), c = cv.getContext('2d'); c.fillStyle = '#14151a'; c.fillRect(0, 0, cv.width, cv.height); c.imageSmoothingQuality = 'high'; c.font = '17px StudioSans';
  let i = 0; for (const s of list) for (let j = 0; j < per; j++, i++) { const u = per > 1 ? (j + 0.5) / per : 0.6, x = (i % cols) * w, y = Math.floor(i / cols) * (h + pad); c.drawImage(r.render(s.startFrame + Math.min(s.frames - 1, Math.floor(s.frames * u))), x, y, w, h); c.fillStyle = '#ece7dc'; c.fillText(`${s.id}   ${fmtTime(s.start + s.dur * (per > 1 ? u : 0))}   ${s.dur.toFixed(1)} s`, x + 8, y + h + 21); }
  const out = path.join(f.paths.renders, `stills-${f.tag}${only ? `-${only.join('-')}` : ''}.png`); ensureDir(path.dirname(out)); fs.writeFileSync(out, cv.toBuffer('image/png')); return out;
}

/** Draws every card and mark of a channel from its example script, so that the picture and the example always fit together. */
function cardSheet(channel: string): string | null {
  const from = path.join(SKILLS, channel, 'references', 'every-move.json'); if (!fs.existsSync(from)) return null; const name = `${channel}/_moves`, dir = filmDir(name);
  try { ensureDir(dir); fs.copyFileSync(from, path.join(dir, 'film.json')); const f = loadFilm(name), out = path.join(SKILLS, channel, 'box', 'samples', 'cards.png'); fs.copyFileSync(tileStills(f, buildTimeline(f, null, false)), out); return out; } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

function characterSheet(id: string): string {
  loadFonts(); const dna = loadCharacter(id), fake = { cast: { [id]: dna } } as unknown as Film, puppet = makePuppets(fake)[id], g = { y: () => 0, s: () => 1, surface: 'mud' }, moods = Object.keys(MOODS), cols = 8, W = 250, H = 300, cv = newCanvas(cols * W, 640 + Math.ceil(moods.length / cols) * H), c = cv.getContext('2d'); c.fillStyle = '#b9c6c4'; c.fillRect(0, 0, cv.width, cv.height); c.font = '20px StudioSans'; c.textAlign = 'center';
  const pose = (x: number, y: number, k: number, actor: object, actions: { do: string; at: number; to?: number }[], t: number, label: string, clip?: [number, number, number, number]) => { const shot = { id: 'x', index: 0, scene: 0, start: 0, dur: 5, startFrame: 0, frames: 120, lines: [], fadeIn: 0, fadeOut: 0, hash: '', actions: actions.map(a => ({ ...a, who: id, t: a.at })), spec: { id: 'x', actors: [{ who: id, x: 0.4, facing: 'right' as const, ...actor }] } }, pl = planShot(shot, { [id]: puppet }, g), fr = actorFrame(pl[0], { t, ground: g, plans: pl, mouth: () => ({ open: 0, wide: 0.5, round: 0 }), wet: false }); c.save(); if (clip) { c.beginPath(); c.rect(...clip); c.clip(); } c.translate(x, y); c.scale(k, k); drawCharacter(c, puppet, fr.rig, t, false); c.restore(); c.fillStyle = '#2a2a2a'; c.fillText(label, clip ? clip[0] + clip[2] / 2 : x, clip ? clip[1] + clip[3] - 8 : y + 30); };
  const full: [string, object, { do: string; at: number; to?: number }[], number][] = [['stand', {}, [], 1], ['walk', {}, [{ do: 'walk', at: 0, to: 1.2 }], 1.3], ['run', {}, [{ do: 'run', at: 0, to: 1.2 }], 1], ['sit', { pose: 'sit' }, [], 1], ['wave', {}, [{ do: 'wave', at: 0.3 }], 1.1], ['namaste', {}, [{ do: 'namaste', at: 0.3 }], 1.2]];
  full.forEach(([l, a, ac, t], i) => pose(170 + i * 330, 585, 0.95, a, ac, t, l)); moods.forEach((m, i) => { const x = (i % cols) * W, y = 640 + Math.floor(i / cols) * H, k = 1.25; pose(x + W / 2, y + H * 0.47 + (puppet.b.height - puppet.b.headRy) * k, k, { mood: m }, [], 1.1, m, [x, y, W, H]); });
  const out = path.join(ROOT, 'tmp', `character-${id}.png`); ensureDir(path.dirname(out)); fs.writeFileSync(out, cv.toBuffer('image/png')); return out;
}

const TEMPLATE = (title: string, fmt: Format) => ({
  schema: 1, title, language: 'hi', format: fmt, logline: '', cast: { raju: { character: 'raju' }, maa: { character: 'maa' } }, music: { mood: 'tender' },
  scenes: [{ id: 'a', place: { type: 'room', time: 'morning' }, mood: 'tender', shots: [
    { id: 'a1', camera: { framing: 'wide', move: 'push-in' }, actors: [{ who: 'maa', x: 0.6, facing: 'left' }, { who: 'raju', x: 0.38, facing: 'right', mood: 'happy' }], lines: [{ who: 'raju', text: 'माँ, आज मैं खुद स्कूल जाऊँगा।', mood: 'proud' }] },
    { id: 'a2', camera: { framing: 'close', focus: 'maa', move: 'push-in' }, actors: [{ who: 'maa', mood: 'surprised' }], lines: [{ who: 'maa', text: 'अच्छा? इतने बड़े हो गए तुम?', mood: 'tender' }], hold: 1.2 }] }],
  thumbnail: { shot: 'a2', text: title }, youtube: { title, description: '', tags: [] },
});

/** A small working film for a channel: one plan that rises, one question. */
const MAP_TEMPLATE = (title: string, fmt: Format, ch: Channel) => { const place = Object.values(ch.box.places)[0], who = Object.keys(ch.box.people)[0]; return {
  schema: 1, title, episode: 'केस 00', channel: ch.id, language: 'hi', format: fmt, logline: '', cast: { [who]: { person: who } }, titleCard: { shot: 'a2' },
  scenes: [{ id: 'a', place: { type: place.id, time: 'night' }, actors: [{ who, at: Object.keys(place.spots ?? {})[0] ?? 'center' }], crowd: [], shots: [
    { id: 'a1', beat: 'hook', camera: { at: 'all', size: 'all', move: 'push-in' }, lines: [{ who: 'narrator', text: 'यहाँ एक राज़ छुपा है।' }], actions: [{ at: 0.4, do: 'rise' }] },
    { id: 'a2', beat: 'title', camera: { at: who, size: 'group', move: 'push-in' }, lines: [{ who: 'narrator', text: 'और जवाब… इसी नक्शे में है।' }], actions: [{ at: 'L1.end', do: 'question', who }] }] }],
}; };

const voiceList = (ch: Channel, rows: (o: Record<string, string>) => string) => rows(Object.fromEntries(Object.entries(ch.voices ?? {}).map(([k, v]) => [k, `${v.voice ? `${v.voice}, ` : ''}speed ${v.speed ?? 1}, pitch ${v.pitch ?? 0}${k === ch.narrator ? '   (tells the story)' : ''}`])));
function showChannel(what: string, ch: Channel) {
  const rows = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `  ${k.padEnd(18)}${v}`).join('\n'), note = (o: Record<string, { note?: string }>) => rows(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.note ?? '']))), { box } = ch;
  const lists: Record<string, () => string> = ch.drawing === 'paint' ? { ...PAINT_LISTS(ch, rows, note), voices: () => voiceList(ch, rows) } : in3D(ch.drawing) ? { ...CLAY_LISTS(ch, rows, note), voices: () => voiceList(ch, rows) } : {
    things: () => note(box.pieces), clues: () => note(box.clues), walls: () => rows(Object.fromEntries(Object.keys(box.walls).map(k => [k, '']))), people: () => rows(Object.fromEntries(Object.entries(box.people).map(([k, p]) => [k, `${p.name}. ${p.note ?? ''}`]))), places: () => rows(Object.fromEntries(Object.entries(box.places).map(([k, p]) => [k, `${p.name ?? ''}. ${p.note ?? ''}`]))),
    spots: () => Object.entries(box.places).map(([k, p]) => `  ${k}\n    rooms:   ${p.rooms.map(r => r.id).join(', ')}\n    doors:   ${(p.openings ?? []).map(d => d.id).join(', ')}\n    spots:   ${Object.keys(p.spots ?? {}).join(', ')}\n    crowds:  ${Object.keys(p.crowds ?? {}).join(', ')}`).join('\n'),
    acts: () => note(ACTS), outfits: () => `${note(OUTFITS)}\n\n  hair: ${HAIRS.join(', ')}\n  things for the hand: ${HOLDS.join(', ')}`, actions: () => `  people (with "who")\n${rows(PERSON_ACTIONS)}\n\n  the map and the screen\n${rows(MAP_ACTIONS)}`, camera: () => `  size: ${SIZES.join(', ')}, or metres\n  move: ${CAMERA_MOVES.join(', ')}\n  at:   "all", a room, a spot, a person, [x, y], or a list of them`,
    voices: () => voiceList(ch, rows),
    ...(Object.keys(box.paint).length ? { near: () => { const l = PAINT_LISTS(ch, rows, note); return `${l.spots()}\n\n${l.actions()}`; } } : {}),
  };
  if (!lists[what]) throw new StudioError(`Show what?${what ? didYouMean(what, Object.keys(lists)) : ''} Choices for ${ch.id}: ${Object.keys(lists).join(', ')}`); log.info(lists[what]());
}

function show(what: string) {
  if (typeof opt.channel === 'string') { showChannel(what, loadChannel(opt.channel)); return; }
  const row = (o: Record<string, { note?: string }>) => Object.entries(o).map(([k, v]) => `  ${k.padEnd(18)}${v.note ?? ''}`).join('\n'), chars = () => fs.readdirSync(path.join(ROOT, 'library', 'characters')).filter(f => f.endsWith('.json')).map(f => { const id = f.slice(0, -5), d = loadCharacter(id); return `  ${id.padEnd(15)}${d.name ?? ''}, ${d.age}, ${d.outfit.style}, voice ${d.voice}`; }).join('\n');
  const lists: Record<string, () => string> = { characters: chars, moods: () => `  ${Object.keys(MOODS).join(', ')}`, gestures: () => `  ${Object.keys(GESTURES).filter(g => !POSE_NAMES.includes(g)).join(', ')}\n  also: ${[...ACTOR_ACTIONS, ...STAGE_ACTIONS].join(', ')}`, poses: () => `  ${POSE_NAMES.join(', ')}`, props: () => row(PROPS), worn: () => `  ${WORN.join(', ')}`, cards: () => `  ${CARD_STYLES.join(', ')}`, style: () => row(LOOKS), beats: () => `  ${BEATS.join(', ')}`, shapes: () => row(SHAPES), places: () => `${row(PLACES)}\n  time: ${TIME_NAMES.join(', ')}\n  weather: ${WEATHER_NAMES.join(', ')}`, sounds: () => `${row(SFX)}\n\n  background sounds:\n${row(AMBIENCE)}`, music: () => `  ${Object.keys(MUSIC_MOODS).join(', ')}`, camera: () => `  framing: ${FRAMINGS.join(', ')}\n  move: ${MOVES.join(', ')}`, voices: () => Object.entries(readJson<Record<string, { voice?: string; speed?: number; pitch?: number }>>(path.join(ROOT, 'settings', 'voices.json'))).filter(([k]) => !k.startsWith('_')).map(([k, v]) => `  ${k.padEnd(18)}${v.voice}, speed ${v.speed ?? 1}, pitch ${v.pitch ?? 0}`).join('\n'), looks: () => `  outfits: ${OUTFIT_STYLES.join(', ')}\n  hair: ${HAIR_STYLES.join(', ')}` };
  if (!lists[what]) throw new StudioError(`Show what?${what ? didYouMean(what, Object.keys(lists)) : ''} Choices: ${Object.keys(lists).join(', ')}`); log.info(lists[what]());
}

async function doctor() {
  let ok = true; const test = (n: string, fn: () => string) => { try { log.ok(`${n}: ${fn()}`); } catch (e) { ok = false; log.error(`${n}: ${(e as Error).message.split('\n').slice(0, 4).join('\n    ')}`); } };
  test('Node.js', () => { const v = process.versions.node; const [a, b] = v.split('.').map(Number); if (a < 22 || (a === 22 && b < 18)) throw new Error(`${v} is too old, version 22.18 or newer is needed (nvm install 22)`); return v; });
  test('FFmpeg', () => execFileSync(findTool('ffmpeg'), ['-version'], { encoding: 'utf8' }).split(' ')[2]); test('FFprobe', () => (findTool('ffprobe'), 'found'));
  test('Fonts', () => { loadFonts(); return 'Hindi fonts loaded'; }); test('Drawing', () => { const c = newCanvas(8, 8), x = c.getContext('2d'); x.fillStyle = '#f00'; x.fillRect(0, 0, 8, 8); if (c.data()[0] !== 255) throw new Error('the drawing library gives wrong colours'); return 'works'; });
  test('Voice tools', () => execFileSync(pythonPath(), ['-c', 'import importlib.metadata as m; print("Python package faster-whisper", m.version("faster-whisper"))'], { encoding: 'utf8' }).trim());
  test('Free voices', () => { const t = readTools(ROOT), all = VOICE_TOOLS.filter(v => !t.tools[v].paid).map(v => ({ name: t.tools[v].name, there: !missingFiles(ROOT, v, t).length })); return all.map(v => `${v.name} ${v.there ? 'is ready' : 'is not installed'}`).join(', ') + (all.every(v => v.there) ? '' : ' (only if you want to use it: part 3 of docs/OFFICE-SETUP.md)'); });
  test('Channels', () => listChannels().map(c => { const b = loadChannel(c).box; return `${c} (${Object.keys(b.pieces).length} things, ${Object.keys(b.places).length} place${Object.keys(b.places).length === 1 ? '' : 's'}, ${Object.keys(b.people).length} people)`; }).join(', ') || `none yet in ${rel(SKILLS)}`);
  test('Settings', () => { for (const f of fs.readdirSync(path.join(ROOT, 'settings'))) if (f.endsWith('.json')) readJson(path.join(ROOT, 'settings', f)); return 'all files can be read'; });
  const free = os.freemem() / 1e9; (free < 1.5 ? log.warn : log.ok)(`Memory: ${free.toFixed(1)} GB free of ${(os.totalmem() / 1e9).toFixed(1)} GB${free < 1.5 ? '. Close some programs before a final render' : ''}`);
  const st = fs.statfsSync(ROOT), disk = st.bavail * st.bsize / 1e9; (disk < 5 ? log.warn : log.ok)(`Disk: ${disk.toFixed(0)} GB free`); log.info(ok ? '\nEverything is ready.' : '\nFix the red lines, then run "studio doctor" again.'); if (!ok) process.exitCode = 1;
}

async function main() {
  switch (cmd) {
    case 'help': log.info(HELP); break;
    case 'doctor': await doctor(); break;
    case 'show': show(name); break;
    case 'character': { if (!name) throw new StudioError('Which character? See: studio show characters'); log.ok(`Picture: ${rel(characterSheet(name))}`); break; }
    case 'samples': { if (!name) throw new StudioError(`Which channel? Channels: ${listChannels().join(', ') || 'none yet'}`); const ch = loadChannel(name); for (const f of (ch.drawing === 'paint' ? drawPaintSamples : in3D(ch.drawing) ? drawClaySamples : drawSamples)(ch, rest.length ? rest : undefined)) log.ok(`Picture: ${rel(f)}`); if (ch.people === 'comic' && (!rest.length || rest.includes('near-poses'))) for (const f of drawComicSamples(ch)) log.ok(`Picture: ${rel(f)}`); if (ch.people === 'comic' && (!rest.length || rest.includes('near-turns'))) for (const f of drawTurnSamples(ch)) log.ok(`Picture: ${rel(f)}`); if (ch.people === 'comic' && (!rest.length || rest.includes('near-faces'))) for (const f of drawFaceSamples(ch)) log.ok(`Picture: ${rel(f)}`); if (!rest.length || rest.includes('cards')) { const f = cardSheet(name); if (f) log.ok(`Picture: ${rel(f)}`); } break; }
    case 'list': { log.info(`  channels: ${listChannels().map(c => `${c} (${loadChannel(c).name})`).join(', ') || 'none yet'}\n`); const all = listFilms(); if (!all.length) log.info('No films yet. Make one with: studio new my-film'); for (const n of all) { try { const f = loadFilm(n), v = cachedVoices(f), tl = buildTimeline(f, v, false); log.info(`  ${n.padEnd(22)}${f.spec.title}   ${tl.format}, ${fmtDur(tl.duration)}${v ? '' : ' (estimate)'}   approved: ${STAGES.filter(s => approval(f, s, tl) === 'yes').join(', ') || 'nothing yet'}`); } catch (e) { log.error(`${n}: ${(e as Error).message}`); } } break; }
    case 'new': { if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new StudioError('Give the film a short folder name with small English letters, numbers and -, for example: studio new purani-chitthi'); const ch = typeof opt.channel === 'string' ? loadChannel(opt.channel) : null, d = filmDir(name, ch?.id); if (fs.existsSync(d)) throw new StudioError(`${rel(d)} already exists. Nothing was changed.`); const shape = opt.shape as string | undefined; if (shape !== undefined && !SHAPES[shape]) throw new StudioError(`Story shape "${shape}" does not exist.${didYouMean(String(shape), Object.keys(SHAPES))} Choices: ${Object.keys(SHAPES).join(', ')}`); const ttl = typeof opt.title === 'string' ? opt.title : 'मेरी नई कहानी'; writeJson(path.join(d, 'film.json'), ch?.drawing === 'map' ? MAP_TEMPLATE(ttl, format() ?? ch.format ?? 'wide', ch) : ch?.drawing === 'paint' ? paintTemplate(ttl, format() ?? ch.format ?? 'wide', ch) : ch && in3D(ch.drawing) ? clayTemplate(ttl, format() ?? ch.format ?? 'wide', ch) : shape ? filmFromShape(shape, ttl, format() ?? 'short') : TEMPLATE(ttl, format() ?? 'wide')); ensureDir(path.join(d, 'voice', 'recorded')); ensureDir(path.join(d, 'assets')); log.ok(`Made ${rel(d)}. Edit film.json, then run: studio stills ${name}`); break; }
    case 'check': { const f = film(), issues = checkFilm(f), ok = report(issues); if (ok) { log.ok(`Script is valid: ${f.spec.scenes.length} scenes, ${f.spec.scenes.reduce((s, x) => s + x.shots.length, 0)} shots, about ${fmtDur(buildTimeline(f, cachedVoices(f), false).duration)}`); if (!issues.some(i => i.rights)) log.ok('Copyright: no outside files without a licence, no protected names from the list'); pictures(f); likeness(f); } else process.exitCode = 1; break; }
    case 'story': { const f = film(); mustPass(f); const tl = buildTimeline(f, cachedVoices(f), false), r = storyReport(f, tl); log.info(`\n  ${f.spec.title}   ${fmtDur(tl.duration)}, ${tl.shots.length} shots\n`); for (const m of r.map) log.info(`  ${fmtTime(m.at).padStart(7)}  ${m.beat.padEnd(9)} ${m.shot.padEnd(10)} ${m.dur.toFixed(1).padStart(4)} s  ${m.words}`); log.info(''); for (const p of r.points) (p.ok ? log.ok : log.warn)(`${p.name}  ${p.got}/${p.of}${p.ok ? '' : `\n     ${p.tip}`}`); log.info(`\n  Story shape: ${r.score} of 100. One picture stays ${r.pace.mean.toFixed(1)} s on average, ${Math.round(r.pace.close * 100)}% are close faces, people speak ${Math.round(r.pace.people * 100)}% of the words.\n  This measures timing and shape. Only you can say if the story touches the heart.`); break; }
    case 'stills': { const f = film(); mustPass(f); const tl = buildTimeline(f, cachedVoices(f)); pictures(f, tl, typeof opt.shot === 'string' ? opt.shot.split(',') : undefined); log.ok(`Picture: ${rel(tileStills(f, tl, typeof opt.shot === 'string' ? opt.shot.split(',') : undefined))}`); break; }
    case 'preview': await make('preview'); break;
    case 'final': await make('final'); break;
    case 'versions': versions(); break;
    case 'back': { const f = film(), n = Number(rest[0]); if (!Number.isInteger(n)) throw new StudioError(`Back to which version? See: studio versions ${f.name}`); const b = goBack(f.dir, n); if (Object.keys(readBook(f.dir).people).length) putIntoFilm(f.dir, SKILLS); log.ok(`The film is as in version ${n} again. This is version ${b.version.n} now.`); if (b.aside) log.info(`  Your newer texts that were in no version lie in ${rel(b.aside)}`); break; }
    case 'review': { const f = film(), tl = buildTimeline(f, cachedVoices(f), false); if (!fs.existsSync(f.paths.renders) || !fs.readdirSync(f.paths.renders).some(x => x.endsWith('.mp4') && x.includes(tl.format))) throw new StudioError(`Nothing to watch yet. Run: studio preview ${f.name}`); const url = await startReview(f, tl, opt.port ? Number(opt.port) : 4310); log.ok(`Open ${url} in your browser. Press Ctrl+C here when you are finished.`); break; }
    case 'note': { const f = film(), text = rest.join(' ').trim(); if (!text) { for (const n of readNotes(f)) log.info(`  ${n.time.slice(0, 10)}  ${(n.shot ?? '').padEnd(6)} ${n.at !== undefined ? fmtTime(n.at) : ''}  ${n.text}`); break; } addNote(f, { text, shot: typeof opt.shot === 'string' ? opt.shot : undefined }, !!opt.always); log.ok(opt.always ? 'Saved here and in lessons.md for every future film' : 'Note saved'); break; }
    case 'listen': { const f = film(); mustPass(f); const v = await makeVoices(f), tl = buildTimeline(f, v), a = await buildAudio(f, tl); log.step('Listening to every line'); const h = await listen(f, tl, a); for (const x of h) { const l = tl.lines.find(q => q.id === x.id)!; (x.error > 0.35 || x.off?.length ? log.warn : log.ok)(`${x.id}  ${Math.round((1 - x.error) * 100)}% understood${x.off?.length ? `, not heard: ${x.off.join(', ')}` : ''}${x.error > 0.15 || x.off?.length ? `\n     script: ${l.text}\n     heard:  ${x.heard}` : ''}`); } log.info(`\nThe recogniser also makes mistakes, so trust your ears first. If a word really sounds wrong, repair it once for every video, on the page "Voices" or with: studio voice ${f.name} word "<word>" "<how it sounds>"`); break; }
    case 'approve': { const stage = rest[0] as Stage; if (!STAGES.includes(stage)) throw new StudioError(`Approve what? ${STAGES.join(', ')}`); const f = film(), v = cachedVoices(f), tl = stage === 'story' ? null : buildTimeline(f, v); if (tl?.draft) throw new StudioError(`Make the video first: studio ${stage} ${f.name}`); if (tl && !lastQc(f, tl, stage as Quality)?.passed) throw new StudioError(`There is no ${stage} video that passed the quality check. Run: studio ${stage} ${f.name}`); approve(f, stage, tl); log.ok(`Approved: ${stage}${tl ? ` (${tl.format})` : ''}. If the film changes later, you will be asked again.`); break; }
    case 'export': {
      const f = film(), tl = buildTimeline(f, cachedVoices(f)), stop: string[] = []; if (!report(checkFilm(f))) stop.push('the script or the rights have errors'); if (checkRights(f).some(i => i.level === 'error')) stop.push('copyright problems must be solved'); if (likeness(f) > 0.5) stop.push('it is too close to another film on the channel');
      const q = lastQc(f, tl, 'final'), a = approval(f, 'final', tl), file = path.join(f.paths.renders, `${path.basename(f.dir)}-${f.tag}-final.mp4`); if (!q || !fs.existsSync(file)) stop.push(`there is no final video (studio final ${f.name})`); else if (!q.passed) stop.push('the final video did not pass the quality check'); if (a !== 'yes') stop.push(a === 'changed' ? 'the film changed after you approved it: render, watch and approve again' : `you have not approved it yet (studio approve ${f.name} final)`);
      if (stop.length) throw new StudioError(`Not exported:\n  - ${stop.join('\n  - ')}`); const audio = await buildAudio(f, tl), fresh = await inspect(f, tl, file, 'final', audio); if (!fresh.passed) { printReport(fresh); throw new StudioError('The video file did not pass inspection. Render it again.'); } log.ok(`Upload folder: ${rel(exportFilm(f, tl, file))}`); break;
    }
    case 'write': await write(pos.slice(1), opt); break;
    case 'voice': await voiceCommand(name, rest, opt); break;
    case 'clean': { const f = film(), tls = (['wide', 'short'] as Format[]).flatMap(x => (usesBox(f.drawing) ? [f.drawing] : ['soft' as const, 'ink' as const]).map(d => loadFilm(name, { format: x, drawing: d }))).map(g => { return buildTimeline(g, cachedVoices(g), false); }); log.ok(`Freed ${(cleanCache(f, tls) / 1e6).toFixed(0)} MB`); const old = cleanStore(); if (old) log.ok(`Threw away ${old} painted places that nobody used for a month`); break; }
    default: { const all = ['doctor', 'new', 'list', 'show', 'character', 'samples', 'write', 'voice', 'check', 'story', 'stills', 'preview', 'final', 'versions', 'back', 'review', 'note', 'listen', 'approve', 'export', 'clean', 'help']; throw new StudioError(`Unknown command "${cmd}".${didYouMean(cmd, all)} Run "studio help".`); }
  }
}
main().catch(e => { if (e instanceof StudioError) log.error(e.message); else console.error(e); process.exitCode = 1; });
