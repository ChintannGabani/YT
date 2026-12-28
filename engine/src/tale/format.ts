// The files of the story engine. They live in the folder of the video, so the website, Claude and you all see the same thing.
//   story/ideas.json    ten ideas, the best three                      story/card.json     the story card: question, truth, who can lose what
//   story/titles.json   ten titles, three thumbnail ideas, the promise  story/map.json      the question map: what opens, closes and turns in every part
//   story/script.md     the script that you read and say yes to        story/shorts.md     the Shorts, in the same form
//   story/state.json    which step is done                              check/*.json        what the checks found
import fs from 'node:fs';
import path from 'node:path';
import { filmDir } from '../film.ts';
import { ROOT, StudioError, ensureDir, readJson, sha, writeJson } from '../util.ts';

export interface Idea { id: string; title: string; first: string; last: string; strange?: string; why?: string; like?: string }
export interface Ideas { best: string[]; ideas: Idea[] }
export interface Card { title: string; genre: string; strange: string; question: string; stake: { who: string; loses: string; until: string }; truth: string; why: string; feeling: string; people: { id: string; name: string; role: string }[]; clues?: { id: string; text: string }[]; false?: { track: string; reason: string }[]; simpler?: { answer: string; closed: string }[] }
export interface Titles { titles: { text: string; why?: string }[]; chosen: number; thumbs: { picture: string; words: string; why?: string }[]; chosenThumb: number; promise: { text: string; shown: string; answered: string } }
export const KINDS = ['question', 'clue', 'danger', 'turn', 'breath', 'answer', 'heart'] as const;
export interface Beat { part: string; change: string; kind: (typeof KINDS)[number]; opens?: string[]; closes?: string[]; tools?: string[] }
export interface StoryMap { main: string; questions: { id: string; text: string }[]; beats: Beat[] }
export interface Line { who: string; text: string; words: number; at: number; dur: number }
export interface Part { id: string; name: string; at: number; dur: number; lines: Line[]; pictures: string[]; marks: { what: string; id: string; at: number }[] }
export interface Script { title: string; parts: Part[]; seconds: number; words: number; mistakes: string[] }
export interface StorySettings { viewers: Ask; breaker: Ask; judges: Ask; wordsPerSecond: number; goal: number; rounds: number; minutes: { good: number; min: number; max: number } }
export interface Ask { model: string; effort: string }
export interface Craft { tools: Record<string, { name: string; does: string; example: string; from: string }>; genres: Record<string, { name: string; question: string; strong: string[]; special: string; needs: { clues: number; turns: number } }>; repairs: Record<string, { weak: string; repair: string }> }

export const craft = (): Craft => readJson<Craft>(path.join(ROOT, 'library', 'stories', 'story-craft.json'));
export const storySettings = (): StorySettings => readJson<StorySettings>(path.join(ROOT, 'settings', 'story.json'));
export const MARKS = ['clue', 'answer', 'stop', 'like', 'comment', 'bridge'];
export const NARRATOR = 'कथावाचक';
const wordsOf = (s: string) => (s.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).length;
export const cleanText = (s: string) => s.replace(/\([^)]*\)/g, ' ').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();

/** Reads a script. A part starts with "## id · Name", a spoken line is "**Name:** text", "> " is what we see, <!-- clue: id --> marks a clue. */
export function parseScript(text: string, perSecond = storySettings().wordsPerSecond): Script {
  const parts: Part[] = [], mistakes: string[] = [], seen = new Set<string>(); let at = 0, title = '', part: Part | null = null;
  text.replace(/^\ufeff/, '').replace(/\r/g, '').split('\n').forEach((raw, i) => {
    const s = raw.trim(), row = i + 1; if (!s) return;
    const h1 = /^#\s+(.+)$/.exec(s); if (h1) { title ||= h1[1].trim(); return; }
    if (/^##\s/.test(s)) {
      const h = /^##\s+([a-z0-9][a-z0-9-]*)\s*·\s*(.+)$/.exec(s); if (!h) { mistakes.push(`line ${row}: a part must look like "## hook · Name", with small English letters before the dot`); return; }
      if (seen.has(h[1])) mistakes.push(`line ${row}: the part "${h[1]}" is there two times`); seen.add(h[1]); part = { id: h[1], name: h[2].trim(), at, dur: 0, lines: [], pictures: [], marks: [] }; parts.push(part); return;
    }
    if (!part) { if (!s.startsWith('<!--') && !s.startsWith('>')) mistakes.push(`line ${row}: text before the first part`); return; }
    const mark = /^<!--\s*([a-z]+)\s*(?::\s*([\w-]+))?\s*-->$/.exec(s); if (mark) { if (MARKS.includes(mark[1])) part.marks.push({ what: mark[1], id: mark[2] ?? '', at }); else mistakes.push(`line ${row}: the mark "${mark[1]}" does not exist. Marks: ${MARKS.join(', ')}`); return; }
    if (s.startsWith('>')) { part.pictures.push(s.replace(/^>\s*/, '')); at += 0.7; part.dur = at - part.at; return; }
    const l = /^\*\*([^*:]+):\*\*\s*(.+)$/.exec(s) ?? /^\*\*([^*:]+)\*\*\s*:\s*(.+)$/.exec(s); if (!l) { mistakes.push(`line ${row}: this is no spoken line ("**Name:** text"), no picture ("> ...") and no mark: "${s.slice(0, 40)}"`); return; }
    const say = cleanText(l[2]), words = wordsOf(say), dur = words / perSecond + 0.5 + (say.match(/…/g) ?? []).length * 0.2; part.lines.push({ who: l[1].trim(), text: say, words, at, dur }); at += dur; part.dur = at - part.at;
  });
  if (!parts.length) mistakes.push('there is no part yet ("## hook · Name")'); for (const p of parts) if (!p.lines.length && !p.pictures.length) mistakes.push(`the part "${p.id}" is empty`);
  return { title, parts, seconds: at, words: parts.reduce((n, p) => n + p.lines.reduce((m, l) => m + l.words, 0), 0), mistakes };
}
export interface Piece { parts: string[]; at: number; to: number; seen: string; heard: string; answer: boolean }
/** The script in pieces, as a viewer gets it: no marks, no notes, no headings. "heard" is for somebody who only listens. A new piece starts with a part (never shorter than 20 seconds) and always where the answer begins. */
export function pieces(raw: string, script: Script, perSecond = storySettings().wordsPerSecond): Piece[] {
  const out: Piece[] = []; let seen: string[] = [], heard: string[] = [], ids: string[] = [], from = 0, at = 0, answer = false, id = '';
  const cut = () => { if (seen.length) out.push({ parts: [...new Set(ids)], at: from, to: at, seen: seen.join('\n'), heard: heard.join('\n'), answer }); seen = []; heard = []; ids = id ? [id] : []; from = at; };
  for (const row of raw.replace(/^\ufeff/, '').replace(/\r/g, '').split('\n')) {
    const s = row.trim(); if (!s) continue; const h = /^##\s+([a-z0-9-]+)\s*·/.exec(s); if (h) { id = h[1]; if (at - from >= 20) cut(); else ids.push(id); continue; } if (!id) continue;
    if (s.startsWith('<!--')) { if (/^<!--\s*answer/.test(s) && !answer) { cut(); answer = true; } continue; }
    if (s.startsWith('>')) { seen.push(`(हम देखते हैं: ${s.slice(1).trim()})`); at += 0.7; continue; } const l = /^\*\*([^*:]+):?\*\*\s*:?\s*(.+)$/.exec(s); if (!l) continue;
    const say = cleanText(l[2]); seen.push(`${l[1].trim()}: ${say}`); heard.push(`${l[1].trim()}: ${say}`); at += wordsOf(say) / perSecond + 0.5 + (say.match(/…/g) ?? []).length * 0.2;
  }
  cut(); if (out.length && script.seconds) out.at(-1)!.to = script.seconds; return out;
}

// ------------------------------------------------------------------ the folder of one story
export interface Tale { name: string; dir: string; story: (f: string) => string; check: (f: string) => string }
export function tale(name: string): Tale {
  if (!name) throw new StudioError('Which video? Give its folder name, for example: studio write status case-01-dulhan'); const dir = filmDir(name); if (!fs.existsSync(dir)) throw new StudioError(`There is no video folder "${name}".`);
  return { name: path.basename(dir), dir, story: f => path.join(dir, 'story', f), check: f => path.join(dir, 'check', f) };
}
export const has = (f: string) => fs.existsSync(f);
export const maybe = <T>(f: string): T | null => (has(f) ? readJson<T>(f) : null);
export const readScript = (t: Tale, file = 'script.md') => { const f = t.story(file); if (!has(f)) throw new StudioError(`There is no story/${file} yet.`); return fs.readFileSync(f, 'utf8'); };
/** A short mark of the text. A check that saw another text is old. */
export const textMark = (s: string) => sha(s.replace(/\r/g, '').trim());
export const channelOf = (t: Tale) => path.basename(path.dirname(t.dir));

// ------------------------------------------------------------------ steps, so that you can watch the work on the website
export const STEPS = ['card', 'titles', 'map', 'script', 'polish', 'code', 'viewers', 'breaker', 'new', 'repair', 'shorts', 'report'] as const;
export type StepId = (typeof STEPS)[number];
export const STEP_NAME: Record<StepId, string> = { card: 'Story card', titles: 'Titles and thumbnail ideas', map: 'Question map', script: 'Script', polish: 'Every line again', code: 'Counting check', viewers: 'Fresh viewers', breaker: 'Story breaker', new: 'Is it new?', repair: 'Repairs', shorts: 'Shorts', report: 'Report' };
export interface State { round: number; steps: Partial<Record<StepId, { state: 'working' | 'done' | 'failed' | 'skipped'; at: string; text: string }>>; ready: string | null }
export const readState = (t: Tale): State => { const s = maybe<State>(t.story('state.json')); return { round: s?.round ?? 0, steps: s?.steps ?? {}, ready: s?.ready ?? null }; };
export function mark(t: Tale, step: StepId, state: 'working' | 'done' | 'failed' | 'skipped', text = '') { const s = readState(t); s.steps[step] = { state, at: new Date().toISOString(), text }; if (step !== 'report') s.ready = null; ensureDir(t.story('')); writeJson(t.story('state.json'), s); }
export function setState(t: Tale, change: (s: State) => void) { const s = readState(t); change(s); ensureDir(t.story('')); writeJson(t.story('state.json'), s); }
