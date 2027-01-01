// The page "Voices": every person gets one tool and one voice, every line can be tried in all three tools, and the chosen sounds go into the film.
// Libra and Maya 2 speak one line after the other on this computer (engine/voice/speak.py). ElevenLabs works only after a click with the price on it: Claude Code makes the lines (eleven-claude.ts), or the website itself with an API key (eleven.ts).
// What is waiting is not saved: after a restart nothing starts by itself, and above all nothing that costs credits.
// The same for every channel: Claude gives every line its feeling, the computer listens to every new sound and makes a free line with a wrong word again, and a hard word is repaired once for all videos.
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { askFeelings, countFeelings, putFeelings } from '../../engine/src/feelings.ts';
import * as T from '../../engine/src/takes.ts';
import { bestOf, chooseBest } from './best-voices.ts';
import { throwAway } from './bin.ts';
import { helper } from './chats.ts';
import * as claude from './claude.ts';
import { CLAUDE, ENGINE, SKILLS, SPEAKER, VIDEOS, elevenKey } from './config.ts';
import { Videos, diary } from './db.ts';
import { elevenAccount, elevenSpeak, elevenVoices, takeVoice } from './eleven.ts';
import * as eleven from './eleven-claude.ts';
import * as jobs from './jobs.ts';
import { changed } from './live.ts';
import { probe } from './media.ts';
import { ears, scanVideo } from './scan.ts';
import { shortsOn } from './tale.ts';
import { alone, videoDir } from './store.ts';
import { Problem, move, slash, wait } from './util.ts';
import { VOICE_TOOLS, creditsFor, unitFor, type Age, type BinItem, type ElevenAccount, type ElevenWay, type Sex, type VoiceLineRow, type VoicePage, type VoicePerson, type VoicePick, type VoicePlan, type VoiceTool, type VoiceTools, type VoiceTry } from '../shared/types.ts';

const free: Work[] = [], paid: Work[] = [], failed = new Map<string, string>(), halted = new Map<string, string>(), PAID_AT_ONCE = 2;
interface Work { video: string; key: string; who: string; tool: VoiceTool; voice: VoicePick; feeling: string; style: string; text: string; said: string; seed: number; price: number; /** Credits for one letter. */ unit: number; /** Who makes a paid line: Claude Code, or the website with a key. */ way: ElevenWay | null; now: boolean; again: boolean; /** It is being made, and a paid one is paid from here on. */ on: boolean; since: number; /** Made again by itself: the first try of this row. */ first?: string; /** No more tries after this one: you pressed Stop. */ last?: boolean }
let closing = false, reading = ''; if (CLAUDE) process.env.STUDIO_CLAUDE = CLAUDE; const nameOf = (w: { video: string; key: string; tool: VoiceTool }) => `${w.video} ${w.key} ${w.tool}`;

/** A mistake in voices.json or in the settings is a message for the page, not a crash. */
const open = <X>(work: () => X): X => { try { return work(); } catch (e) { throw e instanceof Problem ? e : new Problem((e as Error).message, 422); } };
const state = (id: string) => open(() => T.voicesOf(videoDir(id), SKILLS)), settings = () => open(() => T.readTools(ENGINE));
/** The hard words that count for a video. */
const wordsOf = (dir: string) => open(() => ({ fixes: T.fixesOf(ENGINE, SKILLS, dir), right: T.rightWords(ENGINE, SKILLS, dir), saved: T.savedWords(ENGINE, SKILLS, dir) }));
const patchBook = (id: string, change: (b: T.Book) => void) => alone(`voices:${id}`, async () => open(() => { const b = T.readBook(videoDir(id)); change(b); T.writeBook(videoDir(id), b); }));
const person = (b: T.Book, who: string) => (b.people[who] ??= {}), choice = (b: T.Book, key: string) => (b.lines[key] ??= {});
/** A Short has its voices on the page of its long video. */
export function homeOf(id: string): { id: string; part: string } { const h = T.homeOf(videoDir(id)); return { id: slash(path.relative(VIDEOS, h.dir)), part: h.part }; }
export const python = () => path.join(ENGINE, 'voice', '.venv', ...(process.platform === 'win32' ? ['Scripts', 'python.exe'] : ['bin', 'python']));
const helperThere = () => !!SPEAKER || (fs.existsSync(python()) && fs.existsSync(path.join(ENGINE, 'voice', 'speak.py')));

// ------------------------------------------------------------------ the three tools
const notConnected = (a?: ElevenAccount) => (a?.way ? '' : a?.link.busy ? 'Finish the sign-in in your browser first.' : a?.link.state === 'look' ? 'The connection is being checked. One moment.' : a?.key && !a.ok ? a.note : a?.link.state === 'bad' ? a.link.note : a?.link.state === 'sign' ? 'Sign in to ElevenLabs first.' : 'Connect ElevenLabs first.');
const whyNot = (id: VoiceTool, s: T.ToolsFile, a?: ElevenAccount) => (id === 'elevenlabs' ? notConnected(a) : T.missingFiles(ENGINE, id, s).length ? `It is not on this computer yet. Tell Claude: "install ${s.tools[id].name}".` : helperThere() ? '' : 'The Python voice tools are missing. See engine/docs/OFFICE-SETUP.md, part 3.');
export async function voiceTools(): Promise<VoiceTools> {
  const s = settings(), account = await eleven.account();
  return { tools: Object.fromEntries(VOICE_TOOLS.map(id => { const t = s.tools[id], w = whyNot(id, s, account); return [id, { id, name: t.name, about: t.about, paid: t.paid, ready: !w, why: w, memory: t.memory, voices: t.voices }]; })) as VoiceTools['tools'], feelings: Object.entries(s.feelings).map(([id, f]) => ({ id, name: f.name, weak: f.weak ?? [] })), account, checks: checksOff || (helperThere() ? '' : 'The Python voice tools are missing.') };
}
async function mustWork(tool: VoiceTool) { const s = settings(), w = whyNot(tool, s, tool === 'elevenlabs' ? await eleven.account() : undefined); if (w) throw new Problem(`${s.tools[tool].name} cannot be used now. ${w}`, 409); }

// ------------------------------------------------------------------ everything for the page
const pace: Partial<Record<VoiceTool, number>> = {}, lettersOf = (s: string) => T.letters(s).length;
/** About how long this list takes: the lines, and loading each voice tool once. */
const secondsFor = (l: Pick<Work, 'tool' | 'said'>[]) => l.reduce((n, w) => n + lettersOf(w.said) * (pace[w.tool] ?? settings().tools[w.tool].work), 0) + [...new Set(l.map(w => w.tool))].filter(t => t !== 'elevenlabs' && speaker?.what !== t).length * 15;
function tryRow(id: string, l: T.VoiceLine, t: T.Take, right: Set<string>): VoiceTry { return { id: t.id, path: `${id}/${t.file}`, tool: t.tool, voice: t.voice, name: t.name, feeling: t.feeling, said: t.said, otherText: t.text !== l.text, seconds: t.seconds, credits: t.credits, at: t.at, kept: !!t.kept, check: t.check ? { ...t.check, off: T.offWords(t, right) } : null, bad: T.broken(t), auto: !!t.first }; }
const bare = (said: string) => said.replace(/\[[^\]]*\]|<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
/** What the tool would say differently today: the line got a new feeling, or one of its words another spelling. A sound that you found good stays as it is. */
function oldOf(set: T.ToolsFile, l: T.VoiceLine, t: T.Take | undefined, p: T.Person | undefined, c: T.Choice | undefined, fixes: T.Fixes): VoiceLineRow['old'] {
  if (!t || t.tool === 'own' || c?.ok === t.id) return []; const now = T.sayIt(set, t.tool, l, p, c, fixes), was = bare(t.said), other = t.text === l.text ? now.plain !== was : T.letters(now.plain) !== T.letters(was); return [...(now.feeling === t.feeling ? [] : ['feeling' as const]), ...(other && !t.kept ? ['words' as const] : [])];
}
export async function voicePage(id: string): Promise<VoicePage> {
  const h = homeOf(id), v = await Videos.findById(h.id).select('yes').lean(); if (h.id !== id && v) return { ...EMPTY, video: id, home: h.id, part: shortsOn(h.id) ? h.part : 'film' };
  const s = state(id), set = settings(), account = await eleven.account(), dir = videoDir(id), { fixes, right, saved } = wordsOf(dir), box = T.boxPeople(SKILLS, id.split('/')[0]), by = Map.groupBy(s.takes, t => t.key), lines: Record<string, VoiceLineRow> = {}, people = new Map<string, VoicePerson>(), counted = new Set<string>(); listenTo(id, s.takes);
  for (const l of s.lines) {
    if (lines[l.key]) continue; const p = s.book.people[l.who], c = s.book.lines[l.key], say = T.sayIt(set, 'elevenlabs', l, p, c, fixes), chosen = s.chosen.get(l.key), all = by.get(l.key) ?? [], busy: VoiceLineRow['busy'] = {}, bad: VoiceLineRow['failed'] = {};
    for (const w of [...free, ...paid]) if (w.video === id && w.key === l.key && busy[w.tool] !== 'working') busy[w.tool] = w.on ? 'working' : 'waiting'; for (const t of VOICE_TOOLS) { const f = failed.get(nameOf({ video: id, key: l.key, tool: t })); if (f) bad[t] = f; }
    lines[l.key] = { key: l.key, who: l.who, text: l.text, id: l.id ?? '', feeling: say.feeling, ownFeeling: !!c?.feeling, flat: T.noFeeling(set, l, c), old: oldOf(set, l, chosen, p, c, fixes), say: c?.say ?? '', tries: all.map(t => tryRow(id, l, t, right)), chosen: chosen?.id ?? null, only: !!c?.only, mark: chosen && c?.ok === chosen.id ? 'ok' : chosen && c?.bad === chosen.id ? 'bad' : '', inFilm: !!chosen && !T.isNew(s, l.key), busy, failed: bad, asked: [...free, ...paid].filter(w => w.video === id && w.key === l.key).map(w => w.voice.id), letters: T.priceOf(say.said), price: creditsFor(T.priceOf(say.said), p?.voices?.elevenlabs, account) };
    let r = people.get(l.who); if (!r) people.set(l.who, (r = { who: l.who, lines: 0, letters: 0, ...T.aboutPerson(set, l.who, box, p), feeling: p?.feeling ?? 'normal', use: p?.use ?? null, voices: p?.voices ?? {}, made: { libra: 0, maya: 0, elevenlabs: 0 }, ready: 0, best: bestOf(id, l.who) }));
    r.lines++; r.letters += [...l.text].length; if (chosen) r.ready++; for (const t of VOICE_TOOLS) { const mine = r.voices[t]?.id; if (mine && all.some(x => x.tool === t && x.voice === mine && !T.broken(x))) r.made[t]++; } counted.add(l.key);
  }
  const keys = [...counted], mine = free.filter(w => w.video === id), now = mine.find(w => w.on), left = secondsFor(mine);
  return { video: id, home: null, part: h.part, from: s.script.from, yes: v?.yes.story.state === 'yes', groups: s.script.groups.map(g => ({ part: g.part, id: g.id, name: g.name, keys: g.lines.map(l => l.key) })), lines, people: [...people.values()].sort((a, b) => b.lines - a.lines),
    work: { free: mine.length, paid: paid.filter(w => w.video === id).length, claude: paid.filter(w => w.video === id && w.way === 'claude').length, step: eleven.stepNow(flowOf(id)), stopped: halted.get(id) ?? '', tools: [...new Set([...(now ? [now.tool] : []), ...mine.map(w => w.tool)])], seconds: mine.length ? Math.max(3, Math.round(left - (now ? (Date.now() - now.since) / 1000 : 0))) : null, holds: mine.length ? holds : '', again: mine.filter(w => w.first).length, hears: toHear.filter(x => x.video === id).length + (hearing === id ? 1 : 0) },
    film: { ready: keys.filter(k => lines[k].inFilm).length, news: keys.filter(k => lines[k].chosen && !lines[k].inFilm).length, missing: keys.filter(k => !lines[k].chosen).length }, spent: s.takes.reduce((n, t) => n + (t.credits || 0), 0),
    feelings: { missing: keys.filter(k => lines[k].flat).length, reading: reading === id }, words: { hard: T.hardWords(s.takes.filter(t => counted.has(t.key)), fixes, right), saved: saved.map(w => ({ ...w, right: !!w.right, lines: keys.filter(k => T.hasWord(lines[k].text, w.word)).length })) } };
}
const EMPTY: VoicePage = { video: '', home: null, part: 'film', from: '', yes: false, groups: [], lines: {}, people: [], work: { free: 0, paid: 0, claude: 0, step: '', stopped: '', tools: [], seconds: null, holds: '', again: 0, hears: 0 }, film: { ready: 0, news: 0, missing: 0 }, spent: 0, feelings: { missing: 0, reading: false }, words: { hard: [], saved: [] } };

// ------------------------------------------------------------------ people
interface Wish { use?: VoiceTool; voice?: { tool: VoiceTool; id: string; name: string; rate: number; owner: string }; sex?: Sex; age?: Age; feeling?: string }
const isPerson = (id: string, who: string) => { if (!state(id).lines.some(l => l.who === who)) throw new Problem('This person does not speak in this video.', 404); };
export async function setPerson(id: string, who: string, p: Wish) {
  isPerson(id, who); const s = settings(); if (p.feeling && !s.feelings[p.feeling]) throw new Problem('This feeling does not exist.'); let v = p.voice; if (v && v.tool !== 'elevenlabs' && !s.tools[v.tool].voices.some(x => x.id === v!.id)) throw new Problem('This voice does not exist.');
  if (v?.tool === 'elevenlabs' && v.owner) v = { ...v, id: await takeVoice(v.owner, v.id, v.name) };
  const { lines } = state(id); await patchBook(id, b => { const x = person(b, who); if (p.sex !== undefined) x.sex = p.sex; if (p.age !== undefined) x.age = p.age; if (p.feeling !== undefined) x.feeling = p.feeling === 'normal' ? undefined : p.feeling; if (v) (x.voices ??= {})[v.tool] = { id: v.id, name: v.name, ...(v.rate !== 1 ? { rate: v.rate } : {}) }; if (p.use) x.use = p.use; else if (v && !x.use) x.use = v.tool; if (p.use || v) oneVoice(lines, b, who); }); changed('Voices');
}
/** One person, one voice: old choices of single lines go, except the ones that you made on purpose for only one line. */
function oneVoice(lines: T.VoiceLine[], b: T.Book, who: string) { for (const l of lines) if (l.who === who && b.lines[l.key]?.pick && !b.lines[l.key].only) delete b.lines[l.key].pick; }
/** The voices of ElevenLabs: with a key from their server, else the ones that Claude found. */
export const elevenList = async (q: Parameters<typeof elevenVoices>[0]): ReturnType<typeof elevenVoices> => (elevenKey() && (await elevenAccount()).ok ? elevenVoices(q) : { voices: eleven.foundVoices(q), more: false });
/** Claude looks for voices in ElevenLabs that fit: for one person, or for everybody who has none yet. Then it names the best three. */
export async function findVoices(id: string, who: string, wish: string) { const { people, lines } = await voicePage(id), some = who ? people.filter(p => p.who === who) : people.filter(p => !p.voices.elevenlabs), h = helper('voices', id, await titleOf(id), eleven.ROOM), r = await eleven.find((some.length ? some : people).map(p => ({ who: p.who, sex: p.sex, age: p.age, lines: Object.values(lines).filter(l => l.who === p.who).slice(0, who ? 5 : 2).map(l => l.text) })), wish, h).catch(e => { h.failed((e as Error).message); throw e; }); h.done(r.found ? `${r.found} voices found` : r.note); if (r.found) await bestVoices(id, who, wish).catch(() => 0); return r; }
let comparing = false; const titleOf = async (id: string) => (await Videos.findById(id).select('title').lean())?.title ?? id;
/** Claude compares the voices that were found already with this person (or with everybody who has none yet) and names the best three. Gives back for how many people something fits. */
export async function bestVoices(id: string, who: string, wish = ''): Promise<number> {
  const { people, lines } = await voicePage(id), some = who ? people.filter(p => p.who === who) : people.filter(p => !p.voices.elevenlabs), voices = eleven.foundVoices({ search: '', sex: '', age: '' }); if (who && !some.length) throw new Problem('This person is not in the script any more.', 404); if (!voices.some(v => v.hindi)) throw new Problem('Let Claude find voices first.', 409); if (comparing) throw new Problem('Claude is comparing voices already. One moment.', 409);
  comparing = true; const h = helper('best', id, await titleOf(id)); try { const n = await chooseBest(id, videoDir(id), some, people, Object.values(lines), voices, settings().tools.elevenlabs.claude?.finder ?? 'sonnet', wish, h); if (n) h.done(`For ${n} ${n === 1 ? 'person' : 'people'}`); else h.drop(); return n; } catch (e) { h.failed((e as Error).message); throw e instanceof Problem ? e : new Problem((e as Error).message, 502); } finally { comparing = false; changed('Voices'); }
}
/** Who has no voice in this tool yet gets one that fits. With "all" everybody speaks with this tool from now on, else only who had no tool at all. Gives back the people for whom nothing fits. */
export async function castAll(id: string, tool: VoiceTool, all: boolean): Promise<string[]> {
  if (tool === 'elevenlabs') await mustWork(tool); const page = await voicePage(id), voices = tool === 'elevenlabs' ? (await elevenList({ where: 'mine', search: '', sex: '', age: '', page: 0 })).voices.filter(v => v.hindi) : settings().tools[tool].voices, need = page.people.filter(p => !p.voices[tool]), got = T.suggest(need, voices), without = need.filter(p => !got[p.who]).map(p => p.who);
  const { lines } = state(id); await patchBook(id, b => { for (const p of page.people) { const x = person(b, p.who); if (got[p.who]) (x.voices ??= {})[tool] = got[p.who]; if (x.voices?.[tool] && x.use !== tool && (all || !x.use)) { x.use = tool; oneVoice(lines, b, p.who); } } }); changed('Voices'); return without;
}

// ------------------------------------------------------------------ lines
export async function setLine(id: string, key: string, p: { feeling?: string | null; say?: string; pick?: string; how?: 'line' | 'person' }) {
  const s = state(id), l = s.lines.find(x => x.key === key); if (!l) throw new Problem('This line is not in the script any more.', 404); if (p.feeling && !settings().feelings[p.feeling]) throw new Problem('This feeling does not exist.'); const t = p.pick ? s.takes.find(x => x.id === p.pick && x.key === key) : undefined; if (p.pick && !t) throw new Problem('This try does not exist any more.', 404); if (t) decided.add(t.first ?? t.id);
  await patchBook(id, b => {
    const c = choice(b, key), who = person(b, l.who); if (p.feeling !== undefined) c.feeling = p.feeling ?? undefined; if (p.say !== undefined) c.say = p.say.trim() && p.say.trim() !== l.text ? p.say.trim() : undefined; if (!t) return; c.pick = t.id; c.only = undefined; if (t.tool === 'own') { c.only = true; return; }
    const same = who.use === t.tool && who.voices?.[t.tool]?.id === t.voice; if (same) return; if (p.how === 'line') { c.only = true; return; } who.use = t.tool; const old = who.voices?.[t.tool]; if (old?.id !== t.voice) (who.voices ??= {})[t.tool] = { id: t.voice, name: t.name, ...(t.rate ? { rate: t.rate } : {}) }; oneVoice(s.lines, b, l.who); choice(b, key).pick = t.id;
  }); changed('Voices');
}
/** Your ear decides: good, not good, or not decided. It counts for the sound that is chosen now. */
export async function mark(id: string, keys: string[], what: 'ok' | 'bad' | '') { const s = state(id); await patchBook(id, b => { for (const k of keys) { const t = s.chosen.get(k); if (!t) continue; const c = choice(b, k); if (what === 'ok' && !t.id.startsWith('file-')) c.pick = t.id; c.ok = what === 'ok' ? t.id : undefined; c.bad = what === 'bad' ? t.id : undefined; } }); changed('Voices'); }
/** Into the bin, from where it can come back: a try may have cost credits. */
export async function throwTry(id: string, key: string, tryId: string): Promise<BinItem> {
  const s = state(id), l = s.lines.find(x => x.key === key), t = s.takes.find(x => x.id === tryId && x.key === key); if (!t || t.kept) throw new Problem(t ? 'This sound is in the film. Choose another one first.' : 'This try is gone already.', 409); const r = await throwAway('file', `${id}/${t.file}`, `${l?.who ?? 'Voice'}: ${(l?.text ?? t.text).slice(0, 60)}`); changed('Voices'); return r;
}
/** Your own voice, or a sound that was made somewhere else. */
export async function addOwn(id: string, key: string, name: string, save: (file: string) => Promise<void>) {
  const s = state(id), l = s.lines.find(x => x.key === key), dir = videoDir(id), nr = T.takeId(), to = open(() => T.takePath(key, nr, path.extname(name))), tmp = path.join(dir, to.replace(/(\.\w+)$/, '.part$1')); if (!l) throw new Problem('This line is not in the script any more.', 404); await fs.promises.mkdir(path.dirname(tmp), { recursive: true });
  try { await save(tmp); const m = await probe(tmp); if (!m.audio || m.duration < 0.1 || m.duration > 120) throw new Problem('There is no spoken line in this file.', 415); await move(tmp, path.join(dir, to)); T.addTake(dir, { id: nr, key, file: to, tool: 'own', voice: 'own', name: 'Own recording', feeling: 'normal', text: l.text, said: l.text, seed: 0, seconds: Math.round(m.duration * 100) / 100, credits: 0, took: 0, at: new Date().toISOString() }); } finally { await fs.promises.rm(tmp, { force: true }); }
  await setLine(id, key, { pick: nr, how: 'line' });
}
export async function intoFilm(id: string) { if (Object.keys(state(id).book.people).length === 0 && !state(id).chosen.size) throw new Problem('There is no voice yet.', 409); const r = await alone(`voices:${id}`, async () => open(() => T.putIntoFilm(videoDir(id), SKILLS))); await scanVideo(id); for (const s of await Videos.find({ parent: id }).select('_id').lean()) await scanVideo(s._id); if (r.put) await diary('voice', `${r.put} ${r.put === 1 ? 'voice' : 'voices'} put into the film`, id); changed('Voices'); return { put: r.put, ready: r.ready, missing: r.missing.length }; }

// ------------------------------------------------------------------ feelings: Claude reads the whole script. It uses your own login and no credits.
/** Every line without a feeling gets one; with "all" also the ones that Claude did before. What you chose yourself stays. */
export async function setFeelings(id: string, all: boolean): Promise<{ lines: number; missing: number; text: string }> {
  if (homeOf(id).id !== id) throw new Problem('The voices of a Short are on the page of its long video.', 409); if (reading) throw new Problem(reading === id ? 'Claude is reading this script already.' : 'Claude is reading the script of another video right now. Wait a moment.', 409); notNow(id, 'Claude is changing the script of this video right now. Wait until it is done.');
  reading = id; changed('Voices'); const h = helper('feelings', id, await titleOf(id).catch(() => id));
  try { const r = await askFeelings(ENGINE, SKILLS, videoDir(id), { all, chat: h }); let n = 0; await patchBook(id, b => { n = putFeelings(b, r.lines); }); if (r.asked) h.done(`${n} ${n === 1 ? 'line' : 'lines'} got a feeling`); else h.drop(); return { lines: n, missing: r.asked - Object.keys(r.lines).length, text: countFeelings(settings(), r.lines) }; }
  catch (e) { h.failed((e as Error).message); throw e instanceof Problem ? e : new Problem((e as Error).message, 502); } finally { reading = ''; changed('Voices', 'Tales'); }
}
export const reads = (id: string) => reading === id;
const notNow = (id: string, why: string) => { const t = claude.workOn(id); if (t && ['story', 'change', 'go'].includes(t.kind)) throw new Problem(why, 409); };

// ------------------------------------------------------------------ hard words: repaired once, right in every video
/** "say" is the spelling that sounds right (empty: as it is written), "right" means that it sounds fine already. Gives back the lines of this video that sound different now. */
export async function saveWord(id: string, o: { word: string; say?: string; tool?: VoiceTool; right?: boolean; here: boolean }): Promise<{ lines: string[] }> {
  if (!T.letters(o.word)) throw new Problem('Write the word first.'); if (o.say && !T.letters(o.say)) throw new Problem('Write how the word sounds, in letters.'); const dir = videoDir(id); await alone('words', async () => open(() => T.saveWord(o.here ? T.ownWordsFile(dir) : T.wordsFile(ENGINE), o.word, o))); changed('Voices'); if (o.say === undefined) return { lines: [] };
  const s = state(id), set = settings(), { fixes } = wordsOf(dir); return { lines: [...new Set(s.lines.filter(l => T.hasWord(l.text, o.word) && oldOf(set, l, s.chosen.get(l.key), s.book.people[l.who], s.book.lines[l.key], fixes).includes('words')).map(l => l.key))] };
}

// ------------------------------------------------------------------ making lines
export interface Order { keys: string[]; tool: VoiceTool; voice?: VoicePick; /** The voice is still in the library of this person. */ owner?: string; again: boolean; /** Only count, make nothing. */ dry?: boolean; /** The price that was on the button. */ price?: number }
/** Puts lines on the list. A line that this voice has spoken already is left out, unless it is asked again. */
export const make = (id: string, o: Order): Promise<VoicePlan> => alone(`make:${id}`, () => order(id, o));
async function order(id: string, o: Order): Promise<VoicePlan> {
  if (homeOf(id).id !== id) throw new Problem('The voices of a Short are on the page of its long video.', 409); const s = state(id), set = settings(), { fixes } = wordsOf(videoDir(id)), tool = set.tools[o.tool], account = tool.paid ? await eleven.account() : null, list: Work[] = [], noVoice = new Set<string>(), seen = new Set<string>(); if (o.voice && !tool.paid && !tool.voices.some(v => v.id === o.voice!.id)) throw new Problem('This voice does not exist.');
  for (const l of s.lines) {
    if (!o.keys.includes(l.key) || seen.has(l.key)) continue; seen.add(l.key); const p = s.book.people[l.who], voice = o.voice ?? p?.voices?.[o.tool]; if (!voice) { noVoice.add(l.who); continue; } const say = T.sayIt(set, o.tool, l, p, s.book.lines[l.key], fixes), all = s.takes.filter(t => t.key === l.key), had = all.filter(t => t.tool === o.tool && t.voice === voice.id);
    if (!o.again && had.some(t => !T.broken(t))) continue; const same = [...free, ...paid].find(w => w.video === id && w.key === l.key && w.tool === o.tool && w.voice.id === voice.id); if (same && (same.on || !same.first)) continue; if (same && !o.dry) off(free, same);
    list.push({ video: id, key: l.key, who: l.who, tool: o.tool, voice, feeling: say.feeling, style: say.style, text: l.text, said: say.said, seed: tool.paid ? Math.floor(Math.random() * 4294967295) : had.length + 1, price: account ? creditsFor(T.priceOf(say.said), voice, account) : 0, unit: account ? unitFor(voice, account) : 0, way: account?.way ?? null, now: o.keys.length === 1, again: o.again, on: false, since: 0 });
  }
  const price = list.reduce((n, w) => n + w.price, 0), left = account?.left ?? null, plan: VoicePlan = { lines: list.length, price, left, noVoice: [...noVoice], seconds: tool.paid ? null : Math.round(secondsFor(list)) }; if (o.dry || !list.length) return plan;
  await mustWork(o.tool); if (tool.paid) notNow(id, 'Claude is changing the script of this video right now. Wait until it is done, or you pay for lines that change.'); const open0 = paid.reduce((n, w) => n + w.price, 0);
  if (tool.paid) { if (o.price !== price) throw new Problem(`This costs ${price} credits now. Press again if that is okay.`, 409, { price }); if (left !== null && left < price + open0) throw new Problem(`This needs ${price} credits, but only ${Math.max(0, left - open0)} are left.`, 402); if (list.some(w => [...w.said].length > 2000)) throw new Problem('One of these lines is too long for ElevenLabs (more than 2,000 letters).'); }
  if (tool.paid && o.voice && o.owner) { const own = await takeVoice(o.owner, o.voice.id, o.voice.name); for (const w of list) w.voice = { ...w.voice, id: own }; }
  for (const w of list) failed.delete(nameOf(w)); halted.delete(id); (tool.paid ? paid : free).push(...list); changed('Voices'); if (tool.paid) { runPaid(); void runClaude().catch(e => { console.error(e); }); } else void runFree().catch(e => { console.error(e); }); return plan;
}
/** Takes everything that waits off the list. A line that is being made right now is finished. */
export function stop(id: string) { for (const l of [free, paid]) for (let i = l.length - 1; i >= 0; i--) if (l[i].video === id && !l[i].on) l.splice(i, 1); for (const w of [...free, ...ours.values()]) if (w.video === id) w.last = true; eleven.nudge(); changed('Voices'); }
export const working = (id: string) => [...free, ...paid].some(w => w.video === id);
const off = (l: Work[], w: Work) => { const i = l.indexOf(w); if (i >= 0) l.splice(i, 1); };
/** A whole list ends for one reason, like no credits or no memory. The reason stands once above everything, and only the line that met it is marked. */
const halt = (l: Work[], rest: Work[], why: string) => { for (const w of rest) { halted.set(w.video, why); off(l, w); } };

/** A new sound is there: write it down. After "again" it takes the place of the old one. */
async function keep(w: Work, t: Pick<T.Take, 'id' | 'file' | 'seconds' | 'credits' | 'took' | 'seed'>) {
  const dir = videoDir(w.video), take: T.Take = { ...t, key: w.key, tool: w.tool, voice: w.voice.id, name: w.voice.name, feeling: w.feeling, text: w.text, said: w.said, at: new Date().toISOString(), ...(w.voice.rate ? { rate: w.voice.rate } : {}), ...(w.first ? { first: w.first } : {}) }; T.addTake(dir, take); failed.delete(nameOf(w)); if (w.way === null && !settings().tools[w.tool].paid) ours.set(take.id, w);
  const s = state(w.video), pick = s.takes.find(x => x.id === s.book.lines[w.key]?.pick); if (pick && w.again && pick.tool === w.tool && pick.voice === w.voice.id) await patchBook(w.video, b => { choice(b, w.key).pick = take.id; }); listenTo(w.video, [take]); changed('Voices');
}

// ------------------------------------------------------------------ the helper program: one for speaking, one for listening
type Answer = { ready?: boolean; /** It did not even start. */ never?: boolean; ok?: boolean; error?: string; seconds?: number; took?: number; seed?: number } & Partial<T.Check>;
class Helper {
  what: string; dead = false; private child: ChildProcess; private hears: ((a: Answer) => void) | null = null; private tail = ''; private first: Promise<Answer>;
  constructor(what: string) {
    this.what = what; const [cmd, ...args] = SPEAKER ? [process.execPath, SPEAKER, what] : [python(), '-B', path.join(ENGINE, 'voice', 'speak.py'), what]; this.child = spawn(cmd, args, { cwd: ENGINE, windowsHide: true, detached: jobs.GROUP, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, PYTHONUTF8: '1' } });
    try { if (this.child.pid) os.setPriority(this.child.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* not important */ }
    readline.createInterface({ input: this.child.stdout! }).on('line', l => { let a: Answer; try { a = JSON.parse(l) as Answer; } catch { return; } this.hears?.(a); }); this.child.stderr!.setEncoding('utf8').on('data', d => { this.tail = (this.tail + d).slice(-1500); }); this.child.stdin!.on('error', () => {});
    const end = (why: string) => { if (this.dead) return; this.dead = true; this.hears?.({ ready: false, ok: false, error: why }); }; this.child.on('error', e => end(e.message)); this.child.on('close', code => end(/MemoryError|bad_alloc|Unable to allocate/i.test(this.tail) || ((code === null || code === 137) && !/10 minutes/.test(this.tail)) ? 'The memory of this computer was full. Close some programs and try again.' : this.tail.trim().split('\n').at(-1) || `The program stopped (${code}).`)); this.first = this.answer();
  }
  private answer() { return new Promise<Answer>(ok => { if (this.dead) { ok({ ok: false, ready: false, error: 'The program stopped.' }); return; } this.hears = a => { this.hears = null; ok(a); }; }); }
  async ask(job: object): Promise<Answer> { const r = await this.first; if (!r.ready || this.dead) return { ok: false, never: true, error: r.error ?? 'The program stopped.' }; const a = this.answer(), slow = setTimeout(() => { this.tail = 'It took more than 10 minutes and was stopped.'; void this.stop(); }, 600_000); this.child.stdin!.write(JSON.stringify(job) + '\n'); try { return await a; } finally { clearTimeout(slow); } }
  end() { if (this.dead) return; this.child.stdin!.end(); setTimeout(() => { if (!this.dead) void jobs.kill(this.child); }, 1500).unref(); }
  async stop() { if (!this.dead) await jobs.kill(this.child); }
}
let speaker: Helper | null = null, checker: Helper | null = null, speaking = false, checking = false, holds = '', checksOff = '', rest: NodeJS.Timeout | null = null, restCheck: NodeJS.Timeout | null = null;
/** Making pictures needs all the power of this computer, so long lists of voices wait. One single line that you clicked goes on. */
const engineWorks = () => !!jobs.working() || claude.drawing();
const later = () => { if (rest) clearTimeout(rest); rest = setTimeout(() => { if (!speaking) { speaker?.end(); speaker = null; } }, 240_000); rest.unref(); };
let crashes = 0;
async function runFree() {
  if (speaking || closing) return; speaking = true; crashes = 0;
  try {
    while (!closing) {
      const w = free.find(x => x.now) ?? free.find(x => x.tool === speaker?.what) ?? free[0]; if (!w) break;
      if (!w.now && engineWorks()) { if (!holds) { holds = 'The engine is making pictures. The voices go on afterwards.'; speaker?.end(); speaker = null; changed('Voices'); } await wait(1000); continue; } holds = '';
      w.on = true; w.since = Date.now(); changed('Voices'); const bad = await speakFree(w).catch(e => ({ why: (e as Error).message, all: false })); off(free, w);
      if (bad) { if (!w.first) failed.set(nameOf(w), bad.why); if (bad.all) halt(free, free.filter(f => f.tool === w.tool), bad.why); } changed('Voices');
    }
  } finally { speaking = false; holds = ''; later(); }
}
async function speakFree(w: Work): Promise<{ why: string; all: boolean } | null> {
  const dir = videoDir(w.video), info = settings().tools[w.tool]; if (speaker && (speaker.what !== w.tool || speaker.dead)) { speaker.end(); speaker = null; }
  if (!speaker) { const gb = os.freemem() / 1e9; if (!SPEAKER && gb < info.memory) return { why: `${info.name} needs ${info.memory} GB of free memory. Now ${gb.toFixed(1)} GB are free. Close some programs and try again.`, all: true }; speaker = new Helper(w.tool); }
  const id = T.takeId(), file = T.takePath(w.key, id, '.flac'), a = await speaker.ask({ id, text: w.said, voice: w.voice.id, style: w.style, seed: w.seed, out: path.join(dir, file) });
  if (!a.ok) { const died = speaker.dead; if (died) { speaker = null; crashes++; } return { why: `${info.name} could not speak this line. ${a.error ?? ''}`.trim(), all: !!a.never || (died && crashes > 1) }; } crashes = 0;
  const n = Math.max(1, lettersOf(w.said)); pace[w.tool] = (pace[w.tool] ?? (a.took ?? 0) / n) * 0.7 + ((a.took ?? 0) / n) * 0.3; await keep(w, { id, file, seconds: a.seconds ?? 0, credits: 0, took: a.took ?? 0, seed: a.seed ?? w.seed }); return null;
}
let paying = 0;
function runPaid() {
  while (paying < PAID_AT_ONCE && !closing) {
    const w = paid.find(x => !x.on && x.way === 'key'); if (!w) return; w.on = true; w.since = Date.now(); paying++; changed('Voices');
    void speakPaid(w).catch((e: Problem) => { const no = (e.extra as { eleven?: number } | undefined)?.eleven, all = no === 401 || no === 402 || no === 403 || /credits/.test(e.message); failed.set(nameOf(w), e.message); off(paid, w); if (all) halt(paid, paid.filter(p => !p.on && p.way === 'key'), e.message); })
      .then(async () => { off(paid, w); if (!paid.some(x => !x.on && x.way === 'key')) { await elevenAccount(true); changed('VoiceTools'); } }).catch(() => {}).finally(() => { paying--; changed('Voices'); runPaid(); });
  }
}
async function speakPaid(w: Work) {
  const s = settings().tools.elevenlabs, r = await elevenSpeak({ text: w.said, voice: w.voice.id, seed: w.seed, model: s.model ?? 'eleven_v4', format: s.format ?? 'mp3_44100_128', stability: s.stability ?? 0.5 }), dir = videoDir(w.video), id = T.takeId(), file = T.takePath(w.key, id, '.mp3'), abs = path.join(dir, file);
  await fs.promises.mkdir(path.dirname(abs), { recursive: true }); await fs.promises.writeFile(`${abs}.tmp`, r.sound); await move(`${abs}.tmp`, abs); const m = await probe(abs).catch(() => null); await keep(w, { id, file, seconds: Math.round((m?.duration ?? 0) * 100) / 100, credits: r.credits ?? w.price, took: Math.round((Date.now() - w.since) / 100) / 10, seed: w.seed });
}
/** The other way: Claude Code makes the lines, some of one video at a time. Every line that is done leaves the list at once. */
let making = false; /** The name of the work on elevenlabs.io, so you find the sounds there too. */ const flowOf = (video: string) => `Voices ${video.split('/')[1]}`;
async function runClaude() {
  if (making || closing) return; making = true;
  try {
    while (!closing) {
      const next = paid.find(w => w.way === 'claude' && !w.on); if (!next) break; const pack = paid.filter(w => w.way === 'claude' && !w.on && w.video === next.video).slice(0, eleven.packSize()), single = paid.filter(w => w.way === 'claude').length === 1;
      const h = helper('lines', next.video, await titleOf(next.video).catch(() => next.video), eleven.ROOM), r = await eleven.speak(flowOf(next.video), pack.map(w => ({ say: w.said, voice: w.voice.id, price: w.price, unit: w.unit, wanted: () => paid.includes(w) && !closing, begun: () => { w.on = true; w.since = Date.now(); changed('Voices'); }, got: s => keepSound(w, s) })), h).catch(e => ({ all: (e as Error).message, idle: pack.map(() => true), why: pack.map(() => (e as Error).message) }));
      const good = r.why.filter(x => !x).length; if (good || !r.all) h.done(`${good} of ${pack.length} lines are there`); else h.failed(r.all);
      pack.forEach((w, i) => { if (r.why[i] && paid.includes(w)) { if (r.all && r.idle[i] && !single) halted.set(w.video, r.all); else failed.set(nameOf(w), r.why[i]); } off(paid, w); }); if (r.all) halt(paid, paid.filter(x => x.way === 'claude' && !x.on), r.all); changed('Voices', 'VoiceTools');
    }
  } finally { making = false; }
}
const bought = new WeakSet<Work>();
/** A sound from ElevenLabs that Claude brought. Sometimes there are two for one line: both are kept as tries, the price counts once. */
async function keepSound(w: Work, s: eleven.Sound): Promise<boolean> {
  const dir = videoDir(w.video), id = T.takeId(), file = T.takePath(w.key, id, s.ext), abs = path.join(dir, file), tmp = abs.replace(/(\.\w+)$/, '.part$1'); if (!fs.existsSync(dir)) return false; await fs.promises.mkdir(path.dirname(abs), { recursive: true }); await fs.promises.writeFile(tmp, s.data);
  const m = await probe(tmp).catch(() => null); if (!m?.audio || m.duration < 0.1) { await fs.promises.rm(tmp, { force: true }); return false; } await move(tmp, abs); const first = !bought.has(w); bought.add(w); await keep(w, { id, file, seconds: Math.round(m.duration * 100) / 100, credits: first ? w.price : 0, took: Math.round((Date.now() - w.since) / 100) / 10, seed: 0 }); off(paid, w); changed('Voices'); return true;
}

// ------------------------------------------------------------------ the computer listens too, and marks what sounds wrong. What is good, you decide.
const toHear: { video: string; take: T.Take }[] = [], asked = new Set<string>(); /** The video whose sound it hears right now. */ let hearing = '';
function listenTo(video: string, takes: T.Take[]) { if (closing || checksOff || !helperThere()) return; for (const t of takes) if (t.check === undefined && !t.kept && !asked.has(t.id)) { asked.add(t.id); toHear.push({ video, take: t }); } if (toHear.length) void runChecks().catch(e => { console.error(e); }); }
async function runChecks() {
  if (checking || closing) return; checking = true; if (restCheck) clearTimeout(restCheck);
  try {
    while (toHear.length && !closing) {
      if (engineWorks()) { checker?.end(); checker = null; await wait(1500); continue; } const x = toHear.shift()!, dir = videoDir(x.video), file = path.join(dir, x.take.file); if (!fs.existsSync(file)) continue; if (!checker || checker.dead) checker = new Helper('check'); hearing = x.video;
      const a = await checker.ask({ id: x.take.id, text: bare(x.take.said), file, ...(bare(x.take.said) === x.take.text ? {} : { also: x.take.text }) }); if (checker?.dead) { if (!closing) { checksOff = `The automatic check does not work: ${a.error ?? ''}`; toHear.length = 0; changed('VoiceTools'); } break; }
      const check = a.ok ? { wrong: a.wrong ?? null, heard: a.heard ?? '', gap: a.gap ?? 0, hints: a.hints ?? [], ...(a.off ? { off: a.off } : {}) } : null; T.patchTake(dir, x.take.id, { check, ...(a.ok && a.seconds ? { seconds: a.seconds } : {}) }); await onceMore(x.video, x.take.id).catch(e => { console.error(e); }); changed('Voices');
    }
  } finally { checking = false; hearing = ''; restCheck = setTimeout(() => { if (!checking) { checker?.end(); checker = null; } }, 90_000); restCheck.unref(); }
}
// ------------------------------------------------------------------ a free line with a wrong word is made again by itself
/** Free tries that you asked for since the website runs. Only these can start another try: nothing old starts anything. "decided" are the rows where you took a try yourself. */
const ours = new Map<string, Work>(), decided = new Set<string>(), MORE = 2;
/** At most two more tries, and the best one counts. A word that this tool never says clearly is not tried again and again: it goes to the hard words. A line of ElevenLabs is only marked, because it costs credits. */
async function onceMore(video: string, id: string) {
  const w = ours.get(id); ours.delete(id); if (!w || closing) return; const dir = videoDir(video), s = state(video), t = s.takes.find(x => x.id === id), l = s.lines.find(x => x.key === w.key), c = s.book.lines[w.key]; if (!t?.check || !l) return;
  const first = t.first ?? t.id, row = s.takes.filter(x => x.id === first || x.first === first); if (decided.has(first) || row.some(x => x.id === c?.ok)) return;
  const { fixes, right } = wordsOf(dir), keys = new Set(s.lines.map(x => x.key)), hard = new Set(T.hardWords(s.takes.filter(x => keys.has(x.key)), fixes, right).filter(h => h.tool === w.tool).map(h => T.letters(h.word))), wrong = t.check.hints.includes('words') || T.offWords(t, right).some(x => !hard.has(T.letters(x)));
  if (wrong && !w.last && row.length <= MORE && !oldOf(settings(), l, t, s.book.people[l.who], c, fixes).length && !free.some(x => x.video === video && x.key === w.key && x.tool === w.tool && x.voice.id === w.voice.id)) { free.push({ ...w, first, seed: s.takes.filter(x => x.key === w.key && x.tool === w.tool && x.voice === w.voice.id).length + 1, again: false, on: false, since: 0 }); void runFree().catch(e => { console.error(e); }); return; }
  // the row is complete: what you had chosen moves on to its best try
  const best = T.bestOf(row, t); if (row.length > 1 && c?.pick && c.pick !== best.id && row.some(x => x.id === c.pick)) await patchBook(video, b => { choice(b, w.key).pick = best.id; });
}
/** Claude put a sound into the folder ("studio voice … add"): show it at once and listen to it. */
ears.voice = id => { changed('Voices'); try { const s = T.readTakes(videoDir(id)); listenTo(id, s); } catch { /* the folder is just moving */ } };
/** A line that ElevenLabs makes right now is paid already, so the website waits a moment for it. */
export async function shutdown() { closing = true; const last = eleven.shutdown(); toHear.length = 0; for (const l of [free, paid]) l.splice(0, l.length, ...l.filter(w => w.on)); void speaker?.stop(); void checker?.stop(); for (let i = 0; i < 80 && paying; i++) await wait(100); await last; }
