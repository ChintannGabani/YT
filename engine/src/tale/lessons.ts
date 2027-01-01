// How the story engine learns from the user. What the user says about one story becomes a lesson: what went wrong, why, one sentence that is true for every story, a bad example and a good one.
// A lesson begins as a draft. It reaches the writer only after the user's yes: then its sentence goes into the story rule that it belongs to, and the rule and the whole set get the next version.
// The two examples stay as a test. "write exam" and the tests run them every time, so an old mistake cannot come back in silence.
// Nothing of one story may get into a rule: names of people from the stories of the channels are refused. The examples are never given to a writer.
import fs from 'node:fs';
import path from 'node:path';
import { FILMS } from '../film.ts';
import { ROOT, StudioError, didYouMean, ensureDir, readJson, sha, writeJson } from '../util.ts';
import { RULES_DIR, TRACED, raiseSet, storyRules, type StoryRule } from './active.ts';
import { chainTroubles } from './chain.ts';
import { askRules } from './editor.ts';
import { followTroubles, type Trouble } from './follow.ts';
import { parseScript, type Card } from './format.ts';
import { planTroubles } from './plan.ts';
import { askTracer } from './tracer.ts';

/** A small scene in the form of a script, and the boxes of the card that belong to it. */
export interface Mini { lines: string[]; card?: Partial<Card> }
/** kind: a mistake is wrong in every story, taste is a wish of the user and never a stop sign. by: counted = the engine finds it for free, asked = a helper has to read it, both = both. */
export interface Lesson { id: string; date: string; from: string; /** The user's own words. */ said: string; kind: 'mistake' | 'taste'; rule: string; failure: string; cause: string; /** One sentence, true for every story. This is what the writer reads. */ principle: string; by: 'counted' | 'asked' | 'both'; /** What the engine must say about the bad example (a regular expression). */ sees?: string; bad: Mini; good: Mini; state: 'draft' | 'on' | 'off'; /** What a real helper said about both examples, and for which words of the rule. */ tried?: { time: string; mark: string; bad: string; good: string; repair: string; ok: boolean } }

const DIR = () => process.env.STUDIO_LESSONS ?? path.join(ROOT, 'library', 'stories', 'lessons'), fileOf = (id: string) => path.join(DIR(), `${id}.json`), filled = (x: unknown, n = 12): x is string => typeof x === 'string' && x.trim().length >= n;
export const lessons = (): Lesson[] => (fs.existsSync(DIR()) ? fs.readdirSync(DIR()).filter(f => f.endsWith('.json')).sort().map(f => readJson<Lesson>(path.join(DIR(), f))) : []);
export const lesson = (id: string): Lesson => { const f = fileOf(id); if (!/^[a-z0-9-]+$/.test(id) || !fs.existsSync(f)) throw new StudioError(`There is no lesson "${id}".${didYouMean(id, lessons().map(l => l.id))}`); return readJson<Lesson>(f); };
const save = (l: Lesson) => { ensureDir(DIR()); writeJson(fileOf(l.id), l); return l; };

/** Names of people in the stories of all channels. A name that is only a role ("दादी", "नर्स") does not count: every story may have one. */
export function storyNames(): string[] {
  const out = new Set<string>(); if (!fs.existsSync(FILMS)) return [];
  for (const ch of fs.readdirSync(FILMS, { withFileTypes: true })) if (ch.isDirectory()) for (const v of fs.readdirSync(path.join(FILMS, ch.name), { withFileTypes: true })) { const f = path.join(FILMS, ch.name, v.name, 'story', 'card.json'); if (!v.isDirectory() || !fs.existsSync(f)) continue; try { for (const p of readJson<Card>(f).people ?? []) { const own = p.name.normalize('NFC').split(/\s+/).filter(w => w.length > 2 && !(p.role ?? '').normalize('NFC').includes(w) && !/^(मास्टर|डॉक्टर|इंस्पेक्टर|चाचा|चाची|काका|काकी|मामा|मामी|दादा|दादी|नाना|नानी|समधी|बाबा|अम्मा|माँ|पिता|पापा|भैया|दीदी|बुआ|मौसी|ताऊ|पंडित|नर्स|दूल्हा|दुल्हन|हवलदार|चौकीदार|फ़ोटोग्राफ़र|कथावाचक)$/u.test(w)); own.forEach(w => out.add(w)); if (own.length && /^[a-z]{4,}$/.test(p.id)) out.add(p.id); } } catch { /* a card that is being written */ } }
  return [...out];
}
/** Words of one story in a text that every story reads. */
export const storyWordsIn = (text: string, names = storyNames()): string[] => { const has = new Set((text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [])); return names.filter(n => has.has(n.toLowerCase())); };

const ruleOf = (l: Lesson): StoryRule => { const r = storyRules('', 'raaz-ka-naksha').find(x => x.id === l.rule); if (!r) throw new StudioError(`The lesson "${l.id}" names the story rule "${l.rule}", which does not exist. Rules: 01 to ${storyRules().at(-1)!.id}.`); return r; };
/** The rule as the writer reads it once this lesson is on. */
export function withPrinciple(text: string, principle: string): string { if (text.includes(principle)) return text; const line = `- ${principle}`, i = text.indexOf('**Learned later.**'); if (i >= 0) { const end = text.indexOf('\n\n', i); return end < 0 ? `${text}\n${line}` : `${text.slice(0, end)}\n${line}${text.slice(end)}`; } const t = text.indexOf('**Test.**'), box = `**Learned later.**\n${line}`; return t < 0 ? `${text}\n\n${box}` : `${text.slice(0, t)}${box}\n\n${text.slice(t)}`; }
/** The words of a rule without the row with the version. */
const ruleMark = (text: string) => sha(text.replace(/^Version: .*$/m, '').trim());
const BASE: Card = { title: 'एक छोटी कहानी', genre: 'suspense', strange: '', question: '', stake: { who: '', loses: '', until: '' }, truth: '', why: '', feeling: '', people: [] };
/** What the engine finds in an example for this one rule, without any helper. */
export function countMini(m: Mini, rule: string): Trouble[] { const s = parseScript(m.lines.join('\n')), card = { ...BASE, ...m.card } as Card, r = storyRules('', 'raaz-ka-naksha').filter(x => x.id === rule); return [...followTroubles(s, card), ...planTroubles(s, card, null, r), ...chainTroubles(s, card, r)].filter(t => t.rule === rule && t.level !== 'tip'); }

/** Is this lesson complete, general and proven? Costs nothing. "stale" is a helper's answer from before the rule changed: it only has to be asked again. */
export function lessonProblems(l: Lesson): { wrong: string[]; stale: string[] } {
  const wrong: string[] = [], stale: string[] = []; if (!/^[a-z0-9-]+$/.test(l.id ?? '')) wrong.push('"id" needs small English letters'); for (const [k, n] of [['said', 8], ['failure', 12], ['cause', 12], ['principle', 25]] as const) if (!filled(l[k], n)) wrong.push(`"${k}" is empty`); if (!['mistake', 'taste'].includes(l.kind)) wrong.push('"kind" must be mistake or taste'); if (!['counted', 'asked', 'both'].includes(l.by)) wrong.push('"by" must be counted, asked or both'); if ((l.principle ?? '').length > 320) wrong.push('"principle" is too long: one or two sentences');
  const names = storyWordsIn(l.principle ?? ''); if (names.length) wrong.push(`"principle" holds something of one story: ${names.join(', ')}. Say it so that it is true for every story`); let rule: StoryRule | null = null; try { rule = ruleOf(l); } catch (e) { wrong.push((e as Error).message); }
  for (const k of ['bad', 'good'] as const) { const s = l[k]?.lines?.length ? parseScript(l[k].lines.join('\n')) : null; if (!s) wrong.push(`"${k}" needs "lines": a small scene in the form of a script`); else if (s.mistakes.length) wrong.push(`"${k}": ${s.mistakes[0]}`); } if (wrong.length || !rule) return { wrong, stale };
  if (l.by !== 'asked') { const bad = countMini(l.bad, l.rule), good = countMini(l.good, l.rule); if (!bad.some(t => !l.sees || new RegExp(l.sees).test(t.text))) wrong.push(`the engine does not see the mistake in the bad example${bad.length ? `. It says: ${bad.map(t => t.text).join(' | ')}` : ''}`); if (good.length) wrong.push(`the engine complains about the good example: ${good[0].text}`); }
  if (l.by !== 'counted') { if (!l.tried) stale.push('no helper has read the two examples yet (write lesson try)'); else if (!l.tried.ok) wrong.push(`a helper did not tell the two examples apart (bad: ${l.tried.bad}, good: ${l.tried.good})`); else if (l.tried.mark !== ruleMark(withPrinciple(rule.text, l.principle))) stale.push('the rule changed after a helper read the two examples (write lesson try)'); } if (l.state === 'on' && !rule.text.includes(l.principle)) wrong.push(`it is on, but its sentence does not stand in rule ${l.rule}, so no writer reads it`); return { wrong, stale };
}
/** Real helpers read both examples, each one alone, with the rule as it would be. They do not know which one is the bad one. */
export async function tryLesson(id: string): Promise<Lesson> {
  const l = lesson(id), r = ruleOf(l), rule = { ...r, text: withPrinciple(r.text, l.principle) }, one = async (m: Mini) => { const raw = m.lines.join('\n'), a = TRACED.includes(rule.id) ? await askTracer(raw, 'suspense', '', [rule]) : await askRules(raw, { ...BASE, ...m.card } as Card, null, '', [rule]), v = a.verdicts.find(x => x.id === rule.id)!; return { state: v.state, why: v.why, repair: v.repair }; }, [bad, good] = await Promise.all([one(l.bad), one(l.good)]), found = bad.state === 'no' || bad.state === 'partly', clean = good.state === 'yes' || good.state === 'none';
  return save({ ...l, tried: { time: new Date().toISOString(), mark: ruleMark(rule.text), bad: `${bad.state}: ${bad.why}`, good: `${good.state}: ${good.why}`, repair: bad.repair, ok: found && clean } });
}
export function newLesson(x: Partial<Lesson> & { id: string }): Lesson { if (!/^[a-z0-9][a-z0-9-]*$/.test(x.id)) throw new StudioError('A lesson needs a name with small English letters, for example: late-promise'); if (fs.existsSync(fileOf(x.id))) throw new StudioError(`There is a lesson "${x.id}" already.`); const scene = { lines: ['## szene · Scene', '> what we see', '**कथावाचक:** …'] }; return save({ from: 'chat', said: '', kind: 'mistake', rule: '', failure: '', cause: '', principle: '', by: 'asked', bad: scene, good: scene, ...x, date: new Date().toISOString().slice(0, 10), state: 'draft' }); }
/** A rule file gets other words: its own version goes up, and the version of the whole set. */
function changeRule(id: string, why: string, work: (text: string) => string) { const r = storyRules('', 'raaz-ka-naksha').find(x => x.id === id)!, next = work(r.text); if (next === r.text) return; const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); fs.writeFileSync(path.join(RULES_DIR(), r.file), next.replace(/^Version: .*$/m, `Version: ${r.version + 1} (${date})`) + '\n'); raiseSet(why); }
/** The user's yes: from now on every new story, every change and every check has it. */
export function acceptLesson(id: string): Lesson { const l = lesson(id), { wrong, stale } = lessonProblems(l); if (wrong.length || stale.length) throw new StudioError(`This lesson is not ready:\n  ${[...wrong, ...stale].join('\n  ')}`); changeRule(l.rule, `lesson ${id}: ${l.principle.slice(0, 80)}`, t => withPrinciple(t, l.principle)); return save({ ...l, state: 'on' }); }
export function dropLesson(id: string): Lesson { const l = lesson(id); changeRule(l.rule, `lesson ${id} is off`, t => t.replace(`\n- ${l.principle}`, '').replace(/\*\*Learned later\.\*\*\n\n/, '')); return save({ ...l, state: 'off' }); }
