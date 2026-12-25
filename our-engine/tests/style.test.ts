// Run with: npm test     Checks looks, cards, the title after the hook, the story report and the bigger library.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { checkFilm } from '../engine/checks.ts';
import { ROOT, sha, writeJson } from '../engine/util.ts';
import { filmDir, loadFilm } from '../engine/film.ts';
import { buildTimeline } from '../engine/timeline.ts';
import { Renderer } from '../engine/frame.ts';
import { storyReport } from '../engine/story.ts';
import { LOOKS } from '../library/looks.ts';
import { SHAPES, filmFromShape } from '../library/stories/shapes.ts';
import type { FilmSpec } from '../engine/types.ts';

const NAME = '_test_style', quiet = () => ({ open: 0.4, wide: 0.5, round: 0 });
const base = (): FilmSpec => ({
  schema: 1, title: 'परीक्षा', language: 'hi', format: 'short', logline: 'एक लड़का एक सवाल पूछता है', titleCard: { shot: 'a2', seconds: 2 }, endCard: { text: 'आप क्या करते?', seconds: 3 }, cast: { raju: { character: 'raju' } },
  scenes: [{ id: 'a', place: { type: 'station', time: 'night' }, mood: 'tender', shots: [
    { id: 'a1', beat: 'hook', camera: { framing: 'full' }, actors: [{ who: 'raju', x: 0.5 }], lines: [{ who: 'raju', text: 'यहाँ कोई ट्रेन नहीं रुकती।' }], actions: [{ at: 0.3, do: 'card', style: 'number', text: '12 साल' }] },
    { id: 'a2', camera: { framing: 'wide' }, actors: [{ who: 'raju' }], seconds: 2 },
    { id: 'a3', beat: 'payoff', camera: { framing: 'close' }, actors: [{ who: 'raju' }], lines: [{ who: 'raju', text: 'मैं इंतज़ार करूँगा।' }], actions: [{ at: 'end', do: 'sfx', name: 'chime' }] }] }],
});
const load = (change: (s: FilmSpec) => void = () => {}) => { const s = base(); change(s); writeJson(path.join(filmDir(NAME), 'film.json'), s); return loadFilm(NAME); };
const picture = (change: (s: FilmSpec) => void, frame: number) => { const f = load(change), r = new Renderer(f, buildTimeline(f, null, false), 'preview', quiet); return sha(Buffer.from(r.render(frame).data())); };
const clean = () => fs.rmSync(filmDir(NAME), { recursive: true, force: true });
before(clean); after(clean);

test('every look draws, and no two looks give the same picture', () => {
  const seen = new Map<string, string>(); for (const look of Object.keys(LOOKS)) { const h = picture(s => { s.look = look; }, 20); assert.ok(!seen.has(h), `${look} looks the same as ${seen.get(h)}`); seen.set(h, look); }
  assert.equal(picture(s => { s.look = 'divine'; }, 20), picture(s => { s.scenes[0].look = 'divine'; }, 20), 'a scene can have its own look');
});
test('every character in the library is valid and has its own appearance', () => {
  const ids = fs.readdirSync(path.join(ROOT, 'library/characters')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)), seen = new Map<string, string>(); assert.ok(ids.length >= 27);
  for (const id of ids) {
    const f = load(s => { s.cast = { raju: { character: id } }; }); assert.deepEqual(checkFilm(f).filter(i => i.level === 'error').map(i => i.text), [], id);
    const h = sha(Buffer.from(new Renderer(f, buildTimeline(f, null, false), 'preview', quiet).render(5).data())); assert.ok(!seen.has(h), `${id} = ${seen.get(h)}`); seen.set(h, id);
  }
});
test('the title waits for its shot, words start at once, and the end card gets its own time', () => {
  const tl = buildTimeline(load(), null, false), plain = buildTimeline(load(s => { delete s.endCard; }), null, false), last = tl.shots.at(-1)!, old = plain.shots.at(-1)!;
  assert.ok(tl.lines[0].start < 0.8); assert.equal(tl.shots.findIndex(s => s.title), 1); assert.ok(Math.abs(last.dur - old.dur - 3) < 0.1); assert.ok(last.lines.at(-1)!.end <= last.start + last.dur - 3 + 1e-6);
  const chime = last.actions.find(a => a.name === 'chime')!; assert.ok(Math.abs(chime.t - old.dur) < 0.1, '"end" means the end of the story, not of the end card');
});
test('a card and a title change the picture only while they are shown', () => {
  const no = (s: FilmSpec) => { s.scenes[0].shots[0].actions = []; }; assert.notEqual(picture(() => {}, 20), picture(no, 20)); assert.equal(picture(() => {}, 2), picture(no, 2));
  const shot = buildTimeline(load(), null, false).shots[1], off = (s: FilmSpec) => { s.titleCard = false; }; assert.ok(shot.title); assert.notEqual(picture(() => {}, shot.startFrame + 24), picture(off, buildTimeline(load(off), null, false).shots[1].startFrame + 24));
});
test('mistakes in looks, cards, beats and title are explained', () => {
  const errs = (c: (s: FilmSpec) => void) => checkFilm(load(c)).filter(i => i.level === 'error').map(i => i.text).join('\n'), card = (s: FilmSpec) => s.scenes[0].shots[0].actions![0]; assert.equal(errs(() => {}), '');
  assert.match(errs(s => { s.look = 'horor'; }), /Did you mean "horror"/); assert.match(errs(s => { card(s).text = ''; }), /needs a "text"/); assert.match(errs(s => { card(s).text = 'क'.repeat(40); }), /too long/); assert.match(errs(s => { card(s).style = 'nummber' as 'number'; }), /Did you mean "number"/);
  assert.match(errs(s => { s.scenes[0].shots[0].beat = 'hok'; }), /Did you mean "hook"/); assert.match(errs(s => { s.titleCard = { shot: 'zz' }; }), /does not exist/);
  assert.ok(checkFilm(load(s => { card(s).text = 'Spider-Man'; })).some(i => i.rights && i.level === 'error'), 'protected names are also found on cards');
});
test('the story report rewards a hook, a question and an answer', () => {
  const score = (c: (s: FilmSpec) => void) => { const f = load(c); return storyReport(f, buildTimeline(f, null, false)); }, good = score(() => {}), flat = score(s => { s.titleCard = undefined; delete s.endCard; for (const x of s.scenes[0].shots) delete x.beat; });
  assert.ok(good.score > flat.score + 15, `${good.score} and ${flat.score}`); for (const r of [good, flat]) { assert.ok(r.score >= 0 && r.score <= 100); for (const p of r.points) assert.equal(p.ok, p.got >= p.of, p.name); }
});
test('every story shape gives a valid film in both formats, with hints left to fill', () => {
  for (const shape of Object.keys(SHAPES)) for (const format of ['wide', 'short'] as const) {
    writeJson(path.join(filmDir(NAME), 'film.json'), filmFromShape(shape, 'नई कहानी', format)); const f = loadFilm(NAME), issues = checkFilm(f); assert.deepEqual(issues.filter(i => i.level === 'error').map(i => `${i.where}: ${i.text}`), [], shape);
    assert.ok(issues.some(i => i.text.includes('[')), `${shape}: the check must remind about the hints`); assert.ok(storyReport(f, buildTimeline(f, null, false)).score >= 80, shape);
  }
});
