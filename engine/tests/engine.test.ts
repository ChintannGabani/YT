// Run with: npm test     Checks the engine's promises, not the taste of a film.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { checkFilm } from '../src/checks.ts';
import { filmDir, loadFilm } from '../src/film.ts';
import { buildTimeline, estimateLine, resolveAnchor, type VoiceResult } from '../src/timeline.ts';
import { compareFilms } from '../src/originality.ts';
import { approval, approve, srt } from '../src/publish.ts';
import { Renderer, makePuppets, planAll } from '../src/frame.ts';
import { captionPages } from '../src/text.ts';
import { actorFrame, planShot, stepEvents } from '../src/motion.ts';
import { solve } from '../library/characters/model.ts';
import { GESTURES, MOODS, POSE_NAMES } from '../library/characters/acting.ts';
import { FEELINGS } from '../library/characters/feeling.ts';
import { checkPictures } from '../src/pictures.ts';
import { PROPS } from '../library/props/index.ts';
import { PLACES, TIME_NAMES, WEATHER_NAMES } from '../library/places/index.ts';
import { INK_PLACES } from '../library/ink/places.ts';
import { drawInkCharacter } from '../library/ink/people.ts';
import { inkPalette } from '../library/ink/palette.ts';
import { Pen } from '../library/ink/pen.ts';
import { newCanvas } from '../src/draw.ts';
import { AMBIENCE, SFX, ambienceLoop, lifeSounds, playSfx } from '../src/audio/sfx.ts';
import { SAMPLES, SOUNDS_DIR, useSounds } from '../src/audio/samples.ts';
import { sampleOf } from '../src/audio/samples.ts';
import { MUSIC_MOODS, compose } from '../src/audio/music.ts';
import { makeBus, type Bus } from '../src/audio/synth.ts';
import { putInPlace } from '../src/render.ts';
import { sha, writeJson } from '../src/util.ts';
import type { FilmSpec } from '../src/types.ts';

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
/** Node gives back the memory of old pictures only between two tasks. Without this pause a loop over all places needs more than 9 GB. */
const breathe = () => new Promise<void>(ok => setImmediate(ok));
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
test('in a hug the tall person kneels, the other one comes close and the arms reach the back', () => {
  const f = load(s => { s.cast = { arjun: { character: 'arjun' }, meena: { character: 'meena' }, maa: { character: 'maa' } }; }), puppets = makePuppets(f), g = { y: () => 0, s: () => 1, surface: 'mud' };
  for (const [who, to, kneels] of [['meena', 'arjun', 1], ['arjun', 'meena', 1], ['maa', 'arjun', 0]] as const) {
    const shot = { ...buildTimeline(f, null, false).shots[1], lines: [], dur: 6, actions: [{ at: 0.2, t: 0.2, who, do: 'hug', to, dur: 4 }], spec: { id: 'h', actors: [{ who: to, x: 0.3 }, { who, x: 0.6 }] } }, plans = planShot(shot, puppets, g), at = plans[0].hugs[0].t + 1.5;
    const [O, P] = plans.map(p => actorFrame(p, { t: at, ground: g, plans, mouth: quiet, wet: false })), big = O.over ? O : P, small = O.over ? P : O, sk = solve(big.puppet.b, big.rig), hand = big.x + sk.hand.near.x * big.facing;
    assert.equal(Math.max(O.rig.kneel ?? 0, P.rig.kneel ?? 0), kneels, `${who} ${to}: kneeling`); assert.ok(Math.abs(O.x - P.x) < 190, `${who} ${to}: too far apart`); assert.notEqual(O.facing, P.facing);
    assert.ok(Math.abs(hand - small.x) < small.puppet.b.shW * 1.2, `${who} ${to}: the hand is not on the other one's back`); assert.ok(Math.max(sk.knee.near.y, sk.ankle.near.y) < 8, 'nothing below the floor');
  }
});
/** One or two people on an empty floor, for looking at movement. */
function stage(actors: object[], actions: object[] = [], dur = 6, speech: { who: string; start: number; end: number }[] = []) {
  const f = load(s => { s.cast = { arjun: { character: 'arjun' }, meena: { character: 'meena' }, kaka: { character: 'kaka' } }; }), puppets = makePuppets(f), g = { y: () => 0, s: () => 1, surface: 'mud' };
  const lines = speech.map((q, i) => ({ id: `l${i}`, who: q.who, text: 'a', start: q.start, end: q.end, words: [] })), shot = { ...buildTimeline(f, null, false).shots[1], start: 0, lines, dur, actions: actions.map(a => ({ t: (a as { at: number }).at, ...a })), spec: { id: 'm', actors } }, plans = planShot(shot as never, puppets, g);
  return { plans, puppets, at: (t: number, i = 0) => { const a = actorFrame(plans[i], { t, ground: g, plans, mouth: quiet, wet: false }), k = solve(a.puppet.b, a.rig), X = (p: { x: number; y: number }) => [a.x + p.x * a.scale * a.facing, p.y * a.scale]; return { a, H: a.puppet.b.headRy * a.scale, near: X(k.hand.near), far: X(k.hand.far), head: X(k.head), feet: [X(k.ankle.near), X(k.ankle.far)] }; } };
}
const gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
test('a standing person never stands still, but the feet do not slide', () => {
  for (const mood of Object.keys(MOODS)) { const s = stage([{ who: 'arjun', x: 0.5, mood }]), a = s.at(1); let slide = 0, life = 0; for (let t = 1; t < 6; t += 1 / 15) { const b = s.at(t); slide = Math.max(slide, gap(a.feet[0], b.feet[0]), gap(a.feet[1], b.feet[1])); life = Math.max(life, gap(a.head, b.head)); } assert.ok(slide < 4, `${mood}: a foot slides ${slide.toFixed(1)} px`); assert.ok(life > 3, `${mood}: like a statue (${life.toFixed(1)} px)`); }
});
test('every feeling has its own body, also without the face', () => {
  assert.deepEqual(Object.keys(FEELINGS).sort(), Object.keys(MOODS).sort()); const seen = new Map<string, string>();
  for (const mood of Object.keys(MOODS)) { const q = stage([{ who: 'arjun', x: 0.5, mood }]).at(0.2), key = [...q.near, ...q.far, ...q.head].map(v => Math.round(v / 6)).join(); assert.ok(!seen.has(key), `${mood} stands exactly like ${seen.get(key)}`); seen.set(key, mood); }
});
test('arms, heads and feet never jump: feelings that change, every gesture, sitting down, taking things', () => {
  const runs: [string, object[]][] = [...Object.keys(GESTURES).map(d => [d, [{ at: 1, who: 'arjun', do: d }]] as [string, object[]]), ...Object.keys(MOODS).map(m => [`mood ${m}`, [{ at: 1, who: 'arjun', do: 'mood', name: m }]] as [string, object[]]), ['sit and stand', [{ at: 0.6, who: 'arjun', do: 'sit' }, { at: 2.4, who: 'arjun', do: 'stand' }]], ['hold and drop', [{ at: 0.6, who: 'arjun', do: 'hold', prop: 'letter' }, { at: 2.2, who: 'arjun', do: 'drop' }]]];
  for (const [name, actions] of runs) { const s = stage([{ who: 'arjun', x: 0.5 }], actions, 4); let old = s.at(0); for (let t = 1 / 15; t < 4; t += 1 / 15) { const q = s.at(t); for (const [k, lim] of [['near', 2.6], ['far', 2.6], ['head', 0.8]] as const) assert.ok(gap(q[k], old[k]) / q.H < lim, `${name}: ${k} jumps ${(gap(q[k], old[k]) / q.H).toFixed(1)} heads at ${t.toFixed(2)} s`); old = q; } }
});
test('when the other one starts to talk, the eyes go first and the head follows softly', () => {
  const s = stage([{ who: 'arjun', x: 0.3, facing: 'right' }, { who: 'meena', x: 0.6, facing: 'left' }], [], 5, [{ who: 'meena', start: 2, end: 3.5 }]), t0 = s.plans[0].gaze.find(g => g.look && g.t > 1)!.t, eye = (t: number) => s.at(t).a.rig.face.lookX, turn = (t: number) => s.at(t).a.rig.head.turn;
  const part = (f: (t: number) => number, t: number) => (f(t0 + t) - f(t0 - 0.02)) / (f(t0 + 0.7) - f(t0 - 0.02)); assert.ok(part(eye, 0.12) > part(turn, 0.12) + 0.2, 'eyes before head'); assert.ok(Math.abs(turn(t0 + 0.02) - turn(t0 - 0.02)) < 0.05, 'the head does not snap');
});
test('a thing is handed over from hand to hand', () => {
  for (const [who, to] of [['meena', 'arjun'], ['arjun', 'meena'], ['kaka', 'arjun']]) { const s = stage([{ who, x: 0.4, facing: 'right', hold: 'letter' }, { who: to, x: 0.55, facing: 'left' }], [{ at: 0.5, who, do: 'give', to, prop: 'letter' }], 4), d = gap(s.at(1.24).far, s.at(1.24, 1).far) / s.at(1.24).H; assert.ok(d < 1.3, `${who} to ${to}: the hands are ${d.toFixed(1)} heads apart`); assert.equal(s.at(1.3, 1).a.rig.props.far, 'letter'); }
});
test('hair and clothes come to rest later than the body', () => {
  const s = stage([{ who: 'meena', x: 0.2, facing: 'right' }], [{ at: 0.2, who: 'meena', do: 'run', to: 0.6 }], 6), end = s.plans[0].moves[0].t1, sway = Array.from({ length: 12 }, (_, i) => s.at(end + i / 15).a.rig.sway), rest = s.at(end + 2.2).a.rig.sway; assert.ok(Math.max(...sway) - Math.min(...sway) > 0.8, 'it swings after the stop'); assert.ok(Math.abs(rest) < 0.9, `and comes to rest (${rest.toFixed(2)})`);
});
test('the picture check finds a cut face, words on a face, a hidden speaker and two shots that look the same', () => {
  const kinds = (shots: object[]) => { const f = load(s => { s.format = 'short'; s.titleCard = false; s.endCard = undefined; s.cast = { arjun: { character: 'arjun' }, meena: { character: 'meena' } }; s.scenes = [{ id: 'a', place: { type: 'village' }, shots }] as never; }); return checkPictures(f, buildTimeline(f, null, false)).map(x => `${x.shot}:${x.kind}`); };
  const talk = [{ who: 'meena', text: 'मुझे अभी यह चिट्ठी पढ़नी है चाचा।' }], two = [{ who: 'arjun', x: 0.4, facing: 'right' }, { who: 'meena', x: 0.6, facing: 'left' }];
  assert.deepEqual(kinds([{ id: 'ok', camera: { framing: 'full', focus: ['arjun', 'meena'] }, actors: two, lines: talk }]), []);
  assert.ok(kinds([{ id: 'x', camera: { framing: 'close', focus: 'arjun' }, actors: [two[0], { who: 'meena', x: 0.9, facing: 'left' }], lines: talk }]).includes('x:hidden-speaker'));
  assert.ok(kinds([{ id: 'x', seconds: 3, camera: { framing: 'close', focus: { x: 0.46, y: 0.45 }, move: 'static' }, actors: [{ who: 'arjun', x: 0.4 }] }].map(s => ({ ...s, camera: { ...s.camera, framing: 'wide', focus: { x: 0.4 + 0.41 * 9 / 16 * 1400 / 1920 / 0.82, y: 0.5 } } }))).includes('x:cut-face'));
  assert.ok(kinds([{ id: 'x', seconds: 4, camera: { framing: 'close', focus: 'arjun' }, actors: [{ who: 'arjun', x: 0.4 }], actions: [{ at: 0.5, do: 'card', text: 'पुराना घाट', y: 0.42, dur: 2 }] }]).includes('x:words-on-face'));
  assert.ok(kinds(['x', 'y'].map(id => ({ id, seconds: 2, camera: { framing: 'full', focus: ['arjun', 'meena'], move: 'static' }, actors: two }))).includes('y:same-picture'));
});
test('every place, time and weather draws a picture, and the same frame is always identical', async () => {
  for (const type of Object.keys(PLACES)) for (const [time, weather] of [...TIME_NAMES.map(t => [t, 'clear']), ...WEATHER_NAMES.map(w => ['night', w])]) { const f = load(s => { s.scenes[0].place = { type, time: time as 'day', weather: weather as 'clear' }; s.scenes[0].shots = [s.scenes[0].shots[1]]; s.scenes[0].shots[0].seconds = 1; }), tl = buildTimeline(f, null, false), d = new Renderer(f, tl, 'preview', quiet).render(8).data(); let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 4004) { lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); } assert.ok(hi - lo > 25, `${type} ${time} ${weather} looks empty`); await breathe(); }
  const f = load(), tl = buildTimeline(f, null, false), one = () => sha(Buffer.from(new Renderer(f, tl, 'preview', quiet).render(30).data())); assert.equal(one(), one()); assert.equal(planAll(f, tl).length, tl.shots.length);
});
test('ink style: own file names, own approvals, and a place without an ink drawing is a clear mistake', () => {
  const soft = load(), ink = loadFilm(NAME, { drawing: 'ink' }), a = buildTimeline(soft, null, false), b = buildTimeline(ink, null, false); assert.equal(soft.drawing, 'soft'); assert.notEqual(soft.tag, ink.tag); assert.notEqual(a.shots[0].hash, b.shots[0].hash); assert.equal(a.duration, b.duration, 'both styles have the same timing');
  approve(ink, 'preview', b); assert.equal(approval(ink, 'preview', b), 'yes'); assert.equal(approval(soft, 'preview', a), 'no', 'a yes for one style is not a yes for the other');
  const bad = load(s => { s.drawing = 'ink'; s.scenes[0].place = { type: 'forest' }; }); assert.match(checkFilm(bad).filter(i => i.level === 'error').map(i => i.text).join(), /ink style has no "forest"/);
});
test('ink style: every place, time and weather draws a picture, and the same frame is always identical', async () => {
  for (const type of Object.keys(INK_PLACES)) for (const [time, weather] of [...TIME_NAMES.map(t => [t, 'clear']), ...WEATHER_NAMES.map(w => ['night', w])]) { const f = load(s => { s.drawing = 'ink'; s.scenes[0].place = { type, time: time as 'day', weather: weather as 'clear' }; s.scenes[0].shots = [s.scenes[0].shots[1]]; s.scenes[0].shots[0].seconds = 1; }), d = new Renderer(f, buildTimeline(f, null, false), 'preview', quiet).render(8).data(); let lo = 255, hi = 0; for (let i = 0; i < d.length; i += 4004) { lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); } assert.ok(hi - lo > 25, `${type} ${time} ${weather} looks empty`); await breathe(); }
  const f = load(s => { s.drawing = 'ink'; }), tl = buildTimeline(f, null, false), one = (n: number, first = n) => { const r = new Renderer(f, tl, 'preview', quiet); r.render(first); return sha(Buffer.from(r.render(n).data())); }; assert.equal(one(30), one(30)); assert.equal(one(30), one(30, 4), 'a frame does not depend on the frames before it');
});
test('ink style: every character with every mood, gesture, pose and prop can be drawn', () => {
  const ids = fs.readdirSync(path.join(import.meta.dirname, '..', 'library', 'characters')).filter(n => n.endsWith('.json')).map(n => n.slice(0, -5)), g = { y: () => 0, s: () => 1, surface: 'mud' }, all: [string, string][] = Object.entries({ mood: Object.keys(MOODS), pose: POSE_NAMES, hold: Object.keys(PROPS), do: Object.keys(GESTURES) }).flatMap(([k, ns]) => ns.map(n => [k, n] as [string, string]));
  const f = load(s => { s.drawing = 'ink'; s.cast = Object.fromEntries(ids.map(id => [id, { character: id }])); s.scenes[0].shots = [{ id: 'x', actors: [{ who: ids[0] }], seconds: 2 }]; }), puppets = makePuppets(f), tl = buildTimeline(f, null, false), pal = inkPalette({ type: 'village', time: 'evening' }), W = 200, H = 260;
  ids.forEach((who, k) => all.forEach(([kind, n], j) => { if ((j + k) % 4) return; // each person gets a quarter, together they cover everything
    const shot = { ...tl.shots[0], lines: [], actions: kind === 'do' ? [{ at: 0.2, t: 0.2, who, do: n }] : [], spec: { id: 'x', actors: [{ who, ...(kind === 'do' ? {} : { [kind]: n }) }] } }, plans = planShot(shot, puppets, g), a = actorFrame(plans[0], { t: 0.7, ground: g, plans, mouth: quiet, wet: false }), cv = newCanvas(W, H), c = cv.getContext('2d'); c.translate(W / 2, H - 14); c.scale(0.36, 0.36);
    drawInkCharacter(new Pen(c, { scale: 0.7, ink: pal.K }), puppets[who], a.rig, 0.7, pal); const d = cv.data(); let on = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) on++; assert.ok(on > 900, `${who} ${kind} ${n}: hardly anything was drawn`); }));
});
test('every sound and every music mood makes real, clean sound', () => {
  for (const n of Object.keys(SFX)) { const o = { dry: makeBus(7), wet: makeBus(7) }; playSfx(n, o, 0.1); const e = energy(o.dry); assert.ok(e > 1e-5 && e < 0.5, `${n}: ${e}`); }
  for (const n of Object.keys(AMBIENCE)) {
    const b = ambienceLoop(n), e = 20 * Math.log10(energy(b));
    const target = sampleOf(n)?.level ?? AMBIENCE[n].level;
    assert.ok(Math.abs(e - target) < 0.5, `${n}: ${e}, expected ${target}`);
    assert.ok(Math.abs(b.L[0] - b.L[b.n - 1]) < 0.2, `${n} loop seam`);
  }
  for (const mood of Object.keys(MUSIC_MOODS)) { const o = { dry: makeBus(16), wet: makeBus(16) }; compose({ o, dur: 12, mood, spec: {}, filmSeed: 'x', speech: [[3, 5]], sceneIndex: 0 }); assert.ok(energy(o.dry) > 1e-4, mood); }
});
test('real sounds: every file is there and has a free licence, takes change, and the maths sounds still work', () => {
  assert.ok(Object.keys(SAMPLES).length > 40);
  for (const [n, s] of Object.entries(SAMPLES)) { assert.match(s.license, /CC0|public domain/i, n); assert.ok(s.source && s.note, n); for (const f of s.files) assert.ok(fs.existsSync(path.join(SOUNDS_DIR, f.file)), f.file); }
  const step = () => { const o = { dry: makeBus(1), wet: makeBus(1) }; playSfx('step-mud', o, 0); return sha(Buffer.from(o.dry.L.buffer)); };
  useSounds('real'); const a = step(), b = step(); assert.notEqual(a, b, 'two steps in a row sound different'); useSounds('real'); assert.equal(step(), a, 'the same film gives the same sound');
  useSounds('made'); assert.notEqual(step(), a); for (const n of ['step-mud', 'rain', 'dog']) if (SFX[n]) { const o = { dry: makeBus(3), wet: makeBus(3) }; playSfx(n, o, 0); assert.ok(energy(o.dry) > 1e-5, n); } useSounds('real');
});
test('far sounds fit the place: no animals in rain or in sad scenes', () => {
  for (const type of ['village', 'field', 'courtyard', 'temple', 'ghat', 'forest', 'market', 'city', 'room']) for (const time of ['dawn', 'morning', 'day', 'evening', 'dusk', 'night']) { for (const n of lifeSounds({ type, time }, 'happy')) assert.ok(SFX[n], n); assert.deepEqual(lifeSounds({ type, time, weather: 'storm' }, 'happy'), []); assert.ok(!lifeSounds({ type, time }, 'sad').some(n => ['cow', 'goat', 'rooster'].includes(n)), `${type} ${time}`); }
});
test('an approval stops counting when the film changes', () => {
  const f = load(); assert.equal(approval(f, 'story', null), 'no'); approve(f, 'story', null); assert.equal(approval(f, 'story', null), 'yes'); assert.equal(approval(load(s => { s.scenes[0].shots[0].lines![0].text = 'माँ, कुछ नहीं।'; }), 'story', null), 'changed');
});
test('a finished video gets its name, also when another program has the file open for a moment', { skip: process.platform !== 'win32' }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-')), out = path.join(dir, 'a.mp4'), tmp = path.join(dir, 'a.part.mp4');
  /** Another program that keeps a file open, like a virus scanner or a video player. */
  const hold = (file: string, ms: number) => new Promise<() => void>((ok, no) => { const p = spawn('powershell', ['-NoProfile', '-Command', `$f=[IO.File]::Open('${file}','Open','Read','Read'); 'open'; Start-Sleep -Milliseconds ${ms}; $f.Close()`]); p.on('error', no); p.stdout.once('data', () => ok(() => p.kill())); });
  try {
    fs.writeFileSync(tmp, 'one'); await hold(tmp, 1500); assert.equal(putInPlace(tmp, out), out); assert.equal(fs.readFileSync(out, 'utf8'), 'one'); assert.ok(!fs.existsSync(tmp));
    fs.writeFileSync(tmp, 'two'); const close = await hold(out, 60_000), spare = putInPlace(tmp, out); assert.equal(path.basename(spare), 'a-new.mp4', 'an open player: the new video is saved next to the old one'); assert.equal(fs.readFileSync(spare, 'utf8'), 'two'); close();
  } finally { await new Promise(r => setTimeout(r, 400)); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
});
