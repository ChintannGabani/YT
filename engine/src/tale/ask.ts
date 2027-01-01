// Asks a new Claude. It is the "claude" program of this computer with your own login, so there is no API key and no extra bill: it uses the limit of your plan.
// A helper has no tools, no memory and no files. It knows only what we tell it. That is why a fresh viewer really does not know the answer.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { StudioError, readJson, writeJson } from '../util.ts';
import type { Ask } from './format.ts';

export interface Limit { five: number | null; fiveEnds: number | null; week: number | null; weekEnds: number | null; status: string }
export interface Cost { time: string; what: string; model: string; seconds: number; words: number; worth: number; limit: Limit | null }
export class LimitReached extends StudioError {}

/** Where the claude program is. STUDIO_CLAUDE can name another one: the tests use a stand-in. */
export function claudeProgram(): { cmd: string; first: string[] } | null {
  const own = process.env.STUDIO_CLAUDE; if (own) return /\.[cm]?[jt]s$/.test(own) ? { cmd: process.execPath, first: [own] } : { cmd: own, first: [] };
  const exe = process.platform === 'win32' ? 'claude.exe' : 'claude', dirs = [path.join(os.homedir(), '.local', 'bin'), ...(process.env.PATH ?? '').split(path.delimiter)]; for (const d of dirs) { const f = path.join(d, exe); if (d && fs.existsSync(f)) return { cmd: f, first: [] }; } return null;
}
/** The surroundings for a new Claude: nothing of the Claude that started us, and never an API key, which would cost money. */
export const cleanEnv = (): NodeJS.ProcessEnv => Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDE|CLAUDECODE|ANTHROPIC_)/i.test(k)));
export function readLimit(info: { status?: string; unifiedWindows?: Record<string, { utilization?: number; resetsAt?: number }> } | undefined): Limit | null { const w = info?.unifiedWindows; if (!info || !w) return null; const p = (x?: number) => (typeof x === 'number' ? Math.round(x * 100) : null); return { five: p(w.five_hour?.utilization), fiveEnds: w.five_hour?.resetsAt ?? null, week: p(w.seven_day?.utilization), weekEnds: w.seven_day?.resetsAt ?? null, status: info.status ?? '' }; }
/** The first {...} in an answer. A helper that quotes the story forgets now and then to escape the quotation marks inside a text. That is mended, so that minutes of work are not lost for one sign. */
export function findJson(text: string): unknown { const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a < 0 || b < a) return null; const s = text.slice(a, b + 1); try { return JSON.parse(s); } catch { try { return JSON.parse(mendQuotes(s)); } catch { return null; } } }
/** A quotation mark ends a text only when the form goes on behind it: the next key, the next entry, or a closing bracket. Every other one belongs to the text. */
export function mendQuotes(s: string): string {
  let out = '', inside = false, key = false; const open: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (!inside) { if (c === '{' || c === '[') { open.push(c); key = c === '{'; } else if (c === '}' || c === ']') { open.pop(); key = false; } else if (c === ':') key = false; else if (c === ',') key = open.at(-1) === '{'; else if (c === '"') inside = true; out += c; continue; }
    if (c === '\\') { out += c + (s[++i] ?? ''); continue; }
    if (c === '\n') { out += '\\n'; continue; } if (c === '\r' || c === '\t') { out += ' '; continue; }
    if (c !== '"') { out += c; continue; }
    const next = s.slice(i + 1, i + 60), ends = key || (open.at(-1) === '{' ? /^\s*(\}|,\s*"[\w-]{1,30}"\s*:)/ : /^\s*(\]|,\s*["{[\d-])/).test(next); if (ends) inside = false; out += ends ? c : '\\"';
  }
  return out;
}

let costs: string | null = null;
/** From now on, write what the helpers use into this file. */
export const countInto = (file: string | null) => { costs = file; };
function count(c: Cost) { if (!costs) return; const all = fs.existsSync(costs) ? readJson<Cost[]>(costs) : []; all.push(c); writeJson(costs, all.slice(-400)); }

/** A helper that the website starts keeps its chat, so the user can open it in a terminal: its number, and the folder from which it is found. */
export interface Chat { session: string; room: string }
export interface Talk { say<T>(text: string, good: (j: T) => string | null): Promise<T>; end(): void }
/** Opens a conversation with one new Claude. Every "say" must be answered with JSON; a wrong answer is asked for two more times. */
export function talk(what: string, system: string, who: Ask, minutes = 4, chat?: Chat): Talk {
  const prog = claudeProgram(); if (!prog) throw new StudioError('The claude program was not found on this computer. Open a terminal and type: claude'); const t0 = Date.now();
  const p = spawn(prog.cmd, [...prog.first, '-p', '--model', who.model, '--effort', who.effort, '--tools', '', '--strict-mcp-config', ...(chat ? ['--session-id', chat.session, '--name', `Voices: ${what}`.slice(0, 80)] : ['--no-session-persistence']), '--setting-sources', '', '--system-prompt', system, '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose'], { env: { ...cleanEnv(), ...(chat ? { CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' } : {}) }, cwd: chat?.room ?? os.tmpdir(), windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  let err = '', limit: Limit | null = null, words = 0, worth = 0, wait: { ok: (s: string) => void; no: (e: Error) => void } | null = null, dead: Error | null = null;
  const fail = (e: Error) => { dead ??= e; const w = wait; wait = null; w?.no(e); }, stopped = () => p.kill(); process.once('exit', stopped); p.stdin.on('error', () => {}); p.stderr.on('data', d => { err = (err + d).slice(-2000); }); p.on('error', e => fail(new StudioError(`Claude did not start: ${e.message}`)));
  p.on('close', code => { process.off('exit', stopped); fail(new StudioError(`${what}: Claude stopped${code ? ` (${code})` : ''}. ${err.trim().split('\n').at(-1) ?? ''}`)); });
  readline.createInterface({ input: p.stdout }).on('line', l => {
    let j: { type?: string; result?: unknown; is_error?: boolean; usage?: { output_tokens?: number }; total_cost_usd?: number; rate_limit_info?: { status?: string; resetsAt?: number } }; try { j = JSON.parse(l); } catch { return; }
    if (j.type === 'rate_limit_event') { limit = readLimit(j.rate_limit_info) ?? limit; if (j.rate_limit_info?.status === 'rejected') { fail(new LimitReached(`The limit of your Claude plan is used up. It starts again at ${new Date((j.rate_limit_info.resetsAt ?? 0) * 1000).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}.`)); p.kill(); } return; }
    if (j.type !== 'result') return; words += j.usage?.output_tokens ?? 0; worth = j.total_cost_usd ?? worth; const w = wait; wait = null; const text = typeof j.result === 'string' ? j.result : '';
    if (j.is_error) { const e = /limit/i.test(text) ? new LimitReached(text) : new StudioError(`${what}: ${text || 'Claude had an error.'}`); dead ??= e; w?.no(e); } else w?.ok(text);
  });
  const send = (text: string) => new Promise<string>((ok, no) => { if (dead) { no(dead); return; } const timer = setTimeout(() => { fail(new StudioError(`${what}: no answer for ${minutes} minutes.`)); p.kill(); }, minutes * 60000), done = <X>(f: (x: X) => void) => (x: X) => { clearTimeout(timer); f(x); }; wait = { ok: done(ok), no: done(no) }; p.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] } }) + '\n'); });
  let over = false;
  return {
    async say<T>(text: string, good: (j: T) => string | null) {
      for (let a = await send(text), more = 2; ; more--) {
        const j = findJson(a) as T | null, bad = j && typeof j === 'object' ? good(j) : 'it was not JSON'; if (!bad) return j as T;
        if (!more) throw new StudioError(`${what}: the answer could not be used (${bad}). It began with: "${a.replace(/\s+/g, ' ').slice(0, 160)}"`);
        a = await send(`Your answer could not be used: ${bad}. Send the same answer again, only as JSON in the asked form. Inside a text use no double quotation marks.`);
      }
    },
    end() { if (over) return; over = true; p.stdin.end(); count({ time: new Date().toISOString(), what, model: who.model, seconds: Math.round((Date.now() - t0) / 1000), words, worth: Math.round(worth * 10000) / 10000, limit }); setTimeout(() => p.kill(), 4000).unref(); },
  };
}
/** One question, one answer. */
export async function askOnce<T>(what: string, system: string, text: string, who: Ask, good: (j: T) => string | null, chat?: Chat): Promise<T> { const t = talk(what, system, who, 8, chat); try { return await t.say<T>(text, good); } finally { t.end(); } }
/** Works through a list, a few at a time: every Claude needs about 300 MB of memory. */
export async function few<A, B>(list: A[], n: number, work: (a: A, i: number) => Promise<B>): Promise<B[]> { const out: B[] = []; let next = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (next < list.length) { const i = next++; out[i] = await work(list[i], i); } })); return out; }
