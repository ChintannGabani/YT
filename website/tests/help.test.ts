// "Explain this page" must say what is really there: every page has its explanation, and every button and place that it names exists in the website.
// When a button gets a new name, or a page a new tab, this test shows which words in client/src/help/words.ts must follow.  npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { HELP, helpId, helpUrl, type HelpId, type PageHelp } from '../client/src/help/words.ts';

const ROOT = path.resolve(import.meta.dirname, '..'), SRC = path.join(ROOT, 'client/src'), files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap(f => (f.isDirectory() ? files(path.join(dir, f.name)) : [path.join(dir, f.name)]));
const code = [...files(SRC).filter(f => /\.tsx?$/.test(f) && !f.includes(`${path.sep}help${path.sep}`)), ...files(path.join(ROOT, 'shared'))].map(f => fs.readFileSync(f, 'utf8')).join('\n'), all = Object.entries(HELP) as [HelpId, PageHelp][];
const video = (o: object) => ({ main: 'x.mp4', tale: null, parent: '', has: { script: false }, ...o }) as unknown as Parameters<typeof helpId>[2];
/** Every text of one explanation, with the place where it stands. */
const texts = (id: string, h: PageHelp): [string, string][] => [[`${id} line`, h.line], ...h.steps.flatMap(s => [[`${id} step "${s.do}"`, s.do], [`${id} step "${s.do}"`, s.how]] as [string, string][]), ...h.can.flatMap(c => [[`${id} "${c.name}"`, c.name], [`${id} "${c.name}"`, c.text]] as [string, string][]), ...h.tips.map(t => [`${id} tip`, t] as [string, string])];

test('every page and every tab of a video has its own explanation', () => {
  const main = fs.readFileSync(path.join(SRC, 'main.tsx'), 'utf8'), from = main.indexOf("path: 'videos/:channel/:slug'"), to = main.indexOf('  ] },', from), names = (s: string) => [...s.matchAll(/path: '([^'*]+)'/g)].map(m => m[1]), tabs = names(main.slice(from + 40, to)), pages = names(main.slice(0, from) + main.slice(to)), seen = new Set<HelpId>([helpId('/'), helpId('/stories', '?tab=rules'), helpId('/videos/a/b', '', video({ main: null })), helpId('/videos/a/b/story', '', video({}))]);
  assert.ok(pages.length >= 13 && tabs.length >= 7, `${pages.length} pages, ${tabs.length} tabs`);
  for (const t of tabs) { const id = helpId(`/videos/a/b/${t}`, '', video({ tale: {} })); assert.equal(id, `v-${t}`); seen.add(id); } for (const p of pages) { const id = helpId(`/${p.replace(/:\w+/g, 'x')}`); assert.equal(id, p === '/' ? 'home' : p === 'channels/:id' ? 'channel' : p); seen.add(id); } seen.add(helpId('/videos/a/b', '', video({})));
  assert.deepEqual([...seen].sort(), Object.keys(HELP).sort(), 'an explanation that no page shows, or a page without one');
});
test('it knows which kind of story page is open', () => {
  assert.equal(helpId('/videos/a/b', '', video({})), 'v-overview'); assert.equal(helpId('/videos/a/b', '', video({ main: null })), 'v-start'); assert.equal(helpId('/videos/a/b/story', '', video({ tale: {} })), 'v-story'); assert.equal(helpId('/videos/a/b/story', '', video({ tale: null })), 'v-text');
  assert.equal(helpId('/videos/a/b/story', '?film=1', video({ tale: {}, has: { script: true } })), 'v-text'); assert.equal(helpId('/videos/a/b/voices'), 'v-voices'); assert.equal(helpId('/a-page-that-is-not-there'), 'guide');
});
test('the texts are short and easy to read', () => {
  const long: string[] = [];
  for (const [id, h] of all) { const most = (t: string, n: number, what: string) => { if (t.length > n) long.push(`${id} ${what}: ${t.length} letters, at most ${n}: ${t}`); };
    most(h.name, 20, 'name'); most(h.line, 112, 'line'); assert.ok(h.steps.length >= 2 && h.steps.length <= 6, `${id} has ${h.steps.length} steps`); assert.ok(h.can.length >= 2 && h.can.length <= 10, `${id} has ${h.can.length} features`); assert.ok(h.tips.length >= 1 && h.tips.length <= 4, `${id} tips`);
    for (const s of h.steps) { most(s.do, 34, 'step'); most(s.how, 126, 'how'); } for (const c of h.can) { most(c.name, 32, 'feature'); most(c.text, 98, 'text'); } for (const t of h.tips) most(t, 130, 'tip');
    for (const [where, t] of texts(id, h)) { assert.equal((t.match(/“/g) ?? []).length, (t.match(/”/g) ?? []).length, `${where}: quotes`); assert.ok(!/[—–]|\s{2}/.test(t), `${where}: a dash or two spaces`); } }
  assert.deepEqual(long, []);
});
test('every button that it names is really in the website', () => {
  const missing: string[] = [], look = (where: string, name: string) => { if (!code.includes(name.replace(/…$/, ''))) missing.push(`${where}: "${name}"`); };
  for (const [id, h] of all) { for (const [where, t] of texts(id, h)) for (const m of t.matchAll(/“([^”]+)”/g)) look(where, m[1]);
    for (const s of h.steps) { const p = s.pic; if ('b' in p && Array.isArray(p.b)) for (const [t] of p.b) look(`${id} picture of "${s.do}"`, t); else if ('b' in p && p.b) look(`${id} picture of "${s.do}"`, p.b as string); if ('seg' in p) for (const t of p.seg) look(`${id} picture of "${s.do}"`, t); } }
  assert.deepEqual(missing, []);
});
test('every place that gets the light exists, and most steps have one', () => {
  const missing: string[] = [], named = (c: string) => new RegExp(`['"\`\\s{]${c.replace(/-/g, '\\-')}['"\`\\s}$]`).test(code);
  for (const [id, h] of all) { for (const s of h.steps) for (const one of (s.at ?? '').split(' | ').filter(Boolean)) { const [area, words] = one.split('=').map(x => x.trim()); for (const c of area.matchAll(/\.([a-z][\w-]*)/g)) if (!named(c[1])) missing.push(`${id} "${s.do}": no class "${c[1]}"`); if (words && !code.includes(words)) missing.push(`${id} "${s.do}": no words "${words}"`); }
    assert.ok(h.steps.filter(s => s.at).length * 2 >= h.steps.length, `${id}: most steps should show their place`); }
  assert.deepEqual(missing, []);
});
test('"Next page" leads through all pages', () => {
  for (const [start, part] of [['home', (id: string) => !id.startsWith('v-') && id !== 'channel'], ['v-overview', (id: string) => id.startsWith('v-') && id !== 'v-start' && id !== 'v-text']] as const) { const seen = new Set<string>(); let id: HelpId | undefined = start; while (id && !seen.has(id)) { seen.add(id); id = HELP[id].next; } assert.deepEqual([...seen].sort(), Object.keys(HELP).filter(part).sort()); }
  for (const [id, h] of all) if (h.next) { const [p, q] = helpUrl(h.next, 'a/b').split('?'); assert.equal(helpId(p, q ? `?${q}` : '', video({ tale: {} })), h.next, `after ${id}`); }
});
test('the names of its styles are used nowhere else', () => {
  const css = (f: string) => fs.readFileSync(path.join(SRC, 'styles', f), 'utf8'), names = (s: string) => new Set([...s.replace(/\/\*[\s\S]*?\*\/|url\([^)]*\)/g, '').matchAll(/\.(-?[a-z][\w-]*)/gi)].map(m => m[1])), own = [...names(css('help.css'))].filter(n => /^(ex|m)-/.test(n)), others = new Set(fs.readdirSync(path.join(SRC, 'styles')).filter(f => f.endsWith('.css') && f !== 'help.css').flatMap(f => [...names(css(f))])), help = files(path.join(SRC, 'help')).map(f => fs.readFileSync(f, 'utf8')).join('\n');
  assert.ok(own.length > 40); assert.deepEqual(own.filter(n => others.has(n)), []); assert.deepEqual([...new Set([...help.matchAll(/["'\s](ex-[a-z-]+)(?=["'\s])/g)].map(m => m[1]))].filter(n => !['ex-name', 'ex-sheet'].includes(n) && !own.includes(n)), [], 'a class without a style');
});
