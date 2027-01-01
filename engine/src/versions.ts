// The versions of a film. Every full preview and every final stays as version 1, 2, 3 in videos/<channel>/<film>/versions/v<n>/, with the film.json and the script it was made from.
// So an older video can be watched at the same second, we see what changed in between, and the film can go back. Only on this computer: Git ignores the folder.
import fs from 'node:fs';
import path from 'node:path';
import type { Film } from './film.ts';
import type { Quality, Timeline } from './types.ts';
import { filmKeys, readChosen } from './takes.ts';
import { StudioError, ensureDir, sha } from './util.ts';
import { filmText, scriptText, textMark, versionDir, versionNumbers, versionVideo, versionsDir } from './version-marks.ts';

/** So many previews stay. A final video always stays. */
export const KEEP = 5;
/** Below this many free bytes only the two newest previews stay. */
const LITTLE = 4e9;

export interface VersionLine { id: string; who: string; text: string; start: number; end: number; shot: string }
/** "picture" has everything that one sees, "spec" only what the script of the film says, "sound" which voice speaks. */
export interface VersionShot { id: string; start: number; dur: number; picture: string; spec: string; sound: string }
export interface Version {
  n: number; at: string; what: Quality; tag: string; silent: boolean; seconds: number; size: number; passed: boolean;
  /** One sentence of the maker: what is new. Empty: only the counted changes tell it. */ why: string;
  /** Previews of one work of Claude are one version: only the last one counts. */ work: string;
  /** This version is the same video as an older one, because the user went back to it. */ like?: number;
  film: string; script: string; voices: string; air: string;
  shots: VersionShot[]; lines: VersionLine[];
}
/** What is different from one version to the next. Every shot stands only in one list. */
export interface Changes { added: string[]; gone: string[]; words: string[]; voice: string[]; script: string[]; drawing: string[]; air: boolean }

const text = (f: string) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
/** All versions that still have their video, the oldest first. */
export function readVersions(dir: string): Version[] {
  return versionNumbers(dir).flatMap(n => { try { const v = JSON.parse(text(path.join(versionDir(dir, n), 'version.json'))) as Version; return Array.isArray(v.shots) && Array.isArray(v.lines) ? [{ ...v, n }] : []; } catch { return []; } });
}
/** Which sound every line of the film has. Another voice changes this mark. */
export function voicesMark(dir: string, skills: string): string {
  const kept = readChosen(dir), rec = path.join(dir, 'voice', 'recorded'), own = new Map<string, string>(); try { for (const f of fs.readdirSync(rec)) own.set(path.parse(f).name, `${f} ${fs.statSync(path.join(rec, f)).size}`); } catch { /* no voices yet */ }
  const rows = [...filmKeys(dir, skills)].map(([id, key]) => [id, own.get(id) ?? kept[key]?.take ?? '']); return rows.some(r => r[1]) ? sha(JSON.stringify(rows)) : '';
}

export function changesOf(a: Version | null, b: Version): Changes {
  const c: Changes = { added: [], gone: [], words: [], voice: [], script: [], drawing: [], air: false }; if (!a) return c;
  const old = new Map(a.shots.map(s => [s.id, s])), now = new Set(b.shots.map(s => s.id)), say = (v: Version, id: string) => v.lines.filter(l => l.shot === id).map(l => `${l.who}:${l.text}`).join('\n'); c.gone = a.shots.filter(s => !now.has(s.id)).map(s => s.id); c.air = a.air !== b.air;
  for (const s of b.shots) { const o = old.get(s.id); if (!o) c.added.push(s.id); else if (say(a, s.id) !== say(b, s.id)) c.words.push(s.id); else if (o.sound !== s.sound) c.voice.push(s.id); else if (o.spec !== s.spec) c.script.push(s.id); else if (o.picture !== s.picture) c.drawing.push(s.id); }
  return c;
}
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
/** The same in simple words. */
export function changesInWords(a: Version | null, b: Version): string {
  if (!a) return 'The first version'; if (b.like) return `The same video as version ${b.like}`; const c = changesOf(a, b), n = b.shots.length, out: string[] = [], all = (x: string[]) => n > 3 && x.length > n * 0.8;
  if (all(c.added)) return 'A new film: all scenes are new';
  if (c.added.length) out.push(many(c.added.length, 'new shot')); if (c.gone.length) out.push(`${many(c.gone.length, 'shot')} taken out`); if (c.words.length) out.push(`new words in ${many(c.words.length, 'shot')}`); if (c.voice.length) out.push(`another voice in ${many(c.voice.length, 'shot')}`);
  if (c.script.length) out.push(`other pictures in ${many(c.script.length, 'shot')}`); if (c.drawing.length) out.push(all(c.drawing) ? 'all pictures are drawn in a better way' : `${many(c.drawing.length, 'shot')} drawn in a better way`); if (c.air) out.push('other music'); if (a.silent && !b.silent) out.push('now with voices'); if (a.what !== b.what && b.what === 'final') out.push('full quality');
  const s = out.join(', '); return s ? s[0].toUpperCase() + s.slice(1) : 'No visible change';
}
const sameVideo = (a: Version, b: Version) => { const c = changesOf(a, b); return a.tag === b.tag && a.what === b.what && a.silent === b.silent && a.shots.length === b.shots.length && !c.air && ![c.added, c.gone, c.words, c.voice, c.script, c.drawing].some(x => x.length) && Math.abs(a.seconds - b.seconds) < 0.01; };

/** A second name for the same file costs no space. The engine never writes into a finished video, it puts a new one in its place. */
function link(from: string, to: string) { fs.rmSync(to, { force: true }); try { fs.linkSync(from, to); } catch { fs.copyFileSync(from, to); } }
function describe(film: Film, tl: Timeline, skills: string, more: Pick<Version, 'what' | 'size' | 'passed' | 'why' | 'work'>): Version {
  return { n: 0, at: new Date().toISOString(), tag: film.tag, silent: tl.draft, seconds: tl.duration, ...more, film: textMark(filmText(film.dir)), script: textMark(scriptText(film.dir)), voices: voicesMark(film.dir, skills), air: sha(JSON.stringify([film.spec.music ?? null, film.settings.musicVolume])),
    shots: tl.shots.map(s => ({ id: s.id, start: s.start, dur: s.dur, picture: s.hash, spec: sha(JSON.stringify([{ ...s.spec, lines: s.spec.lines?.map(l => ({ ...l, text: '' })) }, { ...film.spec.scenes[s.scene], shots: undefined }])), sound: sha(JSON.stringify(s.lines.map(l => [l.id, l.wav ? path.basename(l.wav) : '']))) })),
    lines: tl.shots.flatMap(s => s.lines.map(l => ({ id: l.id, who: l.who, text: l.text, start: l.start, end: l.end, shot: s.id }))) };
}
/** Keeps a finished video as the next version. The same video again is no new version, and several previews of one work of Claude are one. */
export function keepVersion(film: Film, tl: Timeline, file: string, skills: string, more: { what: Quality; passed: boolean; why?: string; work?: string }): { n: number; state: 'new' | 'same' | 'again'; words: string } {
  const all = readVersions(film.dir), last = all.at(-1), v = describe(film, tl, skills, { what: more.what, size: fs.statSync(file).size, passed: more.passed, why: (more.why ?? '').replace(/\s+/g, ' ').trim().slice(0, 300), work: more.work ?? '' });
  const again = !!last && !last.like && !!v.work && last.work === v.work && last.what === v.what && last.tag === v.tag, before = again ? all.at(-2) ?? null : last ?? null; if (again && !v.why) v.why = last.why;
  if (last && !again && sameVideo(last, v)) { write(film.dir, { ...last, film: v.film, script: v.script, voices: v.voices, passed: v.passed }, file); return { n: last.n, state: 'same', words: '' }; }
  v.n = again ? last.n : (last?.n ?? 0) + 1; write(film.dir, v, file); tidy(film.dir); return { n: v.n, state: again ? 'again' : 'new', words: changesInWords(before, v) };
}
function write(dir: string, v: Version, video: string) {
  const to = versionDir(dir, v.n), tmp = path.join(versionsDir(dir), `.new-${process.pid}`); fs.rmSync(tmp, { recursive: true, force: true }); ensureDir(tmp);
  link(video, path.join(tmp, 'video.mp4')); fs.writeFileSync(path.join(tmp, 'film.json'), filmText(dir)); const s = scriptText(dir); if (s) fs.writeFileSync(path.join(tmp, 'script.md'), s); fs.writeFileSync(path.join(tmp, 'version.json'), JSON.stringify(v, null, 1) + '\n'); fs.rmSync(to, { recursive: true, force: true }); fs.renameSync(tmp, to);
}
/** Old previews go: five stay, and only two when the disk is nearly full. A video that came back counts once. Finals stay. */
export function tidy(dir: string, free = freeSpace(dir)): number[] {
  const all = readVersions(dir), keep = free < LITTLE ? 2 : KEEP, stay = new Set<number>(), old: number[] = [];
  for (const v of [...all].reverse()) { if (v.what === 'final') continue; const first = v.like ?? v.n; if (stay.has(first) || stay.size < keep) stay.add(first); else old.push(v.n); }
  for (const n of old) fs.rmSync(versionDir(dir, n), { recursive: true, force: true }); return old;
}
function freeSpace(dir: string) { try { const s = fs.statfsSync(dir); return s.bavail * s.bsize; } catch { return Infinity; } }

/** What is newer than the newest version: the script, the film.json, the voices. Null: there is no version yet. */
export function versionNow(dir: string, skills: string): { n: number; script: boolean; film: boolean; voices: boolean } | null {
  const v = readVersions(dir).at(-1); if (!v) return null; return { n: v.n, script: !!v.script && textMark(scriptText(dir)) !== v.script, film: textMark(filmText(dir)) !== v.film, voices: voicesMark(dir, skills) !== v.voices };
}
/** The film, its script and its video become those of an older version. This is a new version with the next number, so nothing is lost and you can go forward again. Texts that no version has yet are put aside. */
export function goBack(dir: string, n: number): { version: Version; aside: string } {
  const all = readVersions(dir), v = all.find(x => x.n === n), last = all.at(-1); if (!v || !last) throw new StudioError(`There is no version ${n}. Versions: ${all.map(x => x.n).join(', ') || 'none yet'}`); if (v.n === last.n) throw new StudioError(`Version ${n} is the newest one already.`);
  const from = versionDir(dir, n), film = filmText(dir), script = scriptText(dir), known = (k: 'film' | 'script', s: string) => !s.trim() || all.some(x => x[k] === textMark(s)); let aside = '';
  if (!known('film', film) || !known('script', script)) { aside = path.join(versionsDir(dir), 'put-aside', new Date().toISOString().replace(/[:.]/g, '-')); ensureDir(aside); fs.writeFileSync(path.join(aside, 'film.json'), film); if (script) fs.writeFileSync(path.join(aside, 'script.md'), script); }
  const put = (to: string, s: string) => { const t = `${to}.tmp`; ensureDir(path.dirname(to)); fs.writeFileSync(t, s); fs.renameSync(t, to); }; put(path.join(dir, 'film.json'), text(path.join(from, 'film.json'))); const s = text(path.join(from, 'script.md')); if (s) put(path.join(dir, 'story', 'script.md'), s);
  const renders = ensureDir(path.join(dir, 'renders')), name = (w: Quality) => path.join(renders, `${path.basename(dir)}-${v.tag}-${w}.mp4`), out = name(v.what), tmp = `${out}.tmp`; link(versionVideo(dir, n), tmp); fs.renameSync(tmp, out); const now = new Date(); fs.utimesSync(out, now, now);
  if (v.what === 'preview' && all.some(x => x.what === 'final' && x.tag === v.tag)) fs.rmSync(name('final'), { force: true });      // the final belongs to a newer version and stays there. Otherwise it would hide the older video
  const next: Version = { ...v, n: last.n + 1, at: now.toISOString(), like: v.like ?? v.n, work: '', why: '' }; write(dir, next, out); tidy(dir); return { version: next, aside };
}
