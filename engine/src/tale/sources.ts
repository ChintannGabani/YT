// Opens a page of a holy book or of a fact site and looks if the copied words are really there. So a source is never only "I remember it like this".
// Only the sites in library/stories/sources.json are opened. The text of a page stays in tmp/sources on this computer: it belongs to others and must not go into Git.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, StudioError, ensureDir, readJson, sha } from '../util.ts';
import type { Source } from './format.ts';

export interface Site { host: string; name: string; for: string[]; start: string; how: string }
/** STUDIO_SOURCES can name another list: the tests use a small server on this computer. */
export const sites = (): Site[] => readJson<{ sites: Site[] }>(process.env.STUDIO_SOURCES ?? path.join(ROOT, 'library', 'stories', 'sources.json')).sites;
/** Where the text of opened pages stays. Not in Git. */
const kept = () => (process.env.STUDIO_SOURCES ? path.join(path.dirname(process.env.STUDIO_SOURCES), 'pages') : path.join(ROOT, 'tmp', 'sources'));
/** Goes up when the reading below changes: then every page is opened new. */
const READS = 2;
export interface Page { link: string; title: string; text: string; links: { text: string; to: string }[]; file: string }

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…', shy: '', zwj: '\u200d', zwnj: '\u200c' };
const letters = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => { if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m; const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' '; });
/** Takes out the tags. A tag can have a ">" inside of its quotes. */
const noTags = (s: string) => s.replace(/<[a-z!/?](?:"[^"]*"|'[^']*'|[^'">])*>/gi, ' ').replace(/<[^>]*>/g, ' ');
const plain = (s: string) => letters(noTags(s)).replace(/\s+/g, ' ').trim();
/** The words of a web page: no menu, no program code, one row for each block. */
export function pageText(html: string): string {
  const body = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|nav|footer|select|button)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/\s+/g, ' ').replace(/<(br|\/p|\/div|\/li|\/tr|\/h[1-6]|\/dd|\/dt|\/blockquote|\/section|\/pre)\b[^>]*>/gi, '\n');
  return letters(noTags(body)).split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}
const allowed = (u: URL) => sites().some(s => s.host === u.host);
function address(link: string): URL { let u: URL; try { u = new URL(link.trim()); } catch { throw new StudioError(`This is no web address: ${link}`); } if (!/^https?:$/.test(u.protocol) || !allowed(u)) throw new StudioError(`The site "${u.host}" is not in the list. The engine opens only: ${sites().map(s => s.host).join(', ')}. Another site must be added in engine/library/stories/sources.json.`); u.hash = ''; return u; }

async function get(u: URL): Promise<string> {
  const once = async () => { const r = await fetch(u, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; reader)', accept: 'text/html,text/plain' } }); return { r, text: r.ok ? (await r.text()).slice(0, 6_000_000) : '' }; };
  let x: Awaited<ReturnType<typeof once>>; try { x = await once().catch(once); } catch (e) { throw new StudioError(`The page did not open: ${u.href} (${(e as Error).cause instanceof Error ? ((e as Error).cause as Error).message : (e as Error).message})`); }
  if (!x.r.ok) throw new StudioError(`The page did not open: ${u.href} (${x.r.status}).`); if (!allowed(new URL(x.r.url))) throw new StudioError(`The page leads to another site (${new URL(x.r.url).host}). It was not read.`); return x.text;
}
/** Opens a page, or takes it from tmp/sources if it was opened before. */
export async function openPage(link: string): Promise<Page> {
  const u = address(link), file = path.join(kept(), `${sha(`${READS} ${u.href}`)}.json`), txt = file.replace(/json$/, 'txt'); if (fs.existsSync(file) && fs.existsSync(txt)) return readJson<Page>(file);
  let html = await get(u), frames = [...html.matchAll(/<i?frame\b[^>]*\bsrc\s*=\s*["']?([^"'\s>]+)/gi)].map(m => letters(m[1])); if (pageText(html).length < 600 && frames.length) { frames = frames.slice(0, 4); for (const f of frames) { const x = new URL(f, u); if (allowed(x)) html += await get(x); } }      // an old page that only holds frames
  const text = pageText(html), links = new Map<string, string>(); for (const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#]+)[^>]*>([\s\S]*?)<\/a\s*>/gi)) { const t = plain(m[2]); if (!t) continue; try { const x = new URL(letters(m[1]), u); if (allowed(x) && !/[?&](action|oldid|returnto)=/.test(x.search)) links.set(x.href, t.slice(0, 120)); } catch { /* no address */ } }
  if (text.length < 200) throw new StudioError(`This page shows no text to a program: ${u.href}. Take another page or another site.`);
  const page: Page = { link: u.href, title: plain(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '') || u.pathname, text, links: [...links].slice(0, 900).map(([to, t]) => ({ text: t, to })), file: txt };
  ensureDir(path.dirname(file)); fs.writeFileSync(file, JSON.stringify(page)); fs.writeFileSync(txt, `${page.title}\n${page.link}\n\n${text}\n\n----- LINKS ON THIS PAGE -----\n${page.links.map(l => `${l.text} -> ${l.to}`).join('\n')}\n`); return page;
}

/** Only letters and numbers, small, without the small signs over Latin letters (Rāma = Rama). "at" leads back to the place in the text. */
function bare(s: string): { text: string; at: number[] } { let text = ''; const at: number[] = []; let i = 0; for (const c of s) { for (const d of c.normalize('NFKD').toLowerCase()) if (/[\p{L}\p{N}]/u.test(d) || (/\p{M}/u.test(d) && !/[\u0300-\u036f]/.test(d))) { text += d; for (let k = 0; k < d.length; k++) at.push(i); } i += c.length; } return { text, at }; }
/** Where these words stand on the page: the text around them, or null when they are not there. */
export function around(page: string, words: string, wide = 3000): string | null {
  const p = bare(page), w = bare(words).text; if (w.length < 12) return null; const i = p.text.indexOf(w); if (i < 0) return null;
  const from = Math.max(0, p.at[i] - wide), to = Math.min(page.length, (p.at[i + w.length - 1] ?? page.length) + wide); return `${from ? '…' : ''}${page.slice(from, to).trim()}${to < page.length ? '…' : ''}`;
}
/** Rows of a page with a word in them, for finding the right chapter. */
export function findRows(p: Page, word: string, most = 12): { rows: string[]; links: Page['links'] } {
  // names are written in many ways (Ganesha, Gaṇeśa): when the exact word is not there, "h" and double letters do not count
  const w = bare(word).text, loose = (s: string) => bare(s).text.replace(/h/g, '').replace(/w/g, 'v').replace(/(.)\1+/g, '$1'), all = p.text.split('\n'), exact = (s: string) => bare(s).text.includes(w), like = loose(word), near = (s: string) => like.length > 4 && loose(s).includes(like), hit = !w ? () => false : all.some(exact) || p.links.some(l => exact(l.text)) ? exact : near;
  return { rows: all.filter(hit).slice(0, most).map(l => { const i = bare(l), k = i.at[Math.max(0, i.text.indexOf(w))] ?? 0; return l.length > 260 ? `…${l.slice(Math.max(0, k - 110), k + 150)}…` : l; }), links: p.links.filter(l => hit(l.text)).slice(0, most * 2) };
}

export interface Opened { id: string; work: string; link: string; words: string; shows: string; found: boolean; problem: string; text: string }
/** Opens every source of the card and looks for the copied words. */
export async function openSources(list: Source[]): Promise<Opened[]> {
  const out: Opened[] = []; for (const [i, s] of list.entries()) {
    const o: Opened = { id: s.id || `s${i + 1}`, work: s.work, link: s.link, words: s.words, shows: s.shows, found: false, problem: '', text: '' }; out.push(o);
    try { const p = await openPage(s.link), t = around(p.text, s.words); if (t) { o.found = true; o.text = t; } else o.problem = 'These words are not on that page. Copy 8 to 30 words exactly as they stand there.'; } catch (e) { o.problem = (e as Error).message; }
  } return out;
}
