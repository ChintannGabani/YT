// The story rules of the user (library/stories/rules/*.md), 01 to 27: how people come in, how clues are found out, why somebody decides something, how it ends.
// They are the one source for everybody: the writer gets them in "write help-me" (new story, change of one part, Shorts), the tracer, the listener and the editor judge by them.
// Every rule has a version, and the whole set has one too (rules/set.json). A check that was made with older rules is old, like a check of an older text.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, StudioError, readJson, sha, writeJson } from '../util.ts';

export interface StoryRule { id: string; name: string; version: number; for: string[]; /** Only for these channels. Empty: for all. */ channels: string[]; text: string; file: string }
export interface RuleSet { name: string; version: number; /** A mark of all rule files. If it does not fit, somebody changed a rule and did not raise the version of the set. */ mark: string; history: { version: number; date: string; why: string }[] }
export const RULES_DIR = () => process.env.STUDIO_STORY_RULES ?? path.join(ROOT, 'library', 'stories', 'rules'); const list = (x: string | undefined) => (x ?? '').split(',').map(s => s.trim()).filter(Boolean);
/** The rules for one kind of story on one channel. A rule without a version is a mistake: nobody could see that it changed. No rules at all is a mistake too: then a story would be written without them, and nobody would notice. Without a channel you get the rules that count everywhere. */
export function storyRules(genre = '', channel = ''): StoryRule[] {
  const dir = RULES_DIR(), files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^\d\d-.*\.md$/.test(f)).sort() : []; if (!files.length) throw new StudioError(`The story rules are missing (${dir.replace(/\\/g, '/')}). No story is written or checked without them.`);
  return files.map(f => {
    const text = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r/g, '').trim(), title = /^# Story rule (\d\d) · (.+)$/m.exec(text), version = Number(/^Version: (\d+)/m.exec(text)?.[1]), kinds = list(/^For: (.+)$/m.exec(text)?.[1]);
    if (!title || title[1] !== f.slice(0, 2) || !version || !kinds.length) throw new StudioError(`library/stories/rules/${f} needs "# Story rule ${f.slice(0, 2)} · Name", "Version: 1" and "For: all".`); return { id: title[1], name: title[2], version, for: kinds, channels: list(/^Channel: (.+)$/m.exec(text)?.[1]), text, file: f };
  }).filter(r => (!genre || r.for.includes('all') || r.for.includes(genre)) && (!r.channels.length || r.channels.includes(channel)));
}
/** A mark of all rule files, whatever kind they are for. */
export const allRulesMark = () => { const dir = RULES_DIR(); return sha(fs.readdirSync(dir).filter(f => /^\d\d-.*\.md$/.test(f)).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r/g, '').trim()).join('\n')); };
export const ruleSet = (): RuleSet => { const f = path.join(RULES_DIR(), 'set.json'); return fs.existsSync(f) ? readJson<RuleSet>(f) : { name: 'story-rules', version: 0, mark: '', history: [] }; };
/** "story-rules v2": for the trace of the writer, the report and the website. A star: a rule was changed by hand after this version. */
export const setName = () => { const s = ruleSet(); return `${s.name} v${s.version}${s.mark === allRulesMark() ? '' : '*'}`; };
/** After a change of a rule: the next version of the whole set, and why. */
export function raiseSet(why: string): RuleSet { const s = ruleSet(), mark = allRulesMark(); if (s.mark === mark) return s; const n = { ...s, version: s.version + 1, mark, history: [...s.history, { version: s.version + 1, date: new Date().toISOString().slice(0, 10), why }] }; writeJson(path.join(RULES_DIR(), 'set.json'), n); return n; }
/** What a listener can judge who only hears the story one time. */
export const HEARD = ['01', '02', '05', '08', '10', '27'];
/** What has to be followed from the beginning to the end: promises, phones, ways, leads. The tracer does that, who knows the lines but never the plan (tracer.ts). The editor judges the others. */
export const TRACED = ['18', '19', '20', '21', '22', '23', '24', '25', '26'];
const pick = (genre: string, channel: string, only?: string[]) => storyRules(genre, channel).filter(r => !only || only.includes(r.id));
/** Which rules a check was made with, for people: "01 v1, 02 v1". */
export const rulesName = (genre = '', channel = '', only?: string[]) => pick(genre, channel, only).map(r => `${r.id} v${r.version}`).join(', ');
/** A short mark of these rules. If one word in them changes, the check has to be made again. */
export const rulesMark = (genre = '', channel = '', only?: string[]) => sha(pick(genre, channel, only).map(r => r.text).join('\n'));
