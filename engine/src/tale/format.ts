// The files of the story engine. They live in the folder of the video, so the website, Claude and you all see the same thing.
//   story/idea.json     whose idea it is, and which kind of story        story/ideas.json    ten ideas, the best three
//   story/card.json     the story card: question, truth, who can lose what
//   story/titles.json   ten titles, three thumbnail ideas, the promise  story/map.json      the question map: what opens, closes and turns in every part
//   story/script.md     the script that you read and say yes to        story/shorts.md     the Shorts, in the same form
//   story/state.json    which step is done                              check/*.json        what the checks found
import fs from 'node:fs';
import path from 'node:path';
import { filmDir } from '../film.ts';
import { NARRATOR, cleanText, spokenLine, wantsShorts } from '../takes.ts';
import { ROOT, StudioError, ensureDir, readJson, sha, writeJson } from '../util.ts';

export interface Idea { id: string; title: string; first: string; last: string; strange?: string; why?: string; like?: string; genre?: string }
export interface Ideas { best: string[]; ideas: Idea[]; chosen?: string }
/** Where the idea comes from. "you": the user wrote it, so nobody asks if it is new. "genre" is empty when Claude may decide the kind. */
export interface IdeaNote { from: 'you' | 'claude'; genre: string; text: string; made: string }
/** A place in a holy book or a page with facts. "words" are copied from that page: the engine opens it and looks if they are really there. */
export interface Source { id?: string; work: string; link: string; words: string; shows: string }
/** Some words that stand in one part of the script: in a spoken line, or in a picture. */
export interface Spot { part: string; words: string }
/** A person on the card. Only id, name and role are old; the rest is the private plan of story rule 01, and older cards do not have it. voice: the name in front of the lines, when it is not in "name". enters: the spoken words that say who this is. first: their first sentence that matters. back: the later moment that changes how we see them. late: why we are not told who this is. */
export interface Person { id: string; name: string; role: string; voice?: string; center?: boolean; wants?: string; fears?: string; hides?: string; knows?: string; does?: string; enters?: Spot; first?: Spot; back?: Spot; late?: string }
/** One step on the way of a clue (story rule 02). */
export interface Step extends Spot { is: 'plant' | 'believed' | 'decision' | 'against' | 'chance' | 'test' | 'result' }
export interface Clue { id: string; text: string; steps?: Step[]; /** What is still open after its last step. */ unknown?: string }
/** clocks: what a wrong clock shows at a known moment. events: what really happened when, and what a clock showed. records: from when to when a recording runs. proofs: somebody concludes something about an event from a recording. lasts: a span. order: events one after the other. */
export interface Times { clocks?: { id: string; shows: string; real: string }[]; events?: { id: string; what: string; real: string; shows?: string; clock?: string }[]; records?: { id: string; what: string; from: string; to: string }[]; proofs?: { part: string; record: string; about: string }[]; lasts?: { what: string; from: string; to: string; seconds: number }[]; order?: string[] }
/** The private plan for the story rules (library/stories/rules). Every box is optional: older cards do not have them and still work. A Spot names words of the script, so the engine sees when a repair took them away. */
export interface Choice { who: string; does: string; goal: string; price: string; /** The simple way, and why it did not work. */ simpler: string; fails: string; then: string; /** The spoken words in which we hear the reason. */ said: Spot; /** Rule 19: the earlier ordinary moment in which this wish or fear was already there. */ root?: Spot; /** Rule 20: where we see or hear the easy way fail. */ tried?: Spot; /** It can be taken back, so nobody has to try something else first. */ small?: boolean }
export interface Obvious { what: string; who: string; said: Spot; result: Spot }
export interface Hook { human: Spot; breaks: Spot; question: Spot }
export interface Clock { until: string; steps: (Spot & { changes: string })[] }
export interface Theory { text: string; support: Spot; test: Spot; true?: boolean }
export interface Accident { what: string; kind: 'routine' | 'decision' | 'accident'; /** Does the riddle fall without it? */ needed: boolean; said?: Spot }
export interface Bond { who: string; moment: Spot; again: Spot }
export interface Wrong { who: string; believes: Spot; costs: string; admits: Spot }
/** proofs: "between" are the seconds that there really were for this way. impossible: nobody can go so fast. possible: it can be done in that time. */
/** model: the file of the place in the box of the channel. Then from and to are names in it, and the engine measures the ways itself. shut: doors that are locked. */
export interface Route { model?: string; places: Spot[]; ways: { id: string; from: string; to: string; seconds: number; shut?: string[] }[]; proofs: { way: string; between: number; says: 'impossible' | 'possible'; part?: string }[]; decides: Spot; without: string }
export interface Hurt { who: string; by: string; says: Spot; change: Spot }
export interface Last { from: Spot; to: Spot; means: string }
/** Rule 18: somebody who could be reached and then could not. The steps stand in the order of time. left: it lies somewhere and has power. */
export const CONTACT = ['has', 'left', 'rings', 'answers', 'dead', 'off', 'back'] as const;
export interface Contact { who: string; by: string; steps: { at: string; state: (typeof CONTACT)[number] }[]; why: Spot; next: Spot; costs: string }
/** Rule 21. until: this step asks for more time, and the new hour counts from now on. */
export interface Vow { who: string; to: string; what: string; due: string; said: Spot; steps: (Spot & { at: string; does: string; until?: string })[]; end: 'kept' | 'broken' | 'freed' }
/** Rule 23: a conclusion on which the search rests. by: what speaks for it and does not depend on each other. sure: where it is settled, one way or the other. */
export interface Claim23 extends Spot { text: string; who: string; is: 'seen' | 'told' | 'guess'; other: string; by: Spot[]; sure: Spot; /** It turns out to be wrong, and the story says so. */ wrong?: boolean }
/** Rule 24: who was where, also in the hours that we never see. busy: seconds that something takes there, for example changing clothes. */
export interface Moves { people: { who: string; steps: { at: string; place: string; busy?: number; does?: string }[] }[]; ways?: { from: string; to: string; seconds: number }[]; things?: { what: string; steps: { at: string; with: string }[] }[] }
/** Rule 25: something a witness says that leads somewhere. */
export interface Lead { who: string; points: string; knew: string; said: Spot; then: 'followed' | 'blocked' | 'later'; by: Spot }
/** Rule 26: from when on they know where to go, when they go, and what every explanation after the answer changes. */
export interface Go { learned: Spot; moves: Spot; told: (Spot & { changes: string })[] }
export interface PlanBoxes { contact?: Contact[]; promises?: Vow[]; claims?: Claim23[]; moves?: Moves; leads?: Lead[]; go?: Go; choices?: Choice[]; obvious?: Obvious[]; hook?: Hook; clock?: Clock; theories?: Theory[]; accidents?: Accident[]; bond?: Bond; wrong?: Wrong; route?: Route; /** The id of the part with the big moment. */ peak?: string; hurt?: Hurt[]; last?: Last }
export interface Card extends PlanBoxes { title: string; genre: string; strange: string; question: string; stake: { who: string; loses: string; until: string }; truth: string; why: string; feeling: string; people: Person[]; clues?: Clue[]; false?: { track: string; reason: string }[]; simpler?: { answer: string; closed: string }[]; /** The extra boxes of the kind (story-craft.json, "boxes"). */ special?: Record<string, string>; sources?: Source[]; /** What really happened when. The engine calculates it (follow.ts). */ times?: Times }
export interface Titles { titles: { text: string; why?: string }[]; chosen: number; thumbs: { picture: string; words: string; why?: string }[]; chosenThumb: number; promise: { text: string; shown: string; answered: string } }
export const KINDS = ['question', 'clue', 'danger', 'turn', 'breath', 'answer', 'heart'] as const;
/** The ways in which something is found out (story rule 07). */
export const WAYS = ['interview', 'reconstruction', 'failed', 'memory', 'observation', 'object', 'sound', 'document', 'confession'] as const;
/** how, because: rule 07, what is found here in which way, and what made them look exactly here. next: rule 14, the decision or question that everybody waits for after it. */
export interface Beat { part: string; change: string; kind: (typeof KINDS)[number]; opens?: string[]; closes?: string[]; tools?: string[]; how?: (typeof WAYS)[number]; because?: string; next?: string }
export interface StoryMap { main: string; questions: { id: string; text: string }[]; beats: Beat[] }
export interface Line { who: string; text: string; words: number; at: number; dur: number }
export interface Part { id: string; name: string; at: number; dur: number; lines: Line[]; pictures: string[]; /** The same pictures with their time. */ views: { text: string; at: number }[]; marks: { what: string; id: string; at: number }[] }
export interface Script { title: string; parts: Part[]; seconds: number; words: number; mistakes: string[]; /** The text as it was written. */ raw: string }
export interface StorySettings { viewers: Ask; breaker: Ask; judges: Ask; reader: Ask; listener: Ask; editor: Ask; tracer: Ask; ear: Ask; sources: Ask; wordsPerSecond: number; goal: number; rounds: number; minutes: { good: number; min: number; max: number } }
export interface Ask { model: string; effort: string }
/** One kind of story. secret: the end must be a surprise. sources: so many places in books or pages are needed. old: the story may be known, so nobody asks if it is new. boxes: extra boxes of the card. asks: the strict questions for the breaker. hit: what this kind wants to reach in a viewer. heart: what the "human reason" means here, when it is not a person's reason. fan: the test viewer who loves this kind. */
export interface Genre { name: string; question: string; strong: string[]; special: string; needs: { clues: number; turns: number }; secret: boolean; sources?: number; old?: boolean; boxes: Record<string, string>; asks: string[]; heart?: string; hit: string; ear: string; fan: { id: string; name: string; is: string } }
export interface Craft { tools: Record<string, { name: string; does: string; example: string; from: string }>; genres: Record<string, Genre>; repairs: Record<string, { weak: string; repair: string }> }

export const craft = (): Craft => readJson<Craft>(path.join(ROOT, 'library', 'stories', 'story-craft.json'));
export const genreOf = (id: string | undefined): Genre => { const g = craft().genres; return g[id ?? ''] ?? g.suspense; };
/** The full writing guide of one kind. */
export const guideOf = (id: string): string => { const f = path.join(ROOT, 'library', 'stories', 'guides', `${id}.md`); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/\r/g, '').trim() : ''; };
export const storySettings = (): StorySettings => readJson<StorySettings>(path.join(ROOT, 'settings', 'story.json'));
export const MARKS = ['clue', 'answer', 'stop', 'like', 'comment', 'bridge'];
export { NARRATOR, cleanText };      // the same rules for the page "Voices" (src/takes.ts)
const wordsOf = (s: string) => (s.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).length;

/** How long a picture stands without words. "8 सेकंड चुप" in a picture is a real silence of eight seconds. */
const quiet = (s: string) => { const m = /(\d+) सेकंड (?:चुप|सन्नाटा|मौन)/.exec(s); return m ? Math.min(20, +m[1]) : 0.7; };
/** Reads a script. A part starts with "## id · Name", a spoken line is "**Name:** text", "> " is what we see, <!-- clue: id --> marks a clue. */
export function parseScript(text: string, perSecond = storySettings().wordsPerSecond): Script {
  const parts: Part[] = [], mistakes: string[] = [], seen = new Set<string>(); let at = 0, title = '', part: Part | null = null;
  text.replace(/^\ufeff/, '').replace(/\r/g, '').split('\n').forEach((raw, i) => {
    const s = raw.trim(), row = i + 1; if (!s) return;
    const h1 = /^#\s+(.+)$/.exec(s); if (h1) { title ||= h1[1].trim(); return; }
    if (/^##\s/.test(s)) {
      const h = /^##\s+([a-z0-9][a-z0-9-]*)\s*·\s*(.+)$/.exec(s); if (!h) { mistakes.push(`line ${row}: a part must look like "## hook · Name", with small English letters before the dot`); return; }
      if (seen.has(h[1])) mistakes.push(`line ${row}: the part "${h[1]}" is there two times`); seen.add(h[1]); part = { id: h[1], name: h[2].trim(), at, dur: 0, lines: [], pictures: [], views: [], marks: [] }; parts.push(part); return;
    }
    if (!part) { if (!s.startsWith('<!--') && !s.startsWith('>')) mistakes.push(`line ${row}: text before the first part`); return; }
    const mark = /^<!--\s*([a-z]+)\s*(?::\s*([\w-]+))?\s*-->$/.exec(s); if (mark) { if (MARKS.includes(mark[1])) part.marks.push({ what: mark[1], id: mark[2] ?? '', at }); else mistakes.push(`line ${row}: the mark "${mark[1]}" does not exist. Marks: ${MARKS.join(', ')}`); return; }
    if (s.startsWith('>')) { const p = s.replace(/^>\s*/, ''); part.pictures.push(p); part.views.push({ text: p, at }); at += quiet(p); part.dur = at - part.at; return; }
    const l = spokenLine(s); if (!l) { mistakes.push(`line ${row}: this is no spoken line ("**Name:** text"), no picture ("> ...") and no mark: "${s.slice(0, 40)}"`); return; }
    const say = l.text, words = wordsOf(say), dur = words / perSecond + 0.5 + (say.match(/…/g) ?? []).length * 0.2; part.lines.push({ who: l.who, text: say, words, at, dur }); at += dur; part.dur = at - part.at;
  });
  if (!parts.length) mistakes.push('there is no part yet ("## hook · Name")'); for (const p of parts) if (!p.lines.length && !p.pictures.length) mistakes.push(`the part "${p.id}" is empty`);
  return { title, parts, seconds: at, words: parts.reduce((n, p) => n + p.lines.reduce((m, l) => m + l.words, 0), 0), mistakes, raw: text };
}
export interface Piece { parts: string[]; at: number; to: number; seen: string; heard: string; answer: boolean }
/** The script in pieces, as a viewer gets it: no marks, no notes, no headings. "heard" is for somebody who only listens. A new piece starts with a part (never shorter than 20 seconds) and always where the answer begins. */
export function pieces(raw: string, script: Script, perSecond = storySettings().wordsPerSecond): Piece[] {
  const out: Piece[] = []; let seen: string[] = [], heard: string[] = [], ids: string[] = [], from = 0, at = 0, answer = false, id = '';
  const cut = () => { if (seen.length) out.push({ parts: [...new Set(ids)], at: from, to: at, seen: seen.join('\n'), heard: heard.join('\n'), answer }); seen = []; heard = []; ids = id ? [id] : []; from = at; };
  for (const row of raw.replace(/^\ufeff/, '').replace(/\r/g, '').split('\n')) {
    const s = row.trim(); if (!s) continue; const h = /^##\s+([a-z0-9-]+)\s*·/.exec(s); if (h) { id = h[1]; if (at - from >= 20) cut(); else ids.push(id); continue; } if (!id) continue;
    if (s.startsWith('<!--')) { if (/^<!--\s*answer/.test(s) && !answer) { cut(); answer = true; } continue; }
    if (s.startsWith('>')) { seen.push(`(हम देखते हैं: ${s.slice(1).trim()})`); at += quiet(s); continue; } const l = /^\*\*([^*:]+):?\*\*\s*:?\s*(.+)$/.exec(s); if (!l) continue;
    const say = cleanText(l[2]); seen.push(`${l[1].trim()}: ${say}`); heard.push(`${l[1].trim()}: ${say}`); at += wordsOf(say) / perSecond + 0.5 + (say.match(/…/g) ?? []).length * 0.2;
  }
  cut(); if (out.length && script.seconds) out.at(-1)!.to = script.seconds; return out;
}

export interface Row { n: number; part: string; who: string; text: string; words: number; at: number; dur: number }
/** Every spoken line and every picture with a number and its time. A picture has no "who". Helpers name a line by its number, so they cannot invent one. */
export function rowsOf(raw: string, perSecond = storySettings().wordsPerSecond): Row[] {
  const out: Row[] = []; let part = '', at = 0; for (const x of raw.replace(/^\ufeff/, '').replace(/\r/g, '').split('\n')) {
    const s = x.trim(), h = /^##\s+([a-z0-9-]+)\s*·/.exec(s); if (h) { part = h[1]; continue; } if (!part || !s || s.startsWith('<!--') || s.startsWith('# ')) continue;
    const l = s.startsWith('>') ? null : spokenLine(s); if (!l && !s.startsWith('>')) continue; const text = l ? l.text : s.slice(1).trim(), words = l ? wordsOf(text) : 0, dur = l ? words / perSecond + 0.5 + (text.match(/…/g) ?? []).length * 0.2 : quiet(text); out.push({ n: out.length + 1, part, who: l?.who ?? '', text, words, at, dur }); at += dur;
  } return out;
}
/** The script as a helper gets it: parts, numbers, no notes of the writer. "only" gives a number to some lines only. */
export function numbered(rows: Row[], only?: Set<number>): string { const out: string[] = []; let part = ''; for (const r of rows) { if (r.part !== part) { part = r.part; out.push('', `## ${part}`); } out.push(`${!only || only.has(r.n) ? `${r.n}. ` : '   '}${r.who ? `${r.who}: ${r.text}` : `(we see) ${r.text}`}`); } return out.join('\n').trim(); }

// ------------------------------------------------------------------ the folder of one story
export interface Tale { name: string; dir: string; story: (f: string) => string; check: (f: string) => string }
export function tale(name: string): Tale {
  if (!name) throw new StudioError('Which video? Give its folder name, for example: studio write status case-01-dulhan'); const dir = filmDir(name); if (!fs.existsSync(dir)) throw new StudioError(`There is no video folder "${name}".`);
  return { name: path.basename(dir), dir, story: f => path.join(dir, 'story', f), check: f => path.join(dir, 'check', f) };
}
export const has = (f: string) => fs.existsSync(f);
export const maybe = <T>(f: string): T | null => (has(f) ? readJson<T>(f) : null);
/** The text of the Shorts. Empty when the user did not ask for Shorts of this video, also when an old text is there. */
export const readShorts = (t: Tale) => (wantsShorts(t.dir) && has(t.story('shorts.md')) ? readScript(t, 'shorts.md') : '');
export const readScript = (t: Tale, file = 'script.md') => { const f = t.story(file); if (!has(f)) throw new StudioError(`There is no story/${file} yet.`); return fs.readFileSync(f, 'utf8'); };
/** A short mark of the text. A check that saw another text is old. */
export const textMark = (s: string) => sha(s.replace(/\r/g, '').trim());
export const channelOf = (t: Tale) => path.basename(path.dirname(t.dir));
export const ideaOf = (t: Tale): IdeaNote | null => { try { return maybe<IdeaNote>(t.story('idea.json')); } catch { return null; } };
/** Nobody asks "is it new?" when the idea is the user's own, or when the kind tells known stories (gods, facts). */
export const asksNew = (t: Tale, card: Card | null): boolean => ideaOf(t)?.from !== 'you' && !genreOf(card?.genre).old;
/** Holy stories and facts are read against their sources. Other stories only when the card names some. */
export const asksSources = (card: Card | null): boolean => !!genreOf(card?.genre).sources || !!card?.sources?.length;

// ------------------------------------------------------------------ steps, so that you can watch the work on the website
export const STEPS = ['card', 'titles', 'map', 'new', 'script', 'polish', 'code', 'listener', 'editor', 'reader', 'ear', 'sources', 'viewers', 'breaker', 'repair', 'shorts', 'feelings', 'report'] as const;
export type StepId = (typeof STEPS)[number];
export const STEP_NAME: Record<StepId, string> = { card: 'Story card', titles: 'Titles and thumbnail ideas', map: 'Question map', script: 'Script', polish: 'Every line again', code: 'Counting check', listener: 'First-time listener', editor: 'Editor with the story rules', reader: 'Reader without notes', ear: 'Does it sound spoken?', sources: 'Right by the sources', viewers: 'Fresh viewers', breaker: 'Story breaker', new: 'Is it new?', repair: 'Repairs', shorts: 'Shorts', feelings: 'Feelings for the voices', report: 'Report' };
export interface State { round: number; steps: Partial<Record<StepId, { state: 'working' | 'done' | 'failed' | 'skipped'; at: string; text: string }>>; ready: string | null; /** 1 when the story was begun with the story rules (since 1 January 2027). Older stories do not have it. */ rules?: number }
export const readState = (t: Tale): State => { const f = t.story('state.json'), s = maybe<State>(f); return { round: s?.round ?? 0, steps: s?.steps ?? {}, ready: s?.ready ?? null, ...(s ? (s.rules ? { rules: s.rules } : {}) : { rules: 1 }) }; };
/** A step that begins again takes the sign "ready" away, and then a new report is needed. A note that something is done, written after the report, does not: a text that changed no longer fits its report anyway. */
export function mark(t: Tale, step: StepId, state: 'working' | 'done' | 'failed' | 'skipped', text = '') { const s = readState(t); s.steps[step] = { state, at: new Date().toISOString(), text }; if (step !== 'report' && step !== 'feelings' && (state === 'working' || state === 'failed')) s.ready = null; ensureDir(t.story('')); writeJson(t.story('state.json'), s); }
export function setState(t: Tale, change: (s: State) => void) { const s = readState(t); change(s); ensureDir(t.story('')); writeJson(t.story('state.json'), s); }
