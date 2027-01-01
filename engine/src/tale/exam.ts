// The exam of the story engine: small test stories of every kind, some of them bad on purpose. After every new rule or change the engine must still see the difference.
// It costs nothing: what the helpers found in these stories was asked one time and is kept in the files ("eyes").
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, log, readJson } from '../util.ts';
import { checkTale, pointsOf, type Eyes } from './check.ts';
import { parseScript, type Card, type StoryMap, type Titles } from './format.ts';
import { lessonProblems, lessons } from './lessons.ts';

/** weak: points that must be low. stops: stop signs that must come. most: a bad story may get so many points (65 if it is not said). */
export interface TestTale { name: string; about: string; expect: 'good' | 'bad'; most?: number; weak: string[]; stops: string[]; card: Card; map: StoryMap; titles: Titles; script: string[]; eyes?: Eyes }
export interface ExamResult { name: string; about: string; expect: 'good' | 'bad'; points: number; stops: number; passed: boolean; why: string[] }
const DIR = path.join(ROOT, 'tests', 'tales');
export const testTales = (): TestTale[] => fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort().map(f => readJson<TestTale>(path.join(DIR, f)));
export function examOne(t: TestTale): ExamResult {
  const c = checkTale(parseScript(t.script.join('\n')), t.card, t.map, t.titles, [], t.eyes), points = pointsOf(c.items), most = t.most ?? 65, stops = c.found.filter(f => f.level === 'stop'), why: string[] = [];
  if (t.expect === 'good') { if (points < 80) why.push(`a good story got only ${points}`); for (const s of stops) why.push(`stop sign in a good story: ${s.text}`); } else { if (points > most && !stops.length) why.push(`a bad story got ${points} and no stop sign`); for (const w of t.weak) { const i = c.items.find(x => x.name === w); if (!i || i.got > i.of * 0.6) why.push(`did not see: ${w}`); } for (const s of t.stops) if (!stops.some(x => new RegExp(s).test(x.text))) why.push(`no stop sign for: ${s}`); }
  return { name: t.name, about: t.about, expect: t.expect, points, stops: stops.length, passed: !why.length, why };
}
export function exam(): boolean { const all = testTales().map(examOne); for (const r of all) { (r.passed ? log.ok : log.error)(`${r.name}: ${r.points} points, ${r.stops} stop signs, it is a ${r.expect} story`); for (const w of r.why) log.info(`    ${w}`); } const ok = all.every(r => r.passed), learned = examLessons(); log.info(ok ? `The engine passed the exam (${all.length} of ${all.length}).` : `The engine did not pass: ${all.filter(r => !r.passed).length} of ${all.length} are wrong.`); return ok && learned; }
/** Every mistake that the user found must still be found. An answer of a helper from before a rule changed is no fault: it only says what to ask again. */
function examLessons(): boolean { const on = lessons().filter(l => l.state === 'on'); let ok = true; for (const l of on) { const { wrong, stale } = lessonProblems(l); if (wrong.length) { ok = false; log.error(`lesson ${l.id} (rule ${l.rule}): ${wrong.join('; ')}`); } else if (stale.length) log.warn(`lesson ${l.id} (rule ${l.rule}): ${stale.join('; ')}`); else log.ok(`lesson ${l.id} (rule ${l.rule}): the engine still finds this mistake`); } return ok; }
