// Can somebody follow the story? This file only counts: it costs nothing and gives the same answer every time.
//   people    who they are is said aloud before their first sentence that matters
//   threads   every clue goes its way in the right order, and no step got lost in a repair
//   times     clocks, recordings and spans are calculated
//   leaks     notes of the writer, scene names and Shorts never come into the voice
// If a scene moves somebody, or if a silence is believable, only a reader can say: the first-time listener does that (helpers.ts).
import { NARRATOR, letters } from '../takes.ts';
import type { Card, Part, Person, Script, Spot, Step } from './format.ts';

export interface Trouble { id: string; part: string; level: 'stop' | 'weak' | 'tip'; text: string; repair: string; /** The story rule that it belongs to. */ rule?: string }
export const short = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n)}…` : s), mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ------------------------------------------------------------------ places in the script
export interface Place { at: number; said: boolean; who: string }
const partOf = (s: Script, id: string): Part | undefined => s.parts.find(p => p.id === id);
/** Where these words are: in a spoken line, or only in a picture. Commas and spaces do not count. */
export function findSpot(s: Script, spot: Spot | undefined): Place | null {
  const p = spot && partOf(s, spot.part), w = letters(spot?.words ?? ''); if (!p || !w) return null;
  const l = p.lines.find(x => letters(x.text).includes(w)); if (l) return { at: l.at, said: true, who: l.who };
  const v = p.views.find(x => letters(x.text).includes(w)); return v ? { at: v.at, said: false, who: '' } : null;
}
/** The person on the card who belongs to a name in the script: "मामा" is "गोपाल मामा". */
export const personOf = (card: Card | null, who: string): Person | undefined => { const l = card?.people ?? [], words = (x: string) => x.split(/\s+/); return l.find(p => p.voice === who) ?? l.find(p => p.name === who || p.id === who) ?? l.find(p => !p.voice && (words(p.name).includes(who) || words(who).every(w => words(p.name).includes(w)))); };

// ------------------------------------------------------------------ people
export interface Entrance { who: string; name: string; state: 'ok' | 'secret' | 'plan' | 'gone' | 'picture' | 'late'; part: string; at: number; first: number }
/** Is the new plan for people on this card? Older cards do not have it, and they still work. */
export const plansPeople = (card: Card | null) => !!card?.people.some(p => p.enters);
export function entrances(s: Script, card: Card | null): Entrance[] {
  const lines = s.parts.flatMap(p => p.lines.map(l => ({ ...l, part: p.id }))), all = [...new Set(lines.map(l => l.who))].filter(w => w !== NARRATOR);
  return all.map(who => {
    const own = lines.find(l => l.who === who)!, p = personOf(card, who), first = findSpot(s, p?.first)?.at ?? own.at, base = { who, name: p?.name ?? who, part: own.part, at: own.at, first }; if (p?.late) return { ...base, state: 'secret' as const }; if (!p?.enters) return { ...base, state: 'plan' as const };
    const e = findSpot(s, p.enters); return { ...base, part: p.enters.part, state: !e ? 'gone' as const : !e.said ? 'picture' as const : e.at > first + 0.05 ? 'late' as const : 'ok' as const, at: e?.at ?? own.at };
  });
}
function peopleTroubles(s: Script, card: Card | null): Trouble[] {
  const out: Trouble[] = [], all = entrances(s, card), planned = plansPeople(card), none = all.filter(e => e.state === 'plan'), say = 'Let a line say the role or the relation before this person says something that matters (story rule 01).';
  if (none.length) out.push({ id: 'enter-plan', part: none[0].part, level: 'weak', text: `The card does not plan how ${none.length === 1 ? 'this person comes' : 'these people come'} in: ${none.map(e => e.who).join(', ')}.`, repair: 'On the card, give everybody who speaks "enters" (part and the spoken words that say who it is) and "first" (their first sentence that matters).' });
  for (const e of all) if (e.state === 'picture') out.push({ id: `enter-${e.who}`, part: e.part, level: 'stop', text: `Who ${e.who} is stands only in a picture. Somebody who listens cannot know it.`, repair: say }); else if (e.state === 'late') out.push({ id: `enter-${e.who}`, part: e.part, level: 'stop', text: `${e.who} says something that matters at ${mmss(e.first)}, but we hear who it is only at ${mmss(e.at)}.`, repair: say }); else if (e.state === 'gone') out.push({ id: `enter-${e.who}`, part: e.part, level: 'stop', text: `The words that tell who ${e.who} is are not in the script any more: "${short(personOf(card, e.who)!.enters!.words)}" (${personOf(card, e.who)!.enters!.part}).`, repair: say });
  if (!planned) return out;
  for (const p of card!.people) if (p.first && !findSpot(s, p.first)) out.push({ id: `first-${p.id}`, part: p.first.part, level: 'weak', text: `The first sentence that matters of ${p.name} is not in the script any more: "${short(p.first.words)}".`, repair: 'Write the new words under "first" on the card.' });
  for (const p of card!.people) { if (p.back && !findSpot(s, p.back)) out.push({ id: `back-${p.id}`, part: p.back.part, level: 'weak', text: `The later moment of ${p.name} is not in the script any more: "${short(p.back.words)}".`, repair: 'Bring it back, or plan another one ("back" on the card).' }); }
  const center = card!.people.find(p => p.center); if (!center) out.push({ id: 'center', part: '', level: 'weak', text: 'The card does not say who is at the centre of the story.', repair: 'Mark one person with "center": true. This person gets an own moment in the first quarter.' });
  else { const l = s.parts.flatMap(p => p.lines.map(x => ({ ...x, part: p.id }))).find(x => personOf(card, x.who) === center), until = Math.max(60, s.seconds * 0.25); if (!center.late && (!l || l.at > until)) out.push({ id: 'center', part: l?.part ?? '', level: 'stop', text: l ? `We hear ${center.name}, the heart of the story, for the first time at ${mmss(l.at)} of ${mmss(s.seconds)}. Nobody can miss a person whom they never met.` : `${center.name}, the heart of the story, never speaks.`, repair: 'Give this person an early moment: a memory, a joke, a habit or a choice. The same detail comes back later.' }); else if (!center.back) out.push({ id: 'center', part: l?.part ?? '', level: 'weak', text: `The early moment of ${center.name} never comes back.`, repair: 'Plan it under "back" on the card.' }); }
  return out;
}

// ------------------------------------------------------------------ clues
export const THREAD = ['plant', 'believed', 'decision', 'against', 'chance', 'test', 'result'] as const;
export const SAID: Record<Step['is'], string> = { plant: 'first seen', believed: 'what everybody believes', decision: 'what the searcher does', against: 'what does not fit', chance: 'the viewer may think', test: 'the test', result: 'the result' };
export const plansClues = (card: Card | null) => !!card?.clues?.some(c => c.steps?.length);
/** After a repair of one part, the other steps of the same clue must still fit. */
function clueTroubles(s: Script, card: Card | null): Trouble[] {
  const out: Trouble[] = []; if (!plansClues(card)) return out; const answer = s.parts.flatMap(p => p.marks).find(m => m.what === 'answer')?.at ?? Infinity;
  for (const c of card!.clues!) {
    const steps = (c.steps ?? []).map(x => ({ ...x, place: findSpot(s, x) })); if (!steps.length) continue; const others = (x: Step) => [...new Set(steps.filter(y => y.part !== x.part).map(y => y.part))].join(', ');
    for (const x of steps) if (!x.place) out.push({ id: `thread-${c.id}-${x.is}`, part: partOf(s, x.part) ? x.part : '', level: 'stop', text: `The clue "${c.id}" is broken. ${partOf(s, x.part) ? `The part "${x.part}" does not have these words any more` : `There is no part "${x.part}"`}: "${short(x.words)}" (${SAID[x.is]}).`, repair: `Read all its other parts too, they may not fit any more: ${others(x) || 'none'}. Then repair the script or the "steps" on the card.` });
    const here = steps.filter(x => x.place), of = (is: Step['is']) => here.filter(x => x.is === is), first = (is: Step['is']) => of(is)[0]?.place!.at;
    for (let i = 1; i < here.length; i++) { const a = here[i - 1], b = here[i]; if (THREAD.indexOf(b.is) >= THREAD.indexOf(a.is) && b.place!.at < a.place!.at - 0.05) out.push({ id: `order-${c.id}-${b.is}`, part: b.part, level: 'stop', text: `The clue "${c.id}" goes backwards: ${SAID[b.is]} (${mmss(b.place!.at)}) comes before ${SAID[a.is]} (${mmss(a.place!.at)}).`, repair: 'Change the order of the scenes, or the steps on the card.' }); }
    if (first('result') !== undefined && first('plant') === undefined) out.push({ id: `sudden-${c.id}`, part: of('result')[0].part, level: 'stop', text: `The clue "${c.id}" gets its meaning, but nobody saw it before.`, repair: 'Put it into a normal action much earlier ("plant").' });
    if (first('plant')! >= answer) out.push({ id: `sudden-${c.id}`, part: of('plant')[0].part, level: 'stop', text: `The clue "${c.id}" is seen for the first time in the answer.`, repair: 'Put it into a normal action much earlier ("plant").' });
    if (first('chance') !== undefined && first('test') === undefined && first('result') !== undefined) out.push({ id: `untested-${c.id}`, part: of('chance')[0].part, level: 'stop', text: `The viewer is asked about "${c.id}", but nobody tests it before the result is told. A viewer can only guess.`, repair: 'Ask what the viewer would check. Then let somebody do this test, and then show the result.' });
  }
  // the opening: one break, one person, one question
  const start = s.parts[0]; if (start) { const n = card!.clues!.filter(c => c.steps?.some(x => x.part === start.id)).length; if (n > 2) out.push({ id: 'dump', part: start.id, level: 'stop', text: `The first part already shows ${n} clues. That is a list, not a beginning.`, repair: 'Keep one break, one person and one question. The other clues come when somebody needs them (story rule 02).' }); }
  return out;
}
/** Also for cards without steps: too much at the start is seen in the marks. */
function openingTroubles(s: Script, card: Card | null): Trouble[] { const p = s.parts[0]; if (!p || plansClues(card)) return []; const n = new Set(p.marks.filter(m => m.what === 'clue').map(m => m.id)).size; return n > 2 ? [{ id: 'dump', part: p.id, level: 'stop', text: `The first part already shows ${n} clues. That is a list, not a beginning.`, repair: 'Keep one break, one person and one question. The other clues come when somebody needs them (story rule 02).' }] : []; }

// ------------------------------------------------------------------ times
/** "21:42" or "21:42:40" in seconds. After midnight the hours go on: one in the night is "25:00". */
export function seconds(t: string | undefined): number | null { const m = /^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?$/.exec((t ?? '').trim()); return m && +m[1] < 48 ? +m[1] * 3600 + +m[2] * 60 + +(m[3] ?? 0) : null; }
const span = (s: number) => { const a = Math.abs(s); return a % 60 ? `${Math.floor(a / 60) ? `${Math.floor(a / 60)} minutes ` : ''}${a % 60} seconds` : `${a / 60} minutes`; };
export function timeTroubles(card: Card | null): Trouble[] {
  const t = card?.times, out: Trouble[] = []; if (!t) return out; const bad = (id: string, text: string, repair: string, part = '') => out.push({ id: `time-${id}`, part, level: 'stop', text, repair }), read = (id: string, x: string | undefined) => { const s = seconds(x); if (s === null) bad(id, `"${x ?? ''}" is no time (${id}).`, 'Write times like "21:42" or "21:42:40". One in the night is "25:00".'); return s; };
  const clocks = new Map((t.clocks ?? []).map(c => { const a = read(c.id, c.shows), b = read(c.id, c.real); return [c.id, a === null || b === null ? null : a - b]; })), records = new Map((t.records ?? []).map(r => { const a = read(r.id, r.from), b = read(r.id, r.to); if (a !== null && b !== null && b < a) bad(r.id, `"${r.what}" ends before it begins (${r.from} to ${r.to}).`, 'Repair the times on the card.'); return [r.id, { ...r, a, b }]; })), events = new Map((t.events ?? []).map(e => [e.id, { ...e, s: read(e.id, e.real) }]));
  for (const e of events.values()) if (e.shows && e.clock) { const x = read(e.id, e.shows), off = clocks.get(e.clock); if (off === undefined) bad(e.id, `"${e.what}" uses the clock "${e.clock}", which is not on the card.`, 'Add it under "clocks".'); else if (x !== null && off !== null && e.s !== null && x - off !== e.s) bad(e.id, `"${e.what}" does not fit: the clock "${e.clock}" is wrong by ${span(off)}, it shows ${e.shows}, so it was not ${e.real}.`, 'A clock that runs wrong is wrong by the same amount everywhere.'); }
  for (const p of t.proofs ?? []) { const r = records.get(p.record), e = events.get(p.about); if (!r || !e) { bad(`${p.record}-${p.about}`, `A proof names "${!r ? p.record : p.about}", which is not on the card.`, 'Add it under "records" or "events".', p.part); continue; } if (r.a !== null && r.b !== null && e.s !== null && (e.s < r.a || e.s > r.b)) bad(`${p.record}-${p.about}`, `"${r.what}" only covers ${r.from} to ${r.to}. It can say nothing about "${e.what}" at ${e.real}.`, 'Let nobody conclude this from it, or let the recording begin earlier.', p.part); }
  for (const x of t.lasts ?? []) { const a = read(x.what, x.from), b = read(x.what, x.to); if (a !== null && b !== null && b - a !== x.seconds) bad(x.what, `"${x.what}": from ${x.from} to ${x.to} are ${span(b - a)}, not ${span(x.seconds)}.`, 'Repair the times.'); }
  const row = (t.order ?? []).map(id => ({ id, e: events.get(id) })); for (const x of row) if (!x.e) bad(x.id, `"order" names "${x.id}", which is not under "events".`, 'Add it, or take it out.'); for (let i = 1; i < row.length; i++) { const a = row[i - 1].e, b = row[i].e; if (a && b && a.s !== null && b.s !== null && b.s < a.s) bad(b.id, `"${b.what}" (${b.real}) must come after "${a.what}" (${a.real}).`, 'Repair the times.'); }
  return out;
}

// ------------------------------------------------------------------ what must never be spoken
const NOTE = /^\s*(पात्र|कलाकार|उत्तर|समीक्षा|रिपोर्ट|दृश्य|ध्वनि|शॉर्ट\s*\d*|सीन\s*\d*|निर्देश|संपादक|scene|sound|shot|short|note|editor|clue|answer key|solution)\s*(\d+)?\s*[:.।·-]/i, INSIDE = /\((दृश्य|ध्वनि|scene|sound|note)[^)]*\)|\bTTS\b|editor[- ]only|answer key|<!--|-->|\*\*|\bs\d\d\b/i;
export function leaks(raw: string, shorts = false): Trouble[] {
  const out: Trouble[] = []; let part = ''; raw.replace(/\r/g, '').split('\n').forEach((x, i) => {
    const s = x.trim(), h = /^##\s+([a-z0-9-]+)/.exec(s); if (h) { part = h[1]; if (!shorts && /^short(-|\d|$)/.test(part)) out.push({ id: `leak-${i}`, part, level: 'stop', text: `A Short stands in the long script ("${part}").`, repair: 'Shorts belong into story/shorts.md.' }); return; }
    const l = /^\*\*([^*:]+):?\*\*\s*:?\s*(.*)$/.exec(s); if (!l) return; const who = l[1].trim(), text = l[2].trim(); if (NOTE.test(`${who}:`) || NOTE.test(text) || INSIDE.test(text)) out.push({ id: `leak-${i}`, part, level: 'stop', text: `This would be spoken, but it is a note: "${short(`${who}: ${text}`)}"`, repair: 'What we see or hear goes into its own row with "> " in front. Notes stay on the card.' });
  }); return out;
}

// ------------------------------------------------------------------ what the plan of the writer says about the lines
/** The tools of plan.ts and chain.ts: put a find down, look for the words of the plan, name empty boxes, compare the order. "quiet" only looks and says nothing. */
export function planKit(s: Script, out: Trouble[]) {
  const filled = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 2;
  const bad = (rule: string, id: string, level: Trouble['level'], text: string, repair: string, part = '') => out.push({ id: `r${rule}-${id}`, rule, part: s.parts.some(p => p.id === part) ? part : '', level, text, repair });
  /** Where the words are. Words that are gone are a stop sign: somebody repaired one part and forgot the other. */
  const see = (rule: string, id: string, what: string, x: Spot | undefined, spoken = true, quiet = false): Place | null => {
    if (quiet) return findSpot(s, x); if (!x || !filled(x.part) || !filled(x.words)) { bad(rule, id, 'weak', `${what}: the plan does not say where ("part" and "words").`, 'Copy the words from the script onto the card.'); return null; } const p = findSpot(s, x);
    if (!p) { bad(rule, id, 'stop', `${what}: these words are not in the part "${x!.part}" (any more): "${short(x!.words)}".`, 'Read the other parts that belong to it too. Then repair the script or the card.', x!.part); return null; }
    if (spoken && !p.said) bad(rule, id, 'weak', `${what} stands only in a picture: "${short(x!.words)}". Somebody who listens does not get it.`, 'Let somebody say it, in a few words.', x!.part); return p;
  }, empty = (rule: string, id: string, what: string, x: object, keys: string[]) => { const l = keys.filter(k => !filled((x as Record<string, unknown>)[k])); if (l.length) bad(rule, id, 'weak', `${what}: ${l.join(', ')} ${l.length > 1 ? 'are' : 'is'} empty on the card.`, 'Think it through before you write. If you cannot say it, the viewer will ask it.'); };
  const later = (rule: string, id: string, a: Place | null, b: Place | null, what: string, part = '') => { if (a && b && b.at < a.at - 0.05) bad(rule, id, 'stop', `${what} (${mmss(b.at)} comes before ${mmss(a.at)}).`, 'Change the order of the scenes, or the plan.', part); };
  return { bad, see, empty, later };
}

/** Everything that this file can count. */
export const followTroubles = (s: Script, card: Card | null): Trouble[] => { const of = (rule: string, l: Trouble[]) => l.map(t => ({ ...t, rule })); return [...of('01', peopleTroubles(s, card)), ...of('02', [...clueTroubles(s, card), ...openingTroubles(s, card)]), ...of('04', timeTroubles(card)), ...leaks(s.raw)]; };
