// Ready texts for "Talk with Claude": what a person could ask for now, made from the report. No AI and no waiting, only the places that the test found.
// This file belongs to the page alone. The server does not read it.
import type { TaleReport, Weak } from '../../../shared/types.ts';

export interface Suggestion { id: 'all' | 'main' | 'start' | 'clear' | 'short'; name: string; about: string; text: string }
/** The box takes 8000 letters. The person may want to add a line. */
export const LONGEST = 7400;
const START = 180, SECRET = ['suspense', 'horror'];
const cut = (s: string, n: number) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; }, places = (n: number) => `${n} ${n === 1 ? 'place' : 'places'}`;
const kindOf = (f: Weak) => f.id.replace(/-[^-]*$/, ''), BORING = ['dull', 'leave', 'cut', 'twice', 'questions'];

export function suggestions(r: TaleReport): Suggestion[] {
  const at = (id: string) => r.parts.find(p => p.id === id)?.at ?? 0, name = (id: string) => r.parts.find(p => p.id === id)?.name ?? id, same = (a: Weak, b: Weak) => a.id === b.id && a.part === b.part && a.text === b.text;
  const every = [...r.stops, ...r.all.filter(f => !r.stops.some(s => same(s, f)))], real = every.filter(f => f.level !== 'tip'), small = every.filter(f => f.level === 'tip' && f.part), main = [...r.stops, ...r.weakest.filter(f => !r.stops.some(s => same(s, f)))];
  const end = r.groups.find(g => g.id === 'end'), endIsGood = !!end && end.of > 0 && end.got / end.of >= 0.9 && !real.some(f => f.group === 'end'), first = Math.min(START, r.minutes * 20);

  /** The places in the order of the story, and what is about the whole story at the end. */
  const list = (l: Weak[]) => {
    const line = (f: Weak) => `- ${cut(f.text, 300)}${f.repair ? ` Idea: ${cut(f.repair, 220)}` : ''}`, ids = [...new Set(l.filter(f => f.part).map(f => f.part))].sort((a, b) => at(a) - at(b)), whole = l.filter(f => !f.part);
    return [...ids.map(id => `Part "${name(id)}" (${id}):\n${l.filter(f => f.part === id).map(line).join('\n')}`), ...(whole.length ? [`The whole story (only where it does not break my story):\n${whole.map(line).join('\n')}`] : [])].join('\n');
  };
  const keep = (l: Weak[], wide: boolean) => {
    const good = [...new Set(r.stay.filter(s => s.yes > 0 && !s.maybe && !s.no && !l.some(f => f.part === s.part)).map(s => name(s.part)))], best = [...new Set(r.viewers.map(v => cut(v.best, 150)).filter(Boolean))].slice(0, 3);
    return ['KEEP', `- My idea, my people and my title. The answer stays the same.${endIsGood ? ' The end stays too, the test viewers liked it.' : ''}`, ...(wide && best.length ? [`- What the test viewers liked best: ${best.map(b => `"${b}"`).join(' / ')}`] : []), ...(wide && good.length ? [`- These parts work. Change them only where another repair needs it: ${good.join(', ')}`] : [])].join('\n');
  };
  const rules = ['RULES', '- No new person and no new place.', ...(SECRET.includes(r.genre ?? '') ? ['- Every clue that the answer needs stays before the answer.'] : []), '- Simple spoken words, short lines, one thought in one line.', `- Not longer than now (about ${Math.max(1, Math.round(r.minutes))} min). A little shorter is fine.`, '- Change the card, the map and the Shorts only where they do not fit any more.', '- Then check again, and tell me the old points and the new points.'].join('\n');
  /** Small tips go first when the text gets too long, then the last places. */
  const ask = (head: string, l: Weak[], extra: Weak[] = [], more = '') => {
    const make = (x: Weak[]) => [head, keep(x, x.length > main.length), `REPAIR\n${list(x)}${more}`, rules].join('\n\n'); let x = [...l, ...extra]; while (x.length > 1 && make(x).length > LONGEST) x = x.slice(0, -1); return make(x);
  };

  const out: Suggestion[] = [], add = (s: Suggestion) => { out.push(s); };
  if (real.length > main.length) add({ id: 'all', name: 'Fix everything', about: `${places(real.length)}, from the start to the end`, text: ask('Repair all weak places of the report in one go.', real, small) });
  if (main.length) add({ id: 'main', name: main.length === 1 ? 'Fix the main place' : `Fix the ${main.length} main places`, about: r.stops.length ? 'The stop signs first' : 'Only what is weakest', text: ask(main.length === 1 ? 'Repair the weakest place of the report. Leave the rest as it is.' : `Repair only the ${main.length} weakest places of the report. Leave the rest as it is.`, main) });

  const early = r.stay.filter(s => s.at < first && s.maybe + s.no > 0), startPlaces = real.filter(f => f.part && at(f.part) < first && r.parts.some(p => p.id === f.part)), minutes = Math.round(first / 60);
  if (early.length || startPlaces.length) add({ id: 'start', name: 'Make the start stronger', about: minutes > 1 ? `The first ${minutes} minutes` : 'The first minute', text: ask(`Make the start stronger: ${minutes > 1 ? `the first ${minutes} minutes` : 'the first minute'}. There people decide if they stay.`, startPlaces, [],
    `${startPlaces.length ? '\n' : ''}${early.map(s => `- After "${name(s.part)}" only ${s.yes} of ${s.yes + s.maybe + s.no} test viewers surely wanted to go on.`).join('\n')}${early.length ? '\n' : ''}- Say early what can be lost. Cut everything that nobody needs yet, and bring something new more often: a question, a surprise or a turn.`) });
  const unclear = real.filter(f => f.group === 'clear'); if (unclear.length) add({ id: 'clear', name: 'Make it easier to understand', about: `${places(unclear.length)} that ${unclear.length === 1 ? 'is' : 'are'} not clear`, text: ask('Make the story easier to understand and to believe. One short line or one picture is mostly enough.', unclear) });
  const boring = every.filter(f => BORING.includes(kindOf(f))); if (boring.length > 1) add({ id: 'short', name: 'Make it shorter', about: `${places(boring.length)} where it gets boring`, text: ask('Make it shorter where it gets boring. Cut first. Do not explain more.', boring) });
  return out.slice(0, 4);
}
