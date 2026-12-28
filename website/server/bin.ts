// "Delete" never destroys: it moves things to videos/_bin, and from there they can come back. The engine does not look into that folder.
import fs from 'node:fs/promises';
import path from 'node:path';
import { BIN, VIDEOS } from './config.ts';
import { changed } from './live.ts';
import { Problem, exists, freePath, move, newId, readJson, slash, walk, writeJson } from './util.ts';
import type { BinItem } from '../shared/types.ts';

export type Kept = BinItem & { data?: unknown };
const itemDir = (id: string) => { if (!/^[a-z0-9]{8,40}$/.test(id)) throw new Problem('This is not in the bin.', 404); return path.join(BIN, id); };

/** Moves a file or folder of the videos place into the bin. "from" is the path inside videos/. */
export async function throwAway(what: BinItem['what'], from: string, name: string): Promise<Kept> {
  const id = newId(), src = path.join(VIDEOS, from), st = await fs.stat(src).catch(() => null); if (!st) throw new Problem('This is not there any more.', 404);
  const size = st.isDirectory() ? (await walk(src)).reduce((n, f) => n + f.size, 0) : st.size, item: Kept = { _id: id, what, name, from: slash(from), at: new Date().toISOString(), size };
  await writeJson(path.join(itemDir(id), 'item.json'), item);
  try { await move(src, path.join(itemDir(id), 'content', path.basename(src))); } catch (e) { await fs.rm(itemDir(id), { recursive: true, force: true }); throw e; }
  changed('Bin', 'Home'); return item;
}
/** Things that are only a few words (an idea, a note) are kept as data. */
export async function keepData(what: BinItem['what'], from: string, name: string, data: unknown): Promise<Kept> {
  const item: Kept = { _id: newId(), what, name, from, at: new Date().toISOString(), size: JSON.stringify(data).length, data }; await writeJson(path.join(itemDir(item._id), 'item.json'), item); changed('Bin'); return item;
}
export const readItem = async (id: string): Promise<Kept> => { const i = await readJson<Kept>(path.join(itemDir(id), 'item.json')); if (!i) throw new Problem('This is not in the bin any more.', 404); return i; };
export async function listBin(): Promise<BinItem[]> {
  const ids = await fs.readdir(BIN).catch(() => [] as string[]), all = await Promise.all(ids.filter(i => /^[a-z0-9]{8,40}$/.test(i)).map(i => readJson<Kept>(path.join(BIN, i, 'item.json')).catch(() => null)));
  return all.filter(x => x !== null).map(({ data: _data, ...x }) => x).sort((a, b) => b.at.localeCompare(a.at));
}
/** Brings a file or folder back to its old place, or beside it when the place is taken. Returns the path inside videos/. */
export async function bringBack(id: string): Promise<{ item: Kept; to: string }> {
  const item = await readItem(id), src = path.join(itemDir(id), 'content', path.posix.basename(item.from)); if (item.data !== undefined) { await fs.rm(itemDir(id), { recursive: true, force: true }); changed('Bin'); return { item, to: item.from }; }
  if (!(await exists(src))) throw new Problem('The content is missing in the bin.', 404); const to = await freePath(path.join(VIDEOS, item.from)); await move(src, to); await fs.rm(itemDir(id), { recursive: true, force: true }); changed('Bin', 'Home');
  return { item, to: slash(path.relative(VIDEOS, to)) };
}
export async function destroy(id: string) { await readItem(id); await fs.rm(itemDir(id), { recursive: true, force: true, maxRetries: 4, retryDelay: 150 }); changed('Bin', 'Home'); }
