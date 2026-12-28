// Puts all checks on one page: points, the curve, stop signs, the three weakest places and what to repair.
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, writeJson } from '../util.ts';
import type { Cost, Limit } from './ask.ts';
import { GROUPS, type CodeCheck, type Found, type Group } from './check.ts';
import { has, maybe, parseScript, readScript, storySettings, textMark, type Card, type Tale, type Titles } from './format.ts';
import type { BreakerCheck, CompareCheck, NewCheck, ShortLook, TitleVote, Viewer, ViewersCheck } from './helpers.ts';

export interface PersonTest { name: string; date: string; want: string; guess: string; dull: string; unclear: string; goOn: 'yes' | 'maybe' | 'no' }
export interface ShortsCheck { time: string; mark: string; shorts: { id: string; name: string; seconds: number; ok: boolean; problems: string[]; look: ShortLook | null }[] }
export interface Report {
  time: string; mark: string; title: string; minutes: number; words: number; ready: boolean; goal: number; points: number; before: number | null;
  groups: { id: Group; name: string; got: number; of: number; counted: number; seen: number | null }[];
  stops: Found[]; weakest: Found[]; all: Found[];
  curve: { at: number; open: number; part: string; kind: string }[]; stay: { at: number; to: number; part: string; yes: number; maybe: number; no: number; answer: boolean }[]; parts: { id: string; name: string; at: number; dur: number }[];
  viewers: { id: string; name: string; right: boolean; guess: string; happy: string; share: string; fair: string; best: string; worst: string; left: number | null }[]; guessed: number | null;
  breaker: BreakerCheck | null; known: NewCheck | null; compare: CompareCheck | null; shorts: ShortsCheck | null; people: PersonTest[]; titles: { text: string; votes: number; chosen: boolean }[]; tools: string[];
  missing: string[]; old: string[]; changes: string; used: { helpers: number; seconds: number; limit: Limit | null };
}
const share = <T>(l: T[], f: (x: T) => number) => (l.length ? l.reduce((n, x) => n + f(x), 0) / l.length : 0), GO = { yes: 1, maybe: 0.5, no: 0 } as const;
const quote = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** What the viewers say about each group of points, 0 to 1. */
function seen(v: Viewer[], breaker: BreakerCheck | null): Record<Group, number> {
  const looks = v.flatMap(x => x.looks), first = v.map(x => x.looks[0]), before = looks.filter(l => !l.answer), right = v.filter(x => x.right).length / v.length, unfair = share(v, x => (x.end.fair === 'no' ? 1 : 0)), hard = breaker?.holes.filter(h => h.level === 'hard').length ?? 0;
  return {
    start: share(first, l => GO[l.stay]), questions: share(before, l => (l.want ? 1 : 0) * 0.4 + GO[l.stay] * 0.6), care: share(looks, l => (l.feel && !/कुछ नहीं|नहीं|बोर/.test(l.feel) ? 1 : 0)), turns: Math.min(1, share(looks, l => (l.surprise ? 1 : 0)) * 1.5),
    clear: Math.max(0, 1 - share(looks, l => (l.unclear ? 1 : 0)) * 1.2 - hard * 0.34 - share(v, x => (x.understood ? 0 : 0.5))), end: share(v, x => (x.end.happy === 'yes' ? 1 : x.end.happy === 'partly' ? 0.5 : 0)) * 0.6 + share(v, x => (x.end.share === 'yes' ? 1 : 0)) * 0.15 + (right > 0.75 ? 0 : right > 0.5 ? 0.12 : right > 0 ? 0.25 : unfair > 0.4 ? 0.05 : 0.2),
  };
}
/** Weak places that only people can see. */
function fromViewers(v: Viewer[], rep: (k: string) => string): Found[] {
  const out: Found[] = [], n = v.length, count = v[0]?.looks.length ?? 0, half = Math.ceil(n / 2);
  for (let i = 0; i < count; i++) {
    const l = v.map(x => x.looks[i]).filter(Boolean), part = l[0]?.parts[0] ?? '', gone = l.filter(x => x.stay === 'no').length, thumb = l.filter(x => x.stay !== 'yes').length, dull = l.filter(x => x.dull), unclear = l.filter(x => x.unclear);
    if (gone >= half || (gone && thumb >= n - 1)) out.push({ id: `leave-${i}`, group: i ? 'questions' : 'start', part, level: 'weak', text: `${gone} of ${n} viewers would leave here${dull[0] ? `. Boring: "${quote(dull[0].dull)}"` : ''}.`, repair: rep(i ? 'dry' : 'start') }); else if (dull.length >= half) out.push({ id: `dull-${i}`, group: 'questions', part, level: 'weak', text: `${dull.length} of ${n} viewers were bored: "${quote(dull[0].dull)}"`, repair: rep('dry') });
    if (unclear.length >= half) out.push({ id: `lost-${i}`, group: 'clear', part, level: 'weak', text: `${unclear.length} of ${n} viewers did not understand: ${quote(unclear[0].unclear)}`, repair: rep('unclear') });
  }
  const right = v.filter(x => x.right).length, unfair = v.filter(x => x.end.fair === 'no'), flat = v.filter(x => x.end.happy === 'no').length, lost = v.filter(x => !x.understood).length;
  if (right >= n - 1 && n > 2) out.push({ id: 'guessed', group: 'turns', part: '', level: 'weak', text: `${right} of ${n} viewers knew the answer before it came.`, repair: rep('guessed') }); if (unfair.length >= half) out.push({ id: 'unfair', group: 'clear', part: '', level: unfair.length === n ? 'stop' : 'weak', text: `${unfair.length} of ${n} viewers say the answer was not fair. ${quote(unfair[0].end.missed)}`, repair: rep('unfair') });
  if (flat >= half) out.push({ id: 'flat', group: 'end', part: '', level: 'weak', text: `${flat} of ${n} viewers did not like the end.`, repair: rep('flat') }); if (lost >= half) out.push({ id: 'not-understood', group: 'clear', part: '', level: 'stop', text: `${lost} of ${n} viewers did not understand the answer.`, repair: rep('unclear') }); return out;
}

export function buildReport(t: Tale, code: CodeCheck, rep: (k: string) => string): Report {
  const raw = readScript(t), mark = textMark(raw), script = parseScript(raw), set = storySettings(), card = maybe<Card>(t.story('card.json')), titles = maybe<Titles>(t.story('titles.json')), viewers = maybe<ViewersCheck>(t.check('viewers.json')), breaker = maybe<BreakerCheck>(t.check('breaker.json')), known = maybe<NewCheck>(t.check('new.json')), compare = maybe<CompareCheck>(t.check('compare.json')), shorts = maybe<ShortsCheck>(t.check('shorts.json')), votes = maybe<{ votes: TitleVote[] }>(t.check('titles.json'))?.votes ?? [], people = maybe<PersonTest[]>(t.check('people.json')) ?? [], costs = maybe<Cost[]>(t.check('usage.json')) ?? [], last = maybe<Report>(t.check('report.json'));
  const missing: string[] = [], old: string[] = []; for (const [n, x] of [['Fresh viewers', viewers], ['Story breaker', breaker], ['Is it new?', known]] as const) if (!x) missing.push(n); else if (x.mark !== mark && n !== 'Is it new?') old.push(n); if (!votes.length) missing.push('Title race'); const shortsText = has(t.story('shorts.md')) ? readScript(t, 'shorts.md') : ''; if (!shorts) missing.push('Shorts'); else if (shorts.mark !== textMark(shortsText)) old.push('Shorts');
  const all: Found[] = [...code.found], people4 = viewers?.viewers ?? []; if (people4.length) all.push(...fromViewers(people4, rep));
  for (const h of breaker?.holes ?? []) all.push({ id: `hole-${all.length}`, group: 'clear', part: h.part, level: h.level === 'hard' ? 'stop' : 'weak', text: h.text, repair: h.repair }); for (const x of breaker?.simpler ?? []) if (!x.closed) all.push({ id: `simpler-${all.length}`, group: 'clear', part: '', level: 'weak', text: `A simpler answer is still open: ${x.answer}`, repair: rep('hole') });
  if (breaker?.real) all.push({ id: 'real', group: 'clear', part: '', level: 'stop', text: `This could be mistaken for something real: ${breaker.real}`, repair: 'Change the names, the place or the event.' }); if (breaker?.ads) all.push({ id: 'ads', group: 'clear', part: '', level: 'weak', text: `Advertisers: ${breaker.ads}`, repair: 'Say it in a softer way.' }); if (breaker?.respect) all.push({ id: 'respect', group: 'care', part: '', level: 'weak', text: `Somebody could feel insulted: ${breaker.respect}`, repair: 'Change the line. We laugh with people, never at them.' });
  for (const k of [...(known?.known ?? []).map(x => ({ n: x.work, ...x })), ...(known?.own ?? []).map(x => ({ n: `our story "${x.name}"`, ...x }))]) if (k.risk !== 'low') all.push({ id: `like-${all.length}`, group: 'turns', part: '', level: k.risk === 'high' ? 'stop' : 'tip', text: `Close to ${k.n}: ${k.same}`, repair: 'Change the surprise or the people, not only the names.' });
  if (votes.length && titles) { const n = votes.filter(v => v.best.includes(titles.chosen)).length; if (!votes.some(v => v.best.length)) all.push({ id: 'no-click', group: 'start', part: '', level: 'weak', text: 'Nobody would click one of the ten titles.', repair: 'Write new titles: clear, strange, and the answer is missing.' }); else if (!n) all.push({ id: 'other-title', group: 'start', part: '', level: 'tip', text: 'Nobody chose the title that is set now.', repair: `More people like: "${titles.titles[votes.find(v => v.best.length)!.best[0]]?.text ?? ''}"` }); }
  for (const s of shorts?.shorts ?? []) for (const p of s.problems) all.push({ id: `short-${s.id}`, group: 'end', part: '', level: /gives away/.test(p) ? 'stop' : 'weak', text: `Short "${s.name}": ${p}`, repair: 'Only change this Short.' });
  const eye = people4.length ? seen(people4, breaker) : null, sum = (g: Group) => { const l = code.items.filter(i => i.group === g), of = l.reduce((n, i) => n + i.of, 0); return of ? l.reduce((n, i) => n + i.got, 0) / of : 0; };
  const groups = (Object.keys(GROUPS) as Group[]).map(id => { const c = sum(id), e = eye ? eye[id] : null, of = GROUPS[id].of; return { id, name: GROUPS[id].name, of, counted: Math.round(c * 100), seen: e === null ? null : Math.round(e * 100), got: Math.round(of * (e === null ? c : c * 0.45 + e * 0.55)) }; });
  const order = { stop: 0, weak: 1, tip: 2 }, lostPoints = (g: Group) => { const x = groups.find(y => y.id === g)!; return (x.of - x.got) / x.of; }; all.sort((a, b) => order[a.level] - order[b.level] || lostPoints(b.group) - lostPoints(a.group)); const stops = all.filter(f => f.level === 'stop'), points = groups.reduce((n, g) => n + g.got, 0);
  const stay = (people4[0]?.looks ?? []).map((l, i) => { const x = people4.map(v => v.looks[i]?.stay); return { at: l.at, to: l.to, part: l.parts[0] ?? '', answer: l.answer, yes: x.filter(s => s === 'yes').length, maybe: x.filter(s => s === 'maybe').length, no: x.filter(s => s === 'no').length }; });
  const r: Report = {
    time: new Date().toISOString(), mark, title: titles?.titles[titles.chosen]?.text ?? card?.title ?? script.title, minutes: Math.round(script.seconds / 6) / 10, words: script.words, ready: !stops.length && !missing.length && !old.length && points >= set.goal, goal: set.goal, points, before: last && last.mark !== mark ? last.points : last?.before ?? null, groups, stops, weakest: all.filter(f => f.level !== 'stop').slice(0, 3), all,
    curve: code.curve, stay, parts: script.parts.map(p => ({ id: p.id, name: p.name, at: Math.round(p.at), dur: Math.round(p.dur) })),
    viewers: people4.map(v => ({ id: v.id, name: v.name, right: v.right, guess: v.guess, happy: v.end.happy, share: v.end.share, fair: v.end.fair, best: v.end.best, worst: v.end.worst, left: v.looks.find(l => l.stay === 'no')?.at ?? null })), guessed: people4.length ? people4.filter(v => v.right).length : null,
    breaker, known, compare, shorts, people, titles: (titles?.titles ?? []).map((x, i) => ({ text: x.text, votes: votes.filter(v => v.best.includes(i)).length, chosen: i === titles!.chosen })), tools: code.mix, missing, old, changes: has(t.story('changes.md')) ? fs.readFileSync(t.story('changes.md'), 'utf8').trim() : '', used: { helpers: costs.length, seconds: costs.reduce((n, c) => n + c.seconds, 0), limit: costs.at(-1)?.limit ?? null },
  };
  ensureDir(t.check('')); writeJson(t.check('report.json'), r); fs.writeFileSync(t.check('report.md'), reportText(r)); return r;
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** The same report as text, for reading without the website. */
export function reportText(r: Report): string {
  const l = [`# ${r.title}`, '', `**${r.points} of 100 points** (goal ${r.goal}${r.before !== null ? `, before ${r.before}` : ''}). About ${r.minutes} minutes, ${r.words} words. ${r.ready ? 'All checks are done. It waits for your yes.' : ''}`, '', '| Points for | Got | Counted by the engine | Seen by the viewers |', '|---|---|---|---|', ...r.groups.map(g => `| ${g.name} | ${g.got} of ${g.of} | ${g.counted}% | ${g.seen === null ? '-' : `${g.seen}%`} |`), ''];
  if (r.missing.length) l.push(`Not checked yet: ${r.missing.join(', ')}.`, ''); if (r.old.length) l.push(`The text changed after these checks: ${r.old.join(', ')}.`, '');
  l.push(r.stops.length ? '## Stop signs' : '## No stop sign', '', ...r.stops.map(f => `- ${f.part ? `**${f.part}:** ` : ''}${f.text} *${f.repair}*`), '', '## The weakest places', '', ...(r.weakest.length ? r.weakest.map((f, i) => `${i + 1}. ${f.part ? `**${f.part}:** ` : ''}${f.text} *${f.repair}*`) : ['Nothing found.']), '');
  if (r.viewers.length) l.push('## Four fresh viewers', '', `${r.guessed} of ${r.viewers.length} knew the answer before it came.`, '', '| Who | Believed before the answer | Happy with the end | Would leave | Best | Weakest |', '|---|---|---|---|---|---|', ...r.viewers.map(v => `| ${v.name} | ${v.guess.replace(/\|/g, '/')}${v.right ? ' ✓' : ''} | ${v.happy} | ${v.left === null ? 'stays' : mmss(v.left)} | ${v.best.replace(/\|/g, '/')} | ${v.worst.replace(/\|/g, '/')} |`), '');
  if (r.stay.length) l.push('| Time | Part | Wants to go on |', '|---|---|---|', ...r.stay.map(s => `| ${mmss(s.at)} | ${s.part} | ${s.yes} yes, ${s.maybe} maybe, ${s.no} no |`), '');
  if (r.compare) l.push(`## New against old`, '', `${r.compare.votes.filter(v => v.pick === 'new').length} of ${r.compare.votes.length} like the new version more.`, ''); if (r.shorts) l.push('## Shorts', '', ...r.shorts.shorts.map(s => `- ${s.name}, ${s.seconds} s: ${s.problems.join('; ') || 'good'}`), ''); if (r.changes) l.push('## What changed', '', r.changes, '');
  l.push('*AI viewers are not real people. The points help to compare two versions. They do not promise views.*', ''); return l.join('\n');
}
export const reportFile = (t: Tale) => path.join('check', 'report.md');
