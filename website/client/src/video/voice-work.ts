// What a click on the page "Voices" does. Work that costs credits always shows its price first.
import { creditsFor, type Color, type VoiceLineRow, type VoicePage, type VoicePerson, type VoiceTool, type VoiceTry } from '../../../shared/types.ts';
import { dateWords, plural, videoUrl } from '../app/lib.ts';
import { play, store, tune } from '../app/store.ts';
import { voicesApi, type NewVoice } from '../app/voices.ts';
import { sound } from '../media/audio.ts';
import { complain, either, run, say, sure } from '../ui/ask.ts';

const send = store.dispatch, e = voicesApi.endpoints;
export const TOOL_COLOR: Record<VoiceTry['tool'], Color> = { libra: 'aqua', maya: 'violet', elevenlabs: 'orange', own: 'blue' };
const tools = () => e.voiceTools.select()(store.getState()).data;
export const toolName = (t: VoiceTry['tool']) => (t === 'own' ? 'Own recording' : tools()?.tools[t].name ?? t);
export const credits = (n: number) => plural(n, 'credit');
/** "half price until 31 Dec", as long as the offer runs. */
export const offerWords = () => { const a = tools()?.account; return a && a.part < 1 && a.until ? `${a.part === 0.5 ? 'half price' : `${Math.round(a.part * 100)}% of the price`} until ${dateWords(a.until)}` : ''; };
/** Says beside every price of ElevenLabs if the discount is in it: "The 50% discount is already in this price." */
export const discountWords = () => { const a = tools()?.account; return !a ? '' : a.part < 1 ? `The ${Math.round((1 - a.part) * 100)}% discount is already in this price.` : 'This is the full price, without a discount.'; };
/** What these lines cost without the discount, counted line by line like the real price. */
export function fullPrice(page: VoicePage, lines: VoiceLineRow[], tool: VoiceTool): number {
  const a = tools()?.account; if (!a) return 0; const full = { part: 1, units: Object.fromEntries(Object.entries(a.units).map(([k, u]) => [k, u / a.part])) }; return lines.reduce((n, l) => n + creditsFor(l.letters, personOf(page, l.who)?.voices[tool], full), 0);
}
const names = (l: string[]) => (l.length > 4 ? `${l.slice(0, 4).join(', ')} and ${l.length - 4} more` : l.join(', '));
export const chosenTry = (l: VoiceLineRow) => l.tries.find(t => t.id === l.chosen);
export const personOf = (page: VoicePage, who: string): VoicePerson | undefined => page.people.find(p => p.who === who);
/** A word without signs: "काव्या?" is the same word as "काव्या". */
export const plain = (w: string) => w.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
/** The words of a line and what stands between them. */
export const pieces = (text: string) => text.split(/([\s\u2026\u2014-]+|\.{2,})/);
/** What the computer noticed in a try. It only helps you to find the lines that need your ear. */
export function hintOf(t: VoiceTry | undefined): string {
  if (!t?.check) return ''; const c = t.check, l = [...(c.off.length ? [`${names(c.off.map(w => `"${w}"`))} ${c.off.length > 1 ? 'were' : 'was'} not clear`] : []), ...c.hints.map(h => (h === 'words' ? `the computer understood "${c.heard.slice(0, 90)}"` : h === 'silence' ? `a pause of ${c.gap.toFixed(1)} s` : h === 'fast' ? 'very fast' : 'very slow'))].join(', '); return t.bad ? `This try sounds broken${l ? `: ${l}` : ''}` : l ? `Listen closely: ${l}` : '';
}

// ------------------------------------------------------------------ hearing
const track = (page: VoicePage, l: VoiceLineRow, t: VoiceTry) => ({ place: 'videos', path: t.path, name: `${l.who}: ${l.text}`, info: [toolName(t.tool), t.tool === 'own' ? '' : t.name].filter(Boolean).join(', '), v: Date.parse(t.at) || 0, to: videoUrl(page.video, 'voices'), color: TOOL_COLOR[t.tool] });
/** Plays a try, or stops it. */
export const hear = (page: VoicePage, l: VoiceLineRow, t: VoiceTry) => { send(play(track(page, l, t))); };
/** Plays a try from its beginning, also when it is on already. */
export function hearFromStart(page: VoicePage, l: VoiceLineRow, t: VoiceTry) { if (store.getState().player.track?.path !== t.path) { hear(page, l, t); return; } sound.currentTime = 0; send(tune({ playing: true })); }
export const hearSample = (id: string, name: string) => { send(play({ place: 'voice', path: `/api/voices/voice/${id}/sample`, name, info: 'Example from ElevenLabs, free', v: 0, to: '', color: 'orange' })); };

// ------------------------------------------------------------------ making
/** Puts lines on the list. Free ones start at once. Without a price (a list of lines) the page asks first what may be spent. */
export async function makeLines(page: VoicePage, keys: string[], tool: VoiceTool, o: { again?: boolean; voice?: NewVoice; price?: number } = {}): Promise<boolean> {
  const t = tools()?.tools[tool], what = { id: page.video, keys, tool, ...(o.voice ? { voice: o.voice } : {}), again: !!o.again }; let price = o.price; if (!t || !keys.length) return false; if (!t.ready) { complain(new Error(`${t.name} cannot be used now. ${t.why}`)); return false; }
  if (t.paid && price === undefined) {
    const p = await run(send(e.makeVoices.initiate({ ...what, dry: true }))); if (!p) return false; if (!p.lines) { say(p.noVoice.length ? `Choose a voice in ${t.name} first for ${names(p.noVoice)}` : 'All these lines are there already'); return false; }
    const ok = await sure({ title: `Make ${plural(p.lines, 'line')} with ${t.name}?`, text: `This costs about ${credits(p.price)}. ${discountWords()}${p.left !== null ? ` You have ${credits(p.left)}.` : ''}${p.noVoice.length ? ` ${names(p.noVoice)} must get a voice first and ${p.noVoice.length > 1 ? 'are' : 'is'} left out.` : ''}${page.yes ? '' : ' Your yes to the script is still missing: a line that changes later must be paid again.'}`, button: `Make them for ${credits(p.price)}` }); if (!ok) return false; price = p.price;
  }
  const r = await run(send(e.makeVoices.initiate({ ...what, ...(price !== undefined ? { price } : {}) }))); if (!r) return false;
  if (keys.length > 1 || !r.lines) say(r.lines ? `${plural(r.lines, 'line')} on the list of ${t.name}${r.noVoice.length ? `. No voice yet: ${names(r.noVoice)}` : ''}` : r.noVoice.length ? `Choose a voice in ${t.name} first for ${names(r.noVoice)}` : 'All these lines are there already'); return r.lines > 0;
}
const whoIs = (l: string[]) => say(`Say first who speaks, a woman or a man: ${names(l)}`);
/** Claude reads the whole script and gives every line its feeling. Your own choices stay. */
export const letClaudeFeel = async (page: VoicePage, all = false) => !!(await run(send(e.setFeelings.initiate({ id: page.video, all })), r => (r.lines ? `${plural(r.lines, 'line')} got ${r.lines === 1 ? 'its' : 'their'} feeling: ${r.text}` : 'Every line has its feeling already')));
/** Lines without a feeling sound flat. So before a long list the page asks. False: you closed the question. */
async function feelFirst(page: VoicePage, tool?: VoiceTool): Promise<boolean> {
  const n = page.feelings.missing; if (n < 3 || page.feelings.reading) return true; const a = await either({ title: 'Set the feelings first?', text: `${plural(n, 'line')} ${n === 1 ? 'has' : 'have'} no feeling yet, so the voices would sound flat. Claude reads the whole script and chooses one for every line. It costs no credits and takes less than a minute.${tool && tools()?.tools[tool].paid ? ' You see the price afterwards.' : ''}`, button: 'Yes, feelings first', other: 'Without feelings' });
  return !!a && (a === 'other' || (await letClaudeFeel(page)));
}
/** The whole script with one tool, to hear how it sounds. In a free tool everybody without a voice gets one that fits. Credits are spent only on voices that you chose yourself. */
export async function makeAll(page: VoicePage, tool: VoiceTool) {
  const need = page.people.filter(p => !p.voices[tool]); if (tools()?.tools[tool].paid) { if (need.length === page.people.length) { say(`Choose the voices of ${toolName(tool)} first, in "Who speaks"`); return; } }
  else if (need.length) { const r = await run(send(e.castAll.initiate({ id: page.video, tool, all: false }))); if (!r) return; if (r.without.length === page.people.length) { whoIs(r.without); return; } }
  if (await feelFirst(page, tool)) await makeLines(page, Object.keys(page.lines), tool);
}
/** Every line that has no sound yet, with the tool of its person. */
export async function makeMissing(page: VoicePage) {
  if (!(await feelFirst(page))) return; const by = new Map<VoiceTool, string[]>(), none = new Set<string>(); for (const l of Object.values(page.lines)) { const use = personOf(page, l.who)?.use; if (l.chosen || (use && l.busy[use])) continue; if (use) by.set(use, [...(by.get(use) ?? []), l.key]); else none.add(l.who); }
  for (const t of ['libra', 'maya', 'elevenlabs'] as const) if (by.has(t)) await makeLines(page, by.get(t)!, t); if (none.size) say(`Choose first how ${names([...none])} ${none.size > 1 ? 'speak' : 'speaks'}, in "Who speaks"`);
}
/** One line again: same tool, same voice, a new try. */
export function makeAgain(page: VoicePage, l: VoiceLineRow) {
  const t = chosenTry(l), p = personOf(page, l.who), tool = t && t.tool !== 'own' ? t.tool : p?.use; if (!tool) { say(`Choose first how ${l.who} speaks, in "Who speaks"`); return Promise.resolve(false); }
  const other = t && t.tool === tool && t.voice !== p?.voices[tool]?.id ? { id: t.voice, name: t.name } : undefined; return makeLines(page, [l.key], tool, { again: true, ...(other ? { voice: other } : {}), ...(tools()?.tools[tool].paid && !other ? { price: l.price } : {}) });
}
/** These lines again, each with the tool and the voice that it has now. */
async function allAgain(page: VoicePage, lines: VoiceLineRow[]) {
  const by = new Map<VoiceTool, string[]>(); for (const l of lines) { const t = chosenTry(l); if (!t) continue; const p = personOf(page, l.who), tool = t.tool === 'own' ? p?.use : t.tool; if (!tool || l.busy[tool]) continue; if (t.tool === tool && t.voice !== p?.voices[tool]?.id) { await makeAgain(page, l); continue; } by.set(tool, [...(by.get(tool) ?? []), l.key]); }
  for (const [t, keys] of by) await makeLines(page, keys, t, { again: true });
}
export const makeBadAgain = (page: VoicePage) => allAgain(page, Object.values(page.lines).filter(l => l.mark === 'bad'));
/** Lines whose sound is older than their feeling or the spelling of a word. */
export const oldLines = (page: VoicePage) => Object.values(page.lines).filter(l => l.old.length && !Object.keys(l.busy).length);
export const makeOldAgain = (page: VoicePage) => allAgain(page, oldLines(page));
/** A hard word was repaired: the lines of this video that have it can be made again at once. */
export async function wordRepaired(video: string, word: string, keys: string[]) {
  const page = keys.length ? await send(e.voices.initiate(video, { forceRefetch: true, subscribe: false })).unwrap().catch(() => null) : null, lines = page ? keys.flatMap(k => page.lines[k] ?? []) : []; if (!page || !lines.length) { say(`Saved. From now on the voices say "${word}" like this`); return; }
  const paid = lines.some(l => { const t = chosenTry(l)?.tool; return t && t !== 'own' && tools()?.tools[t].paid; }); if (await sure({ title: `Make ${lines.length === 1 ? 'the line' : `${lines.length} lines`} again?`, text: `"${word}" is saved. ${lines.length === 1 ? 'One line' : `${lines.length} lines`} of this video ${lines.length === 1 ? 'has' : 'have'} the old sound. ${paid ? 'You see the price before anything is made.' : 'Making again is free.'}`, button: 'Make again' })) await allAgain(page, lines);
}

// ------------------------------------------------------------------ choosing
/** This try counts for the line. With another tool or voice than before the page asks: only this line, or the whole person? */
export async function chooseTry(page: VoicePage, l: VoiceLineRow, t: VoiceTry) {
  const p = personOf(page, l.who), same = !!p?.use && p.use === t.tool && p.voices[p.use]?.id === t.voice; let how: 'line' | 'person' = 'person';
  if (t.tool === 'own') how = 'line'; else if (!same && p?.use && p.lines > 1) { const a = await either({ title: `A new voice for ${l.who}?`, text: `${l.who} speaks with ${toolName(p.use)}, ${p.voices[p.use]?.name ?? 'no voice yet'}. One person needs one voice, or it sounds like somebody else. A single line is fine when nobody can notice it, for example a scream.`, button: `All ${p.lines} lines of ${l.who}`, other: 'Only this line' }); if (!a) return; how = a === 'other' ? 'line' : 'person'; }
  await run(send(e.setLine.initiate({ id: page.video, key: l.key, pick: t.id, how })), how === 'person' && !same && p?.use ? `${l.who} speaks with ${toolName(t.tool)}, ${t.name} now` : undefined);
}
export async function everybody(page: VoicePage, tool: VoiceTool) {
  const others = page.people.filter(p => p.use && p.use !== tool && p.ready); if (others.length && !(await sure({ title: `Everybody with ${toolName(tool)}?`, text: `${names(others.map(p => p.who))} ${others.length > 1 ? 'have' : 'has'} another tool now. Nothing is lost: all tries stay, and you can change it back.`, button: `Yes, everybody with ${toolName(tool)}` }))) return;
  let r = await run(send(e.castAll.initiate({ id: page.video, tool, all: true }))); if (!r) return;
  if (r.without.length && tool === 'elevenlabs' && tools()?.account.way === 'claude' && r.without.some(w => personOf(page, w)?.sex)) { say('Claude looks for voices that fit. This is free and takes about half a minute.'); const f = await run(send(e.findVoices.initiate({ id: page.video, who: '', wish: '' }))); if (f?.found) r = (await run(send(e.castAll.initiate({ id: page.video, tool, all: true })))) ?? r; }
  if (!r.without.length) say(`Everybody speaks with ${toolName(tool)} now`); else if (tool === 'elevenlabs') say(`Choose a voice of ElevenLabs for ${names(r.without)}`); else whoIs(r.without);
}
export const markLines = (page: VoicePage, keys: string[], mark: 'ok' | 'bad' | '') => run(send(e.markLines.initiate({ id: page.video, keys, mark })));
export const setLine = (page: VoicePage, key: string, change: { feeling?: string | null; say?: string }, good?: string) => run(send(e.setLine.initiate({ id: page.video, key, ...change })), good);
/** After a new feeling or other words: a free tool speaks the line again at once, a paid one waits for your click. */
export async function changeLine(page: VoicePage, l: VoiceLineRow, change: { feeling?: string | null; say?: string }) {
  if (!(await setLine(page, l.key, change))) return; const t = chosenTry(l), tool = t && t.tool !== 'own' ? t.tool : personOf(page, l.who)?.use, info = tool && tools()?.tools[tool]; if (!t || t.tool === 'own' || !info?.ready) return; if (info.paid) say('Saved. Press "Make again" to hear it.'); else void makeAgain(page, l);
}
export async function dropTry(page: VoicePage, key: string, take: string) { const r = await run(send(e.dropTry.initiate({ id: page.video, key, take }))); if (r) say('This try is in the bin', { undo: r._id }); }
