// Looks at the shape of a story: does it grab, does it keep moving, does it pay off?
// It measures timing and structure only. It cannot know if a story is good or if people will watch it.
import type { Film } from './film.ts';
import type { ShotSpec, Timeline } from './types.ts';

export const BEATS = ['hook', 'question', 'title', 'setup', 'rehook', 'twist', 'payoff', 'moral'];
/** Beats that wake the viewer up again. */
const PULL = ['hook', 'question', 'rehook', 'twist', 'payoff'];
export interface StoryPoint { ok: boolean; got: number; of: number; name: string; tip: string }
export interface StoryReport { score: number; points: StoryPoint[]; map: { at: number; beat: string; shot: string; dur: number; words: string }[]; pace: { mean: number; longest: number; close: number; moving: number; people: number } }

export function storyReport(film: Film, tl: Timeline): StoryReport {
  const { shots, lines } = tl, short = tl.format === 'short', points: StoryPoint[] = [], n = shots.length, beat = (s: ShotSpec) => s.beat ?? '', find = (b: string) => shots.filter(s => beat(s.spec) === b), end = tl.duration - (shots[n - 1]?.endCard ?? 0);
  const add = (of: number, k: number | boolean, name: string, tip: string) => { const v = typeof k === 'number' ? Math.max(0, Math.min(1, k)) : k ? 1 : 0; points.push({ ok: Math.round(of * v) >= of, got: Math.round(of * v), of, name, tip }); };
  const first = shots[0], l0 = lines[0], question = lines.find(l => l.text.includes('?')) ?? null, qAt = Math.min(question?.start ?? Infinity, find('question')[0]?.start ?? Infinity), titled = shots.find(s => s.title), lens = shots.map(s => s.dur - (s.title?.seconds ?? 0) * 0 - (s.endCard ?? 0)), mean = lens.reduce((a, b) => a + b, 0) / Math.max(1, n), longest = Math.max(...lens);
  // ---- the first ten seconds
  add(8, !!l0 && l0.start <= 0.8, 'Words start at once', l0 ? `The first word comes at ${l0.start.toFixed(1)} s. Start inside the first second: move the title later with "titleCard": { "shot": "..." }.` : 'Nobody speaks. The first words must come inside the first second.');
  add(6, !!first && !!(first.spec.actors?.length || film.spec.scenes[first.scene].actors?.length), 'A person is in the first picture', 'Show the main person in the very first picture.');
  add(12, !!find('hook').length && !!l0 && l0.end <= 5 && l0.text.split(/\s+/).length <= 13, 'Short, strong hook', !find('hook').length ? 'Mark the first shot with "beat": "hook" and open with one strange, true fact of this story.' : `The first line takes ${l0 ? l0.end.toFixed(1) : '?'} s and has ${l0?.text.split(/\s+/).length ?? 0} words. Keep it under 5 s and 13 words.`);
  add(8, qAt <= 10 ? 1 : qAt <= 16 ? 0.5 : 0, 'A question in the first 10 s', 'After the hook ask one short question in the viewer\'s mind ("किसके लिए?"). The ending must answer it.');
  add(6, film.spec.titleCard === false || (!!titled && titled.start > 1.5 && titled.start < 18), 'Title comes after the hook', 'Put the title after the hook and the question, before 18 s: "titleCard": { "shot": "<shot id>" }.');
  add(6, (shots[1]?.start ?? 99) <= 4.2 ? 1 : (shots[1]?.start ?? 99) <= 6 ? 0.5 : 0, 'First cut comes early', `The first picture stays ${(shots[1]?.start ?? tl.duration).toFixed(1)} s. Cut before 4 s.`);
  // ---- keeping people
  const wantMean = short ? 4.2 : 5.5, wantMax = short ? 8 : 11; add(10, 1 - (mean - wantMean) / wantMean, 'Pictures change often', `One picture stays ${mean.toFixed(1)} s on average. Aim for ${wantMean} s or less: split long lines over two shots.`); add(6, longest <= wantMax ? 1 : longest <= wantMax * 1.4 ? 0.5 : 0, 'No picture stays too long', `Shot "${shots[lens.indexOf(longest)]?.id}" stays ${longest.toFixed(1)} s. Keep every shot under ${wantMax} s.`);
  const pulls = [0, ...shots.filter(s => PULL.includes(beat(s.spec))).map(s => s.start), end], gaps = pulls.slice(1).map((p, i) => p - pulls[i]), gap = Math.max(...gaps), maxGap = tl.duration > 240 ? 45 : tl.duration > 100 ? 32 : 20; add(8, shots.some(s => beat(s.spec) === 'rehook' || beat(s.spec) === 'twist') || tl.duration < 25 ? (gap <= maxGap ? 1 : 0.5) : 0, 'Something new keeps happening', `${gap.toFixed(0)} s pass without a new question or turn. Mark a surprise with "beat": "rehook" or "twist" at least every ${maxGap} s.`);
  const own = lines.filter(l => l.who !== 'narrator').reduce((s, l) => s + l.end - l.start, 0), all = lines.reduce((s, l) => s + l.end - l.start, 0), people = all ? own / all : 0; add(6, people / 0.25, 'People speak themselves', `Characters speak only ${Math.round(people * 100)}% of the words. Give them at least 25%: it feels alive.`);
  const close = shots.filter(s => ['close', 'extreme', 'face', 'eyes', 'half'].includes(s.spec.camera?.framing ?? String((s.spec.camera as { size?: unknown } | undefined)?.size ?? ''))).length / Math.max(1, n), moving = shots.filter(s => s.spec.camera?.move !== 'static').length / Math.max(1, n); add(6, close / 0.25, 'Enough close faces', `Only ${Math.round(close * 100)}% of the shots are close. Feelings are seen in faces: use about one in four.`); add(4, moving / 0.7, 'The camera moves', 'Most shots stand still. Use push-in, drift or a pan.');
  // ---- the end
  const pay = find('payoff')[0]; add(8, pay ? (pay.start / end >= 0.55 && pay.start / end <= 0.97 ? 1 : 0.5) : 0, 'The end answers the question', pay ? 'The answer comes too early or too late. Best is in the last third.' : 'Mark the answer with "beat": "payoff". It must answer the question from the start.');
  add(6, film.spec.endCard ? 1 : find('moral').length ? 0.5 : 0, 'The viewer has something to answer', 'Add "endCard": { "text": "आप होते तो क्या करते?", "sub": "कमेंट में लिखिए" }.');
  return { score: Math.round(points.reduce((s, p) => s + p.got, 0) / points.reduce((s, p) => s + p.of, 0) * 100), points, pace: { mean, longest, close, moving, people }, map: shots.map(s => ({ at: s.start, beat: beat(s.spec), shot: s.id, dur: s.dur, words: s.lines.map(l => l.text).join(' / ') })) };
}
