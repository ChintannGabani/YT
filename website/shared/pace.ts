// How long will Claude still need? The answer comes only from works that were measured before.
// The server writes down when every part of a work begins (Task.marks) and what the parts took in the last works (Task.plan). The page counts down from both, every second.
// Nobody can know before how often Claude repairs a story. So there is always a range, and it gets smaller with every part that is finished and with every work that was measured.
import type { TaskKind } from './types.ts';

/** The parts of a story, in this order. "all" is a work without parts, for example a question. */
export const PARTS = { plan: 'the planning', card: 'the story card', script: 'the script', check: 'the checks', repair: 'the repairs', shorts: 'the Shorts', report: 'the report', all: 'this work' } as const;
export type Part = keyof typeof PARTS;
/** The moment when a part begins. An empty name: from here on Claude does not work (limit of the plan, stopped, computer asleep). */
export interface Mark { part: Part | ''; at: string }
/** Seconds of every part. */
export type Times = Partial<Record<Part, number>>;
export interface Sample { kind: TaskKind; model: string; at: string; times: Times }
/** What the parts take. "works": from how many measured works. "first": the whole time as it was said at the beginning, to compare it with the real one. */
export interface Plan { works: number; first: number; parts: { part: Part; s: number; spread: number }[] }
/** Seconds that are left. In 8 of 10 works the real time lies between "from" and "to". "late": this part already takes longer than usual. */
export interface Left { s: number; from: number; to: number; late: Part | null }

const ORDER = Object.keys(PARTS) as Part[], nr = (p: Part) => ORDER.indexOf(p), sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
/** The first works that were measured, both with Opus: a whole story, and a big change of a story (15 weak places). Every computer begins with them and then learns from its own works. */
export const MEASURED: Sample[] = [
  { kind: 'story', model: 'opus', at: '2026-12-29T18:04:57.000Z', times: { plan: 1214, card: 277, script: 600, check: 970, repair: 1595, shorts: 85, report: 114 } },
  { kind: 'change', model: 'opus', at: '2026-12-29T19:25:49.000Z', times: { plan: 326, repair: 2158, shorts: 14, report: 52 } },
];
/** How different two works are, as long as only one was measured. With more works the real difference takes over. A change can be one word or half of the story, so its range is wide. */
const spreadOf = (k?: TaskKind) => (k === 'change' ? 0.8 : 0.45), LAST = 5;

const BEGINS: [RegExp, Part][] = [
  [/^(card working|card\.json)$/, 'card'], [/^(script working|script\.md)$/, 'script'], [/^(polish done|listener|editor|reader|ear|sources|viewers|breaker)$/, 'check'],
  [/^(repair working|compare)$/, 'repair'], [/^(repair done|shorts working|shorts\.md|shorts)$/, 'shorts'], [/^(feelings|report)$/, 'report'],
];
/** Which part Claude is in after this step. It only goes forward, with one way back: after the report Claude may repair one more time. Without Shorts the report comes after the repairs. */
export function partOf(now: Part, tool: string, input: Record<string, unknown>, shorts = true): Part {
  if (now === 'all') return now; const m = tool === 'Bash' ? /cli\.ts\s+write\s+(\S+)(?:\s+\S+\s+(\w+)\s+(working|done))?/.exec(String(input.command ?? '')) : null, what = m ? (m[1] === 'step' ? `${m[2]} ${m[3]}` : m[1]) : tool === 'Write' ? String(input.file_path ?? '').replace(/^.*[\\/]/, '') : '';
  const found = BEGINS.find(([r]) => r.test(what))?.[1], to = found === 'shorts' && !shorts ? 'report' : found; if (!to) return now; return nr(to) > nr(now) ? to : nr(now) > nr('repair') && (to === 'repair' || to === 'check') ? 'repair' : now;
}
/** Where a stopped story goes on: its first part that is not finished (story/state.json). */
export function openPart(steps: Partial<Record<string, { state: string }>>): Part {
  const done = (...s: string[]) => s.every(x => /^(done|skipped)$/.test(steps[x]?.state ?? '')); return !done('card') ? 'plan' : !done('titles', 'map') ? 'card' : !done('script', 'polish') ? 'script' : !done('reader', 'viewers', 'breaker') || ['listener', 'editor'].some(x => steps[x] && !done(x)) ? 'check' : steps.shorts?.state === 'done' ? 'report' : !done('repair') ? 'repair' : done('shorts') ? 'report' : 'shorts';
}
/** Seconds of every part until now. A part that came two times counts together, a break counts nothing. */
export function timesOf(marks: Mark[], now: number): Times {
  const t: Times = {}; marks.forEach((m, i) => { if (m.part) t[m.part] = (t[m.part] ?? 0) + Math.max(0, (marks[i + 1] ? Date.parse(marks[i + 1].at) : now) - Date.parse(m.at)) / 1000; }); return t;
}
/** From the last works of the same kind: the average of every part, and how much they differ. Null when nothing was measured yet. "without": parts that this work does not have (Shorts that nobody asked for). */
export function makePlan(samples: Sample[], from: Part = 'plan', without: Part[] = []): Plan | null {
  const l = samples.slice(-LAST), first = spreadOf(l[0]?.kind), parts = ORDER.filter(p => nr(p) >= nr(from) && !without.includes(p) && l.some(x => x.times[p])).map(part => { const each = l.map(x => x.times[part] ?? 0).filter(x => x || part !== 'shorts'), s = sum(each) / each.length; return { part, s: Math.round(s), spread: Math.sqrt((3 * first ** 2 + sum(each.map(x => (x ? Math.log(x / s) ** 2 : 0)))) / (2 + each.length)) }; });
  if (!parts.length) return null; const plan = { works: l.length, first: 0, parts }; plan.first = Math.round(timeLeft(plan, [{ part: parts[0].part, at: new Date(0).toISOString() }], 0)!.s); return plan;
}

/** A hundred equally likely lengths with the average 1. A work can take much longer than usual, but not much shorter. */
const lengths = (spread: number) => Array.from({ length: 100 }, (_, i) => { const p = (i + 0.5) / 100; return Math.exp(spread * 4.91 * (p ** 0.14 - (1 - p) ** 0.14) - spread ** 2 / 2); });
/** What is still to come of one part that already took "gone" seconds: only the lengths that are still possible count. */
function rest(s: number, spread: number, gone: number): { mean: number; vary: number; late: boolean } {
  const open = lengths(spread).map(x => x * s - gone).filter(x => x > 0), n = open.length; if (n < 5) return { mean: gone / 5, vary: (gone / 5) ** 2, late: true };
  const mean = sum(open) / n; return { mean, vary: sum(open.map(x => (x - mean) ** 2)) / n, late: n < 20 };
}
export function timeLeft(plan: Plan | null | undefined, marks: Mark[] | undefined, now: number): Left | null {
  const at = marks?.at(-1)?.part; if (!plan || !at) return null; const gone = timesOf(marks!, now), open = plan.parts.filter(p => nr(p.part) >= nr(at)).map(p => ({ part: p.part, ...rest(p.s, p.spread, gone[p.part] ?? 0) })); if (!open.length) return null;
  const mean = sum(open.map(p => p.mean)), wide = Math.sqrt(Math.log(1 + sum(open.map(p => p.vary)) / mean ** 2)), s = mean * Math.exp(-(wide ** 2) / 2); return { s, from: s * Math.exp(-1.28 * wide), to: s * Math.exp(1.28 * wide), late: open.find(p => p.late && p.part === at)?.part ?? null };
}
