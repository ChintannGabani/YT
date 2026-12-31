// A work that was stopped and then went on is a new work on the list, with the same chat. For the reader it is one work in several parts.
import type { Task } from '../../../shared/types.ts';

/** The parts of this work that came before it, the oldest first. Empty when it began from zero. */
export function earlier(t: Task, tasks: Task[]): Task[] {
  const parts: Task[] = []; let now = t; if (!t.video || t.kind === 'ask') return parts;
  for (;;) {
    const before = tasks.filter(x => x.video === t.video && x.started && x.kind !== 'ask' && x.made < now.made).sort((a, b) => b.made.localeCompare(a.made))[0];
    if (!before || !['stopped', 'failed'].includes(before.state) || (before.session && now.session && before.session !== now.session)) return parts;
    if (now.kind !== 'go' && (before.kind !== now.kind || before.ask !== now.ask)) return parts;   // another wish: that is a work of its own
    parts.unshift(before); now = before;
  }
}
/** Works that are already told by a newer one, so a list does not show them twice. */
export const told = (tasks: Task[]) => new Set(tasks.flatMap(t => earlier(t, tasks).map(x => x._id)));
/** Why a part ended, in a few words. */
export const why = (t: Task) => { const s = t.step.replace(/\.?\s*Press "Go on"\.?$/, '').replace(/\.$/, '').trim(); return s ? s[0].toLowerCase() + s.slice(1) : t.state === 'failed' ? 'it broke' : 'stopped'; };
/** The seconds that all these works took. */
export const spent = (tasks: Task[], now = Date.now()) => tasks.reduce((n, t) => n + (t.started ? ((t.ended ? Date.parse(t.ended) : now) - Date.parse(t.started)) / 1000 : 0), 0);
