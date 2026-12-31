// Claude also works outside of the list of works: it sets the feelings, makes lines with ElevenLabs, looks for voices. Each of these is written down here,
// so the button in the header can show it, and its chat can be opened in a terminal. The last ones stay, also after a restart.
import crypto from 'node:crypto';
import { DESK } from './config.ts';
import { recall, remember } from './db.ts';
import { changed } from './live.ts';
import { HELPERS, type Helper } from '../shared/types.ts';

const KEEP = 20; let list: Helper[] = [], read = false;
const save = () => { list = list.slice(-KEEP); void remember('helpers', list).catch(() => {}); changed('Desk'); };
/** After a start: what was still working then was closed with the website. */
export async function loadHelpers() { if (read) return; read = true; const old = (await recall<Helper[]>('helpers')) ?? []; list = [...old.map(h => (h.state === 'working' ? { ...h, state: 'failed' as const, step: 'The website was closed', ended: h.ended ?? new Date().toISOString() } : h)), ...list]; }
/** The newest first. */
export const helpers = () => list.toReversed();
/** One more is working. "room" is the folder in which it runs: a chat is found only from there. */
export function helper(kind: keyof typeof HELPERS, video: string, title: string, room = DESK) {
  const h: Helper = { id: crypto.randomUUID(), kind, video, title, room, state: 'working', step: 'Claude is reading', started: new Date().toISOString(), ended: null }; list.push(h); save();
  const end = (state: Helper['state'], step: string) => { if (h.ended) return; h.state = state; h.step = step.slice(0, 300); h.ended = new Date().toISOString(); save(); };
  return { session: h.id, room, step(s: string) { if (!h.ended && h.step !== s) { h.step = s; changed('Desk'); } }, /** Nothing was asked, so there is no chat. */ drop() { list = list.filter(x => x !== h); save(); }, done: (s = 'Done') => end('done', s), failed: (s: string) => end('failed', s || 'It did not work') };
}
export type HelperWork = ReturnType<typeof helper>;
