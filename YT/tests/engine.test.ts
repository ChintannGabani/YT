// Run with: npm test     Checks the engine's promises, not the taste of a film.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { checkFilm } from '../engine/checks.ts';
import { filmDir, loadFilm } from '../engine/film.ts';
import { buildTimeline, estimateLine, resolveAnchor, type VoiceResult } from '../engine/timeline.ts';
import { compareFilms } from '../engine/originality.ts';
import { approval, approve, srt } from '../engine/publish.ts';
import { Renderer, makePuppets, planAll } from '../engine/frame.ts';
import { captionPages } from '../engine/text.ts';
import { actorFrame, planShot, stepEvents } from '../engine/motion.ts';
import { solve } from '../library/characters/model.ts';
import { GESTURES, MOODS, POSE_NAMES } from '../library/characters/acting.ts';
import { PROPS } from '../library/props/index.ts';
import { PLACES, TIME_NAMES, WEATHER_NAMES } from '../library/places/index.ts';
import { AMBIENCE, SFX, ambienceLoop, playSfx } from '../engine/audio/sfx.ts';
import { MUSIC_MOODS, compose } from '../engine/audio/music.ts';
import { makeBus, type Bus } from '../engine/audio/synth.ts';
import { sha, writeJson } from '../engine/util.ts';
import type { FilmSpec } from '../engine/types.ts';

const NAME = '_test', quiet = () => ({ open: 0.4, wide: 0.5, round: 0 });
const base = (): FilmSpec => ({
  schema: 1, title: 'परीक्षा', language: 'hi', logline: 'एक लड़का माँ को सच बताता है', titleCard: false, cast: { raju: { character: 'raju' }, maa: { character: 'maa' } },
  scenes: [{ id: 'a', place: { type: 'room', time: 'night' }, mood: 'tender', shots: [
    { id: 'a1', camera: { framing: 'wide' }, actors: [{ who: 'raju', x: 0.3, facing: 'right' }, { who: 'maa', x: 0.7, facing: 'left' }], lines: [{ who: 'raju', text: 'माँ, मुझे कुछ बताना है, पर मुझे बहुत डर लग रहा है।' }, { who: 'maa', text: 'बोल बेटा।' }], actions: [{ at: 0, who: 'raju', do: 'walk', to: 0.5 }, { at: 'L2.end+0.1', who: 'maa', do: 'nod' }] },
    { id: 'a2', camera: { framing: 'close', focus: 'raju' }, actors: [{ who: 'raju' }], seconds: 2 }] }],
});
const load = (change: (s: FilmSpec) => void = () => {}) => { const s = base(); change(s); writeJson(path.join(filmDir(NAME), 'film.json'), s); return loadFilm(NAME); };
const clean = () => fs.rmSync(filmDir(NAME), { recursive: true, force: true });
before(clean); after(clean);
const energy = (b: Bus) => { let s = 0, bad = 0; for (let i = 0; i < b.n; i++) { if (!Number.isFinite(b.L[i]) || !Number.isFinite(b.R[i])) bad++; s += b.L[i] ** 2 + b.R[i] ** 2; } assert.equal(bad, 0, 'broken samples'); return Math.sqrt(s / b.n / 2); };

test('shots follow each other with no gap and every line fits inside its shot', () => {
  const tl = buildTimeline(load(), null, false); let next = 0;
  for (const s of tl.shots) { assert.equal(s.startFrame, next); next += s.frames; for (const l of s.lines) { assert.ok(l.start >= s.start && l.end <= s.start + s.dur + 1e-6, l.id); } }
  assert.equal(tl.frames, next); assert.ok(tl.lines[1].start > tl.lines[0].end);
});
test('the voice decides the length of a shot', () => {
  const f = load(), v = (d: number) => new Map<string, VoiceResult>(f.spec.scenes[0].shots[0].lines!.map(l => [l.id!, { key: 'k', duration: d, words: estimateLine(l.text).words, wav: '', mouth: '', recorded: false }]));
  assert.ok(Math.abs(buildTimeline(f, v(5), false).shots[0].dur - buildTimeline(f, v(3), false).shots[0].dur - 4) < 0.1);
});
test('anchors point at the right moment', () => {
  const s = buildTimeline(load(), null, false).shots[0], at = (a: string | number) => resolveAnchor(a, s.dur, s.lines, s.start, 'test');
  assert.equal(at(1.5), 1.5); assert.ok(Math.abs(at('end-1') - (s.dur - 1)) < 1e-9); assert.ok(Math.abs(at('L2.end+0.1') - (s.lines[1].end - s.start + 0.1)) < 1e-9); assert.ok(at('L1.w3') > at('L1')); assert.throws(() => at('L9')); assert.throws(() => at('soon'));
});
test('a changed shot is redrawn and an untouched one is reused', () => {
  const a = buildTimeline(load(), null, false), b = buildTimeline(load(s => { s.scenes[0].shots[1].camera!.framing = 'medium'; }), null, false);
  assert.equal(a.shots[0].hash, b.shots[0].hash); assert.notEqual(a.shots[1].hash, b.shots[1].hash);
  const c = buildTimeline(load(s => { s.scenes[0].shots[0].actions![0].to = 0.45; }), null, false); assert.notEqual(a.shots[1].hash, c.shots[1].hash, 'the next shot starts where the actor stopped');
});
test('script mistakes are found and explained', () => {
  const errs = (c: (s: FilmSpec) => void) => checkFilm(load(c)).filter(i => i.level === 'error').map(i => i.text).join('\n');
  assert.equal(errs(() => {}), ''); const shot = (s: FilmSpec) => s.scenes[0].shots[0];
  assert.match(errs(s => { shot(s).actions![1].do = 'nodd'; }), /Did you mean "nod"/); assert.match(errs(s => { shot(s).lines![0].who = 'rajuu'; }), /Did you mean "raju"/); assert.match(errs(s => { s.scenes[0].place.type = 'moon'; }), /does not exist/);
  assert.match(errs(s => { shot(s).camera!.focus = 'kaka'; }), /not in this shot/); assert.match(errs(s => { shot(s).actions![0].at = 'L7'; }), /not in this shot/); assert.match(errs(s => { (shot(s) as unknown as Record<string, unknown>).lenght = 3; }), /not a known setting/);
});
test('copyright guard stops protected names and files without a licence', () => {
  const bad = (c: (s: FilmSpec) => void) => checkFilm(load(c)).filter(i => i.rights && i.level === 'error').length;
  assert.equal(bad(() => {}), 0); assert.equal(bad(s => { s.scenes[0].shots[0].lines![0].text = 'मैं डोरेमॉन जैसा हूँ।'; }), 1); assert.equal(bad(s => { s.title = 'Spider-Man की कहानी'; }), 1);
  fs.mkdirSync(path.join(filmDir(NAME), 'assets'), { recursive: true }); fs.writeFileSync(path.join(filmDir(NAME), 'assets', 'song.mp3'), 'x');
  assert.equal(bad(() => {}), 1, 'no rights entry'); assert.equal(bad(s => { s.rights = [{ file: 'assets/song.mp3', source: 'a site', license: 'CC BY-NC', commercial: false }]; }), 1, 'not for commercial use'); assert.equal(bad(s => { s.rights = [{ file: 'assets/song.mp3', source: 'a site', license: 'CC0', commercial: true }]; }), 0);
  fs.rmSync(path.join(filmDir(NAME), 'assets'), { recursive: true });
});
test('originality: a copy is caught, different films are not', () => {
  const a = load(), copy = { ...load(), name: 'copy' }; assert.ok(compareFilms(a, copy).score > 0.8); const x = loadFilm('aadhi-chhatri'), y = loadFilm('aakhri-diya'), d = compareFilms(x, y); assert.ok(d.score < 0.25, `score ${d.score}`);
});
test('captions keep every word and never need more than two rows', () => {
  for (const f of ['wide', 'short'] as const) for (const l of buildTimeline(load(), null, false).lines) { const p = captionPages(l, f, 50); assert.equal(p.flatMap(q => q.lines.flat().map(w => w.w)).join(' '), l.text); assert.ok(p.every(q => q.lines.length <= 2)); for (let i = 1; i < p.length; i++) assert.ok(p[i].start >= p[i - 1].start); }
  const f = load(), t = srt(f, buildTimeline(f, null, false)); assert.match(t, /^1\n00:00:0\d,\d{3} --> 00:00:0\d,\d{3}\n/);
});
test('walking feet stay on the ground instead of sliding', () => {
  const f = load(), p = makePuppets(f).raju, g = { y: () => 0, s: () => 1, surface: 'mud' }, shot = { ...buildTimeline(f, null, false).shots[0], lines: [], dur: 6, actions: [{ at: 0, t: 0, who: 'raju', do: 'walk', to: 0.9 }], spec: { id: 'w', actors: [{ who: 'raju', x: 0.1, facing: 'right' as const }] } }, plans = planShot(shot, { raju: p }, g), slips: number[] = []; let prev: { near: number; far: number; low: string } | null = null;
  const end = plans[0].moves[0].t1; for (let t = 0.6; t < end - 0.6; t += 1 / 24) { const a = actorFrame(plans[0], { t, ground: g, plans, mouth: quiet, wet: false }), s = solve(p.b, a.rig), now = { near: a.x + s.ankle.near.x, far: a.x + s.ankle.far.x, low: s.ankle.near.y > s.ankle.far.y ? 'near' : 'far' }; if (prev && prev.low === now.low) slips.push(Math.abs(now[now.low as 'near'] - prev[now.low as 'near'])); prev = now; }
  const speed = (0.8 * 1920) / (end - 0.35) / 24, mean = slips.reduce((x, y) => x + y, 0) / slips.length; assert.ok(mean < speed * 0.3, `the standing foot moves ${mean.toFixed(1)} px per frame while the body moves ${speed.toFixed(1)}`); assert.ok(stepEvents(plans).length >= 5, 'footstep sounds');
});
test('every mood, gesture, pose and prop can be drawn on every body', () => {
  const f = load(s => { s.cast = { raju: { character: 'raju' }, maa: { character: 'maa' }, kaka: { character: 'kaka' }, arjun: { character: 'arjun' } }; }), puppets = makePuppets(f), g = { y: () => 0, s: () => 1, surface: 'mud' };
  for (const who of Object.keys(puppets)) for (const [kind, names] of Object.entries({ mood: Object.keys(MOODS), pose: POSE_NAMES, hold: Object.keys(PROPS), do: Object.keys(GESTURES) })) for (const n of names) {
    const shot = { ...buildTimeline(f, null, false).shots[1], lines: [], actions: kind === 'do' ? [{ at: 0.2, t: 0.2, who, do: n }] : [], spec: { id: 'x', actors: [{ who, ...(kind === 'do' ? {} : { [kind]: n }) }] } }, plans = planShot(shot, puppets, g);
    for (const t of [0.1, 0.5, 1]) { const a = actorFrame(plans[0], { t, ground: g, plans, mouth: quiet, wet: false }), s = solve(puppets[who].b, a.rig); for (const v of [s.head.x, s.head.y, s.hand.near.x, s.hand.far.y, s.ankle.near.y]) assert.ok(Number.isFinite(v), `${who} ${kind} ${n}`); assert.ok(Math.max(s.ankle.near.y, s.ankle.far.y) < 8, `${who} ${kind} ${n}: feet below the floor`); }
  }
});
test('every place, time and weather draws a picture, and the same frame is always identical', () => {
  for (const type of Object.keys(PLACES)) for (const [time, weather] of [...TIME_NAMES.map(t => [t, 'clear']), ...WEATHER_NAMES.map(w => ['night', w])]) { const f = load(s => { s.scenes[0].place = { type, time: time as 'day', weather: weather as 'clear' }; s.scenes[0].shots = [s.scenes[0].shots[1]]; s.scenes[0].shots[0].seconds = 1; }), tl = buildTimeline(f, null, false), d = new Renderer(f, tl, 'preview', quiet).render(8).data(); let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 4004) { lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); } assert.ok(hi - lo > 25, `${type} ${time} ${weather} looks empty`); }
  const f = load(), tl = buildTimeline(f, null, false), one = () => sha(Buffer.from(new Renderer(f, tl, 'preview', quiet).render(30).data())); assert.equal(one(), one()); assert.equal(planAll(f, tl).length, tl.shots.length);
});
test('every sound and every music mood makes real, clean sound', () => {
  for (const n of Object.keys(SFX)) { const o = { dry: makeBus(7), wet: makeBus(7) }; playSfx(n, o, 0.1); const e = energy(o.dry); assert.ok(e > 1e-5 && e < 0.5, `${n}: ${e}`); }
  for (const n of Object.keys(AMBIENCE)) { const b = ambienceLoop(n), e = 20 * Math.log10(energy(b)); assert.ok(Math.abs(e - AMBIENCE[n].level) < 0.5, `${n}: ${e}`); assert.ok(Math.abs(b.L[0] - b.L[b.n - 1]) < 0.2, `${n} loop seam`); }
  for (const mood of Object.keys(MUSIC_MOODS)) { const o = { dry: makeBus(16), wet: makeBus(16) }; compose({ o, dur: 12, mood, spec: {}, filmSeed: 'x', speech: [[3, 5]], sceneIndex: 0 }); assert.ok(energy(o.dry) > 1e-4, mood); }
});
test('an approval stops counting when the film changes', () => {
  const f = load(); assert.equal(approval(f, 'story', null), 'no'); approve(f, 'story', null); assert.equal(approval(f, 'story', null), 'yes'); assert.equal(approval(load(s => { s.scenes[0].shots[0].lines![0].text = 'माँ, कुछ नहीं।'; }), 'story', null), 'changed');
});
