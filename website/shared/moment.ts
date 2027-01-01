// The same moment in two versions of a film. The page needs it to jump, without any file of the engine.
export interface Shots { shots: { id: string; start: number; dur: number }[]; seconds: number }
/** The same moment in another version: the same shot, as far in. When the shot is not there, the nearest one before it. */
export function sameMoment(a: Shots, b: Shots, t: number): number {
  const i = a.shots.findLastIndex(s => t >= s.start - 0.001), end = (x: number) => Math.max(0, Math.min(b.seconds - 0.05, x)); if (i < 0) return 0;
  for (let k = i; k >= 0; k--) { const s = b.shots.find(x => x.id === a.shots[k].id); if (s) return end(k === i ? s.start + Math.min(t - a.shots[k].start, Math.max(0, s.dur - 0.05)) : s.start); } return end((t / Math.max(0.1, a.seconds)) * b.seconds);
}
