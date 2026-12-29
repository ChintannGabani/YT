// Puts all checks on one page: points, the curve, stop signs, the three weakest places and what to repair.
import fs from 'node:fs';
import { ensureDir, sha, writeJson } from '../util.ts';
import type { Cost, Limit } from './ask.ts';
import { GROUPS, type CodeCheck, type Eyes, type Found, type Group } from './check.ts';
import { STEP_NAME, asksNew, asksSources, genreOf, has, ideaOf, maybe, parseScript, readScript, rowsOf, storySettings, textMark, type Card, type StepId, type Tale, type Titles } from './format.ts';
import { earKey, type BreakerCheck, type Claim, type CompareCheck, type EarCheck, type EarLine, type KindAnswer, type NewCheck, type ReaderCheck, type ShortLook, type SourcesCheck, type TitleVote, type Viewer, type ViewersCheck } from './helpers.ts';

export interface PersonTest { name: string; date: string; want: string; guess: string; dull: string; unclear: string; goOn: 'yes' | 'maybe' | 'no' }
export interface ShortsCheck { time: string; mark: string; shorts: { id: string; name: string; seconds: number; ok: boolean; problems: string[]; look: ShortLook | null }[] }
export interface TitlesCheck { time: string; mark?: string; votes: TitleVote[] }
/** The points are counted in another way since 29 December 2026 (stricter). Points of two different scales cannot be compared. */
export const SCALE = 2;
export interface Report {
  time: string; mark: string; /** Missing in reports with the older, friendlier points. */ scale?: number; genre?: string; own?: boolean; title: string; minutes: number; words: number; ready: boolean; goal: number; points: number; before: number | null;
  groups: { id: Group; name: string; got: number; of: number; counted: number; seen: number | null }[];
  stops: Found[]; weakest: Found[]; all: Found[];
  curve: { at: number; open: number; part: string; kind: string }[]; stay: { at: number; to: number; part: string; yes: number; maybe: number; no: number; answer: boolean }[]; parts: { id: string; name: string; at: number; dur: number }[];
  viewers: { id: string; name: string; right: boolean; guess: string; happy: string; share: string; fair: string; best: string; worst: string; left: number | null; feels?: string; felt?: boolean; cut?: string }[]; guessed: number | null;
  /** What a stranger found in the lines, without the notes of the writer. */
  reader?: { question: string; loses: string; until: string; reason: string; turns: { at: number; was: string; is: string }[]; names: string[] } | null;
  kind?: KindAnswer[]; ear?: { lines: EarLine[]; note: string } | null; sources?: { opened: { work: string; link: string }[]; claims: Claim[]; note: string } | null;
  breaker: BreakerCheck | null; known: NewCheck | null; compare: CompareCheck | null; shorts: ShortsCheck | null; people: PersonTest[]; titles: { text: string; votes: number; chosen: boolean }[]; tools: string[];
  missing: string[]; old: string[]; notAsked?: { name: string; why: string }[]; changes: string; used: { helpers: number; seconds: number; limit: Limit | null };
}
const share = <T>(l: T[], f: (x: T) => number) => (l.length ? l.reduce((n, x) => n + f(x), 0) / l.length : 0), GO = { yes: 1, maybe: 0.5, no: 0 } as const;
const quote = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n)}…` : s);

// ------------------------------------------------------------------ which check is there, and is it about this text?
export const titlesMark = (t: Titles) => sha(t.titles.map(x => x.text).join('\n'));
/** The check of the sources belongs to the script and to the list of sources on the card. */
export const sourcesMark = (raw: string, card: Card | null) => sha(`${textMark(raw)} ${JSON.stringify(card?.sources ?? [])}`);
/** Why nobody asks "is it new?", or empty when it is asked. */
export const notNew = (t: Tale, card: Card | null) => (asksNew(t, card) ? '' : ideaOf(t)?.from === 'you' ? 'it is your own idea' : 'this kind tells known stories');
export interface CheckState { id: StepId; name: string; state: 'fresh' | 'old' | 'missing'; /** Why nobody asks this here, or empty. */ skip: string }
/** All checks of helpers in the order in which they are asked. */
export function checkStates(t: Tale): CheckState[] {
  const raw = readScript(t), mark = textMark(raw), card = maybe<Card>(t.story('card.json')), titles = maybe<Titles>(t.story('titles.json')), shorts = has(t.story('shorts.md')) ? readScript(t, 'shorts.md') : '';
  const one = (id: StepId, name: string, ok: boolean | null, skip = ''): CheckState => ({ id, name, state: ok === null ? 'missing' : ok ? 'fresh' : 'old', skip }), get = <T>(f: string) => maybe<T>(t.check(f)), look = <T>(f: string, ok: (x: T) => boolean) => { const x = get<T>(f); return x && ok(x); };
  return [
    one('titles', 'Title race', look<TitlesCheck>('titles.json', x => !x.mark || !titles || x.mark === titlesMark(titles))), one('reader', STEP_NAME.reader, look<ReaderCheck>('reader.json', x => x.mark === mark)),
    one('ear', STEP_NAME.ear, look<EarCheck>('ear.json', x => { const seen = new Set(x.seen); return [...rowsOf(raw), ...rowsOf(shorts)].every(r => !r.who || seen.has(earKey(r))); })),
    one('sources', STEP_NAME.sources, look<SourcesCheck>('sources.json', x => x.mark === sourcesMark(raw, card)), asksSources(card) ? '' : 'this kind of story needs no source'), one('viewers', STEP_NAME.viewers, look<ViewersCheck>('viewers.json', x => x.mark === mark && x.form === 2)), one('breaker', STEP_NAME.breaker, look<BreakerCheck>('breaker.json', x => x.mark === mark && !!x.kind)),
    one('new', STEP_NAME.new, look<NewCheck>('new.json', () => true), has(t.check('new.json')) ? '' : notNew(t, card)), one('shorts', STEP_NAME.shorts, look<ShortsCheck>('shorts.json', x => x.mark === textMark(shorts))),
  ];
}

/** What the helpers found. "fresh": only from helpers who read exactly this text. After a repair nobody wants to hear the old holes again; the report shows them and says that the check is old. The ear is always here: a line that was changed drops out by itself. */
export function eyesOf(t: Tale, fresh = false): Eyes { const old = new Set(fresh ? checkStates(t).filter(s => s.state !== 'fresh').map(s => s.id) : []), get = <T>(id: StepId) => (old.has(id) ? null : maybe<T>(t.check(`${id}.json`))); return { reader: get('reader'), breaker: get('breaker'), sources: get('sources'), ear: maybe(t.check('ear.json')) }; }

// ------------------------------------------------------------------ what the viewers say about each group of points, 0 to 1
/** Pieces in which at least half of the viewers were moved: the line of this kind hit them, or they are suddenly much more or much less sure. */
export function moved(v: Viewer[]): number[] { const half = Math.ceil(v.length / 2); return (v[0]?.looks ?? []).flatMap((_, i) => (v.filter(x => { const l = x.looks[i], b = x.looks[i - 1]; return !!l && (!!l.hit || (!!b && Math.abs(l.sure - b.sure) >= 10)); }).length >= half ? [i] : [])); }
function seen(v: Viewer[], breaker: BreakerCheck | null, genre: string | undefined): Partial<Record<Group, number>> {
  const g = genreOf(genre), looks = v.flatMap(x => x.looks), early = v.flatMap(x => x.looks.slice(0, 2)), before = looks.filter(l => !l.answer), right = v.filter(x => x.right).length / v.length, unfair = share(v, x => (x.end.fair === 'no' ? 1 : 0)), holes = breaker?.holes ?? [], hard = holes.filter(h => h.level === 'hard').length, yes = (f: (x: Viewer) => boolean | undefined) => share(v, x => (f(x) ? 1 : 0));
  const surprise = right > 0.75 ? 0 : right > 0.5 ? 0.12 : right > 0 ? 0.25 : unfair > 0.4 ? 0.05 : 0.2;
  return {
    start: share(early, l => GO[l.stay] * (l.dull ? 0.5 : 1)), questions: share(before, l => GO[l.stay]) * 0.6 + Math.max(0, 1 - share(looks, l => (l.dull ? 1 : 0)) * 1.5) * 0.4,
    care: Math.min(1, share(v, x => x.looks.filter(l => l.hit).length) / 3) * 0.5 + yes(x => x.felt) * 0.3 + yes(x => x.end.share === 'yes') * 0.2, turns: Math.min(1, moved(v).length / g.needs.turns) * (g.secret && right > 0.75 ? 0.6 : g.secret && right > 0.5 ? 0.85 : 1),
    clear: Math.max(0, 1 - share(looks, l => (l.unclear ? 1 : 0)) * 1.2 - hard * 0.34 - (holes.length - hard) * 0.05 - yes(x => !x.understood) * 0.5), end: share(v, x => GO[x.end.happy === 'partly' ? 'maybe' : x.end.happy]) * 0.6 + yes(x => x.end.share === 'yes') * 0.15 + (g.secret ? surprise : yes(x => x.felt) * 0.25),
  };
}
/** Weak places that only people can see. */
function fromViewers(v: Viewer[], card: Card | null, rep: (k: string) => string): Found[] {
  const out: Found[] = [], g = genreOf(card?.genre), n = v.length, count = v[0]?.looks.length ?? 0, half = Math.ceil(n / 2);
  for (let i = 0; i < count; i++) {
    const l = v.map(x => x.looks[i]).filter(Boolean), part = l[0]?.parts[0] ?? '', gone = l.filter(x => x.stay === 'no').length, thumb = l.filter(x => x.stay !== 'yes').length, dull = l.filter(x => x.dull), unclear = l.filter(x => x.unclear), cut = v.filter(x => x.end.cut === i + 1).length;
    if (gone >= half || (gone && thumb >= n - 1)) out.push({ id: `leave-${i}`, group: i ? 'questions' : 'start', part, level: 'weak', text: `${gone} of ${n} viewers would leave here${dull[0] ? `. Boring: "${quote(dull[0].dull)}"` : ''}.`, repair: rep(i ? 'dry' : 'start') }); else if (dull.length >= half) out.push({ id: `dull-${i}`, group: 'questions', part, level: 'weak', text: `${dull.length} of ${n} viewers were bored: "${quote(dull[0].dull)}"`, repair: rep('dry') });
    if (cut >= half) out.push({ id: `cut-${i}`, group: 'questions', part, level: cut === n ? 'weak' : 'tip', text: `${cut} of ${n} viewers would take this piece out (${mmss(l[0].at)} to ${mmss(l[0].to)}).`, repair: 'Make it shorter, or put something into it that is needed later.' });
    if (unclear.length >= half) out.push({ id: `lost-${i}`, group: 'clear', part, level: 'weak', text: `${unclear.length} of ${n} viewers did not understand: ${quote(unclear[0].unclear)}`, repair: rep('unclear') });
  }
  const right = v.filter(x => x.right).length, unfair = v.filter(x => x.end.fair === 'no'), flat = v.filter(x => x.end.happy === 'no').length, lost = v.filter(x => !x.understood).length, felt = v.filter(x => x.felt).length, hits = v.filter(x => x.looks.some(l => l.hit)).length;
  if (g.secret && right >= n - 1 && n > 2) out.push({ id: 'guessed', group: 'turns', part: '', level: 'weak', text: `${right} of ${n} viewers knew the answer before it came.`, repair: rep('guessed') }); if (g.secret && unfair.length >= half) out.push({ id: 'unfair', group: 'clear', part: '', level: unfair.length === n ? 'stop' : 'weak', text: `${unfair.length} of ${n} viewers say the answer was not fair. ${quote(unfair[0].end.missed)}`, repair: rep('unfair') });
  if (v.some(x => x.looks.some(l => l.hit !== undefined)) && hits < half) out.push({ id: 'no-hit', group: 'care', part: '', level: 'weak', text: `Only ${hits} of ${n} viewers had ${g.hit.replace(/^the line/, 'a line').replace(/\byou (believed|laughed|would)/, 'they $1').replace(/\byou\b/, 'them').replace(/\byour\b/g, 'their')}.`, repair: rep('kind') });
  if (v.every(x => x.felt !== undefined) && felt < half) out.push({ id: 'not-felt', group: 'end', part: '', level: 'weak', text: `Only ${felt} of ${n} viewers felt what the end should give (${quote(card?.feeling ?? '', 60)}). They felt: ${v.map(x => x.end.felt || 'nothing').join(', ')}.`, repair: rep('lost') });
  if (flat >= half) out.push({ id: 'flat', group: 'end', part: '', level: 'weak', text: `${flat} of ${n} viewers did not like the end.`, repair: rep('flat') }); if (lost >= half) out.push({ id: 'not-understood', group: 'clear', part: '', level: 'stop', text: `${lost} of ${n} viewers did not understand the answer.`, repair: rep('unclear') }); return out;
}

export function buildReport(t: Tale, code: CodeCheck, rep: (k: string) => string): Report {
  const raw = readScript(t), mark = textMark(raw), script = parseScript(raw), set = storySettings(), card = maybe<Card>(t.story('card.json')), titles = maybe<Titles>(t.story('titles.json')), states = checkStates(t), asked = (id: StepId) => !states.find(s => s.id === id)?.skip, viewers = maybe<ViewersCheck>(t.check('viewers.json')), { reader = null, breaker = null, ear = null, sources: src = null } = eyesOf(t), sources = asked('sources') ? src : null, known = asked('new') ? maybe<NewCheck>(t.check('new.json')) : null, compare = maybe<CompareCheck>(t.check('compare.json')), shorts = maybe<ShortsCheck>(t.check('shorts.json')), votes = maybe<TitlesCheck>(t.check('titles.json'))?.votes ?? [], people = maybe<PersonTest[]>(t.check('people.json')) ?? [], costs = maybe<Cost[]>(t.check('usage.json')) ?? [], last = maybe<Report>(t.check('report.json'));
  const missing = states.filter(s => !s.skip && s.state === 'missing').map(s => s.name), old = states.filter(s => !s.skip && s.state === 'old').map(s => s.name), secret = genreOf(card?.genre).secret, all: Found[] = [...code.found], people4 = viewers?.viewers ?? []; if (people4.length) all.push(...fromViewers(people4, card, rep));
  for (const k of [...(known?.known ?? []).map(x => ({ n: x.work, ...x })), ...(known?.own ?? []).map(x => ({ n: `our story "${x.name}"`, ...x }))]) if (k.risk !== 'low') all.push({ id: `like-${all.length}`, group: 'turns', part: '', level: k.risk === 'high' ? 'stop' : 'tip', text: `Close to ${k.n}: ${k.same}`, repair: 'Change the surprise or the people, not only the names.' });
  if (votes.length && titles) { const n = votes.filter(v => v.best.includes(titles.chosen)).length; if (!votes.some(v => v.best.length)) all.push({ id: 'no-click', group: 'start', part: '', level: 'weak', text: 'Nobody would click one of the ten titles.', repair: 'Write new titles: clear, strange, and the answer is missing.' }); else if (!n) all.push({ id: 'other-title', group: 'start', part: '', level: 'tip', text: 'Nobody chose the title that is set now.', repair: `More people like: "${titles.titles[votes.find(v => v.best.length)!.best[0]]?.text ?? ''}"` }); }
  for (const s of shorts?.shorts ?? []) for (const p of s.problems) all.push({ id: `short-${s.id}`, group: 'end', part: '', level: /gives away/.test(p) ? 'stop' : 'weak', text: `Short "${s.name}": ${p}`, repair: 'Only change this Short.' });
  // half of the points is counted, the other half is what the viewers felt. Nobody can feel the voice in a text, so that group is only counted
  const eye: Partial<Record<Group, number>> = people4.length ? seen(people4, breaker, card?.genre) : {}, sum = (g: Group) => { const l = code.items.filter(i => i.group === g), of = l.reduce((n, i) => n + i.of, 0); return of ? l.reduce((n, i) => n + i.got, 0) / of : 0; };
  const groups = (Object.keys(GROUPS) as Group[]).map(id => { const c = sum(id), e = eye[id] ?? null, of = GROUPS[id].of; return { id, name: GROUPS[id].name, of, counted: Math.round(c * 100), seen: e === null ? null : Math.round(e * 100), got: Math.round(of * (e === null ? c : c * 0.5 + e * 0.5)) }; });
  const order = { stop: 0, weak: 1, tip: 2 }, lostPoints = (g: Group) => { const x = groups.find(y => y.id === g)!; return (x.of - x.got) / x.of; }; all.sort((a, b) => order[a.level] - order[b.level] || lostPoints(b.group) - lostPoints(a.group)); const stops = all.filter(f => f.level === 'stop'), points = groups.reduce((n, g) => n + g.got, 0);
  const stay = (people4[0]?.looks ?? []).map((l, i) => { const x = people4.map(v => v.looks[i]?.stay); return { at: l.at, to: l.to, part: l.parts[0] ?? '', answer: l.answer, yes: x.filter(s => s === 'yes').length, maybe: x.filter(s => s === 'maybe').length, no: x.filter(s => s === 'no').length }; });
  const spoken = new Set([...rowsOf(raw), ...(has(t.story('shorts.md')) ? rowsOf(readScript(t, 'shorts.md')) : [])].map(earKey)), at = (n: number) => Math.round(reader?.times[n - 1] ?? 0);
  const r: Report = {
    time: new Date().toISOString(), mark, scale: SCALE, genre: card?.genre, own: ideaOf(t)?.from === 'you', title: titles?.titles[titles.chosen]?.text ?? card?.title ?? script.title, minutes: Math.round(script.seconds / 6) / 10, words: script.words, ready: !stops.length && !missing.length && !old.length && points >= set.goal, goal: set.goal, points, before: last?.scale !== SCALE ? null : last.mark !== mark ? last.points : last.before, groups, stops, weakest: all.filter(f => f.level !== 'stop').slice(0, 3), all,
    curve: code.curve, stay, parts: script.parts.map(p => ({ id: p.id, name: p.name, at: Math.round(p.at), dur: Math.round(p.dur) })),
    viewers: people4.map(v => ({ id: v.id, name: v.name, right: secret && v.right, guess: v.guess, happy: v.end.happy, share: v.end.share, fair: v.end.fair, best: v.end.best, worst: v.end.worst, left: v.looks.find(l => l.stay === 'no')?.at ?? null, feels: v.end.felt, felt: v.felt, cut: script.parts.find(p => p.id === v.looks[(v.end.cut ?? 0) - 1]?.parts[0])?.name })), guessed: people4.length && secret ? people4.filter(v => v.right).length : null,
    reader: reader && { question: reader.big.q, loses: reader.stake.at ? `${reader.stake.who}: ${reader.stake.loses}` : '', until: reader.stake.until, reason: reader.reason.at ? reader.reason.why : '', turns: reader.turns.map(x => ({ ...x, at: at(x.at) })), names: reader.names }, kind: breaker?.kind, ear: ear && { lines: ear.lines.filter(l => spoken.has(earKey(l))), note: ear.note }, sources: sources && { opened: sources.opened.map(({ work, link }) => ({ work, link })), claims: sources.claims, note: sources.note },
    breaker, known, compare, shorts, people, titles: (titles?.titles ?? []).map((x, i) => ({ text: x.text, votes: votes.filter(v => v.best.includes(i)).length, chosen: i === titles!.chosen })), tools: code.mix, missing, old, notAsked: states.filter(s => s.skip).map(s => ({ name: s.name, why: s.skip })), changes: has(t.story('changes.md')) ? fs.readFileSync(t.story('changes.md'), 'utf8').trim() : '', used: { helpers: costs.length, seconds: costs.reduce((n, c) => n + c.seconds, 0), limit: costs.at(-1)?.limit ?? null },
  };
  ensureDir(t.check('')); writeJson(t.check('report.json'), r); fs.writeFileSync(t.check('report.md'), reportText(r)); return r;
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, cell = (s: string | undefined) => (s ?? '').replace(/\|/g, '/').replace(/\n/g, ' ');
const CLAIM: Record<Claim['state'], string> = { right: 'right', wrong: 'NOT RIGHT', other: 'only told elsewhere', unknown: 'no source shows it', ours: 'our own small addition' };
/** The same report as text, for reading without the website. */
export function reportText(r: Report): string {
  const l = [`# ${r.title}`, '', `**${r.points} of 100 points** (goal ${r.goal}${r.before !== null ? `, before ${r.before}` : ''}). About ${r.minutes} minutes, ${r.words} words. ${r.ready ? 'All checks are done. It waits for your yes.' : ''}`, '', '| Points for | Got | Counted by the engine | Seen by the viewers |', '|---|---|---|---|', ...r.groups.map(g => `| ${g.name} | ${g.got} of ${g.of} | ${g.counted}% | ${g.seen === null ? '-' : `${g.seen}%`} |`), ''];
  if (r.missing.length) l.push(`Not checked yet: ${r.missing.join(', ')}. What only stands in the notes of the writer counts half.`, ''); if (r.old.length) l.push(`The text changed after these checks: ${r.old.join(', ')}.`, ''); if (r.notAsked?.length) l.push(`Not asked: ${r.notAsked.map(x => `${x.name.replace(/\?$/, '')} (${x.why})`).join(', ')}.`, '');
  l.push(r.stops.length ? '## Stop signs' : '## No stop sign', '', ...r.stops.map(f => `- ${f.part ? `**${f.part}:** ` : ''}${f.text} *${f.repair}*`), '', '## The weakest places', '', ...(r.weakest.length ? r.weakest.map((f, i) => `${i + 1}. ${f.part ? `**${f.part}:** ` : ''}${f.text} *${f.repair}*`) : ['Nothing found.']), '');
  if (r.reader) l.push('## What a stranger found in the lines', '', `- The question: ${r.reader.question || 'none'}`, `- What can be lost: ${r.reader.loses || 'not found'}${r.reader.until ? `, until: ${r.reader.until}` : ''}`, `- The human reason: ${r.reader.reason || 'not found'}`, ...r.reader.turns.map(x => `- Turn at ${mmss(x.at)}: ${x.is}`), '');
  if (r.kind?.length) l.push('## Does it do what its kind promises?', '', ...r.kind.map(k => `- ${k.ok ? 'yes' : '**not yet**'}: ${k.ask}${k.ok ? '' : ` ${k.why}`}`), '');
  if (r.sources) l.push('## Right by the sources', '', r.sources.note, '', ...r.sources.opened.map(o => `- [${o.work}](${o.link})`), '', '| Line | Result | Why |', '|---|---|---|', ...r.sources.claims.map(c => `| ${cell(c.line)} | ${CLAIM[c.state]} | ${cell(c.why)} |`), '');
  if (r.ear?.lines.length) l.push('## Lines that nobody would say like that', '', r.ear.note, '', '| Now | Better | Why |', '|---|---|---|', ...r.ear.lines.map(x => `| ${cell(`${x.who}: ${x.text}`)} | ${cell(x.better)} | ${cell(x.why)} |`), '');
  if (r.viewers.length) l.push('## Four fresh viewers', '', ...(r.guessed === null ? [] : [`${r.guessed} of ${r.viewers.length} knew the answer before it came.`, '']), '| Who | Believed before the answer | Happy with the end | Felt at the end | Would leave | Best | Weakest |', '|---|---|---|---|---|---|---|', ...r.viewers.map(v => `| ${v.name} | ${cell(v.guess)}${v.right ? ' ✓' : ''} | ${v.happy} | ${cell(v.feels) || '-'} | ${v.left === null ? 'stays' : mmss(v.left)} | ${cell(v.best)} | ${cell(v.worst)} |`), '');
  if (r.stay.length) l.push('| Time | Part | Wants to go on |', '|---|---|---|', ...r.stay.map(s => `| ${mmss(s.at)} | ${s.part} | ${s.yes} yes, ${s.maybe} maybe, ${s.no} no |`), '');
  if (r.compare) l.push(`## New against old`, '', `${r.compare.votes.filter(v => v.pick === 'new').length} of ${r.compare.votes.length} like the new version more.`, ''); if (r.shorts) l.push('## Shorts', '', ...r.shorts.shorts.map(s => `- ${s.name}, ${s.seconds} s: ${s.problems.join('; ') || 'good'}`), ''); if (r.changes) l.push('## What changed', '', r.changes, '');
  l.push('*AI viewers are not real people. The points help to compare two versions. They do not promise views.*', ''); return l.join('\n');
}
