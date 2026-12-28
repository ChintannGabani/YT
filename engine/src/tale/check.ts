// The counting check of a story. It costs nothing and always gives the same answer. It cannot feel if a line is boring: the fresh viewers do that.
import fs from 'node:fs';
import path from 'node:path';
import { FILMS } from '../film.ts';
import { readJson } from '../util.ts';
import { NARRATOR, craft, storySettings, type Card, type Script, type StoryMap, type Titles } from './format.ts';

export const GROUPS = { start: { name: 'The start', of: 20 }, questions: { name: 'Open questions', of: 20 }, care: { name: 'We care', of: 15 }, turns: { name: 'Turns', of: 15 }, clear: { name: 'Clear and possible', of: 15 }, end: { name: 'The end', of: 15 } } as const;
export type Group = keyof typeof GROUPS;
export interface Found { id: string; group: Group; part: string; level: 'stop' | 'weak' | 'tip'; text: string; repair: string }
export interface Item { group: Group; name: string; got: number; of: number }
export interface CodeCheck { time: string; seconds: number; words: number; ok: boolean; items: Item[]; found: Found[]; curve: { at: number; open: number; part: string; kind: string }[]; mix: string[]; mistakes: string[] }
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const RISKY = /आत्महत्या|सुसाइड|बलात्कार|रेप|ड्रग्स|नंगा|नंगी|गला रेत|खून से लथपथ|सिर काट/;

/** Everything that can be counted. "others" are the question maps of earlier stories on the channel. */
export function checkTale(script: Script, card: Card | null, map: StoryMap | null, titles: Titles | null, others: { name: string; mix: string[]; shape: string[] }[] = []): CodeCheck {
  const c = craft(), set = storySettings(), genre = c.genres[card?.genre ?? 'suspense'] ?? c.genres.suspense, items: Item[] = [], found: Found[] = [], { parts } = script, total = script.seconds || 1, lines = parts.flatMap(p => p.lines.map(l => ({ ...l, part: p.id }))), marks = parts.flatMap(p => p.marks.map(m => ({ ...m, part: p.id })));
  const part = (id: string) => parts.find(p => p.id === id), rep = (k: string) => c.repairs[k]?.repair ?? '';
  const item = (group: Group, name: string, of: number, k: number | boolean, problem?: { text: string; repair: string; part?: string; level?: Found['level'] }) => { const v = Math.max(0, Math.min(1, Number(k))), got = Math.round(of * v * 10) / 10; items.push({ group, name, got, of }); if (v < 0.99 && problem) found.push({ id: `${group}-${items.length}`, group, part: problem.part ?? '', level: problem.level ?? (v < 0.5 ? 'weak' : 'tip'), text: problem.text, repair: rep(problem.repair) || problem.repair }); };
  const stop = (group: Group, text: string, repair: string, at = '') => found.push({ id: `stop-${found.length}`, group, part: at, level: 'stop', text, repair: rep(repair) || repair });
  for (const m of script.mistakes) stop('clear', `Script: ${m}`, 'Write it in the form of engine/docs/STORY-ENGINE.md.');

  // ---- the start
  const first = lines[0], qLine = lines.find(l => l.text.includes('?')), greet = /नमस्ते|नमस्कार|दोस्तों|स्वागत है|आज की (कहानी|वीडियो)|इस वीडियो में/;
  item('start', 'First line is short', 4, !!first && first.words <= 13, { text: first ? `The first line has ${first.words} words. Keep it under 14.` : 'Nobody speaks.', repair: 'long', part: first?.part });
  item('start', 'No greeting, no introduction', 4, !lines.slice(0, 6).some(l => greet.test(l.text)), { text: 'The video starts with a greeting or an introduction.', repair: 'start', part: parts[0]?.id });
  item('start', 'A question in the first 15 seconds', 6, !!qLine && (qLine.at <= 15 ? 1 : qLine.at <= 30 ? 0.5 : 0), { text: qLine ? `The first question comes at ${mmss(qLine.at)}.` : 'Nobody asks a question in the whole script.', repair: 'start', part: parts[0]?.id });
  const until = card?.stake?.until ?? ''; item('start', 'We know what can be lost, and until when', 6, !!card?.stake?.who && !!card.stake.loses && !!until, { text: 'The story card does not say who can lose what, and until when.', repair: 'care' });

  // ---- open questions
  const beats = (map?.beats ?? []).filter(b => part(b.part)).map(b => ({ ...b, at: part(b.part)!.at })), curve: CodeCheck['curve'] = [], open = new Set<string>(); let mainOpen = false, mainGap = 0;
  for (const b of beats) { for (const q of b.opens ?? []) open.add(q); const before = open.size; for (const q of b.closes ?? []) open.delete(q); mainOpen = open.has(map!.main); curve.push({ at: Math.round(b.at), open: open.size, part: b.part, kind: b.kind }); if (!before && b.at < total * 0.9) mainGap++; }
  if (map) {
    const known = new Set(map.questions.map(q => q.id)); for (const b of map.beats) { if (!part(b.part)) found.push({ id: `map-${b.part}`, group: 'questions', part: '', level: 'weak', text: `The question map names the part "${b.part}", but the script has no such part.`, repair: 'Give both the same id.' }); for (const q of [...(b.opens ?? []), ...(b.closes ?? [])]) if (!known.has(q)) found.push({ id: `q-${q}`, group: 'questions', part: b.part, level: 'weak', text: `The question "${q}" is not in the list of questions.`, repair: 'Add it to map.json.' }); for (const t of b.tools ?? []) if (!c.tools[t]) found.push({ id: `tool-${t}`, group: 'turns', part: b.part, level: 'tip', text: `The tool "${t}" does not exist.`, repair: `Tools: ${Object.keys(c.tools).join(', ')}.` }); }
    const closedBy = map.questions.map(q => ({ q, o: map.beats.findIndex(b => b.opens?.includes(q.id)), c: map.beats.findIndex(b => b.closes?.includes(q.id)) })), main = closedBy.find(x => x.q.id === map.main), mainAt = main && main.c >= 0 ? beats.find(b => b.part === map.beats[main.c].part)?.at ?? 0 : 0;
    const empty = curve.filter((x, i) => x.open === 0 && x.at < total * 0.92 && i > 0); item('questions', 'One question is always open', 8, empty.length ? 1 - empty.length * 0.4 : 1, { text: `Nothing is open at ${empty.map(e => mmss(e.at)).join(', ')}. Viewers can leave there.`, repair: 'dry', part: empty[0]?.part });
    item('questions', 'The big question is answered late', 5, !main || main.c < 0 ? 0 : mainAt >= total * 0.6 ? 1 : mainAt >= total * 0.5 ? 0.6 : 0.2, { text: main && main.c >= 0 ? `The big question is answered at ${mmss(mainAt)} of ${mmss(total)}.` : 'The big question is never answered.', repair: 'Move the answer behind two thirds of the video.', level: main && main.c >= 0 ? undefined : 'stop' });
    for (const x of closedBy) if (x.o < 0) found.push({ id: `never-${x.q.id}`, group: 'questions', part: '', level: 'weak', text: `The question "${x.q.text}" is never opened.`, repair: 'Open it in a part, or take it out.' }); else if (x.c < 0) found.push({ id: `open-${x.q.id}`, group: 'end', part: '', level: 'stop', text: `The question "${x.q.text}" is never answered.`, repair: 'Answer it, or do not ask it.' }); else if (x.c < x.o) found.push({ id: `order-${x.q.id}`, group: 'questions', part: '', level: 'weak', text: `The question "${x.q.text}" is answered before it is asked.`, repair: 'Change the order.' });
  } else item('questions', 'Question map', 13, 0, { text: 'There is no question map yet (story/map.json).', repair: 'Write it before the script.' });
  const news = [0, ...beats.filter(b => b.kind !== 'breath').map(b => b.at), total], gaps = news.slice(1).map((x, i) => ({ from: news[i], gap: x - news[i] })), dry = gaps.reduce((a, b) => (b.gap > a.gap ? b : a), { from: 0, gap: 0 }), dryPart = [...parts].reverse().find(p => p.at <= dry.from + 0.1);
  item('questions', 'Something new at least every minute', 7, map ? (dry.gap <= 65 ? 1 : dry.gap <= 90 ? 0.6 : 0.1) : 0, { text: `${Math.round(dry.gap)} seconds pass after ${mmss(dry.from)} without something new.`, repair: 'dry', part: dryPart?.id });

  // ---- care
  const people = [...new Set(lines.map(l => l.who))].filter(w => w !== NARRATOR), spoken = lines.reduce((n, l) => n + l.words, 0) || 1, own = lines.filter(l => l.who !== NARRATOR).reduce((n, l) => n + l.words, 0) / spoken;
  item('care', 'People speak themselves', 6, own / 0.25, { text: `People of the story speak only ${Math.round(own * 100)}% of the words.`, repair: 'voices' });
  item('care', 'A human reason', 5, (card?.why?.length ?? 0) > 15 && (!map || beats.some(b => b.kind === 'heart' || b.tools?.includes('heart'))), { text: 'The card or the map does not show the human reason behind the answer.', repair: 'Write "why" in the card and give it a part with the kind "heart".' });
  const names = card?.people?.length ?? people.length; item('care', 'Not too many names', 4, names <= 7 ? 1 : 0.3, { text: `${names} people have a name. A viewer keeps about five.`, repair: 'crowded' });

  // ---- turns
  const turns = beats.filter(b => b.kind === 'turn'), mix = [...new Set((map?.beats ?? []).flatMap(b => b.tools ?? []))].filter(t => c.tools[t]);
  item('turns', `Big turns (about ${genre.needs.turns})`, 6, !map ? 0 : turns.length >= genre.needs.turns - 1 && turns.length <= genre.needs.turns + 2 ? 1 : turns.length ? 0.5 : 0, { text: `The story turns ${turns.length} times. About ${genre.needs.turns} big turns are best.`, repair: turns.length ? 'Keep the strongest turns, or add one.' : 'same' });
  const run = beats.reduce((a, b, i) => { const n = i && beats[i - 1].kind === b.kind ? a.now + 1 : 1; return { now: n, max: Math.max(a.max, n), at: n > a.max ? b.part : a.at }; }, { now: 0, max: 0, at: '' }); item('turns', 'Not the same step again and again', 4, run.max <= 2 ? 1 : run.max === 3 ? 0.5 : 0, { text: `${run.max} parts one after the other do the same thing.`, repair: 'same', part: run.at });
  item('turns', '4 to 7 tools for tension', 3, mix.length >= 4 && mix.length <= 8 ? 1 : mix.length ? 0.5 : 0, { text: `The story uses ${mix.length} tools of the suspense box.`, repair: 'Take the 4 to 7 that fit this story.' });
  item('turns', 'A calm moment', 2, !map || total < 240 || beats.some(b => b.kind === 'breath' || b.tools?.includes('breath')), { text: 'The story never lets the viewer breathe.', repair: 'tired' });
  const strong = genre.strong.filter(t => !mix.includes(t)); if (map && strong.length > 1) found.push({ id: 'genre', group: 'turns', part: '', level: 'tip', text: `"${genre.name}" works best with: ${genre.strong.map(t => c.tools[t].name).join(', ')}. Missing: ${strong.map(t => c.tools[t].name).join(', ')}.`, repair: 'Use one of them, if it fits.' });
  for (const o of others) if (mix.length > 3 && o.mix.length > 3 && mix.length === o.mix.length && mix.every(t => o.mix.includes(t))) found.push({ id: `mix-${o.name}`, group: 'turns', part: '', level: 'weak', text: `The same mix of tools as in "${o.name}".`, repair: 'Change at least one tool: two stories must not feel the same.' });
  const shape = beats.map(b => b.kind); for (const o of others) if (shape.length > 5 && alike(shape, o.shape) > 0.85) found.push({ id: `shape-${o.name}`, group: 'turns', part: '', level: 'weak', text: `The shape of the story is almost the same as in "${o.name}" (${Math.round(alike(shape, o.shape) * 100)}%).`, repair: 'YouTube does not pay for videos with the same pattern. Change the order of question, clue and turn.' });

  // ---- clear and possible
  const long = lines.filter(l => l.words > 18); item('clear', 'Lines are short enough to speak', 5, 1 - (long.length / Math.max(1, lines.length)) * 8, { text: `${long.length} ${long.length === 1 ? 'line has' : 'lines have'} more than 18 words, for example: "${long[0]?.text.slice(0, 50)}…"`, repair: 'long', part: long[0]?.part });
  const answer = marks.find(m => m.what === 'answer'), clues = marks.filter(m => m.what === 'clue'), shown = new Set(clues.map(m => m.id)), late = clues.filter(m => answer && m.at >= answer.at && !clues.some(x => x.id === m.id && x.at < answer.at)), want = card?.clues ?? [], missing = want.filter(x => !shown.has(x.id));
  if (genre.needs.clues) { item('clear', 'The clues are seen before the answer', 6, shown.size >= genre.needs.clues && !late.length && !missing.length ? 1 : shown.size ? 0.4 : 0, { text: missing.length ? `These clues are on the card but not in the script: ${missing.map(x => x.id).join(', ')}.` : late.length ? `These clues come after the answer: ${late.map(x => x.id).join(', ')}.` : `${shown.size ? `Only ${shown.size}` : "No"} clue is marked in the script. It needs ${genre.needs.clues}.`, repair: 'unfair', part: late[0]?.part, level: missing.length || late.length ? 'stop' : 'weak' }); if (!answer) stop('clear', 'The script does not mark the answer (<!-- answer -->).', 'Put the mark before the first line of the answer.'); } else item('clear', 'The clues are seen before the answer', 6, 1);
  item('clear', 'Easy answers are closed', 4, genre.needs.clues ? (card?.simpler?.length ?? 0) / 3 : 1, { text: `${card?.simpler?.length ? `Only ${card.simpler.length}` : "No"} easy answer is closed on the card. Find at least three.`, repair: 'hole' });
  const bad = lines.find(l => RISKY.test(l.text)); if (bad) stop('clear', `This line is not safe for ads: "${bad.text.slice(0, 60)}"`, 'Say it in a softer way or leave it out.', bad.part);

  // ---- the end
  const last = map?.questions.filter(q => { const k = map.beats.findIndex(b => b.closes?.includes(q.id)); const p = k >= 0 ? part(map.beats[k].part) : undefined; return p && p.at + p.dur >= total * 0.85; }).length ?? 0;
  item('end', 'One question stays open for the last minutes', 7, last ? 1 : 0, { text: 'Everything is answered early. Nothing keeps the viewer until the end.', repair: 'flat', part: parts.at(-1)?.id });
  const like = marks.filter(m => m.what === 'like'); item('end', 'One time "like", after a strong moment', 2, like.length === 1 && like[0].at > total * 0.25, { text: like.length ? `"Like" is asked ${like.length} times, at ${like.map(l => mmss(l.at)).join(', ')}.` : 'Nobody asks for a like or subscribe (<!-- like -->).', repair: 'Ask one time, after a strong moment, in the words of the story.' });
  item('end', 'A question for the comments', 2, marks.some(m => m.what === 'comment'), { text: 'There is no question for the comments (<!-- comment -->).', repair: 'One easy question that everybody can answer.' });
  item('end', 'A bridge to the next video', 1, marks.some(m => m.what === 'bridge'), { text: 'There is no bridge to the next video (<!-- bridge -->).', repair: 'One line that makes curious.' });
  const sp = titles?.promise, p1 = sp && part(sp.shown), p2 = sp && part(sp.answered); item('end', 'The title keeps its promise', 3, !!p1 && !!p2 && p1.at <= 30, { text: !titles ? 'There are no titles yet (story/titles.json).' : !p1 ? 'It is not written where the title is shown.' : p1.at > 30 ? `The title is shown at ${mmss(p1.at)}. It must be in the first 30 seconds.` : 'It is not written where the title is answered.', repair: 'promise', level: titles && !p2 ? 'stop' : undefined });
  const chosen = titles?.titles[titles.chosen]?.text ?? ''; if (chosen.length > 70) found.push({ id: 'title-long', group: 'start', part: '', level: 'tip', text: `The title has ${chosen.length} letters. On a phone only about 60 are seen.`, repair: 'Make it shorter.' });

  const m = set.minutes, min = total / 60; if (min > m.max || min < m.min) found.unshift({ id: 'length', group: 'clear', part: '', level: 'weak', text: `About ${min.toFixed(1)} minutes. It should be ${m.min} to ${m.max}, best about ${m.good}.`, repair: min > m.max ? 'Cut what is said two times.' : 'It is short for a long video. Do not fill it: add a turn.' });
  const order = { stop: 0, weak: 1, tip: 2 }; found.sort((a, b) => order[a.level] - order[b.level]);
  return { time: new Date().toISOString(), seconds: Math.round(total), words: script.words, ok: !found.some(f => f.level === 'stop'), items, found, curve, mix, mistakes: script.mistakes };
}
/** How much of one order is found in the other, 0 to 1. */
export function alike(a: string[], b: string[]): number { const t = Array.from({ length: b.length + 1 }, () => 0); for (const x of a) { let p = 0; for (let j = 1; j <= b.length; j++) { const q = t[j]; t[j] = x === b[j - 1] ? p + 1 : Math.max(t[j], t[j - 1]); p = q; } } return a.length && b.length ? t[b.length] / Math.max(a.length, b.length) : 0; }

/** The question maps of the other stories on this channel. */
export function otherTales(channel: string, me: string): { name: string; mix: string[]; shape: string[]; card: Card | null }[] {
  const dir = path.join(FILMS, channel); if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory() && d.name !== me).flatMap(d => { const f = path.join(dir, d.name, 'story', 'map.json'), g = path.join(dir, d.name, 'story', 'card.json'); if (!fs.existsSync(f)) return []; try { const m = readJson<StoryMap>(f); return [{ name: d.name, mix: [...new Set(m.beats.flatMap(b => b.tools ?? []))], shape: m.beats.map(b => b.kind), card: fs.existsSync(g) ? readJson<Card>(g) : null }]; } catch { return []; } });
}
