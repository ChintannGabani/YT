// ElevenLabs, the voice tool that costs credits. Nothing in here runs by itself: every paid call comes from a click with the price on it (voices.ts).
import fs from 'node:fs/promises';
import path from 'node:path';
import { CACHE, ELEVEN, ELEVEN_MCP, elevenKey } from './config.ts';
import { Problem, exists, sha, wait } from './util.ts';
import type { Age, ElevenAccount, ElevenVoice, Sex } from '../shared/types.ts';

/** What went wrong, in words. ElevenLabs sends its reason along, and it is shown too. */
async function trouble(r: Response): Promise<Problem> {
  let d: unknown = null; try { d = (JSON.parse(await r.text()) as { detail?: unknown }).detail; } catch { /* no reason given */ }
  const o = (d && typeof d === 'object' && !Array.isArray(d) ? d : {}) as Record<string, unknown>, said = String(typeof d === 'string' ? d : Array.isArray(d) ? d.map(x => (x as { msg?: string }).msg).join('. ') : o.message ?? '').slice(0, 300), code = `${o.code ?? ''} ${o.status ?? ''} ${o.type ?? ''}`;
  const why = r.status === 402 || /quota|credit/.test(code) ? 'There are not enough credits.' : /permission/.test(code) || r.status === 403 ? 'The key is not allowed to do this. Give it more rights on elevenlabs.io.' : r.status === 401 ? 'ElevenLabs does not accept the key.' : r.status === 404 ? 'ElevenLabs does not know this voice.' : r.status === 429 ? 'ElevenLabs has too much to do at the moment. Try again in a minute.' : r.status >= 500 ? 'ElevenLabs has a problem at the moment.' : 'ElevenLabs said no.';
  return new Problem(`${why}${said && !why.startsWith(said) ? ` It says: "${said}"` : ''}`, 502, { eleven: r.status, right: /permission/.test(code) });
}
async function call(where: string, init: RequestInit = {}, seconds = 30): Promise<Response> {
  const key = elevenKey(); if (!key) throw new Problem('There is no key for ElevenLabs yet.', 409);
  let r: Response; try { r = await fetch(`${ELEVEN}${where}`, { ...init, headers: { ...(init.body ? { 'content-type': 'application/json' } : {}), 'xi-api-key': key }, signal: AbortSignal.timeout(seconds * 1000), redirect: 'error' }); } catch (e) { throw new Problem((e as Error).name === 'TimeoutError' ? 'ElevenLabs did not answer in time.' : 'ElevenLabs cannot be reached. Is the internet on?', 504); }
  if (!r.ok) throw await trouble(r); return r;
}
const get = async <T>(where: string, seconds = 20) => (await call(where, {}, seconds)).json() as Promise<T>;

// ------------------------------------------------------------------ the account: how many credits are left
export type KeyAccount = Pick<ElevenAccount, 'key' | 'ok' | 'tier' | 'left' | 'limit' | 'resets' | 'note'>;
let account: { at: number; value: KeyAccount } | null = null;
/** Asks again after a minute, or at once with "fresh" (after a line was paid). */
export async function elevenAccount(fresh = false): Promise<KeyAccount> {
  if (!elevenKey()) return { key: false, ok: false, tier: '', left: null, limit: null, resets: null, note: '' }; if (account && !fresh && Date.now() - account.at < 60_000) return account.value;
  let value: KeyAccount; try { const s = await get<{ tier?: string; character_count?: number; character_limit?: number; next_character_count_reset_unix?: number | null }>('/v1/user/subscription', 8); value = { key: true, ok: true, tier: s.tier ?? '', left: Math.max(0, (s.character_limit ?? 0) - (s.character_count ?? 0)), limit: s.character_limit ?? 0, resets: s.next_character_count_reset_unix ? new Date(s.next_character_count_reset_unix * 1000).toISOString() : null, note: '' }; }
  catch (e) { const p = e as Problem, right = !!(p.extra as { right?: boolean } | undefined)?.right; value = { key: true, ok: right, tier: '', left: null, limit: null, resets: null, note: right ? 'This key may not see how many credits are left (right "User: read").' : p.message }; }
  account = { at: Date.now(), value }; return value;
}
export const forgetAccount = () => { account = null; lists.clear(); };

// ------------------------------------------------------------------ voices: your own ones, and the library with Hindi voices of other people
const lists = new Map<string, { at: number; value: { voices: ElevenVoice[]; more: boolean } }>(), samples = new Map<string, string>();
/** Claude found this voice, and here is its free example. */
export const knowSample = (id: string, url: string) => { samples.set(id, url); };
export const sexOf = (s?: string | null): Sex => (/^f/i.test(s ?? '') ? 'f' : /^m/i.test(s ?? '') ? 'm' : ''), ageOf = (s?: string | null): Age => (/child/i.test(s ?? '') ? 'child' : /young/i.test(s ?? '') ? 'young' : /old/i.test(s ?? '') ? 'old' : s ? 'adult' : '');
interface Mine { voice_id: string; name?: string; labels?: Record<string, string>; description?: string | null; preview_url?: string | null; sharing?: { rate?: number | null } | null }
interface Shared { voice_id: string; public_owner_id: string; name: string; gender?: string; age?: string; accent?: string; descriptive?: string; use_case?: string; description?: string | null; preview_url?: string | null; rate?: number | null; language?: string | null; is_added_by_user?: boolean | null; add_blocked_reason?: string | null }
export async function elevenVoices(q: { where: 'mine' | 'library'; search: string; sex: Sex; age: Age; page: number }): Promise<{ voices: ElevenVoice[]; more: boolean }> {
  const name = JSON.stringify(q), old = lists.get(name); if (old && Date.now() - old.at < 120_000) return old.value; const p = new URLSearchParams(), list: ElevenVoice[] = []; let more = false; if (q.search) p.set('search', q.search);
  if (q.where === 'mine') {
    p.set('page_size', '100'); p.set('include_total_count', 'false');
    for (let i = 0; i < 5; i++) { const r = await get<{ voices: Mine[]; has_more?: boolean; next_page_token?: string | null }>(`/v2/voices?${p}`); for (const v of r.voices) { const l = v.labels ?? {}; if (v.preview_url) samples.set(v.voice_id, v.preview_url); list.push({ id: v.voice_id, name: v.name ?? v.voice_id, sex: sexOf(l.gender), age: ageOf(l.age), about: [l.descriptive ?? l.description, l.accent, l.language, v.description].filter(Boolean).join(', ').slice(0, 160), rate: v.sharing?.rate && v.sharing.rate > 0 ? v.sharing.rate : 1, mine: true, owner: '', sample: !!v.preview_url, hindi: l.language === 'hi' || /hindi/i.test(`${l.language ?? ''} ${v.description ?? ''} ${v.name ?? ''}`) }); } if (!r.has_more || !r.next_page_token) break; p.set('next_page_token', r.next_page_token); }
    list.sort((a, b) => Number(b.hindi) - Number(a.hindi));
  } else {
    p.set('page_size', '30'); p.set('language', 'hi'); p.set('page', String(q.page)); p.set('sort', 'usage_character_count_1y'); if (q.sex) p.set('gender', q.sex === 'f' ? 'female' : 'male'); if (q.age) p.set('age', q.age === 'old' ? 'old' : q.age === 'adult' ? 'middle_aged' : 'young');
    const r = await get<{ voices: Shared[]; has_more?: boolean }>(`/v1/shared-voices?${p}`); more = !!r.has_more; for (const v of r.voices) { if (v.preview_url) samples.set(v.voice_id, v.preview_url); if (!v.add_blocked_reason) list.push({ id: v.voice_id, name: v.name, sex: sexOf(v.gender), age: ageOf(v.age), about: [v.descriptive, v.accent, v.use_case?.replace(/_/g, ' '), v.description].filter(Boolean).join(', ').slice(0, 160), rate: v.rate && v.rate > 0 ? v.rate : 1, mine: !!v.is_added_by_user, owner: v.public_owner_id, sample: !!v.preview_url, hindi: true }); }
  }
  const value = { voices: q.where === 'mine' ? list.filter(v => (!q.sex || !v.sex || v.sex === q.sex) && (!q.age || !v.age || v.age === q.age)) : list, more }; lists.set(name, { at: Date.now(), value }); if (lists.size > 60) lists.delete(lists.keys().next().value!); return value;
}
/** The free example of a voice, kept in the cache. The page never talks to another server itself. */
export async function elevenSample(id: string): Promise<string> {
  if (!/^[\w-]{6,60}$/.test(id)) throw new Problem('This voice does not exist.', 404); const file = path.join(CACHE, 'voices', `${sha(id, 24)}.mp3`); if (await exists(file)) return file;
  const url = samples.get(id) ?? (elevenKey() ? (await get<{ preview_url?: string | null }>(`/v1/voices/${id}`)).preview_url : ''), host = url ? new URL(url) : null; if (!url || !host || !([ELEVEN, ELEVEN_MCP].some(o => o && host.origin === new URL(o).origin) || (host.protocol === 'https:' && /(^|\.)(elevenlabs\.io|elevenlabsusercontent\.com|googleapis\.com)$/.test(host.hostname)))) throw new Problem('This voice has no example.', 404);
  let r: Response; try { r = await fetch(url, { signal: AbortSignal.timeout(20_000) }); } catch { throw new Problem('The example cannot be loaded.', 504); } if (!r.ok) throw new Problem('The example cannot be loaded.', 502); const b = Buffer.from(await r.arrayBuffer()); if (b.length > 8e6) throw new Problem('The example is too big.', 502); await fs.mkdir(path.dirname(file), { recursive: true }); const tmp = `${file}.${process.hrtime.bigint()}`; await fs.writeFile(tmp, b); await fs.rename(tmp, file); return file;
}
/** A voice of the library must be in your own list before it can speak. This costs nothing. */
export async function takeVoice(owner: string, id: string, name: string): Promise<string> {
  if (!/^[\w-]{6,100}$/.test(owner) || !/^[\w-]{6,60}$/.test(id)) throw new Problem('This voice does not exist.', 404);
  try { const r = await (await call(`/v1/voices/add/${owner}/${id}`, { method: 'POST', body: JSON.stringify({ new_name: name }) })).json() as { voice_id?: string }; lists.clear(); return r.voice_id ?? id; } catch (e) { if (/already/i.test((e as Error).message)) return id; throw e; }
}

// ------------------------------------------------------------------ speaking
/** Makes one line. "credits" is what ElevenLabs says that it took. Only a "too busy" is tried again, because then nothing was made and nothing was paid. */
export async function elevenSpeak(say: { text: string; voice: string; seed: number; model: string; format: string; stability: number }): Promise<{ sound: Buffer; credits: number | null }> {
  for (let i = 0; ; i++) try {
    const r = await call(`/v1/text-to-dialogue?output_format=${encodeURIComponent(say.format)}`, { method: 'POST', body: JSON.stringify({ inputs: [{ text: say.text, voice_id: say.voice }], model_id: say.model, language_code: 'hi', settings: { stability: say.stability }, seed: say.seed }) }, 120), n = Number(r.headers.get('character-cost') ?? NaN), sound = Buffer.from(await r.arrayBuffer());
    if (sound.length < 500) throw new Problem('ElevenLabs sent an empty sound.', 502); return { sound, credits: Number.isFinite(n) ? n : null };
  } catch (e) { if (i >= 3 || (e as Problem).extra === undefined || ((e as Problem).extra as { eleven?: number }).eleven !== 429) throw e; await wait([2000, 5000, 12_000][i]); }
}
