// The channel boxes and the map drawing. Run with: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { ACTS, HOLDS, OUTFITS, drawDoll, type Mood } from '../library/map/dolls.ts';
import { MOODS } from '../library/map/check.ts';
import { Brush, Kit, inOrder } from '../library/map/kit.ts';
import { World } from '../library/map/world.ts';
import { measureWays, wayTroubles } from '../src/tale/ways.ts';
import { SFX, AMBIENCE } from '../src/audio/sfx.ts';
import { mapStaging } from '../library/map/sound.ts';
import { listChannels, loadChannel } from '../src/channel.ts';
import { checkFilm } from '../src/checks.ts';
import { makeRenderer } from '../src/drawing.ts';
import { newCanvas } from '../src/draw.ts';
import { filmDir, loadFilm } from '../src/film.ts';
import { loadFonts } from '../src/text.ts';
import { buildTimeline } from '../src/timeline.ts';
import { ROOT, readJson, writeJson } from '../src/util.ts';
import type { FilmSpec } from '../src/types.ts';
import { cleanFilm } from './clean.ts';

const NAME = '_maptest', CHANNEL = 'raaz-ka-naksha', skill = path.join(ROOT, '..', '.claude', 'skills', CHANNEL), quiet = () => ({ open: 0.4 }) as never;
type Spec = FilmSpec & Record<string, any>;
const base = (): Spec => ({
  schema: 1, title: 'परीक्षा', language: 'hi', channel: CHANNEL, titleCard: false, cast: { dulhan: { person: 'dulhan' }, guard: { person: 'guard' } },
  scenes: [{ id: 's', place: { type: 'shaadi', time: 'night' }, actors: [{ who: 'dulhan', at: 'bride-in' }, { who: 'guard', at: 'gate-guard' }], crowd: [{ in: 'chairs', n: 10 }], shots: [
    { id: 'a', camera: { at: 'bride', size: 'room' }, lines: [{ id: 'n1', who: 'narrator', text: 'रात को अचानक बत्ती चली गई।' }], actions: [{ at: 'n1:बत्ती', do: 'lights', value: 'off' }, { at: 'n1:बत्ती+0.5', do: 'circle', to: 'bride-seat' }] },
    { id: 'b', camera: { at: 'all', size: 'all' }, seconds: 3, actions: [{ at: 0, do: 'clear' }, { at: 0.2, do: 'flag', to: 'gate', text: 'गेट' }] }] }],
}) as unknown as Spec;
const load = (change: (s: Spec) => void = () => {}) => { const s = base(); change(s); writeJson(path.join(filmDir(NAME), 'film.json'), s); return loadFilm(NAME); };
const faults = (change: (s: Spec) => void) => checkFilm(load(change)).filter(i => i.level === 'error').map(i => `${i.where} ${i.text}`).join('\n');
const clean = () => cleanFilm(NAME);
before(() => { clean(); loadFonts(); }); after(clean);

test('every channel box opens, and every place in it can be built and walked through', () => {
  assert.ok(listChannels().includes(CHANNEL)); const { box } = loadChannel(CHANNEL); assert.ok(Object.keys(box.clues).length > 15);
  for (const [id, def] of Object.entries(box.places)) { const w = new World(def, box.pieces, box.walls, box.version), walk = w.walk(Object.fromEntries(w.doors.map(d => [d.id, 1]))), names = Object.keys(def.spots ?? {}); assert.ok(w.parts.length > 20, id); const from = w.spot(names[0]).at; for (const n of names) assert.ok(walk.path(from, w.spot(n).at), `${id}: no way from ${names[0]} to ${n}`); for (const a of def.ambience ?? []) assert.ok(AMBIENCE[typeof a === 'string' ? a : a.name], `${id}: sound ${JSON.stringify(a)}`); }
});
test('every thing and every clue picture paints something', () => {
  const { box } = loadChannel(CHANNEL), seen = (paint: (c: any) => void) => { const cv = newCanvas(220, 220), c = cv.getContext('2d'); c.translate(110, 150); c.save(); paint(c); c.restore(); const d = c.getImageData(0, 0, 220, 220).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n; };
  for (const [name, p] of Object.entries(box.pieces)) { const n = seen(c => { const k = new Kit(); k.put(name, 0, 0, 0, 30); p.build(k, {}); assert.ok(k.parts.every(q => q.b.every(Number.isFinite)), name); c.scale(30, 30); const D = new Brush(30); for (const d of k.decals) d.draw(c, D); for (const q of inOrder(k.parts)) q.draw(c, D); }); assert.ok(n > 25, `${name}: ${n}`); }
  for (const [name, q] of Object.entries(box.clues)) assert.ok(seen(c => { c.translate(0, -40); q.draw(c, 0.5); }) > 800, name);
});
test('every person, act, outfit, mood and thing in the hand can be drawn from every side', () => {
  const { box } = loadChannel(CHANNEL), looks = Object.values(box.people).map(p => p.look), D = new Brush(120), acts = Object.keys(ACTS), moods = Object.keys(MOODS).length ? Object.keys(MOODS) : ['calm'], cv = newCanvas(260, 320), c = cv.getContext('2d'), size = () => { const d = c.getImageData(0, 0, 260, 320).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n; };
  const draw = (label: string, look: any, pose: any) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 260, 320); c.setTransform(120, 0, 0, 120, 130, 270); drawDoll(c, D, look, pose); const n = size(); assert.ok(n > 2500 && n < 60000, `${label}: ${n} points`); };
  acts.forEach((act, i) => { for (const yaw of [0, 1.6, 3.1, -1.2]) draw(act, looks[i % looks.length], { yaw, act, t: i * 0.3, mouth: 0.5, mood: moods[i % moods.length] as Mood }); }); HOLDS.forEach((hold, i) => draw(hold, looks[i % looks.length], { yaw: 0.5, act: 'stand', hold, t: 1 })); Object.keys(OUTFITS).forEach((outfit, i) => { draw(outfit, { sex: i % 2 ? 'f' : 'm', outfit }, { yaw: 0.3, step: 0.3, stride: 0.17, t: 0 }); draw(outfit, { sex: i % 2 ? 'f' : 'm', outfit }, { yaw: 0.8, seat: 0.32, t: 0 }); });
});
test('a mark or a lamp can wait for a spoken word', () => {
  const tl = buildTimeline(load(), null, false), s = tl.shots[0], l = s.lines[0], w = l.words.find(q => q.w.startsWith('बत्ती'))!, off = s.actions.find(a => a.do === 'lights')!, ring = s.actions.find(a => a.do === 'circle')!; assert.ok(Math.abs(off.t - (l.start - s.start + w.start)) < 0.002); assert.ok(Math.abs(ring.t - off.t - 0.5) < 0.002);
  assert.throws(() => buildTimeline(load(x => { x.scenes[0].shots[0].actions![0].at = 'n1:हाथी'; }), null, false), /हाथी/);
});
test('without power the picture is much darker, and the drums stop', () => {
  const f = load(x => { x.scenes[0].shots[0].camera = { at: "stage-front", size: "area" } as never; }), tl = buildTimeline(f, null, false), r = makeRenderer(f, tl, 'preview', quiet), s = tl.shots[0], off = s.actions.find(a => a.do === 'lights')!.t, light = (t: number) => { const cv = r.render(s.startFrame + Math.round(t * tl.fps)), d = cv.getContext('2d').getImageData(0, 0, r.W, r.H).data; let n = 0; for (let i = 0; i < d.length; i += 40) n += d[i] + d[i + 1] + d[i + 2]; return n; };
  const a = light(off - 0.2), b = light(Math.min(s.dur - 0.1, off + 0.6)); assert.ok(b < a * 0.75, `${a} and ${b}`); const bg = mapStaging(f, tl).background(0), dhol = bg.find(q => q.name === 'dhol')!, crowd = bg.find(q => q.name === 'crowd')!; assert.ok(dhol.level!(off - 0.2).gain > 0.05); assert.ok(dhol.level!(Math.min(s.dur - 0.05, off + 1)).gain < 0.02); assert.ok(crowd.level!(Math.min(s.dur - 0.05, off + 1)).gain > 0.05);
});
test('the check explains mistakes of a map script', () => {
  assert.equal(faults(() => {}), ''); assert.match(faults(x => { x.scenes[0].actors![0].at = 'bride-inn'; }), /bride-in/); assert.match(faults(x => { x.scenes[0].shots[1].actions![1].do = 'flagg'; }), /flag/); assert.match(faults(x => { (x.scenes[0].shots[1].actions![1] as any).color = "purpel"; }), /colour/);
  assert.match(faults(x => { x.scenes[0].locked = ['inner-door', 'bride-door']; x.scenes[0].shots[1].actions!.push({ at: 0.1, who: 'dulhan', do: 'walk', to: 'gate' } as never); }), /wall|locked|door/i);
});
test('a case must be possible and fair', () => {
  const withCase = (p: Record<string, unknown>) => (x: Spec) => { x.case = { question: 'कहाँ?', answer: 'बाहर', solution: 'b', people: { dulhan: [['21:40', 'bride-in'], ['21:41', 'lane']] }, clues: [{ id: 'c', text: 'सैंडल', shot: 'a' }], ...p }; };
  const all = (c: (s: Spec) => void) => checkFilm(load(c)).map(i => i.text).join('\n'); assert.doesNotMatch(all(withCase({})), /too far|after the answer|cannot be/i);
  assert.match(all(withCase({ scale: 10, people: { dulhan: [['21:40', 'bride-in'], ['21:40', 'gate-guard']] } })), /cannot be at/); assert.match(all(withCase({ people: { dulhan: [['21:40', 'bride-in'], ['21:30', 'gate-guard']] } })), /in order/); assert.match(all(withCase({ solution: 'a', clues: [{ id: 'c', text: 'सैंडल', shot: 'b' }] })), /after the answer/);
});
test('the example with every move is a valid script', () => {
  const spec = readJson<Spec>(path.join(skill, 'references', 'every-move.json')); writeJson(path.join(filmDir(NAME), 'film.json'), spec); assert.deepEqual(checkFilm(loadFilm(NAME)).filter(i => i.level === 'error'), []);
});
test('the sounds that the map uses exist', () => { for (const n of ['stamp', 'pin', 'pencil', 'slide', 'clue', 'tick', 'shutter', 'rewind', 'model-rise', 'power-down', 'power-up', 'buzz', 'crowd-gasp']) assert.ok(SFX[n], n); });

test('A story can measure the ways in a house: over the stage, around the walls, not through a locked door', () => {
  const [a] = measureWays('raaz-ka-naksha', 'shaadi', ['stage-seat', 'store']); assert.ok(a.metres > 15 && a.metres < 21, `${a.metres} m`); assert.ok(a.runs < a.hurries && a.hurries < a.walks); const [b] = measureWays('raaz-ka-naksha', 'shaadi', ['fuse', 'stage-seat']); assert.ok(b.runs > 4 && b.runs < 6, `${b.runs} s`);
  assert.throws(() => measureWays('raaz-ka-naksha', 'shaadi', ['stage-seat', 'stor']), /store/); assert.throws(() => measureWays('raaz-ka-naksha', 'shadi', ['a', 'b']), /shaadi/); assert.throws(() => measureWays('raaz-ka-naksha', 'shaadi', ['store', 'gate'], ['store-door']), /no way/);
  const route = (seconds: number, between: number, says: 'impossible' | 'possible' = 'impossible', to = 'stage-seat') => ({ model: 'shaadi', places: [], ways: [{ id: 'w', from: 'fuse', to, seconds }], proofs: [{ way: 'w', between, says, part: 'x' }], decides: { part: 'x', words: 'y' }, without: '' }), of = (r: Parameters<typeof wayTroubles>[1]) => wayTroubles('raaz-ka-naksha', r);
  assert.deepEqual(of(route(5, 2)), []); assert.match(of(route(30, 2))[0].text, /The card says 30/); assert.match(of(route(5, 6))[0].text, /runner needs only/); assert.match(of(route(5, 2, 'possible'))[0].text, /even a runner/); assert.match(of(route(5, 2, 'impossible', 'nowhere'))[0].text, /cannot be measured/); assert.equal(of({ ...route(5, 2), model: undefined })[0].level, 'tip');
});
