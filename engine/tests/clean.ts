import fs from 'node:fs';
import path from 'node:path';
import { FILMS, filmDir } from '../src/film.ts';

/** Takes the film of a test away. Its group folder goes too when it is empty: the website would show it as a channel. */
export function cleanFilm(name: string): void {
  const dir = filmDir(name), group = path.dirname(dir); fs.rmSync(dir, { recursive: true, force: true });
  if (path.dirname(group) === path.resolve(FILMS)) try { fs.rmdirSync(group); } catch { /* other films are in it, or it is gone */ }
}
