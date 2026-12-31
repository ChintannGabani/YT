// A work that was stopped and went on is shown as one work in several parts.  npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { earlier, spent, told, why } from '../client/src/video/earlier.ts';
import type { Task } from '../shared/types.ts';

const work = (id: string, from: string, to: string | null, more: Partial<Task> = {}): Task => ({ _id: id, kind: 'film', video: 'raaz/case', channel: 'raaz', title: '', ask: '', state: to ? 'stopped' : 'working', step: 'The website was closed. Press "Go on"', log: [], answer: '', made: `2026-12-31T${from}:00.000Z`, started: `2026-12-31T${from}:00.000Z`, ended: to ? `2026-12-31T${to}:00.000Z` : null, until: null, words: 0, weekFrom: null, weekTo: null, seen: false, session: 's1', ...more });
const ids = (l: Task[]) => l.map(t => t._id).join();

test('the parts before are found, the oldest first, also over a work that broke', () => {
  const a = work('a', '07:21', '09:03'), b = work('b', '09:10', '09:20', { state: 'failed' }), c = work('c', '09:41', null), all = [c, b, a];
  assert.equal(ids(earlier(c, all)), 'a,b'); assert.equal(ids(earlier(b, all)), 'a'); assert.equal(ids(earlier(a, all)), ''); assert.deepEqual([...told(all)].sort(), ['a', 'b']);
  assert.equal(spent([a, b, c], Date.parse('2026-12-31T09:51:00.000Z')) / 60, 102 + 10 + 10);
});
test('a finished work, another wish, another video, another chat and a question are no parts', () => {
  const now = work('now', '09:41', null, { kind: 'change', ask: 'shorter' });
  for (const other of [{ state: 'done' as const, kind: 'change' as const, ask: 'shorter' }, { kind: 'change' as const, ask: 'longer' }, { kind: 'film' as const }, { kind: 'change' as const, ask: 'shorter', video: 'raaz/bus' }, { kind: 'change' as const, ask: 'shorter', session: 's2' }, { kind: 'ask' as const }]) assert.equal(ids(earlier(now, [now, work('x', '07:00', '08:00', other)])), '', JSON.stringify(other));
});
test('"Go on" of a story has its own kind and still belongs to the story', () => { const a = work('a', '07:00', '08:00', { kind: 'story' }), b = work('b', '08:10', null, { kind: 'go' }); assert.equal(ids(earlier(b, [b, a])), 'a'); });
test('the reason is short and does not ask for the button again', () => {
  assert.equal(why(work('a', '07:00', '08:00')), 'the website was closed'); assert.equal(why(work('a', '07:00', '08:00', { step: 'You stopped it' })), 'you stopped it'); assert.equal(why(work('a', '07:00', '08:00', { step: '' })), 'stopped');
});
