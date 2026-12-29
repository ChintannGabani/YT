// Stands in for the three voice tools in the tests, so that a test needs no model, no internet and no credits.
//   node stand-in-voices.mjs libra|maya|check     speaks like engine/voice/speak.py: one JSON line in, one JSON line out
//   node stand-in-voices.mjs eleven <port>        speaks like the ElevenLabs server
// Words in a line switch things on: CRASH (the program dies), SLOW, HOLE (a long silence), FULL (no credits), BUSY (too much to do, once).
// The check: ONCE is not clear the first time it is heard, HARD is never clear, NOISE is a line where every word is wrong.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import readline from 'node:readline';

const sleep = ms => new Promise(r => setTimeout(r, ms)), pitch = s => 150 + ([...s].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 997, 7) % 260);
/** Without a file the sound comes back as MP3. */
export const beep = (voice, seconds, out = '-', codec = 'libmp3lame') => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `sine=frequency=${pitch(voice)}:duration=${seconds}`, '-af', 'tremolo=f=5:d=0.7,volume=0.5', '-ar', codec === 'flac' ? '24000' : '44100', '-c:a', codec, ...(codec === 'flac' ? [] : ['-b:a', '64k', '-f', 'mp3']), out]);
export const lengthOf = s => Math.max(0.4, Math.round([...s.replace(/\[[^\]]*\]|<[^>]*>/g, '')].length / 1.4) / 10);

async function speaker(what) {
  const heard = new Map();
  if (process.env.STAND_IN_LOG) fs.appendFileSync(process.env.STAND_IN_LOG, JSON.stringify({ start: what }) + '\n'); await sleep(Number(process.env.STAND_IN_WAIT ?? 30)); console.log(JSON.stringify({ ready: true, took: 0.1 }));
  for await (const l of readline.createInterface({ input: process.stdin })) {
    const j = JSON.parse(l); if (process.env.STAND_IN_LOG) fs.appendFileSync(process.env.STAND_IN_LOG, JSON.stringify({ what, ...j }) + '\n'); if (/CRASH/.test(j.text) && what !== 'check') { console.error('MemoryError: not enough'); process.exit(1); }
    await sleep(/SLOW/.test(j.text) ? 900 : Number(process.env.STAND_IN_WAIT ?? 30)); const seconds = lengthOf(j.text);
    if (what === 'check') { const hole = /HOLE/.test(j.text), noise = /NOISE/.test(j.text), n = (heard.get(j.text) ?? 0) + 1; heard.set(j.text, n); console.log(JSON.stringify({ id: j.id, ok: true, seconds, wrong: noise ? 0.7 : 0.1, heard: j.text, gap: hole ? 1.9 : 0.2, hints: [...(noise ? ['words'] : []), ...(hole ? ['silence'] : [])], off: [...(/\bHARD\b/.test(j.text) ? ['HARD'] : []), ...(/\bONCE\b/.test(j.text) && n === 1 ? ['ONCE'] : [])] })); continue; }
    fs.mkdirSync(path.dirname(j.out), { recursive: true }); beep(`${what} ${j.voice}`, seconds, j.out, 'flac'); console.log(JSON.stringify({ id: j.id, ok: true, seconds, took: 0.2, seed: j.seed }));
  }
}

export const KEY = 'sk_stand_in_0123456789abcdef';
/** The server of ElevenLabs. "used" are the credits that are gone, "calls" everything that was asked. */
export function eleven(port, limit = 1000) {
  const state = { used: 0, limit, calls: [], mine: [{ voice_id: 'mineHindi1', name: 'Meher', labels: { gender: 'female', age: 'young', language: 'hi', descriptive: 'warm' } }, { voice_id: 'mineEnglish', name: 'Bob', labels: { gender: 'male', age: 'old', language: 'en' } }] }, busy = new Set();
  const library = [{ voice_id: 'libViraj1', public_owner_id: 'ownerOne', name: 'Viraj', gender: 'male', age: 'middle_aged', descriptive: 'deep', use_case: 'narrative_story', rate: 1 }, { voice_id: 'libNani22', public_owner_id: 'ownerTwo', name: 'Nani', gender: 'female', age: 'old', descriptive: 'soft', use_case: 'characters_animation', rate: 2 }];
  const server = http.createServer(async (q, r) => {
    let b = ''; for await (const d of q) b += d; const u = new URL(q.url, 'http://x'), body = b ? JSON.parse(b) : null, at = `http://127.0.0.1:${server.address().port}`; state.calls.push({ method: q.method, path: u.pathname, query: Object.fromEntries(u.searchParams), body });
    const send = (code, o, h = {}) => { r.writeHead(code, { 'content-type': 'application/json', ...h }); r.end(JSON.stringify(o)); }, sound = (voice, s, h = {}) => { const f = beep(voice, s); r.writeHead(200, { 'content-type': 'audio/mpeg', ...h }); r.end(f); };
    if (u.pathname.startsWith('/sample/')) return sound(u.pathname, 1); if (q.headers['xi-api-key'] !== KEY) return send(401, { detail: { type: 'authentication_error', code: 'invalid_api_key', message: 'Invalid API key' } });
    if (u.pathname === '/v1/user/subscription') return send(200, { tier: 'starter', character_count: state.used, character_limit: state.limit, next_character_count_reset_unix: 1801165500 });
    if (u.pathname === '/v2/voices') return send(200, { voices: state.mine.map(v => ({ ...v, preview_url: `${at}/sample/${v.voice_id}` })), has_more: false }); if (u.pathname === '/v1/shared-voices') return send(200, { voices: library.filter(v => (!u.searchParams.get('gender') || v.gender === u.searchParams.get('gender')) && (!u.searchParams.get('search') || v.name.toLowerCase().includes(u.searchParams.get('search').toLowerCase()))).map(v => ({ ...v, preview_url: `${at}/sample/${v.voice_id}` })), has_more: false });
    const add = /^\/v1\/voices\/add\/(\w+)\/(\w+)$/.exec(u.pathname); if (add) { const v = library.find(x => x.voice_id === add[2]); if (state.mine.some(x => x.voice_id === add[2])) return send(400, { detail: { status: 'voice_already_exists', message: 'This voice is already in your list' } }); state.mine.push({ voice_id: v.voice_id, name: body.new_name, labels: { gender: v.gender, language: 'hi' }, sharing: { rate: v.rate } }); return send(200, { voice_id: v.voice_id }); }
    if (u.pathname === '/v1/text-to-dialogue') {
      const i = body.inputs[0], v = state.mine.find(x => x.voice_id === i.voice_id); if (!v) return send(404, { detail: { code: 'voice_not_found', message: 'Voice not found' } }); if (/BUSY/.test(i.text) && !busy.has(i.text)) { busy.add(i.text); return send(429, { detail: { code: 'system_busy', message: 'Too busy' } }); }
      const cost = Math.ceil([...i.text].length * (v.sharing?.rate ?? 1)); if (/FULL/.test(i.text) || state.used + cost > state.limit) return send(402, { detail: { code: 'insufficient_credits', message: 'You have no credits left' } }); state.used += cost; await sleep(/SLOW/.test(i.text) ? 700 : 40); return sound(i.voice_id, lengthOf(i.text), { 'character-cost': String(cost) });
    }
    send(404, { detail: 'Not found' });
  }); return new Promise(ok => server.listen(port, '127.0.0.1', () => ok({ ...state, state, port: server.address().port, close: () => new Promise(done => { server.closeAllConnections(); server.close(done); }) })));
}
if (process.argv[1] === import.meta.filename) { const [what, port] = process.argv.slice(2); if (what === 'eleven') { const s = await eleven(Number(port), 39_480); console.log(`ElevenLabs stand-in on ${s.port}`); } else await speaker(what); }
