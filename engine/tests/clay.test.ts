// The clay drawing. The horror channel was drawn with it until 30 December 2026; now it is painted (paint.test.ts).
// Its old look still opens with loadChannel(id, 'clay') or with "drawing": "clay" in a film. Run with: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { ACTS } from '../library/clay/acts.ts';
import { STORE } from '../library/clay/index.ts';
import { Kit, type Thing3 } from '../library/clay/kit.ts';
import { BEARDS, HAIR, MOODS, OUTFITS, WEARS, build, type Look } from '../library/clay/people.ts';
import { Place } from '../library/clay/place.ts';
import type { ClayBox } from '../library/clay/scene.ts';
import { clayStaging } from '../library/clay/sound.ts';
import { Stage } from '../library/clay/stage.ts';
import { Store } from '../library/clay/store.ts';
import { ident } from '../library/clay/shape.ts';
import { AMBIENCE, SFX } from '../src/audio/sfx.ts';
import { listChannels, loadChannel } from '../src/channel.ts';
import { checkFilm } from '../src/checks.ts';
import { makeRenderer } from '../src/drawing.ts';
import { filmDir, loadFilm } from '../src/film.ts';
import { workerCount } from '../src/render.ts';
import { loadFonts } from '../src/text.ts';
import { buildTimeline } from '../src/timeline.ts';
import { ROOT, readJson, writeJson } from '../src/util.ts';
import type { FilmSpec } from '../src/types.ts';
import { cleanFilm } from './clean.ts';

const NAME = '_claytest', CHANNEL = 'mitti-ke-putle', skill = path.join(ROOT, '..', '.claude', 'skills', CHANNEL), quiet = () => ({ open: 0.4 }) as never, channel = () => loadChannel(CHANNEL, 'clay'), box = () => channel().box as unknown as ClayBox;
type Spec = FilmSpec & Record<string, any>;
const base = (): Spec => ({
  schema: 1, title: 'परीक्षा', language: 'hi', channel: CHANNEL, drawing: 'clay', titleCard: false, cast: { kumhar: { person: 'kumhar' }, koi: { person: 'koi' } },
  scenes: [{ id: 's', place: { type: 'chaak', time: 'night' }, mood: 'scary', actors: [{ who: 'kumhar', at: 'chaak-par', face: 's', act: 'shape' }, { who: 'koi', at: 'darwaze-par', hidden: true }], shots: [
    { id: 'a', camera: { look: 'kumhar', size: 'half', from: 'front-left' }, lines: [{ id: 'n1', who: 'kumhar', text: 'रात को रंग उतर गया।' }], actions: [{ at: 'n1:रंग', do: 'lights', to: 'lalten', value: 'off' }, { at: 'n1.end+0.2', do: 'move', name: 'chaak', turn: 360, dur: 2 }] },
    { id: 'b', camera: { look: 'taak', size: 2, from: 's' }, seconds: 3, actions: [{ at: 0.5, who: 'koi', do: 'show' }] }] }],
}) as unknown as Spec;
const load = (change: (s: Spec) => void = () => {}) => { const s = base(); change(s); writeJson(path.join(filmDir(NAME), 'film.json'), s); return loadFilm(NAME); };
const faults = (change: (s: Spec) => void) => checkFilm(load(change)).filter(i => i.level === 'error').map(i => `${i.where} ${i.text}`).join('\n');
const clean = () => cleanFilm(NAME);
before(() => { clean(); loadFonts(); }); after(clean);

test('the clay channel opens, and its story-teller, narrator and voices are there', () => {
  assert.ok(listChannels().includes(CHANNEL)); const c = channel() as unknown as { drawing: string; host: string; narrator: string; voices: Record<string, unknown> }, { people } = box(); assert.equal(c.drawing, 'clay'); assert.ok(people[c.host], c.host); assert.ok(c.voices[c.narrator], c.narrator);
  for (const [id, p] of Object.entries(people)) { const l = p.look; assert.ok(p.name && p.note, id); assert.ok(p.voice && c.voices[p.voice], `${id}: voice ${p.voice}`); if (l.outfit) assert.ok(OUTFITS.includes(l.outfit), `${id}: ${l.outfit}`); if (l.hair) assert.ok(HAIR.includes(l.hair), `${id}: ${l.hair}`); if (l.beard) assert.ok(BEARDS.includes(l.beard), `${id}: ${l.beard}`); for (const w of l.wears ?? []) assert.ok(WEARS.includes(w), `${id}: ${w}`); }
});
test('every place can be built, every spot can be reached, and its sounds exist', () => {
  const { places, pieces } = box(); assert.ok(Object.keys(places).length >= 8);
  for (const [id, def] of Object.entries(places)) {
    const p = new Place(id, def, pieces), way = p.walk(Object.fromEntries(p.doors.map(d => [d.id, 1]))), names = Object.keys(def.spots ?? {}), flat = names.filter(n => !p.spot(n).y); assert.ok(p.parts.length > 20, id); assert.ok(p.lamps.length > 0, `${id}: no lamp`); for (const q of p.parts) assert.ok(q.mesh.p.every(Number.isFinite), `${id}: ${q.id ?? q.kind}`);
    const lost = flat.filter(n => !flat.some(m => m !== n && way.path(p.spot(m).at, p.spot(n).at))); assert.deepEqual(lost, [], `${id}: nobody can walk to these spots`);
    for (const s of def.sounds ?? []) { const n = typeof s === 'string' ? s : s.name; assert.ok(AMBIENCE[n], `${id}: sound ${n}`); } for (const s of def.life ?? []) assert.ok(SFX[s], `${id}: sound ${s}`);
  }
});
test('every thing has a shape of a real size', () => {
  for (const [name, p] of Object.entries(box().pieces) as [string, Thing3][]) {
    const k = new Kit(); p.build(k, { seed: name }); assert.ok(k.list.length + k.flames.length > 0, name); let far = 0; for (const m of k.list) { assert.ok(m.p.length > 0 && m.p.length === m.n.length && m.p.length === m.c.length, name); for (const v of m.p) { assert.ok(Number.isFinite(v), name); far = Math.max(far, Math.abs(v)); } for (const i of m.i) assert.ok(i * 3 < m.p.length, name); } assert.ok(far > 0.01 && far < 20, `${name}: ${far} m`);
  }
});
test('the dead have no paint: every dead person is grey from head to foot', () => {
  const grey = (label: string, c: Float32Array) => { for (let i = 0; i < c.length; i += 3) { const hi = Math.max(c[i], c[i + 1], c[i + 2]), lo = Math.min(c[i], c[i + 1], c[i + 2]); if (hi > 0.05) assert.ok(hi - lo < hi * 0.45 && hi < 0.5, `${label}: colour ${[c[i], c[i + 1], c[i + 2]].map(v => v.toFixed(2)).join(' ')}`); } };
  for (const [id, p] of Object.entries(box().people)) { const look: Look = { ...p.look, ghost: true }, b = build(look, 0.02, 0.012); for (const s of b.skins) grey(id, s.c); grey(id, b.head.base.c); if (b.head.hair) grey(id, b.head.hair.c); for (const m of b.head.extra) grey(`${id}, head`, m.c); }
});
test('every act and mood gives a figure with sound bones, for the living and the dead', () => {
  const b = box(), st = new Stage(b, 64, 64, new Store(STORE), 64), looks = Object.values(b.people).map(p => p.look), acts = Object.entries(ACTS); assert.ok(acts.length > 30 && MOODS.length > 8);
  acts.forEach(([name, a], i) => { for (const t of [0, 0.4, 1.7]) { const q = a.pose({ t: t + i, since: t, seed: i, talk: 0.5, old: i % 2 === 0, seat: a.legs === 'bed' || a.legs === 'lie' ? 0.45 : null, dead: i % 3 === 0 }); for (const v of JSON.stringify(q).matchAll(/null/g)) assert.fail(`${name}: ${v}`); const look = looks[i % looks.length]; if (i % 6 === 0 && t === 0.4) for (const m of st.figure(look, i % 3 === 0).meshes(ident(), { ...q, mood: MOODS[i % MOODS.length] })) assert.ok(m.p.every(Number.isFinite), name); } });
});
test('a sign can wait for a spoken word, and the wheel is heard when it turns', () => {
  const f = load(), tl = buildTimeline(f, null, false), s = tl.shots[0], l = s.lines[0], w = l.words.find(q => q.w.startsWith('रंग'))!, off = s.actions.find(a => a.do === 'lights')!; assert.ok(Math.abs(off.t - (l.start - s.start + w.start)) < 0.002);
  assert.ok(clayStaging(f, tl).cues(s).some(c => c.name === 'wheel'));
});
test('the check explains mistakes of a clay script', () => {
  assert.equal(faults(() => {}), ''); assert.match(faults(x => { x.scenes[0].actors![0].at = 'chaak-parr'; }), /chaak-par/); assert.match(faults(x => { x.scenes[0].shots[0].actions![0].do = 'lightz'; }), /lights/); assert.match(faults(x => { (x.scenes[0].shots[0].actions![0] as any).to = 'laltenn'; }), /lalten/); assert.match(faults(x => { (x.scenes[0].actors![0] as any).act = 'shap'; }), /shape/); assert.match(faults(x => { (x.scenes[0].place as any).type = 'chak'; }), /chaak/);
});
test('the example with every move is a valid script and shows every place', () => {
  const spec = readJson<Spec>(path.join(skill, 'references', 'every-move-clay.json')); writeJson(path.join(filmDir(NAME), 'film.json'), spec); assert.deepEqual(checkFilm(loadFilm(NAME)).filter(i => i.level === 'error'), []); const used = new Set(spec.scenes.map(s => (s.place as { type: string }).type)); assert.deepEqual(Object.keys(box().places).filter(p => !used.has(p)), []);
});
test('when the lantern goes out the picture gets darker, and it is never only black', () => {
  const f = load(x => { x.scenes[0].place = { type: 'chaak', time: 'night', without: ['bhatti'] } as never; }), tl = buildTimeline(f, null, false), r = makeRenderer(f, tl, 'preview', quiet), s = tl.shots[0], off = s.actions.find(a => a.do === 'lights')!.t, light = (t: number) => { const cv = r.render(s.startFrame + Math.round(t * tl.fps)), d = cv.getContext('2d').getImageData(0, 0, r.W, Math.round(r.H * 0.75)).data; let n = 0, k = 0; for (let i = 0; i < d.length; i += 40) { n += d[i] + d[i + 1] + d[i + 2]; k += 3; } return n / k; };
  const a = light(off - 0.2), b = light(Math.min(s.dur - 0.1, off + 0.8)); assert.ok(b < a * 0.85, `${a} and ${b}`); assert.ok(b > 2, `${b}`);
});
test('the clay world leaves room for the other programs of the computer', () => { for (const n of [1, 3, 200]) { const w = workerCount(n, 'clay'); assert.ok(w >= 1 && w <= 4 && w <= n, `${n} shots: ${w}`); } });
