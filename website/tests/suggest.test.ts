// The ready texts of "Talk with Claude" come from the report: only real places, in the order of the story, and never too long for the box.  npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LONGEST, suggestions } from '../client/src/video/suggest.ts';
import type { TaleReport, Weak } from '../shared/types.ts';

const weak = (id: string, group: string, part: string, text: string, level: Weak['level'] = 'weak'): Weak => ({ id, group, part, level, text, repair: `repair of ${id}` });
const parts = [['hook', 'एक बस', 0], ['naksha', 'सड़क का नक्शा', 46], ['raat', 'वो रात', 105], ['horn', 'तीन सुर', 322], ['phatak', 'फाटक', 533], ['end', 'कोहरा', 812]] as const;
const base = { minutes: 15, genre: 'suspense', stops: [], groups: [{ id: 'end', name: 'The end', got: 14, of: 14, counted: 1, seen: 1 }], parts: parts.map(([id, name, at]) => ({ id, name, at, dur: 30 })), viewers: [{ best: 'पापा का सच' }, { best: 'पापा का सच' }, { best: 'आख़िरी झंडी' }],
  stay: parts.map(([part, , at]) => ({ at, to: at + 30, part, yes: part === 'naksha' ? 1 : 4, maybe: part === 'naksha' ? 3 : 0, no: 0, answer: part === 'phatak' })) } as unknown as TaleReport;
const all = [weak('questions-7', 'questions', 'raat', '90 seconds pass without something new.'), weak('dull-1', 'questions', 'naksha', '4 of 4 viewers were bored.'), weak('dull-12', 'questions', 'phatak', '3 of 4 viewers were bored.'), weak('hole-6', 'clear', 'hook', 'Pihu is never introduced.'), weak('care-10', 'care', '', 'A listener must remember 9 names.'), weak('cut-8', 'questions', 'horn', '3 of 4 viewers would take this piece out.', 'tip'), weak('other-title', 'start', '', 'Nobody chose the title that is set now.', 'tip')];
const report = { ...base, all, weakest: all.slice(0, 3) } as TaleReport, of = (r: TaleReport, id: string) => suggestions(r).find(s => s.id === id);

/* The part is named like on the page, and with the short name that the script uses. */
test('two to four ready texts, the big one first', () => {
  const l = suggestions(report); assert.deepEqual(l.map(s => s.id), ['all', 'main', 'start', 'clear']); assert.equal(l[0].about, '5 places, from the start to the end'); assert.equal(l[1].name, 'Fix the 3 main places');
  assert.equal(new Set(l.map(s => s.text)).size, 4);
});
test('"Fix everything" has every weak place in the order of the story, and never touches the title', () => {
  const t = of(report, 'all')!.text; for (const f of all.filter(x => x.id !== 'other-title')) assert.ok(t.includes(f.text), f.id); assert.ok(!t.includes('Nobody chose the title'));
  const order = ['Part "एक बस"', 'Part "सड़क का नक्शा"', 'Part "वो रात"', 'Part "तीन सुर"', 'Part "फाटक"', 'The whole story'].map(x => t.indexOf(x)); assert.deepEqual(order, [...order].sort((a, b) => a - b)); assert.ok(order[0] > 0);
  assert.ok(t.includes('my title') && t.includes('The end stays too')); assert.equal(t.split('पापा का सच').length, 2, 'the same praise only one time');
});
test('the small ones stay small', () => {
  const m = of(report, 'main')!.text; assert.ok(!m.includes('Pihu') && !m.includes('9 names') && m.includes('Leave the rest as it is'));
  const s = of(report, 'start')!.text; assert.ok(s.includes('Pihu') && s.includes('only 1 of 4 test viewers') && !s.includes('Part "फाटक"')); assert.ok(!of(report, 'clear')!.text.includes('bored'));
});
test('stop signs come first, and a weak end is not called good', () => {
  const stop = weak('unfair', 'clear', '', 'The answer is not fair.', 'stop'), flat = weak('flat', 'end', '', '3 of 4 viewers did not like the end.'), r = { ...report, stops: [stop], all: [stop, ...all, flat] } as TaleReport;
  assert.equal(of(r, 'main')!.about, 'The stop signs first'); assert.equal(of(r, 'main')!.name, 'Fix the 4 main places'); assert.equal(of(r, 'all')!.text.split('The answer is not fair.').length, 2, 'a stop sign stands there only one time'); assert.ok(!of(r, 'all')!.text.includes('The end stays too'));
});
test('nothing weak: nothing is suggested. One place: no big text for it', () => {
  const calm = { ...base, all: [], weakest: [], stay: base.stay.map(s => ({ ...s, yes: 4, maybe: 0 })) } as TaleReport; assert.deepEqual(suggestions(calm), []);
  const one = { ...calm, all: [all[2]], weakest: [all[2]] } as TaleReport; assert.deepEqual(suggestions(one).map(s => s.name), ['Fix the main place']);
});
test('a story with a hundred weak places still fits into the box', () => {
  const many = Array.from({ length: 100 }, (_, i) => weak(`dull-${i}`, 'questions', parts[i % 6][0], `Place ${i}: ${'यह बहुत लंबा है। '.repeat(12)}`)), r = { ...report, all: many, weakest: many.slice(0, 3) } as TaleReport;
  for (const s of suggestions(r)) { assert.ok(s.text.length <= LONGEST, `${s.id}: ${s.text.length}`); assert.ok(s.text.includes('RULES')); }
});
