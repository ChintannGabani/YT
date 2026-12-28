// The helpers of the story engine: four fresh viewers, the story breaker, "is it new?", the old version against the new one, and the test of the Shorts.
import { StudioError, log } from '../util.ts';
import { askOnce, few, talk } from './ask.ts';
import { parseScript, pieces, storySettings, type Card, type Piece, type Titles } from './format.ts';

const HINDI = 'Write every text in short, simple Hindi (Devanagari), as you would say it to a friend. Never more than 20 words in one field.', ONLY = 'Answer only with JSON. No other word before or after it.';
const isText = (x: unknown): x is string => typeof x === 'string', needs = (j: object, texts: string[]) => { for (const k of texts) if (!isText((j as Record<string, unknown>)[k])) return `"${k}" must be a text`; return null; };

// ------------------------------------------------------------------ four fresh viewers
export const VIEWERS = [
  { id: 'mother', name: 'Mother, listens while cooking', eyes: false, is: 'You are Sunita, 46, from Kanpur. You cook dinner and only LISTEN to your phone. You love family serials. You care for people, not for tricks. If too many names come, you lose the thread. When it is boring, your hand is wet but you still ask your son to change the video.' },
  { id: 'student', name: 'Student, scrolls fast', eyes: true, is: 'You are Aman, 19, a student from Pune. You watch on your phone in bed. Other videos are one swipe away, and you swipe very quickly. You hate long introductions and things that are said two times.' },
  { id: 'detective', name: 'Detective fan, guesses early', eyes: true, is: 'You are Farah, 31, from Hyderabad. You have seen every mystery film and love to guess the answer before the others. You look for clues in every line. You are angry when the answer was hidden from you, and bored when it was too easy.' },
  { id: 'doubter', name: 'Doubter, believes nothing', eyes: true, is: 'You are Ramesh, 52, a shop owner from Indore. You believe nothing easily. All the time you ask: "Why did they not simply call by phone?" You notice when something is not possible or when people act without a reason.' },
] as const;
export interface Look { at: number; to: number; parts: string[]; answer: boolean; stay: 'yes' | 'maybe' | 'no'; want: string; suspect: string; sure: number; feel: string; surprise: string; unclear: string; dull: string }
export interface Ending { happy: 'yes' | 'partly' | 'no'; told: string; fair: 'yes' | 'no'; missed: string; share: 'yes' | 'no'; best: string; worst: string }
export interface Viewer { id: string; name: string; looks: Look[]; end: Ending; guess: string; right: boolean; understood: boolean }
export interface ViewersCheck { time: string; mark: string; viewers: Viewer[] }
const LOOK = '{"stay":"yes|maybe|no","want":"what you want to know now, or empty","suspect":"what or whom you believe now, in a few words","sure":0-100,"feel":"what you feel, one or two words, or empty","surprise":"what surprised you in this piece, or empty","unclear":"copy the line whose words confused you, or empty. A secret that is still open is not unclear: it belongs in want","dull":"copy the line where you got bored, or empty"}';
const goodLook = (j: Look) => (!['yes', 'maybe', 'no'].includes(j.stay) ? '"stay" must be yes, maybe or no' : needs(j, ['want', 'suspect', 'feel', 'surprise', 'unclear', 'dull']) ?? (typeof j.sure !== 'number' ? '"sure" must be a number' : null));
const goodEnd = (j: Ending) => (!['yes', 'partly', 'no'].includes(j.happy) ? '"happy" must be yes, partly or no' : !['yes', 'no'].includes(j.fair) ? '"fair" must be yes or no' : !['yes', 'no'].includes(j.share) ? '"share" must be yes or no' : needs(j, ['told', 'missed', 'best', 'worst']));

/** Four new Claudes who never saw this story get it piece by piece. They cannot look ahead, because the next piece is sent only after their answer. */
export async function askViewers(raw: string, title: string, card: Card | null, said: (text: string) => void = () => {}): Promise<Viewer[]> {
  const s = storySettings(), list = pieces(raw, parseScript(raw)); if (!list.length) throw new StudioError('The script is empty.'); let done = 0; const steps = list.length * VIEWERS.length;
  const all = await few([...VIEWERS], 2, async v => {
    const t = talk(`Viewer "${v.name}"`, `${v.is}\n\nYou see a YouTube video in Hindi for the first time. You get it piece by piece${v.eyes ? '' : ', only the spoken words, because you are not looking at the screen'}. After every piece say honestly what happens in your head. You owe nobody anything: normal people leave most videos early. "stay" = "yes" only if you truly want the next piece now, "maybe" if your thumb already moves, "no" if you would leave here. Do not be nice, do not judge the craft, do not guess what the makers want to hear. ${HINDI}`, s.viewers);
    try {
      const looks: Look[] = []; for (const [i, p] of list.entries()) { const j = await t.say<Look>(`${i ? '' : `The title you clicked: ${title}\n\n`}Piece ${i + 1}:\n\n${(v.eyes ? p.seen : p.heard) || '(music)'}\n\n${ONLY} ${LOOK}`, goodLook); looks.push({ ...j, sure: Math.max(0, Math.min(100, Math.round(j.sure))), at: Math.round(p.at), to: Math.round(p.to), parts: p.parts, answer: p.answer }); said(`${++done} of ${steps} looks`); }
      const end = await t.say<Ending>(`The video is over. ${ONLY} {"happy":"yes|partly|no (did the end feel worth the time?)","told":"tell the answer of the story in one sentence","fair":"yes|no (could you have found it out from what you saw or heard before?)","missed":"which clue you did not notice, or which one was missing, or empty","share":"yes|no (would you send it to somebody?)","best":"the best moment","worst":"the weakest moment"}`, goodEnd);
      const before = looks.filter(l => !l.answer), at = before.at(-1) ?? looks.at(-1)!; return { id: v.id, name: v.name, looks, end, guess: at.suspect, right: false, understood: true };
    } finally { t.end(); }
  });
  if (card?.truth) { const r = await askOnce<{ guessed: boolean[]; understood: boolean[] }>('Compare the guesses', 'You compare short texts. You are strict and exact.', `The true answer of a story: ${card.truth}\n\nBefore the answer came, four people believed:\n${all.map((v, i) => `${i + 1}. ${v.guess || '(nothing)'}`).join('\n')}\n\nAfter the end they told the answer like this:\n${all.map((v, i) => `${i + 1}. ${v.end.told}`).join('\n')}\n\n"guessed": true only if the belief already names the heart of the true answer (who AND how or why), not only a small part. "understood": true if the told answer is right in the main point. ${ONLY} {"guessed":[true or false, 4 times],"understood":[true or false, 4 times]}`, s.judges, j => (Array.isArray(j.guessed) && j.guessed.length === all.length && Array.isArray(j.understood) && j.understood.length === all.length ? null : 'both lists need 4 values')); all.forEach((v, i) => { v.right = r.guessed[i] === true; v.understood = r.understood[i] !== false; }); }
  return all;
}

// ------------------------------------------------------------------ the story breaker
export interface Hole { part: string; level: 'hard' | 'soft'; text: string; repair: string }
export interface BreakerCheck { time: string; mark: string; holes: Hole[]; simpler: { answer: string; closed: string }[]; real: string; ads: string; respect: string }
export async function askBreaker(raw: string, card: Card): Promise<Omit<BreakerCheck, 'time' | 'mark'>> {
  const ids = parseScript(raw).parts.map(p => p.id), t = (j: object) => needs(j, ['part', 'text', 'repair']);
  return askOnce('Story breaker', `You have one job: break this story. You are a judge who has read a thousand mysteries. Look for: a time that does not fit, a person who could not know or do that, a simpler answer that nobody closes, a clue that comes too late or is unfair, a person who acts without a reason, two lines that say the opposite, something that is not possible in an Indian town, wrong Hindi or a word that a computer voice says wrong. Only real holes that a viewer would write in the comments. "hard" = the story falls. "soft" = it can stay, but better not. If something is fine, do not invent a problem: an empty list is a good answer. At most 8 holes, the worst first. Write short and in very simple English.`,
    `The truth (the viewer does not know it before the answer):\n${JSON.stringify({ question: card.question, truth: card.truth, why: card.why, people: card.people, simpler: card.simpler })}\n\nThe script. "## id · Name" starts a part, "> " is what we see, <!-- --> are notes that nobody sees:\n\n${raw}\n\n${ONLY} {"holes":[{"part":"id of the part","level":"hard|soft","text":"what is wrong","repair":"the smallest change that closes it"}],"simpler":[{"answer":"a simpler answer a viewer will think of","closed":"the line that closes it, or empty if nothing closes it"}],"real":"a real person, brand, film or crime case that this could be mistaken for, or empty","ads":"what advertisers would not like, or empty","respect":"which group could feel insulted and why, or empty"}`,
    storySettings().breaker, j => (!Array.isArray(j.holes) || !Array.isArray(j.simpler) ? '"holes" and "simpler" must be lists' : j.holes.map(h => t(h) ?? (['hard', 'soft'].includes(h.level) ? null : '"level" must be hard or soft') ?? (ids.includes(h.part) || !h.part ? null : `the part "${h.part}" does not exist, parts are ${ids.join(', ')}`)).find(Boolean) ?? j.simpler.map(x => needs(x, ['answer', 'closed'])).find(Boolean) ?? needs(j, ['real', 'ads', 'respect'])));
}

// ------------------------------------------------------------------ is it new?
export interface NewCheck { time: string; mark: string; known: { work: string; same: string; risk: 'low' | 'middle' | 'high' }[]; own: { name: string; same: string; risk: 'low' | 'middle' | 'high' }[]; note: string }
export async function askNew(card: Card, own: { name: string; card: Card }[], web: { work: string; same: string; different: string }[]): Promise<Omit<NewCheck, 'time' | 'mark'>> {
  const risk = (x: { risk: string }) => (['low', 'middle', 'high'].includes(x.risk) ? null : '"risk" must be low, middle or high');
  return askOnce('Is it new?', 'You know stories, films, series, books, comics, podcasts and YouTube channels from India and the whole world. You say honestly if a new story is too close to one that exists. A common trick (somebody hides, a wrong suspect, a power cut) is no copy: "high" only if the same main idea AND the same surprise AND the same kind of people come together. Name only works that you really know. Never invent a title. Write in very simple English, short.',
    `The new story:\n${JSON.stringify(card)}\n\nFound on the web by the writer:\n${JSON.stringify(web)}\n\nOther stories of the same channel:\n${JSON.stringify(own.map(o => ({ name: o.name, question: o.card.question, truth: o.card.truth, why: o.card.why })))}\n\n${ONLY} {"known":[{"work":"name of the film, book, series or story","same":"what is the same","risk":"low|middle|high"}],"own":[{"name":"name of our story","same":"what is the same","risk":"low|middle|high"}],"note":"one sentence: what is new here"}`,
    storySettings().judges, j => (!Array.isArray(j.known) || !Array.isArray(j.own) ? '"known" and "own" must be lists' : [...j.known, ...j.own].map(risk).find(Boolean) ?? needs(j, ['note'])));
}

// ------------------------------------------------------------------ the old version against the new one
export interface CompareCheck { time: string; mark: string; against: string; votes: { pick: 'new' | 'old'; why: string }[]; better: 'new' | 'old' }
/** Three new readers get both versions without names, every time in another order. */
export async function askWhichIsBetter(now: string, old: string, title: string): Promise<CompareCheck['votes']> {
  const text = (raw: string) => pieces(raw, parseScript(raw)).map(p => p.seen).join('\n\n');
  return few([0, 1, 2], 2, async i => { const newFirst = i % 2 === 0, [a, b] = newFirst ? [now, old] : [old, now], j = await askOnce<{ pick: string; why: string }>(`Old against new ${i + 1}`, `${VIEWERS[i + 1].is}\n\nTwo versions of the same YouTube video. Which one would you watch to the end? Only this counts. ${HINDI}`, `Title: ${title}\n\n===== VERSION A =====\n${text(a)}\n\n===== VERSION B =====\n${text(b)}\n\n${ONLY} {"pick":"A|B","why":"the place that decided it"}`, storySettings().judges, x => (['A', 'B'].includes(x.pick) ? needs(x, ['why']) : '"pick" must be A or B')); return { pick: (j.pick === 'A') === newFirst ? 'new' : 'old', why: j.why }; });
}

// ------------------------------------------------------------------ the title race and the Shorts
export interface TitleVote { best: number[]; why: string }
/** Three people see only the titles, as on the first page of YouTube, and say which ones they would click. */
export async function askTitles(t: Titles): Promise<TitleVote[]> {
  return few([VIEWERS[0], VIEWERS[1], VIEWERS[3]], 2, async (v, i) => { const order = t.titles.map((_, k) => (k * 3 + i * 2) % t.titles.length).filter((k, n, l) => l.indexOf(k) === n), full = [...order, ...t.titles.map((_, k) => k).filter(k => !order.includes(k))], j = await askOnce<{ best: number[]; why: string }>(`Titles, ${v.name}`, `${v.is}\n\nYou open YouTube and see these titles between many others. ${HINDI}`, `${full.map((k, n) => `${n + 1}. ${t.titles[k].text}`).join('\n')}\n\nWhich ones would you really click? At most three, the best first. None is also an honest answer. ${ONLY} {"best":[numbers],"why":"why the first one"}`, storySettings().viewers, x => (Array.isArray(x.best) && x.best.every(n => Number.isInteger(n) && n >= 1 && n <= full.length) ? needs(x, ['why']) : `"best" must be numbers from 1 to ${full.length}`)); return { best: j.best.slice(0, 3).map(n => full[n - 1]), why: j.why }; });
}
export interface ShortLook { id: string; stay: 'yes' | 'maybe' | 'no'; wantLong: 'yes' | 'no'; tells: 'yes' | 'no'; why: string }
export async function askShorts(raw: string, card: Card): Promise<ShortLook[]> {
  const list = parseScript(raw).parts, text = (p: { pictures: string[]; lines: { who: string; text: string }[] }) => [...p.pictures.map(x => `(हम देखते हैं: ${x})`), ...p.lines.map(l => `${l.who}: ${l.text}`)].join('\n');
  const a = await few(list, 2, p => askOnce<{ stay: 'yes' | 'maybe' | 'no'; wantLong: 'yes' | 'no'; think: string; why: string }>(`Short "${p.name}"`, `${VIEWERS[1].is}\n\nYou scroll through Shorts and know nothing about this channel. ${HINDI}`, `${text(p)}\n\n${ONLY} {"stay":"yes|maybe|no (did you watch it to the end?)","wantLong":"yes|no (do you want to open the long video now?)","think":"what you now believe is the answer of the story","why":"why, in one sentence"}`, storySettings().viewers, j => (!['yes', 'maybe', 'no'].includes(j.stay) ? '"stay" must be yes, maybe or no' : !['yes', 'no'].includes(j.wantLong) ? '"wantLong" must be yes or no' : needs(j, ['think', 'why']))));
  const t = await askOnce<{ tells: boolean[] }>('Do the Shorts tell the answer?', 'You compare short texts. You are strict and exact.', `The secret answer of a long video: ${card.truth}\n\nPeople saw only one Short each and now believe:\n${a.map((x, i) => `${i + 1}. ${x.think}`).join('\n')}\n\nThe Shorts themselves:\n${list.map((p, i) => `${i + 1}. ${text(p)}`).join('\n\n')}\n\nFor every Short: true if the Short itself gives away the secret answer. A lucky guess is not enough. ${ONLY} {"tells":[true or false, ${list.length} times]}`, storySettings().judges, j => (Array.isArray(j.tells) && j.tells.length === list.length ? null : `"tells" needs ${list.length} values`));
  return list.map((p, i) => ({ id: p.id, stay: a[i].stay, wantLong: a[i].wantLong, tells: t.tells[i] ? 'yes' : 'no', why: a[i].why }));
}
export const say = (text: string) => log.step(text);
export type { Piece };
