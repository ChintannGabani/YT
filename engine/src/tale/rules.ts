// The rule book: what makes a story good, where we know it from, and if it worked. A new rule waits for your yes. Every change is kept, so we can always go back.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, StudioError, didYouMean, readJson, writeJson } from '../util.ts';

export interface Rule { id: string; text: string; genre: string; source: string; link?: string; since: string; state: 'new' | 'on' | 'off'; helped: number; hurt: number; note?: string }
export interface Book { version: number; rules: Rule[] }
const home = () => process.env.STUDIO_RULES ?? path.join(ROOT, 'settings'), FILE = () => path.join(home(), 'story-rules.json'), OLD = () => path.join(home(), 'story-rules-history.jsonl');
export const readBook = (): Book => (fs.existsSync(FILE()) ? readJson<Book>(FILE()) : { version: 0, rules: [] });
/** Saves a change. The book before it goes into the history. */
function change(why: string, work: (b: Book) => void): Book { const b = readBook(); fs.mkdirSync(home(), { recursive: true }); const before = JSON.stringify({ time: new Date().toISOString(), why, book: b }); work(b); b.version++; fs.appendFileSync(OLD(), before + '\n'); writeJson(FILE(), b); return b; }
const find = (b: Book, id: string) => { const r = b.rules.find(x => x.id === id); if (!r) throw new StudioError(`There is no rule "${id}".${didYouMean(id, b.rules.map(x => x.id))}`); return r; };
export function addRule(r: { text: string; genre?: string; source: string; link?: string; state?: Rule['state'] }): Rule {
  const text = r.text.trim(); if (text.length < 8) throw new StudioError('Write the rule as a full sentence.'); let id = '', out: Rule | null = null;
  change(`new rule: ${text.slice(0, 60)}`, b => { const same = b.rules.find(x => x.text.toLowerCase() === text.toLowerCase()); if (same) throw new StudioError(`This rule is already in the book (${same.id}).`); id = `r${Math.max(0, ...b.rules.map(x => +x.id.slice(1) || 0)) + 1}`; out = { id, text, genre: r.genre ?? 'all', source: r.source, ...(r.link ? { link: r.link } : {}), since: new Date().toISOString().slice(0, 10), state: r.state ?? 'new', helped: 0, hurt: 0 }; b.rules.push(out); }); return out!;
}
export const setRule = (id: string, state: Rule['state']) => find(change(`${id} is ${state}`, b => { find(b, id).state = state; }), id);
export const scoreRule = (id: string, good: boolean, note = '') => find(change(`${id} ${good ? 'helped' : 'hurt'}`, b => { const r = find(b, id); if (good) r.helped++; else r.hurt++; if (note) r.note = note; }), id);
export const history = (): { time: string; why: string; book: Book }[] => (fs.existsSync(OLD()) ? fs.readFileSync(OLD(), 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : []);
/** Takes back the last change. Can be done again and again. */
export function undoRule(): string { const h = history(), last = h.pop(); if (!last) throw new StudioError('There is nothing to take back.'); writeJson(FILE(), last.book); fs.writeFileSync(OLD(), h.map(x => JSON.stringify(x)).join('\n') + (h.length ? '\n' : '')); return last.why; }
export const activeRules = (genre: string) => readBook().rules.filter(r => r.state === 'on' && (r.genre === 'all' || r.genre === genre));
