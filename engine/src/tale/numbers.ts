// After the upload: the YouTube curve next to the script. At which line did people leave? And which title won?
import fs from 'node:fs';
import path from 'node:path';
import { StudioError, readJson, writeJson } from '../util.ts';
import { cleanText, has, maybe, parseScript, readScript, type Tale } from './format.ts';

export interface Point { at: number; kept: number }
export interface Drop { at: number; to: number; lost: number; line: string; who: string; part: string }
export interface Retention { time: string; seconds: number; points: Point[]; drops: Drop[]; rises: Drop[]; half: number | null; start30: number | null; real: boolean }
/** Reads what you copy from YouTube Studio: one row for every point, "0:30 72", "1:05,64%" or "12% 65%". */
export function readPoints(text: string, seconds: number): Point[] {
  const out: Point[] = []; for (const row of text.replace(/\r/g, '').split('\n')) { const s = row.trim(); if (!s) continue; const m = /^(?:(\d+):(\d{2})(?::(\d{2}))?|(\d+(?:[.,]\d+)?)\s*(%|s)?)[\s,;|]+(\d+(?:[.,]\d+)?)\s*%?$/.exec(s); if (!m) continue; const num = (x: string) => parseFloat(x.replace(',', '.')), at = m[1] !== undefined ? (m[3] !== undefined ? +m[1] * 3600 + +m[2] * 60 + +m[3] : +m[1] * 60 + +m[2]) : m[5] === '%' ? (num(m[4]) / 100) * seconds : num(m[4]), kept = num(m[6]); if (at >= 0 && at <= seconds + 5 && kept >= 0 && kept <= 400) out.push({ at: Math.round(at * 10) / 10, kept }); }
  return out.sort((a, b) => a.at - b.at).filter((p, i, l) => !i || p.at > l[i - 1].at);
}
interface Said { at: number; to: number; who: string; text: string; part: string }
/** The spoken lines with their time: the real time of the finished film, or the guess from the script. */
export function saidLines(t: Tale): { lines: Said[]; seconds: number; real: boolean } {
  const tl = path.join(t.dir, 'build', 'timeline-wide.json'); if (has(tl)) { const j = readJson<{ duration: number; shots: { id: string; lines?: { who: string; text: string; start: number; end: number }[] }[] }>(tl); return { real: true, seconds: j.duration, lines: j.shots.flatMap(s => (s.lines ?? []).map(l => ({ at: l.start, to: l.end, who: l.who, text: cleanText(l.text), part: s.id }))) }; }
  const s = parseScript(readScript(t)); return { real: false, seconds: s.seconds, lines: s.parts.flatMap(p => p.lines.map(l => ({ at: l.at, to: l.at + l.dur, who: l.who, text: l.text, part: p.id }))) };
}
export function saveRetention(t: Tale, text: string): Retention {
  const { lines, seconds, real } = saidLines(t), points = readPoints(text, seconds); if (points.length < 4) throw new StudioError('Write at least 4 rows: time and percent, for example "0:30 72".'); const line = (at: number) => [...lines].reverse().find(l => l.at <= at + 0.5) ?? lines[0], steps: Drop[] = [];
  for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], l = line(a.at); steps.push({ at: a.at, to: b.at, lost: Math.round((a.kept - b.kept) * 10) / 10, line: l?.text ?? '', who: l?.who ?? '', part: l?.part ?? '' }); }
  const after = steps.filter(d => d.at >= 15), speed = (d: Drop) => d.lost / Math.max(1, d.to - d.at), at = (x: number) => { const i = points.findIndex(p => p.at >= x); if (i < 0) return null; const b = points[i], a = points[i - 1]; return Math.round(a ? a.kept + ((b.kept - a.kept) * (x - a.at)) / (b.at - a.at) : b.kept); };
  const r: Retention = { time: new Date().toISOString(), seconds: Math.round(seconds), points, drops: after.filter(d => d.lost > 0).sort((a, b) => speed(b) - speed(a)).slice(0, 5), rises: after.filter(d => d.lost < 0).sort((a, b) => a.lost - b.lost).slice(0, 3), half: points.find(p => p.kept <= 50)?.at ?? null, start30: at(30), real };
  fs.mkdirSync(path.join(t.dir, 'numbers'), { recursive: true }); writeJson(path.join(t.dir, 'numbers', 'retention.json'), r); return r;
}
export interface TitleTest { time: string; kind: 'title' | 'thumbnail'; tried: { text: string; share: number }[]; won: number; note: string }
export function saveTitleTest(t: Tale, test: { kind: 'title' | 'thumbnail'; tried: { text: string; share: number }[]; note?: string }): TitleTest[] {
  if (test.tried.length < 2 || test.tried.length > 3) throw new StudioError('YouTube tests 2 or 3 at the same time.'); const f = path.join(t.dir, 'numbers', 'title-tests.json'), all = maybe<TitleTest[]>(f) ?? []; all.push({ time: new Date().toISOString(), kind: test.kind, tried: test.tried, won: test.tried.reduce((b, x, i, l) => (x.share > l[b].share ? i : b), 0), note: test.note ?? '' }); fs.mkdirSync(path.dirname(f), { recursive: true }); writeJson(f, all); return all;
}
