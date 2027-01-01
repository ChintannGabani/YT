// Measures every work of Claude, part by part, and remembers the last ones on this computer. How the time that is left comes out of it: shared/pace.ts.
import { recall, remember } from './db.ts';
import { shortsOn, stateOf, taleInfo } from './tale.ts';
import { MEASURED, makePlan, openPart, partOf, timesOf, type Part, type Sample } from '../shared/pace.ts';
import type { Task } from '../shared/types.ts';

/** Works with parts. They end with a report. */
const parted = (t: Task) => t.kind === 'story' || t.kind === 'change';
const known = async (): Promise<Sample[]> => (await recall<Sample[]>('pace')) ?? [];
/** A new part begins, or with an empty name a break. */
export function mark(t: Task, part: Part | '', at = Date.now()) { if (t.marks && t.marks.at(-1)?.part !== part) t.marks.push({ part, at: new Date(at).toISOString() }); }
/** A work begins, or it goes on after a break. */
export async function begin(t: Task, model: string) {
  if (t.marks?.length) { mark(t, t.marks.findLast(m => m.part)?.part ?? 'all'); return; }
  const stage = t.kind === 'go' ? (await taleInfo(t.video))?.stage : undefined, open = stage && ['writing', 'ready', 'changed'].includes(stage) ? openPart(await stateOf(t.video)) : null;
  const kind = open ? 'story' : t.kind, l = [...MEASURED, ...(await known())].filter(x => x.kind === kind && x.model === model); t.model = model; t.marks = []; t.plan = t.kind === 'go' && !open ? null : makePlan(l, open ?? undefined, shortsOn(t.video) ? [] : ['shorts']); mark(t, open ?? (parted(t) ? 'plan' : 'all'));
}
/** Claude does a step: the same part goes on, or a new one begins. */
export const follow = (t: Task, tool: string, input: Record<string, unknown>) => { const now = t.marks?.at(-1)?.part; if (now) mark(t, partOf(now, tool, input, !t.plan || t.plan.parts.some(p => p.part === 'shorts'))); };
/** The computer slept between these two moments. This time does not count. */
export function slept(t: Task, from: number, to: number) { const now = t.marks?.at(-1); if (now?.part && Date.parse(now.at) < from) { mark(t, '', from); mark(t, now.part, to); } }
/** A finished work: the next one of this kind is measured by it. A story in two pieces, or one that ended before its report, would teach a wrong time. */
export async function learn(t: Task) {
  if (!t.marks?.length || t.kind === 'go' || (parted(t) && !t.marks.some(m => m.part === 'report'))) return; const s: Sample = { kind: t.kind, model: t.model ?? 'opus', at: t.ended ?? new Date().toISOString(), times: timesOf(t.marks, Date.now()) }, all = await known(), same = (x: Sample) => x.kind === s.kind && x.model === s.model;
  await remember('pace', [...all.filter(x => !same(x)), ...[...all.filter(same), s].slice(-5)]);
}
