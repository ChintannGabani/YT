// The toon drawing and its channel box. Run with: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { ACTS } from '../library/clay/acts.ts';
import { actionsOf } from '../library/clay/check.ts';
import { STORE } from '../library/clay/index.ts';
import { Kit, type Thing3 } from '../library/clay/kit.ts';
import { BEARDS, HAIR, MOODS, OUTFITS } from '../library/clay/people.ts';
import { Place } from '../library/clay/place.ts';
import type { ClayBox } from '../library/clay/scene.ts';
import { ident } from '../library/clay/shape.ts';
import { clayStaging } from '../library/clay/sound.ts';
import { Stage } from '../library/clay/stage.ts';
import { Store } from '../library/clay/store.ts';
import { TOON_WEARS } from '../library/clay/toon.ts';
import { titleParts } from '../library/clay/toonwords.ts';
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

const NAME = '_toontest', CHANNEL = 'kal-subah-se', skill = path.join(ROOT, '..', '.claude', 'skills', CHANNEL), quiet = () => ({ open: 0.4 }) as never, channel = () => loadChannel(CHANNEL), box = () => channel().box as unknown as ClayBox;
type Spec = FilmSpec & Record<string, any>;
const base = (): Spec => ({
  schema: 1, title: 'कल सुबह से… गरम चाय', language: 'hi', channel: CHANNEL, titleCard: false, cast: { nanhi: { person: 'nanhi' }, dadi: { person: 'dadi' } },
  scenes: [{ id: 's', place: { type: 'dadi-ghar', time: 'dawn' }, mood: 'happy', actors: [{ who: 'nanhi', at: 'beech', face: 's' }, { who: 'dadi', at: 'charpai-par', sit: true }], shots: [
    { id: 'a', camera: { look: 'nanhi', size: 'half', from: 'front-left' }, seconds: 3.4, lines: [{ id: 'n1', who: 'nanhi', text: 'दादी, यह चाय कहाँ से आई?' }], actions: [{ at: 'n1:चाय', who: 'nanhi', do: 'magic', side: 'left' }, { at: 'n1:चाय+0.12', who: 'nanhi', do: 'hold', left: 'chai' }] },
    { id: 'b', camera: { look: 'dadi', size: 'face', from: 'front' }, seconds: 5, actions: [{ at: 0.3, do: 'rule', text: 'कोई याद करे, तो *गरम चाय* आ जाती है' }] },
    { id: 'c', camera: { look: 'all', size: 'full', from: 's' }, seconds: 5.6, actions: [{ at: 0.2, do: 'vote', text: 'यह नियम रहे या जाए?', items: ['रहने दो', 'हटा दो'] }] }] }],
}) as unknown as Spec;
const load = (change: (s: Spec) => void = () => {}) => { const s = base(); change(s); writeJson(path.join(filmDir(NAME), 'film.json'), s); return loadFilm(NAME); };
const says = (change: (s: Spec) => void, level = 'error') => checkFilm(load(change)).filter(i => i.level === level).map(i => `${i.where} ${i.text}`).join('\n');
const clean = () => cleanFilm(NAME);
before(() => { clean(); loadFonts(); }); after(clean);

test('the toon channel opens, and its people, narrator and voices are there', () => {
  assert.ok(listChannels().includes(CHANNEL)); const c = channel() as unknown as { drawing: string; story: string; host: string; narrator: string; voices: Record<string, unknown> }, { people } = box(); assert.equal(c.drawing, 'toon'); assert.equal(c.story, 'whatif'); assert.ok(people[c.host], c.host); assert.ok(c.voices[c.narrator], c.narrator); assert.ok(Object.keys(people).length >= 12);
  for (const [id, p] of Object.entries(people)) { const l = p.look; assert.ok(p.name && p.note, id); assert.ok(p.voice && c.voices[p.voice], `${id}: voice ${p.voice}`); if (l.outfit) assert.ok(OUTFITS.includes(l.outfit), `${id}: ${l.outfit}`); if (l.hair) assert.ok(HAIR.includes(l.hair), `${id}: ${l.hair}`); if (l.beard) assert.ok(BEARDS.includes(l.beard), `${id}: ${l.beard}`); for (const w of l.wears ?? []) assert.ok(TOON_WEARS.includes(w), `${id}: ${w}`); }
});
// The lock-up of the police post has a locked grille: people are put there. Without the grille they can walk in.
const LOCKED: Record<string, string> = { chowki: 'jaali' };
test('every place can be built, every spot can be reached, and its sounds exist', () => {
  const { places, pieces } = box(); assert.ok(Object.keys(places).length >= 5); assert.ok(places.chowki.things!.some(t => t.id === LOCKED.chowki));
  for (const [id, whole] of Object.entries(places)) {
    const def = LOCKED[id] ? { ...whole, things: whole.things!.filter(t => t.id !== LOCKED[id]) } : whole, p = new Place(id, def, pieces), way = p.walk(Object.fromEntries(p.doors.map(d => [d.id, 1]))), names = Object.keys(def.spots ?? {}), flat = names.filter(n => !p.spot(n).y); assert.ok(p.parts.length > 20, id); for (const q of p.parts) assert.ok(q.mesh.p.every(Number.isFinite), `${id}: ${q.id ?? q.kind}`);
    const lost = flat.filter(n => !flat.some(m => m !== n && way.path(p.spot(m).at, p.spot(n).at))); assert.deepEqual(lost, [], `${id}: nobody can walk to these spots`);
    for (const s of def.sounds ?? []) { const n = typeof s === 'string' ? s : s.name; assert.ok(AMBIENCE[n], `${id}: sound ${n}`); } for (const s of def.life ?? []) assert.ok(SFX[s], `${id}: sound ${s}`);
  }
});
test('every thing has a shape of a real size and a note', () => {
  for (const [name, p] of Object.entries(box().pieces) as [string, Thing3][]) {
    const k = new Kit(); p.build(k, { seed: name }); assert.ok(p.note, name); assert.ok(k.list.length + k.flames.length > 0, name); let far = 0; for (const m of k.list) { assert.ok(m.p.length > 0 && m.p.length === m.n.length && m.p.length === m.c.length, name); for (const v of m.p) { assert.ok(Number.isFinite(v), name); far = Math.max(far, Math.abs(v)); } for (const i of m.i) assert.ok(i * 3 < m.p.length, name); } assert.ok(far > 0.01 && far < 20, `${name}: ${far} m`);
  }
});
test('every act and mood gives a figure with sound bones, a face and ink lines', () => {
  const b = box(), st = new Stage(b, 64, 64, new Store(STORE), 64), looks = Object.values(b.people).map(p => p.look), acts = Object.entries(ACTS); assert.ok(st.toon); for (const a of ['brush', 'wonder', 'palm', 'warm', 'write', 'salute', 'belly', 'shrug', 'cheer']) assert.ok(ACTS[a], a);
  acts.forEach(([name, a], i) => { for (const t of [0, 0.4, 1.7]) { const q = a.pose({ t: t + i, since: t, seed: i, talk: 0.5, old: i % 2 === 0, seat: a.legs === 'bed' || a.legs === 'lie' ? 0.45 : null, dead: false }); for (const v of JSON.stringify(q).matchAll(/null/g)) assert.fail(`${name}: ${v}`); if (i % 4 === 0 && t === 0.4) { const g = st.cartoon(looks[i % looks.length]).things(ident(), { ...q, mood: MOODS[i % MOODS.length] }, 0.004, 1.4); assert.ok(g.length > 8, `${name}: ${g.length} parts`); for (const m of g) assert.ok(m.mesh.p.every(Number.isFinite), name); } } });
});
test('the new acts can also be used by the clay drawing, but the cards of the show only by toon', () => {
  const [clayOwn, clay] = actionsOf('clay'), [own, toon] = actionsOf('toon'); for (const a of ['rule', 'vote', 'magic']) { assert.ok(toon[a], a); assert.ok(!clay[a], a); } for (const a of ['bare', 'become']) { assert.ok(clayOwn[a], a); assert.ok(!own[a], a); }
});
test('the cup comes with its word, and the bell, the chime and the vote are heard', () => {
  const f = load(), tl = buildTimeline(f, null, false), s = tl.shots[0], l = s.lines[0], w = l.words.find(q => q.w.startsWith('चाय'))!, on = s.actions.find(a => a.do === 'magic')!; assert.ok(Math.abs(on.t - (l.start - s.start + w.start)) < 0.002);
  const st = clayStaging(f, tl), names = tl.shots.map(x => st.cues(x).map(c => c.name)); assert.ok(names[0].includes('chime'), 'magic'); assert.ok(names[1].includes('chime'), 'rule'); assert.ok(names[2].includes('pop'), 'vote');
});
test('a title that begins with the words of the show is split into two parts', () => {
  assert.deepEqual(titleParts('कल सुबह से… हर ताला खुलेगा', undefined, 'कल सुबह से…'), ['कल सुबह से…', 'हर ताला खुलेगा']); assert.deepEqual(titleParts('कल सुबह से हर ताला खुलेगा', undefined, 'कल सुबह से…'), ['कल सुबह से…', 'हर ताला खुलेगा']); assert.deepEqual(titleParts('एक और नाम', 'नीचे', 'कल सुबह से…'), ['एक और नाम', 'नीचे']);
});
test('the check explains mistakes of a toon script', () => {
  assert.equal(says(() => {}), ''); assert.match(says(x => { x.scenes[0].actors![0].at = 'beechh'; }), /beech/); assert.match(says(x => { x.scenes[0].shots[1].actions![0].do = 'rulee'; }), /rule/); assert.match(says(x => { (x.scenes[0].shots[0].actions![1] as any).left = 'chaii'; }), /chai/); assert.match(says(x => { (x.scenes[0].actors![0] as any).mood = 'surprised'; }), /shock|Mood/); assert.match(says(x => { (x.scenes[0].shots[0].actions![0] as any).do = 'become'; }), /become/);
  const all = (change: (s: Spec) => void) => says(change) + says(change, 'warning'); assert.match(all(x => { (x.scenes[0].shots[1].actions![0] as any).text = 'क '.repeat(60); }), /rule/i); assert.match(all(x => { (x.scenes[0].shots[2].actions![0] as any).items = ['एक']; }), /vote|items/i);
});
test('the example with every move is a valid script and shows every place', () => {
  const spec = readJson<Spec>(path.join(skill, 'references', 'every-move.json')); writeJson(path.join(filmDir(NAME), 'film.json'), spec); assert.deepEqual(checkFilm(loadFilm(NAME)).filter(i => i.level === 'error'), []); const used = new Set(spec.scenes.map(s => (s.place as { type: string }).type)); assert.deepEqual(Object.keys(box().places).filter(p => !used.has(p)), []);
});
test('the morning is bright and full of colour, and the vote card stands in the picture', () => {
  const f = load(), tl = buildTimeline(f, null, false), r = makeRenderer(f, tl, 'preview', quiet), look = (i: number, t: number) => { const cv = r.render(tl.shots[i].startFrame + Math.round(t * tl.fps)), d = cv.getContext('2d').getImageData(0, 0, r.W, r.H).data; let n = 0, light = 0, strong = 0, yes = 0, no = 0; for (let k = 0; k < d.length; k += 20) { const [a, b, c] = [d[k], d[k + 1], d[k + 2]], hi = Math.max(a, b, c), lo = Math.min(a, b, c); light += (a + b + c) / 3; if (hi - lo > 60) strong++; if (b > a + 70 && b > c + 20) yes++; if (a > b + 110 && a > c + 90) no++; n++; } return { light: light / n, strong: strong / n, yes: yes / n, no: no / n }; };
  const a = look(0, 1.6), c = look(2, 2.6); assert.ok(a.light > 85 && a.light < 215, `light ${a.light}`); assert.ok(a.strong > 0.25, `colour ${a.strong}`); assert.ok(c.yes > 0.015 && c.no > 0.01, `buttons ${c.yes} and ${c.no}`);
});
test('the toon world leaves room for the other programs of the computer', () => { for (const n of [1, 3, 200]) { const w = workerCount(n, 'toon'); assert.ok(w >= 1 && w <= 4 && w <= n, `${n} shots: ${w}`); } });
