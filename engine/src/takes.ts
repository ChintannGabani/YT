// The voices of a video, from the first try to the film. The page "Voices" of the website, the command "studio voice" and the film all use this one file.
// It needs nothing but Node, so the website can open it too.
//   voice/voices.json            who speaks with which voice, the feeling of a line, what you chose                     (in Git)
//   voice/takes/takes.jsonl      every try, one row each; the sounds are voice/takes/<line>/<try>.mp3                   (only on this computer)
//   voice/recorded/<line>.mp3    the chosen sounds that the film uses; chosen.json says which tool and voice made them  (in Git)
//   pronunciation.json           hard words of this video. The ones for every video are in engine/settings/pronunciation.json   (in Git)
// A sound that you recorded yourself and named like the line in film.json (voice/recorded/n1.mp3) always wins.
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { scriptIsNewer } from './version-marks.ts';

export const VOICE_TOOLS = ['libra', 'maya', 'elevenlabs'] as const;
export type VoiceTool = (typeof VOICE_TOOLS)[number];
export type Sex = 'f' | 'm' | '';
export type Age = 'child' | 'young' | 'adult' | 'old' | '';
export interface VoiceInfo { id: string; name: string; sex: Sex; age: Age; about: string; rate?: number }
/** How the website reaches a paid tool through Claude Code: the connection (MCP), the models, and an offer: only this part of the price counts until this day. */
export interface ThroughClaude { mcp: string; model: string; finder: string; part: number; until: string }
export interface ToolInfo { name: string; paid: boolean; about: string; source: string; license: string; needs: string[]; memory: number; work: number; voices: VoiceInfo[]; model?: string; format?: string; stability?: number; claude?: ThroughClaude }
export interface Feeling { name: string; /** When it fits, for Claude (src/feelings.ts). */ when?: string; libra: string; maya: string; elevenlabs: string; weak?: VoiceTool[] }
/** settings/voice-tools.json */
export interface ToolsFile { tools: Record<VoiceTool, ToolInfo>; feelings: Record<string, Feeling>; moods: Record<string, string>; words: Record<'f' | 'm' | 'old' | 'child', string> }

/** One voice that a person has in one tool. "rate": some voices of ElevenLabs cost more than one credit for a letter. */
export interface Pick { id: string; name: string; rate?: number }
export interface Person { use?: VoiceTool; voices?: Partial<Record<VoiceTool, Pick>>; sex?: Sex; age?: Age; feeling?: string }
/** What you decided for one line. "pick": the try that counts; "only": it may have another voice than the rest of this person. "ok" and "bad" name the try that you judged, so a newer one asks again. "auto" is the feeling that Claude found in the script (src/feelings.ts); your own "feeling" always comes first. */
export interface Choice { feeling?: string; auto?: string; say?: string; pick?: string; only?: boolean; ok?: string; bad?: string }
export interface Book { people: Record<string, Person>; lines: Record<string, Choice> }
/** What the automatic check found. "wrong": part of the letters that the computer understood differently, 0 to 1. "gap": the longest silence inside the line, in seconds. "off": single words that it did not hear at their place. The hint "words": nearly the whole line was different. */
export interface Check { wrong: number | null; heard: string; gap: number; hints: ('words' | 'silence' | 'fast' | 'slow')[]; off?: string[] }
export interface Take { id: string; key: string; file: string; tool: VoiceTool | 'own'; voice: string; name: string; feeling: string; text: string; said: string; seed: number; seconds: number; credits: number; took: number; at: string; rate?: number; check?: Check | null; /** Made again by itself because the computer heard a mistake: the first try of this row. */ first?: string; /** Comes from voice/recorded: the tries are on another computer, or you recorded it. */ kept?: boolean; gone?: boolean }
export interface VoiceLine { key: string; part: string; group: string; who: string; text: string; id?: string; say?: string; mood?: string }
export interface VoiceGroup { part: string; id: string; name: string; lines: VoiceLine[] }
export interface VoiceScript { from: 'film' | 'script' | ''; groups: VoiceGroup[] }

const text = (f: string) => { try { return fs.readFileSync(f, 'utf8').replace(/^\ufeff/, ''); } catch { return ''; } };
const json = <T>(f: string): T | null => { const s = text(f); if (!s) return null; try { return JSON.parse(s) as T; } catch { return null; } };
const isDir = (d: string) => { try { return fs.statSync(d).isDirectory(); } catch { return false; } };
/** Windows says "busy" for a moment when another program reads a file. So it is tried again for about two seconds. */
function patient(work: () => void) { for (let i = 1; ; i++) { try { work(); return; } catch (e) { if (i > 9 || !['EPERM', 'EBUSY', 'EACCES'].includes((e as NodeJS.ErrnoException).code ?? '')) throw e; } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40 * i); } }
/** Writes a second file first, so a crash never leaves half a file. */
function write(file: string, s: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true }); const tmp = `${file}.${randomBytes(4).toString('hex')}.tmp`; fs.writeFileSync(tmp, s);
  try { patient(() => fs.renameSync(tmp, file)); } catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
}
export const takeId = () => Date.now().toString(36) + randomBytes(3).toString('hex');

// ------------------------------------------------------------------ the lines of a video
export const NARRATOR = 'कथावाचक';
/** A line without notes in brackets and without signs for bold text. */
export const cleanText = (s: string) => s.replace(/\([^)]*\)/g, ' ').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
/** "**Name:** text" in a script. */
export function spokenLine(s: string): { who: string; text: string } | null { const l = /^\*\*([^*:]+):\*\*\s*(.+)$/.exec(s) ?? /^\*\*([^*:]+)\*\*\s*:\s*(.+)$/.exec(s); return l ? { who: l[1].trim(), text: cleanText(l[2]) } : null; }
/** Only letters and numbers: a changed comma does not lose a voice. */
export const letters = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
/** The name of a line in all files: the same person with the same words has the same name in the script, in the film and in a Short. */
export const keyOf = (who: string, line: string, nth = 1) => createHash('sha1').update(`${who}\n${letters(line) || line.trim()}`).digest('hex').slice(0, 10) + (nth > 1 ? `-${nth}` : '');
const withKeys = <T extends { who: string; text: string }>(all: T[]): (T & { key: string })[] => { const n = new Map<string, number>(); return all.map(l => { const k = keyOf(l.who, l.text), i = (n.get(k) ?? 0) + 1; n.set(k, i); return { ...l, key: keyOf(l.who, l.text, i) }; }); };

interface FilmJson { channel?: string; cast?: Record<string, { name?: string; person?: string }>; scenes?: { id?: string; title?: string; shots?: { id?: string; lines?: { id?: string; who?: string; text?: string; say?: string; mood?: string }[] }[] }[] }
interface BoxPerson { name?: string; look?: { sex?: string; age?: string } }
/** The people in the box of a channel. */
export function boxPeople(skills: string, channel: string): Record<string, BoxPerson> { const dir = path.join(skills, channel, 'box', 'people'); return isDir(dir) ? Object.assign({}, ...fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => json<Record<string, BoxPerson>>(path.join(dir, f)) ?? {})) : {}; }

interface Row { who: string; text: string; group: string; name: string; id?: string; say?: string; mood?: string }
/** The parts of story/script.md or story/shorts.md with their spoken lines (the exact reader with all checks is tale/format.ts). */
function mdRows(md: string): Row[] {
  const out: Row[] = []; let id = '', name = '';
  for (const raw of md.replace(/\r/g, '').split('\n')) { const s = raw.trim(), h = /^##\s+([a-z0-9][a-z0-9-]*)\s*·\s*(.+)$/.exec(s); if (h) { id = h[1]; name = h[2].trim(); continue; } const l = id && !/^(#|>|<!--)/.test(s) ? spokenLine(s) : null; if (l?.text) out.push({ ...l, group: id, name }); }
  return out;
}
/** The spoken lines of film.json. The film has short names (maa), the script has real ones (माँ): lines with the same words show who is who. */
function filmRows(dir: string, skills: string, script: Row[]): Row[] {
  const f = json<FilmJson>(path.join(dir, 'film.json')); if (!f?.scenes) return []; const box = f.channel ? boxPeople(skills, f.channel) : {}, by = new Map(script.map(r => [letters(r.text), r.who])), votes: Record<string, Record<string, number>> = {};
  const rows = f.scenes.flatMap((s, i) => (s.shots ?? []).flatMap(sh => (sh.lines ?? []).map((l, k): Row => ({ who: l.who ?? '', text: cleanText(l.text ?? ''), group: s.id ?? String(i + 1), name: s.title || s.id || String(i + 1), id: l.id ?? `${sh.id}-${k + 1}`, ...(l.say ? { say: l.say } : {}), ...(l.mood ? { mood: l.mood } : {}) })))).filter(r => r.text);
  for (const r of rows) { const n = by.get(letters(r.text)); if (n) { const v = (votes[r.who] ??= {}); v[n] = (v[n] ?? 0) + 1; } }
  const names = new Map<string, string>(); const nameOf = (id: string) => { let n = names.get(id); if (!n) { const c = f.cast?.[id]; n = Object.entries(votes[id] ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? (id === 'narrator' ? NARRATOR : c?.name ?? (c?.person ? box[c.person]?.name : undefined) ?? (id || '?')); names.set(id, n); } return n; };
  return rows.map(r => ({ ...r, who: nameOf(r.who) }));
}
/** Shorts are made only when the user asks for them, for each video on its own: "shorts": true in video.json (the button on the website, or "studio write shorts-on <video>"). Without it nobody writes, checks, speaks or draws a Short. A text that is there already stays in story/shorts.md and only sleeps. */
export const wantsShorts = (dir: string) => json<{ shorts?: boolean }>(path.join(dir, 'video.json'))?.shorts === true;
/** A Short keeps its voices with its long video: videos/<channel>/<video>-short-2 belongs to part "short-2" of <video>. */
export function homeOf(dir: string): { dir: string; part: string } {
  const m = /^(.+)-(short-\d+)$/.exec(path.basename(dir)), own = m ? json<{ parent?: string }>(path.join(dir, 'video.json'))?.parent : undefined;
  if (m) for (const d of [...(own && /^[a-z0-9-]+\/[a-z0-9-]+$/.test(own) ? [path.join(dir, '..', '..', own)] : []), path.join(dir, '..', m[1])]) if (new RegExp(`^##\\s+${m[2]}\\s*·`, 'm').test(text(path.join(d, 'story', 'shorts.md')))) return { dir: path.resolve(d), part: m[2] };
  return { dir, part: 'film' };
}
/** The script is the better list while Claude is still building the film (only some lines are there), and after the story was told new (the film still has the old words). */
const better = (film: Row[], script: Row[]) => { const now = new Set(script.map(r => letters(r.text))); return film.length > 0 && film.length >= script.length * 0.9 && (!script.length || film.filter(r => now.has(letters(r.text))).length * 2 >= film.length); };
/** The story was told new after the film was made: most words of film.json are not in the script any more. Such a film (and its preview) still tells the old story, so nobody should watch it or make it again. */
export function filmIsOld(dir: string, skills: string): boolean {
  const h = homeOf(dir), md = mdRows(text(path.join(h.dir, 'story', 'script.md'))), rows = h.part === 'film' ? md : [...mdRows(text(path.join(h.dir, 'story', 'shorts.md'))).filter(r => r.group === h.part), ...md], film = filmRows(dir, skills, rows), now = new Set(rows.map(r => letters(r.text)));
  return film.length > 0 && rows.length > 0 && film.filter(r => now.has(letters(r.text))).length * 2 < film.length;
}
/** Every spoken line of a video, in order. The lines of its Shorts only when the user wants Shorts for this video. */
export function linesOf(dir: string, skills: string): VoiceScript {
  const md = mdRows(text(path.join(dir, 'story', 'script.md'))), film = filmRows(dir, skills, md), useFilm = better(film, md) && !scriptIsNewer(dir), shorts = wantsShorts(dir) ? mdRows(text(path.join(dir, 'story', 'shorts.md'))) : [], groups: VoiceGroup[] = [];
  const put = (part: string, rows: Row[]) => { for (const r of withKeys(rows)) { let g = groups.at(-1); if (g?.part !== part || g.id !== r.group) { g = { part, id: r.group, name: r.name, lines: [] }; groups.push(g); } g.lines.push({ key: r.key, part, group: r.group, who: r.who, text: r.text, ...(r.id ? { id: r.id } : {}), ...(r.say ? { say: r.say } : {}), ...(r.mood ? { mood: r.mood } : {}) }); } };
  put('film', useFilm ? film : md); for (const s of [...new Set(shorts.map(r => r.group))]) { const rows = shorts.filter(r => r.group === s), f = /^short-\d+$/.test(s) ? filmRows(`${dir}-${s}`, skills, [...rows, ...md]) : []; put(s, better(f, rows) ? f.map(r => ({ ...r, group: s, name: rows[0].name })) : rows); }
  return { from: useFilm ? 'film' : md.length ? 'script' : '', groups };
}
export const allLines = (s: VoiceScript) => s.groups.flatMap(g => g.lines);
/** For the film: which key every line of film.json has. */
export function filmKeys(dir: string, skills: string): Map<string, string> { const h = homeOf(dir), md = mdRows(text(path.join(h.dir, 'story', 'script.md'))), rows = h.part === 'film' ? md : [...mdRows(text(path.join(h.dir, 'story', 'shorts.md'))).filter(r => r.group === h.part), ...md]; return new Map(withKeys(filmRows(dir, skills, rows)).map(r => [r.id!, r.key])); }

// ------------------------------------------------------------------ tools, feelings, words
export const readTools = (engine: string): ToolsFile => { const t = json<ToolsFile>(path.join(engine, 'settings', 'voice-tools.json')); if (!t) throw new Error('settings/voice-tools.json cannot be read.'); return t; };
export const modelDir = (engine: string, tool: VoiceTool) => path.join(engine, 'voice', 'models', tool);
/** The files of a free tool that are missing on this computer. */
export const missingFiles = (engine: string, tool: VoiceTool, t: ToolsFile) => t.tools[tool].needs.filter(f => !fs.existsSync(path.join(modelDir(engine, tool), f)));
// Hard words: a tool says them wrongly, so it gets another spelling. The film still shows the word of the script. "right" are words that sound fine although the computer does not understand them.
/** Another spelling for all tools, or for each tool its own. */
export type Fix = string | Partial<Record<VoiceTool, string>>;
export interface WordsFile { words?: Record<string, Fix>; right?: string[] }
export type Fixes = Record<string, Partial<Record<VoiceTool, string>>>;
/** The list for every video of every channel. STUDIO_WORDS can name another one: the tests do not touch the real list. */
export const wordsFile = (engine: string) => process.env.STUDIO_WORDS ?? path.join(engine, 'settings', 'pronunciation.json');
export const ownWordsFile = (dir: string) => path.join(dir, 'pronunciation.json');
/** A mistake in this file is said, not swallowed: otherwise all hard words would be gone without a sign. */
const wordsIn = (f: string): (WordsFile & { _help?: string }) | null => { const s = text(f); if (!s.trim()) return null; try { return JSON.parse(s); } catch (e) { throw new Error(`${path.basename(f)} has a mistake: ${(e as Error).message}`); } };
const everyTool = (f: Fix): Partial<Record<VoiceTool, string>> => (typeof f === 'string' ? Object.fromEntries(VOICE_TOOLS.map(t => [t, f])) : f);
/** One saved word and where it stands: in the list for every video, in the box of the channel, or only in this video. "right": you listened to it and it sounds fine. */
export interface SavedWord { word: string; say: Partial<Record<VoiceTool, string>>; where: 'all' | 'channel' | 'video'; right?: boolean }
export function savedWords(engine: string, skills: string, dir: string): SavedWord[] {
  const f = json<FilmJson>(path.join(dir, 'film.json')), ch = f?.channel ?? path.basename(path.dirname(dir)), lists: [SavedWord['where'], WordsFile | null][] = [['all', wordsIn(wordsFile(engine))], ['channel', { words: json<{ pronunciation?: Record<string, Fix> }>(path.join(skills, ch, 'box', 'channel.json'))?.pronunciation }], ['video', wordsIn(ownWordsFile(dir))]];
  return lists.flatMap(([where, l]) => [...Object.entries(l?.words ?? {}).map(([w, fix]): SavedWord => ({ word: w.normalize('NFC'), say: everyTool(fix), where })), ...(l?.right ?? []).map((w): SavedWord => ({ word: w.normalize('NFC'), say: {}, where, right: true }))]).filter(w => letters(w.word));
}
/** The hard words that count for a video: the ones for every video, then of its channel, then its own. */
export function fixesOf(engine: string, skills: string, dir: string): Fixes { const out: Fixes = {}; for (const w of savedWords(engine, skills, dir)) if (!w.right) out[w.word] = { ...out[w.word], ...w.say }; return out; }
/** Words that you listened to and found right. */
export const rightWords = (engine: string, skills: string, dir: string): Set<string> => new Set(savedWords(engine, skills, dir).filter(w => w.right).map(w => letters(w.word)));
/** Letters with a dot can be written as one sign or as two. */
const DOTTED = [...Array.from({ length: 8 }, (_, i) => 0x958 + i), 0x929, 0x931, 0x934].map(c => String.fromCodePoint(c)), eitherWay = (w: string) => { let s = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); for (const c of DOTTED) s = s.replaceAll(c.normalize('NFD'), '\u0000').replaceAll(c, '\u0000').replaceAll('\u0000', `(?:${c}|${c.normalize('NFD')})`); return s; };
/** Finds whole words: "कल" is not in "कलम". */
const finder = (words: string[], how: string) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${words.sort((a, b) => b.length - a.length).map(eitherWay).join('|')})(?![\\p{L}\\p{M}\\p{N}])`, how), known = new WeakMap<Fixes, Map<string, { by: Map<string, string>; find: RegExp } | null>>(), single = new Map<string, RegExp>();
/** The words with the spelling that a tool needs. Without a tool only the spellings that all tools share. */
export function sayWords(words: string, fixes: Fixes, tool?: VoiceTool): string {
  const mine = known.get(fixes) ?? new Map(), id = tool ?? ''; known.set(fixes, mine); let x = mine.get(id);
  if (x === undefined) { const by = new Map<string, string>(); for (const [w, f] of Object.entries(fixes)) { const to = tool ? f[tool] : VOICE_TOOLS.every(t => f[t] && f[t] === f.libra) ? f.libra : undefined; if (to?.trim()) by.set(w.normalize('NFC'), to.trim()); } x = by.size ? { by, find: finder([...by.keys()], 'gu') } : null; mine.set(id, x); }
  return x ? words.replace(x.find, (m: string) => x.by.get(m.normalize('NFC')) ?? m) : words;
}
/** Is this whole word in the line? */
export function hasWord(line: string, word: string): boolean { let f = single.get(word); if (!f) { if (single.size > 2000) single.clear(); single.set(word, (f = finder([word.trim()], 'u'))); } return !!word.trim() && f.test(line); }
/** Saves a hard word, for every video or only for this one. Without "tool" it counts for all three. An empty "say" takes it away; "right" means: it sounds fine, stop asking. */
export function saveWord(file: string, word: string, o: { say?: string; tool?: VoiceTool; right?: boolean }): void {
  const b = wordsIn(file) ?? {}, words = (b.words ??= {}), key = Object.keys(words).find(k => letters(k) === letters(word)) ?? word.normalize('NFC').trim(), say = o.say?.trim() ?? '', rest = (b.right ?? []).filter(w => letters(w) !== letters(word));
  if (o.say !== undefined) { const f = o.tool ? { ...everyTool(words[key] ?? {}), [o.tool]: say } : say, left = typeof f === 'string' ? f : Object.fromEntries(Object.entries(f).filter(([, v]) => v)); if (typeof left === 'string' ? !left : !Object.keys(left).length) delete words[key]; else words[key] = left; } if (o.right) rest.push(word.normalize('NFC').trim());
  write(file, JSON.stringify({ _help: b._help ?? 'Words the voice says wrongly. Left: the word as written. Right: the spelling that sounds right, for all tools or for one ({"libra": "…"}). Captions still show the left side. "right": words that sound fine although the computer does not understand them.', ...b, words, ...(rest.length ? { right: rest } : { right: undefined }) }, null, 1) + '\n');
}

/** The feeling of a line: your own choice, else what Claude found in the script, else the mood in the film, else how this person usually speaks. */
export const feelingOf = (t: ToolsFile, l: VoiceLine, p?: Person, c?: Choice): string => { for (const f of [c?.feeling, c?.auto === 'normal' ? undefined : c?.auto, !c?.auto && l.mood ? t.moods[l.mood] : undefined, p?.feeling]) if (f && t.feelings[f]) return f; return 'normal'; };
/** Nobody thought about the feeling of this line yet: not you, not Claude, not the film. */
export const noFeeling = (t: ToolsFile, l: VoiceLine, c?: Choice): boolean => !(c?.feeling && t.feelings[c.feeling]) && !(c?.auto && t.feelings[c.auto]) && !(l.mood && t.moods[l.mood]);
/** What a tool gets for a line: the words with the marks of this tool, and the style (only Libra has one). "plain" is what somebody should hear. */
export function sayIt(t: ToolsFile, tool: VoiceTool, l: VoiceLine, p: Person | undefined, c: Choice | undefined, fixes: Fixes): { feeling: string; style: string; said: string; plain: string } {
  const feeling = feelingOf(t, l, p, c), how = t.feelings[feeling][tool] ?? '', own = c?.say?.trim() || l.say; let words = own || sayWords(l.text, fixes, tool);
  words = (tool === 'libra' ? words.replace(/\[[^\]]*\]/g, ' ') : words.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim(); const front = tool === 'libra' ? (how.match(/<[^>]+>/g) ?? []).join(' ') : how;
  return { feeling, style: tool === 'libra' ? how.replace(/<[^>]*>/g, '').trim() : '', said: [front, words].filter(Boolean).join(' '), plain: words.replace(/\[[^\]]*\]|<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() };
}
/** ElevenLabs counts every letter, sign and space, also the ones of a [tag]. */
export const priceOf = (said: string, rate = 1) => Math.ceil([...said].length * (rate > 0 ? rate : 1));
/** The part of the price that counts through Claude Code on this day: 0.5 while the offer runs, then 1. */
export const offerOn = (c: ThroughClaude | undefined, day = new Date()) => (c && c.part > 0 && `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}` <= c.until ? c.part : 1);

/** Woman or man, and how old: from your choice, from the box of the channel, or from the name (माँ, दादी, ड्राइवर). Empty when nothing tells it. */
export function aboutPerson(t: ToolsFile, who: string, box: Record<string, BoxPerson>, own?: Person): { sex: Sex; age: Age } {
  const words = who.split(/[\s,]+/), has = (k: keyof ToolsFile['words']) => { const l = t.words[k].split(' '); return words.some(w => l.includes(w)); }, b = Object.values(box).find(p => p.name === who) ?? Object.values(box).find(p => p.name?.split(/\s+/).some(w => w.length > 2 && words.includes(w)));
  const sex: Sex = own?.sex || (has('f') ? 'f' : has('m') ? 'm' : b?.look?.sex === 'f' ? 'f' : b?.look?.sex === 'm' ? 'm' : ''), a = b?.look?.age, age: Age = own?.age || (has('child') ? 'child' : has('old') ? 'old' : a === 'child' || a === 'old' ? a : a === 'teen' ? 'young' : a ? 'adult' : sex ? 'adult' : '');
  return { sex, age };
}
const AGES: Age[] = ['child', 'young', 'adult', 'old'];
/** A first cast: everybody gets a voice that fits, and as few people as possible share one. Who speaks most chooses first. */
export function suggest(people: { who: string; lines: number; sex: Sex; age: Age }[], voices: VoiceInfo[]): Record<string, Pick> {
  const used = new Map<string, number>(), out: Record<string, Pick> = {}, teller = (v: VoiceInfo) => /narrat|कथा/i.test(v.about) || /narrat/i.test(v.name);
  for (const p of [...people].sort((a, b) => b.lines - a.lines)) {
    const cost = (v: VoiceInfo) => Math.abs(AGES.indexOf(v.age || 'adult') - AGES.indexOf(p.age || 'adult')) * 2 + (used.get(v.id) ?? 0) * 3 + (p.who === NARRATOR ? (teller(v) ? -3 : 0) : teller(v) ? 1 : 0), best = p.sex ? voices.filter(v => v.sex === p.sex).sort((a, b) => cost(a) - cost(b))[0] : undefined;
    if (best) { used.set(best.id, (used.get(best.id) ?? 0) + 1); out[p.who] = { id: best.id, name: best.name, ...(best.rate && best.rate !== 1 ? { rate: best.rate } : {}) }; }
  }
  return out;
}

// ------------------------------------------------------------------ the book: people and choices
export const bookFile = (dir: string) => path.join(dir, 'voice', 'voices.json');
export function readBook(dir: string): Book {
  const s = text(bookFile(dir)); if (!s.trim()) return { people: {}, lines: {} }; let b: Partial<Book>; try { b = JSON.parse(s) as Partial<Book>; } catch (e) { throw new Error(`voice/voices.json has a mistake: ${(e as Error).message}`); } return { people: b.people ?? {}, lines: b.lines ?? {} };
}
export function writeBook(dir: string, b: Book) {
  const full = <T extends object>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== '' && x !== null))]).filter(([, v]) => Object.keys(v as object).length));
  write(bookFile(dir), JSON.stringify({ _help: 'Written by the page "Voices". people: one tool and one voice for each person. lines: the feeling and your choice for a line. "studio voice <video>" shows which line has which name.', people: full(b.people), lines: full(b.lines) }, null, 1) + '\n');
}

// ------------------------------------------------------------------ the tries
const takesDir = (dir: string) => path.join(dir, 'voice', 'takes'), takesFile = (dir: string) => path.join(takesDir(dir), 'takes.jsonl'), recorded = (dir: string) => path.join(dir, 'voice', 'recorded'), chosenFile = (dir: string) => path.join(recorded(dir), 'chosen.json');
const SOUND = /\.(mp3|wav|flac|ogg|m4a)$/i, REC_EXT = ['.wav', '.flac', '.mp3', '.ogg'];
export interface Kept { file: string; take: string; tool: Take['tool']; voice: string; name: string; feeling: string; who: string; text: string; seconds: number; credits: number; at: string }
export const readChosen = (dir: string): Record<string, Kept> => json<{ lines?: Record<string, Kept> }>(chosenFile(dir))?.lines ?? {};
/** Every try whose sound is there, oldest first. On another computer there are only the chosen ones. */
export function readTakes(dir: string, lines: VoiceLine[] = []): Take[] {
  const rows = new Map<string, Take>(), there = new Set(isDir(takesDir(dir)) ? (fs.readdirSync(takesDir(dir), { recursive: true }) as string[]).map(f => `voice/takes/${f.replace(/\\/g, '/')}`) : []), rec = new Set(isDir(recorded(dir)) ? fs.readdirSync(recorded(dir)) : []);
  for (const l of text(takesFile(dir)).split('\n')) if (l) try { const t = JSON.parse(l) as Take; rows.set(t.id, { ...rows.get(t.id), ...t }); } catch { /* half a row */ }
  const out = [...rows.values()].filter(t => t.key && !t.gone && there.has(t.file)), ids = new Set(out.map(t => t.id)), chosen = readChosen(dir);
  for (const [key, k] of Object.entries(chosen)) if (!ids.has(k.take) && rec.has(k.file)) out.push({ id: k.take, key, file: `voice/recorded/${k.file}`, tool: k.tool, voice: k.voice, name: k.name, feeling: k.feeling, text: k.text, said: k.text, seed: 0, seconds: k.seconds, credits: k.credits, took: 0, at: k.at, kept: true });
  const mine = new Set(Object.values(chosen).map(k => k.file)); for (const l of lines) if (l.id && l.part === 'film') { const f = REC_EXT.map(e => l.id + e).find(x => rec.has(x) && !mine.has(x)); if (f) out.push({ id: `file-${l.id}`, key: l.key, file: `voice/recorded/${f}`, tool: 'own', voice: 'own', name: 'Own recording', feeling: 'normal', text: l.text, said: l.text, seed: 0, seconds: 0, credits: 0, took: 0, at: '', kept: true }); }
  return out;
}
const row = (dir: string, r: Partial<Take> & { id: string }) => { fs.mkdirSync(takesDir(dir), { recursive: true }); fs.appendFileSync(takesFile(dir), JSON.stringify(r) + '\n'); };
/** Where the sound of a new try belongs. */
export const takePath = (key: string, id: string, ext: string) => { if (!/^[0-9a-f]{10}(-\d+)?$/.test(key) || !/^[a-z0-9]+$/.test(id) || !SOUND.test(`x${ext}`)) throw new Error('This line or sound has a wrong name.'); return `voice/takes/${key}/${id}${ext.toLowerCase()}`; };
export const addTake = (dir: string, t: Take) => row(dir, t);
export const patchTake = (dir: string, id: string, change: Partial<Take>) => row(dir, { ...change, id });

/** The sound that counts for a line: your own file, the one you chose, else the newest try with the tool and the voice of this person. */
export function chosenOf(l: VoiceLine, takes: Take[], p?: Person, c?: Choice): Take | null {
  const all = takes.filter(t => t.key === l.key), file = all.find(t => t.id.startsWith('file-')); if (file) return file; const pick = c?.pick ? all.find(t => t.id === c.pick) : undefined; if (pick) return pick;
  const voice = p?.use ? p.voices?.[p.use] : undefined, fit = voice ? all.filter(t => t.tool === p!.use && t.voice === voice.id) : [], sound = fit.filter(t => !broken(t)), last = sound.at(-1) ?? fit.at(-1); return last ? bestOf(fit, last) : p?.use ? null : all.findLast(t => t.kept) ?? null;
}
/** A try that is clearly bad: a long hole in it, or most of the words are wrong. */
export const broken = (t: Take) => !!t.check && (t.check.gap > 2.2 || (t.check.wrong !== null && t.check.wrong > 0.75));
/** How much the computer did not like in a try, 0 is nothing. "right" are words that you found right. */
export const faults = (t: Take, right: Set<string> = NONE): number => (!t.check ? 0 : (broken(t) ? 100 : 0) + (t.check.hints.includes('words') ? 10 : 0) + offWords(t, right).length * 3 + t.check.hints.filter(h => h !== 'words').length + (t.check.wrong ?? 0));
const NONE = new Set<string>();
/** The words that the computer did not hear, without the ones that you found right. */
export const offWords = (t: { check?: Check | null }, right: Set<string> = NONE): string[] => (t.check?.off ?? []).filter(w => !right.has(letters(w)));
/** A word that a tool could not say so that the computer understands it, in at least two tries and in most of them. "lines" are the ones with such a try. */
export interface HardWord { word: string; tool: VoiceTool; lines: string[]; tries: number }
export function hardWords(takes: Take[], fixes: Fixes, right: Set<string> = NONE): HardWord[] {
  const seen = new Map<string, HardWord & { all: number }>(), tokens = (s: string) => s.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  for (const t of takes) {
    if (t.tool === 'own' || !t.check?.off) continue; const tool = t.tool, off = new Set(offWords(t, right).map(letters)), got = t.said.replace(/\[[^\]]*\]|<[^>]*>/g, ' '), done = new Set<string>();
    const put = (word: string, bad: boolean) => { const k = `${tool} ${letters(word)}`, x = seen.get(k) ?? { word, tool, lines: [], tries: 0, all: 0 }; seen.set(k, x); x.all++; if (bad) { x.tries++; if (!x.lines.includes(t.key)) x.lines.push(t.key); } };
    // a word with another spelling counts as itself, and only the tries that had this spelling
    for (const [w, f] of Object.entries(fixes)) { const to = f[tool]; if (!to || !hasWord(t.text, w)) continue; for (const x of tokens(`${w} ${to}`)) done.add(letters(x)); if (hasWord(got, to) && !right.has(letters(w))) put(w, tokens(to).some(x => off.has(letters(x)))); }
    for (const [k, w] of new Map(tokens(got).map(x => [letters(x), x]))) if (!done.has(k)) put(w, off.has(k));
  }
  return [...seen.values()].filter(x => x.tries >= 2 && x.tries >= x.all * 0.6).sort((a, b) => b.lines.length - a.lines.length || b.tries - a.tries).map(x => ({ word: x.word, tool: x.tool, lines: x.lines, tries: x.tries }));
}
/** A line that was made again by itself has a row of tries. The best one counts, not the newest. A try that nobody listened to yet waits. */
export function bestOf(all: Take[], one: Take): Take { const id = one.first ?? one.id, row = all.filter(t => t.id === id || t.first === id), heard = row.filter(t => t.check); return row.length < 2 || !heard.length ? one : heard.reduce((a, b) => (faults(b) < faults(a) ? b : a)); }

export interface VoiceState { script: VoiceScript; lines: VoiceLine[]; takes: Take[]; book: Book; chosen: Map<string, Take>; kept: Record<string, Kept> }
export function voicesOf(dir: string, skills: string): VoiceState {
  const script = linesOf(dir, skills), lines = allLines(script), book = readBook(dir), takes = readTakes(dir, lines), chosen = new Map<string, Take>(), by = new Map<string, Take[]>(); for (const t of takes) { const l = by.get(t.key); if (l) l.push(t); else by.set(t.key, [t]); }
  for (const l of lines) { const t = chosenOf(l, by.get(l.key) ?? [], book.people[l.who], book.lines[l.key]); if (t) chosen.set(l.key, t); }
  return { script, lines, takes, book, chosen, kept: readChosen(dir) };
}
/** A chosen sound that the film does not have yet. */
export const isNew = (s: VoiceState, key: string) => { const t = s.chosen.get(key); return !!t && !t.id.startsWith('file-') && s.kept[key]?.take !== t.id; };

/** Copies the chosen sounds into voice/recorded, where the film finds them. Sounds of lines that do not exist any more go away; your own files stay. */
export function putIntoFilm(dir: string, skills: string): { put: number; ready: number; missing: VoiceLine[]; away: number } {
  const s = voicesOf(dir, skills), kept: Record<string, Kept> = {}, seen = new Set<string>(), missing: VoiceLine[] = [], gone: string[] = []; let put = 0, ready = 0; fs.mkdirSync(recorded(dir), { recursive: true });
  for (const l of s.lines) {
    if (seen.has(l.key)) continue; seen.add(l.key); const t = s.chosen.get(l.key), old = s.kept[l.key]; if (!t) { missing.push(l); continue; } ready++; if (t.id.startsWith('file-')) continue; if (!isNew(s, l.key)) { kept[l.key] = old; continue; }
    const file = l.key + path.extname(t.file).toLowerCase(), tmp = path.join(recorded(dir), `${file}.tmp`); fs.copyFileSync(path.join(dir, t.file), tmp); patient(() => fs.renameSync(tmp, path.join(recorded(dir), file))); if (old && old.file !== file) gone.push(old.file); put++;
    kept[l.key] = { file, take: t.id, tool: t.tool, voice: t.voice, name: t.name, feeling: t.feeling, who: l.who, text: l.text, seconds: t.seconds, credits: t.credits, at: t.at };
  }
  const now = new Set(Object.values(kept).map(k => k.file)); let away = 0; for (const [k, v] of Object.entries(s.kept)) if (!kept[k] && !now.has(v.file) && /^[0-9a-f]{10}/.test(v.file)) { gone.push(v.file); away++; }
  write(chosenFile(dir), JSON.stringify({ _help: 'Written by the page "Voices". Which tool and which voice made each sound in this folder.', lines: kept }, null, 1) + '\n');
  for (const f of new Set(gone)) if (!now.has(f)) try { patient(() => fs.rmSync(path.join(recorded(dir), f), { force: true })); } catch { /* somebody still reads it. Nothing points to it any more, so it does no harm */ }
  return { put, ready, missing, away };
}
/** For the film: the sound that was chosen for every line of film.json. */
export function filmSounds(dir: string, skills: string): Map<string, string> { const h = homeOf(dir), kept = readChosen(h.dir), out = new Map<string, string>(); if (!Object.keys(kept).length) return out; for (const [id, key] of filmKeys(dir, skills)) { const k = kept[key], f = k ? path.join(recorded(h.dir), k.file) : ''; if (f && fs.existsSync(f)) out.set(id, f); } return out; }
/** For the list of rights: how many lines each tool spoke. */
export function voiceSources(dir: string, skills: string): { tool: string; voice: string; lines: number }[] { const h = homeOf(dir), kept = readChosen(h.dir), n = new Map<string, { tool: string; voice: string; lines: number }>(); for (const key of filmKeys(dir, skills).values()) { const k = kept[key]; if (!k) continue; const id = `${k.tool} ${k.voice}`, x = n.get(id) ?? { tool: k.tool, voice: k.name, lines: 0 }; x.lines++; n.set(id, x); } return [...n.values()].sort((a, b) => b.lines - a.lines); }
/** For lists: how many lines a video has and how many of them have a sound for the film. */
export function voiceCount(dir: string, skills: string): { lines: number; ready: number } { const h = homeOf(dir), all = linesOf(h.dir, skills).groups.filter(g => g.part === h.part).flatMap(g => g.lines), kept = readChosen(h.dir), rec = new Set(isDir(recorded(h.dir)) ? fs.readdirSync(recorded(h.dir)) : []), own = h.dir === dir ? rec : new Set(isDir(recorded(dir)) ? fs.readdirSync(recorded(dir)) : []); return { lines: all.length, ready: all.filter(l => (kept[l.key] && rec.has(kept[l.key].file)) || (l.id && REC_EXT.some(e => own.has(l.id + e)))).length }; }
