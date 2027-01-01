// The files of the story engine in the folder of a video: reading them for the page, your yes, your clicks, the conversation.
//   story/   ideas, card, titles, map, script.md, shorts.md, state.json (steps), yes.json (your yes), old/ (versions before a repair)
//   check/   what the checks found, report.json
//   story/claude.json (session, clicks that Claude has not heard of yet) and story/talk.jsonl stay on this computer (.gitignore)
import fs from 'node:fs/promises';
import path from 'node:path';
import { openLines } from '../../engine/src/feelings.ts';
import { allLines, linesOf, readBook, readTools, wantsShorts } from '../../engine/src/takes.ts';
import { CLAUDE_HOME, DESK, ENGINE, SKILLS } from './config.ts';
import { alone, patchMeta, readMeta, videoDir } from './store.ts';
import { exists, newId, readJson, sha, writeJson } from './util.ts';
import type { PersonTest, Retention, StepState, TaleIdea, TaleInfo, TalePage, TaleReport, TaleStep, TalkLine, TitleTest } from '../shared/types.ts';

const at = (id: string, ...p: string[]) => path.join(videoDir(id), ...p), get = <T>(id: string, ...p: string[]) => readJson<T>(at(id, ...p)).catch(() => null), textOf = (id: string, ...p: string[]) => fs.readFile(at(id, ...p), 'utf8').catch(() => '');
/** The same short mark of a text that the engine makes (engine/src/tale/format.ts). */
export const textMark = (s: string) => sha(s.replace(/\r/g, '').trim());
/** Shorts are made only for a video for which you asked (video.json, "shorts": true). Without it their text sleeps: no page, no voice and no film uses it. */
export const shortsOn = (id: string) => !!id && wantsShorts(videoDir(id));
const NO_SHORTS = 'you did not ask for Shorts of this video', shortsText = async (id: string) => (shortsOn(id) ? textOf(id, 'story', 'shorts.md') : '');
/** Switches the Shorts of one video on or off. Their text stays in story/shorts.md. The same as "write shorts-on" and "write shorts-off" of the engine. */
export async function setShorts(id: string, on: boolean) {
  await patchMeta(id, m => ({ ...m, shorts: on || undefined })); const f = at(id, 'story', 'state.json'); await alone(f, async () => { const s = await readJson<{ steps?: Partial<Record<TaleStep, StepState>> }>(f).catch(() => null); if (!s) return; s.steps ??= {}; if (on) delete s.steps.shorts; else s.steps.shorts = { state: 'skipped', at: new Date().toISOString(), text: `Not needed: ${NO_SHORTS}` }; await writeJson(f, s); });
}
/** Your yes is for the script, and for its Shorts when you asked for them. If one of them changes, you are asked again. */
const markOf = (script: string, shorts: string) => textMark(`${script}\n----\n${shorts}`);
export const yesMark = async (id: string) => markOf(await textOf(id, 'story', 'script.md'), await shortsText(id));
export interface YesFile { time: string; mark: string }
/** "onlyShorts": the script is the one that has your yes, and only the Shorts are new. A yes from the time when every script had Shorts stays good without them. */
export async function readYes(id: string): Promise<{ at: string; state: 'yes' | 'changed'; onlyShorts: boolean } | null> {
  const y = await get<YesFile>(id, 'story', 'yes.json'); if (!y) return null; const script = await textOf(id, 'story', 'script.md'), shorts = await textOf(id, 'story', 'shorts.md'), plain = y.mark === markOf(script, ''), both = y.mark === markOf(script, shorts), ok = shortsOn(id) ? both : plain || both; return { at: y.time, state: ok ? 'yes' : 'changed', onlyShorts: !ok && plain };
}
export async function writeYes(id: string, yes: boolean) { if (yes) await writeJson(at(id, 'story', 'yes.json'), { time: new Date().toISOString(), mark: await yesMark(id) }); else await fs.rm(at(id, 'story', 'yes.json'), { force: true }); }
export const isTale = async (id: string) => (await exists(at(id, 'story', 'script.md'))) || (await exists(at(id, 'story', 'idea.json'))) || (await exists(at(id, 'story', 'ideas.json'))) || (await exists(at(id, 'story', 'card.json')));

/** story/idea.json: whose idea it is, and which kind of story (engine/src/tale/format.ts, IdeaNote). Without a text the idea is not decided yet. */
export interface IdeaFile { from: 'you' | 'claude'; genre: string; text: string; made: string }
export const readIdea = (id: string) => get<IdeaFile>(id, 'story', 'idea.json');
export const writeIdea = (id: string, from: IdeaFile['from'], genre: string, text: string) => writeJson(at(id, 'story', 'idea.json'), { from, genre, text, made: new Date().toISOString() } satisfies IdeaFile);
type IdeasFile = { best: string[]; chosen?: string; ideas: TaleIdea[] };
/** story/state.json: which steps are done. */
export const stateOf = async (id: string): Promise<Partial<Record<TaleStep, StepState>>> => { const s = (await get<{ steps?: Partial<Record<TaleStep, StepState>> }>(id, 'story', 'state.json'))?.steps ?? {}; return shortsOn(id) ? s : { ...s, shorts: { state: 'skipped', at: '', text: `Not needed: ${NO_SHORTS}` } }; };
/** Where the story stands. Null when the story engine was never used here. */
export async function taleInfo(id: string): Promise<TaleInfo | null> {
  if (!(await isTale(id))) return null; const ideas = await get<IdeasFile>(id, 'story', 'ideas.json'), given = !!(await readIdea(id))?.text, card = await exists(at(id, 'story', 'card.json')), script = await textOf(id, 'story', 'script.md'), state = await get<{ round?: number; ready?: string | null }>(id, 'story', 'state.json'), rep = await get<TaleReport>(id, 'check', 'report.json'), yes = await readYes(id), on = shortsOn(id), written = ((await textOf(id, 'story', 'shorts.md')).match(/^##\s/gm) ?? []).length;
  const stage: TaleInfo['stage'] = yes ? (yes.state === 'yes' ? 'yes' : 'changed') : script && rep && state?.ready && rep.mark === textMark(script) ? 'ready' : card || script || given || ideas?.chosen ? 'writing' : ideas?.ideas?.length ? 'choose' : 'ideas'; return { stage, points: rep?.points ?? null, goal: rep?.goal ?? 80, stops: rep?.stops?.length ?? 0, round: state?.round ?? 0, minutes: rep?.minutes ?? null, shorts: on ? written : 0, shortsOn: on, sleeping: on ? 0 : written, onlyShorts: !!yes?.onlyShorts, script: !!script.trim() };
}

// ------------------------------------------------------------------ session and conversation
export interface ClaudeFile { session: string; made: string; begun: boolean; /** The writer's guide was given in this session. A simple question goes without it, because reading it uses the limit. */ guide?: boolean; clicks: { at: string; text: string }[]; last: string | null }
const claudeFile = (id: string) => at(id, 'story', 'claude.json'), talkFile = (id: string) => at(id, 'story', 'talk.jsonl');
export const readClaude = (id: string) => get<ClaudeFile>(id, 'story', 'claude.json');
export const patchClaude = (id: string, change: (c: ClaudeFile | null) => ClaudeFile) => alone(claudeFile(id), async () => { const c = change(await readJson<ClaudeFile>(claudeFile(id)).catch(() => null)); await writeJson(claudeFile(id), c); return c; });
export const addTalk = (id: string, who: TalkLine['who'], text: string) => alone(talkFile(id), async () => { const l: TalkLine = { id: newId(), at: new Date().toISOString(), who, where: 'website', text: text.slice(0, 20_000) }; await fs.mkdir(path.dirname(talkFile(id)), { recursive: true }); await fs.appendFile(talkFile(id), JSON.stringify(l) + '\n'); return l; });
/** Something you did with a button. Claude hears about it with the next message. */
export async function addClick(id: string, text: string) { await addTalk(id, 'click', text); await patchClaude(id, c => ({ session: c?.session ?? '', made: c?.made ?? new Date().toISOString(), begun: c?.begun ?? false, ...(c?.guide === undefined ? {} : { guide: c.guide }), last: c?.last ?? null, clicks: [...(c?.clicks ?? []), { at: new Date().toISOString(), text }].slice(-40) })); }

/** The file in which Claude Code keeps a session. */
export const sessionFile = (session: string) => path.join(CLAUDE_HOME, 'projects', DESK.replace(/[^a-zA-Z0-9]/g, '-'), `${session}.jsonl`);
interface Row { type?: string; uuid?: string; timestamp?: string; entrypoint?: string; isMeta?: boolean; isSidechain?: boolean; message?: { content?: string | { type: string; text?: string }[] } }
const seen = new Map<string, { mtime: number; lines: TalkLine[]; other: number }>(), clean = (s: string) => s.replace(/<(system-reminder|ide_[a-z_]+|local-command-[a-z]+|command-[a-z]+|task-notification)\b[^>]*>[\s\S]*?<\/\1>/g, '').trim();
/** What was said in the same session outside of the website, and when somebody else used it the last time. */
export async function fromVsCode(session: string): Promise<{ lines: TalkLine[]; other: number }> {
  const none = { lines: [], other: 0 }; if (!/^[0-9a-f-]{36}$/.test(session)) return none; const f = sessionFile(session), st = await fs.stat(f).catch(() => null); if (!st) return none; const known = seen.get(session); if (known?.mtime === st.mtimeMs) return known;
  const lines: TalkLine[] = []; let other = 0; for (const l of (await fs.readFile(f, 'utf8')).split('\n')) {
    if (!l.includes('"entrypoint"') || l.includes('"entrypoint":"sdk-')) continue; let r: Row; try { r = JSON.parse(l); } catch { continue; } if (r.entrypoint?.startsWith('sdk-') || !r.timestamp) continue; other = Math.max(other, Date.parse(r.timestamp)); if (r.isMeta || r.isSidechain || (r.type !== 'user' && r.type !== 'assistant')) continue;
    const c = r.message?.content, text = clean(typeof c === 'string' ? c : (c ?? []).filter(b => b.type === 'text').map(b => b.text ?? '').join('\n')); if (text && !/^\[Request interrupted/.test(text)) lines.push({ id: r.uuid ?? newId(), at: r.timestamp, who: r.type === 'user' ? 'you' : 'claude', where: 'vscode', text: text.slice(0, 20_000) });
  }
  const out = { mtime: st.mtimeMs, lines, other }; seen.set(session, out); if (seen.size > 20) seen.delete(seen.keys().next().value!); return out;
}
/** Both places at once mix up the messages of a session. So the website waits when VS Code used it in the last two minutes. */
export async function busyElsewhere(session: string): Promise<string | null> { const { other } = await fromVsCode(session), left = other + 120_000 - Date.now(); return left > 0 ? `This session is open in VS Code and was used there a moment ago. Finish there first, then wait ${Math.max(1, Math.ceil(left / 60_000))} ${left > 60_000 ? 'minutes' : 'minute'}.` : null; }
export async function readTalk(id: string): Promise<TalkLine[]> {
  const own = (await fs.readFile(talkFile(id), 'utf8').catch(() => '')).split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l) as TalkLine]; } catch { return []; } }), c = await readClaude(id); return [...own, ...(c?.session ? (await fromVsCode(c.session)).lines : [])].sort((a, b) => a.at.localeCompare(b.at)).slice(-300);
}

// ------------------------------------------------------------------ everything for the story page
const TEXTS: [string, string, string][] = [['script', 'Script', 'story/script.md'], ['shorts', 'Shorts', 'story/shorts.md'], ['changes', 'What changed', 'story/changes.md'], ['card', 'Story card', 'story/card.json'], ['map', 'Question map', 'story/map.json'], ['titles', 'Titles', 'story/titles.json'], ['report', 'Report as text', 'check/report.md']];
/** The step "Feelings" looks at the voices, not only at what Claude wrote down: the button on the page "Voices" does it too, and a new line has no feeling yet. */
function feelingsStep(id: string, saved?: StepState): StepState | undefined {
  try {
    const dir = videoDir(id), s = linesOf(dir, SKILLS), all = new Set(allLines(s).map(l => l.key)).size, open = all ? openLines(readTools(ENGINE), s, readBook(dir)).length : 0; if (!all || (open && (saved?.state === 'working' || saved?.state === 'failed'))) return saved;
    return open ? { state: 'open', at: '', text: `${open} of ${all} lines have none yet. The page "Voices" does it with one click` } : { state: 'done', at: saved?.at ?? '', text: saved?.state === 'done' && saved.text ? saved.text : 'every line has one' };
  } catch { return saved; }
}
export async function talePage(id: string, films: { slug: string; id: string }[]): Promise<Omit<TalePage, 'task'>> {
  const slug = id.split('/')[1], ideas = await get<IdeasFile>(id, 'story', 'ideas.json'), steps = await stateOf(id), report = await get<TaleReport>(id, 'check', 'report.json'), script = await textOf(id, 'story', 'script.md'), c = await readClaude(id), titles = await get<{ thumbs?: { picture: string; words: string }[] }>(id, 'story', 'titles.json'), note = await readIdea(id);
  const parts = [...(await shortsText(id)).matchAll(/^##\s+([a-z0-9-]+)\s*·\s*(.+)$/gm)].map(m => ({ id: m[1], name: m[2].trim() })), checked = report?.shorts?.shorts ?? [];
  const texts = await Promise.all(TEXTS.map(async ([k, name, p]) => ({ id: k, name, path: `${id}/${p}`, there: (k !== 'shorts' || shortsOn(id)) && (await exists(at(id, p))) })));
  return {
    info: await taleInfo(id), steps: { ...steps, feelings: feelingsStep(id, steps.feelings) }, ideas: ideas?.ideas?.length ? { best: ideas.best ?? [], chosen: ideas.chosen ?? null, ideas: ideas.ideas } : null, own: note?.from === 'you' ? note.text : null, report, fresh: !!report && report.mark === textMark(script), texts, thumbs: titles?.thumbs ?? [],
    shorts: parts.map((p, i) => { const k = checked.find(x => x.id === p.id); return { ...p, seconds: k?.seconds ?? 0, ok: k?.ok ?? false, problems: k?.problems ?? [], film: films.find(f => f.slug === `${slug}-short-${i + 1}`)?.id ?? null }; }), people: (await get<PersonTest[]>(id, 'check', 'people.json')) ?? [], retention: await get<Retention>(id, 'numbers', 'retention.json'), titleTests: (await get<TitleTest[]>(id, 'numbers', 'title-tests.json')) ?? [],
    talk: await readTalk(id), session: c?.session && c.begun ? { id: c.session, link: vsCodeLink(c), busy: await busyElsewhere(c.session) } : null, old: (await textOf(id, 'story', 'old', 'why.jsonl')).split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l) as { file: string; time: string; why: string; points: number | null }]; } catch { return []; } }).reverse(),
  };
}
/** Opens the same session in the Claude Code window of VS Code. What you clicked here is put into the text box there; nothing is sent by itself. */
export const vsCodeLink = (c: ClaudeFile) => `vscode://anthropic.claude-code/open?session=${encodeURIComponent(c.session)}${c.clicks.length ? `&prompt=${encodeURIComponent(clickText(c.clicks).slice(0, 1500))}` : ''}`;
export const clickText = (clicks: ClaudeFile['clicks']) => (clicks.length ? `What I did on the website since your last answer:\n${clicks.map(k => `- ${k.text}`).join('\n')}` : '');
/** The long video of a Short: written down, or seen from the name "<long video>-short-1". */
export async function parentOf(id: string): Promise<string | null> { const [c, s] = id.split('/'), m = /^(.+)-short-\d+$/.exec(s), own = (await readMeta(id)).parent; if (own && (await exists(videoDir(own)))) return own; return m && (await exists(videoDir(`${c}/${m[1]}`))) ? `${c}/${m[1]}` : null; }
