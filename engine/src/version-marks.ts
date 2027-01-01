// The fingerprints of the newest version of a film (src/versions.ts). On its own, because the list of lines (src/takes.ts) needs them too.
import fs from 'node:fs';
import path from 'node:path';
import { sha } from './util.ts';

const text = (f: string) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
/** Spaces and line ends do not make a text new. */
export const textMark = (s: string) => (s.trim() ? sha(s.replace(/\s+/g, ' ').trim()) : '');
export const filmText = (dir: string) => text(path.join(dir, 'film.json'));
export const scriptText = (dir: string) => text(path.join(dir, 'story', 'script.md'));
export const versionsDir = (dir: string) => path.join(dir, 'versions');
export const versionDir = (dir: string, n: number) => path.join(versionsDir(dir), `v${n}`);
export const versionVideo = (dir: string, n: number) => path.join(versionDir(dir, n), 'video.mp4');
/** The numbers of all versions that still have their video, the oldest first. */
export function versionNumbers(dir: string): number[] { let names: string[]; try { names = fs.readdirSync(versionsDir(dir)); } catch { return []; } return names.map(x => Number(/^v(\d+)$/.exec(x)?.[1] ?? 0)).filter(n => n && fs.existsSync(versionVideo(dir, n))).sort((a, b) => a - b); }
/** The script got new words after the newest version, and the film does not have them yet: then the lines of the script count, also for the voices. */
export function scriptIsNewer(dir: string): boolean {
  const n = versionNumbers(dir).at(-1); if (!n) return false; let v: { film?: string; script?: string }; try { v = JSON.parse(text(path.join(versionDir(dir, n), 'version.json'))); } catch { return false; }
  return !!v.script && !!v.film && textMark(scriptText(dir)) !== v.script && textMark(filmText(dir)) === v.film;
}
