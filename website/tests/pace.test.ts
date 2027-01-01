// The time that is left (shared/pace.ts), tried on the real steps of the first measured story (tests/pace-first-story.json: second, tool, step).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { slept } from '../server/pace.ts';
import { MEASURED, makePlan, openPart, partOf, timeLeft, timesOf, type Mark, type Part, type Sample, type Times } from '../shared/pace.ts';
import type { Task } from '../shared/types.ts';

const real = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'pace-first-story.json'), 'utf8')) as { end: number; steps: [number, string, string][] }, iso = (s: number) => new Date(s * 1000).toISOString(), input = (tool: string, what: string) => (tool === 'Bash' ? { command: `node YouT/engine/src/cli.ts ${what}` } : { file_path: `E:\\YouT\\videos\\a\\story\\${what}` });
const marks: Mark[] = [{ part: 'plan', at: iso(0) }]; for (const [s, tool, what] of real.steps) { const now = marks.at(-1)!.part as Part, p = partOf(now, tool, input(tool, what)); if (p !== now) marks.push({ part: p, at: iso(s) }); }
const STORY = MEASURED.filter(x => x.kind === 'story'), CHANGE = MEASURED.filter(x => x.kind === 'change');
const until = (l: Mark[], s: number) => l.filter(m => Date.parse(m.at) <= s * 1000), story = (times: Times): Sample => ({ kind: 'story', model: 'opus', at: iso(0), times }), all = (t: Times) => Object.values(t).reduce((a, b) => a + b, 0);

test('the parts of the real story are seen in the right order, and the first plan is made of them', () => {
  assert.deepEqual([...new Set(marks.map(m => m.part))], ['plan', 'card', 'script', 'check', 'repair', 'shorts', 'report']); const t = timesOf(marks, real.end * 1000); assert.equal(Math.round(all(t)), real.end, 'no second is lost'); for (const [p, s] of Object.entries(MEASURED[0].times)) assert.ok(Math.abs(t[p as Part]! - s) <= 1, `${p}: ${t[p as Part]} and ${s}`);
});
test('during the real story it always counts down to the end, without zero and without wild jumps', () => {
  const plan = makePlan(STORY)!; let off = 0, n = 0; for (let s = 0; s < real.end; s += 20) { const l = timeLeft(plan, until(marks, s), s * 1000)!, left = real.end - s; assert.ok(l.s > 0 && l.from < l.s && l.s < l.to, `second ${s}`); off += Math.abs(l.s - left); n++; }
  assert.ok(off / n < 300, `it was off by ${Math.round(off / n)} seconds on average`);
});
test('the range is honest: in about 8 of 10 made-up works the real time lies inside', () => {
  let x = 7; const chance = () => (x = (x * 48271) % 2147483647) / 2147483647, curve = () => Math.sqrt(-2 * Math.log(chance())) * Math.cos(2 * Math.PI * chance()), plan = makePlan(STORY)!, hits: number[] = [], when = [0, 0.4, 0.75];
  for (const part of when) { let inside = 0; for (let i = 0; i < 600; i++) { let at = 0; const l: Mark[] = []; for (const p of plan.parts) { l.push({ part: p.part, at: iso(at) }); at += p.s * Math.exp(p.spread * curve() - p.spread ** 2 / 2); } const now = at * part, r = timeLeft(plan, until(l, now), now * 1000)!; if (at - now >= r.from && at - now <= r.to) inside++; } hits.push(inside / 600); }
  for (const h of hits) assert.ok(h > 0.7 && h < 0.92, hits.join(' '));
});
test('it learns: the last five works count, and works that are alike make the range smaller', () => {
  const twice = story(Object.fromEntries(Object.entries(MEASURED[0].times).map(([k, v]) => [k, v * 2]))), one = makePlan(STORY)!, five = makePlan([...STORY, twice, twice, twice, twice, twice])!; assert.equal(five.works, 5); assert.ok(Math.abs(five.first / one.first - 2) < 0.1, 'the first story is forgotten'); const width = (p: typeof one) => { const l = timeLeft(p, [{ part: 'plan', at: iso(0) }], 0)!; return (l.to - l.from) / l.s; }; assert.ok(width(five) < width(one) * 0.8);
});
test('a change can be one word or half of the story: its range is wide, and it learns too', () => {
  const start: Mark[] = [{ part: 'plan', at: iso(0) }], of = (l: Sample[]) => timeLeft(makePlan(l), start, 0)!, one = of(CHANGE), took = all(CHANGE[0].times), small: Sample = { ...CHANGE[0], times: { plan: 120, repair: 300, report: 40 } }, after = of([...CHANGE, small, small, small]);
  assert.ok(one.from < took * 0.5 && one.to > took * 1.6, `${one.from} to ${one.to} for ${took}`); assert.ok(after.s < one.s * 0.6, `${after.s} after three small changes, ${one.s} before`); assert.ok(of(STORY).to / of(STORY).from < one.to / one.from, 'a story is less different from the last one');
});
test('nothing measured: no time is said', () => { assert.equal(makePlan([]), null); assert.equal(timeLeft(null, marks, 0), null); assert.equal(timeLeft(makePlan(STORY), undefined, 0), null); assert.equal(timeLeft(makePlan(STORY), [{ part: 'plan', at: iso(0) }, { part: '', at: iso(5) }], 9000), null, 'Claude does not work now'); });
test('a break does not count, and a part that takes too long says so', () => {
  assert.deepEqual(timesOf([{ part: 'plan', at: iso(0) }, { part: '', at: iso(100) }, { part: 'plan', at: iso(5000) }, { part: 'card', at: iso(5050) }], 5060_000), { plan: 150, card: 10 }); const plan = makePlan(STORY)!, at = (s: number) => timeLeft(plan, [{ part: 'plan', at: iso(0) }], s * 1000)!; assert.equal(at(600).late, null); assert.equal(at(3000).late, 'plan'); assert.ok(at(9000).s > all(MEASURED[0].times) - MEASURED[0].times.plan! - 300, 'the other parts still come');
});
test('without Shorts there is no time for them, and the report comes after the repairs', () => {
  const plan = makePlan(STORY, 'plan', ['shorts'])!, done = (l: string[], more = {}) => ({ ...Object.fromEntries(l.map(x => [x, { state: 'done' }])), shorts: { state: 'skipped' }, ...more }), checked = ['card', 'titles', 'map', 'script', 'polish', 'reader', 'viewers', 'breaker']; assert.ok(!plan.parts.some(p => p.part === 'shorts')); assert.ok(plan.first < makePlan(STORY)!.first);
  assert.equal(openPart(done(checked)), 'repair'); assert.equal(openPart(done([...checked, 'repair'])), 'report'); const go = (shorts: boolean) => partOf('repair', 'Bash', input('Bash', 'write step x repair done'), shorts); assert.equal(go(true), 'shorts'); assert.equal(go(false), 'report');
  const none = story({ ...MEASURED[0].times, shorts: undefined }); assert.equal(makePlan([...STORY, none])!.parts.find(p => p.part === 'shorts')!.s, MEASURED[0].times.shorts, 'a story without Shorts does not make the time for Shorts smaller');
});
test('while the computer sleeps, no time counts', () => { const t = { marks: [{ part: 'plan', at: iso(0) }] } as Task; slept(t, 1000_000, 8000_000); assert.deepEqual(timesOf(t.marks!, 8060_000), { plan: 1060 }); });
test('a stopped story goes on with the first part that is open, and only the repairs can come back', () => {
  const ok = (...s: string[]) => Object.fromEntries(s.map(x => [x, { state: 'done' }])); assert.equal(openPart({}), 'plan'); assert.equal(openPart(ok('card')), 'card'); assert.equal(openPart(ok('card', 'titles', 'map', 'script')), 'script'); const checked = ['card', 'titles', 'map', 'script', 'polish', 'reader', 'viewers', 'breaker']; assert.equal(openPart(ok(...checked)), 'repair'); assert.equal(openPart(ok(...checked, 'repair')), 'shorts'); assert.equal(openPart(ok(...checked, 'shorts')), 'report'); assert.equal(openPart({ ...ok(...checked), listener: { state: 'done' }, editor: { state: 'failed' } }), 'check', 'the editor is not done'); assert.equal(openPart({ ...ok(...checked), listener: { state: 'skipped' }, editor: { state: 'skipped' } }), 'repair', 'an older story'); assert.deepEqual(makePlan(MEASURED, 'shorts')!.parts.map(p => p.part), ['shorts', 'report']);
  const go = (now: Part, what: string, tool = 'Bash') => partOf(now, tool, input(tool, what)); assert.equal(go('report', 'write viewers x'), 'repair'); assert.equal(go('repair', 'write reader x'), 'repair'); assert.equal(go('repair', 'script.md', 'Write'), 'repair'); assert.equal(go('check', 'write check x'), 'check'); assert.equal(go('script', 'write listener x'), 'check'); assert.equal(go('repair', 'write editor x'), 'repair'); assert.equal(go('plan', 'write keep x "before the change"'), 'plan'); assert.equal(go('all', 'write report x'), 'all');
});
