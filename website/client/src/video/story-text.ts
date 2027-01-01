// The script of a story: its rows for the page, and the whole story as clean text that can be pasted anywhere (a chat, a document, a message).
import type { Script } from '../../../shared/types.ts';

export interface Row { k: 'part' | 'line' | 'see' | 'mark'; id?: string; name?: string; text: string }
const MARK: Record<string, string> = { clue: 'clue', answer: 'the answer begins', stop: 'pause: can you guess?', like: 'like and subscribe', comment: 'question for the comments', bridge: 'to the next video' };
export function rows(s: string): Row[] { return s.replace(/\r/g, '').split('\n').flatMap((l): Row[] => { const t = l.trim(), h = /^##\s+([a-z0-9-]+)\s*·\s*(.+)$/.exec(t), m = /^<!--\s*([a-z]+)/.exec(t), p = /^\*\*([^*:]+):?\*\*\s*:?\s*(.+)$/.exec(t); return !t || /^#\s/.test(t) ? [] : h ? [{ k: 'part', id: h[1], text: h[2] }] : m ? [{ k: 'mark', text: MARK[m[1]] ?? m[1] }] : t.startsWith('>') ? [{ k: 'see', text: t.slice(1).trim() }] : p ? [{ k: 'line', name: p[1].trim(), text: p[2] }] : [{ k: 'line', name: '', text: t }]; }); }

export interface Copied { text: string; people: number; scenes: number; lines: number; shorts: number }
/** People of the story card first, then everybody else who speaks. Scenes with a number and a name, who speaks each line, and what we see. The hidden marks for the engine (clue, pause …) stay out. */
function scenes(list: Row[], before: (n: number) => string): string { let n = 0; return list.filter(r => r.k !== 'mark').map(r => (r.k === 'part' ? `\n${before(++n)} ${r.text}\n` : r.k === 'see' ? `(दृश्य: ${r.text})` : r.name ? `${r.name}: ${r.text}` : r.text)).join('\n').trim(); }
const count = (l: Row[], k: Row['k']) => l.filter(r => r.k === k).length;
export function fullStory(o: { title: string; script: string; shorts?: string; people?: { name?: string; role?: string }[] }): Copied {
  const main = rows(o.script), small = rows(o.shorts ?? ''), people = (o.people ?? []).filter(p => p.name), known = new Set(people.flatMap(p => [p.name!, ...p.name!.split(/\s+/)])), others = [...new Set([...main, ...small].flatMap(r => (r.k === 'line' && r.name && !known.has(r.name) ? [r.name] : [])))], title = /^#\s+(.+)$/m.exec(o.script)?.[1].trim() || o.title;
  return { text: [title, people.length || others.length ? `पात्र\n${[...people.map(p => `${p.name}${p.role ? `: ${p.role}` : ''}`), ...others].join('\n')}` : '', scenes(main, n => `${n}.`), small.length ? `Shorts\n\n${scenes(small, n => `Short ${n}:`)}` : ''].filter(Boolean).join('\n\n') + '\n', people: people.length + others.length, scenes: count(main, 'part'), lines: count(main, 'line'), shorts: count(small, 'part') };
}
/** The same for a film that has its own script: scene by scene, only what is spoken. */
export function filmStory(s: Script): Copied {
  const said = s.scenes.map(c => ({ name: c.title || c.id, lines: c.shots.flatMap(x => x.lines) }));
  return { text: [[s.title, s.subtitle].filter(Boolean).join('\n'), ...said.map((c, i) => `${i + 1}. ${c.name}${c.lines.length ? `\n\n${c.lines.map(l => `${l.name}: ${l.text}`).join('\n')}` : ''}`)].join('\n\n') + '\n', people: new Set(said.flatMap(c => c.lines.map(l => l.name))).size, scenes: said.length, lines: said.reduce((n, c) => n + c.lines.length, 0), shorts: 0 };
}
