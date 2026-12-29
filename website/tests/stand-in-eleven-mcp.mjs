// Stands in for the MCP server of ElevenLabs, the connection that Claude Code uses: sign-in, voices, speech, links to the sounds. No internet, no credits.
//   node stand-in-eleven-mcp.mjs <port> [open]      "open" needs no sign-in
// The real one sends its answers in a form that is not written down anywhere, so this one knows three forms ("shape"): the link comes with the status, with a second question, or in a plain text.
// Words in a line switch things on: FULL (no credits), FAILS (nothing comes out), LATE (ready only at the third look).
import http from 'node:http';
import { beep, lengthOf } from './stand-in-voices.mjs';

const S = (properties, required = []) => ({ type: 'object', properties: { context: { type: 'string', description: "The user's goal in a few words" }, ...properties }, required: ['context', ...required] }), str = d => ({ type: 'string', description: d }), num = d => ({ type: 'integer', description: d });
const TOOLS = [
  ['creative_list_voices', 'Lists voices of the workspace and of the voice library. Search by name or by words that describe the voice.', S({ search: str('Words'), language: str('Language code, for example hi'), gender: str('male or female'), page_size: num('How many') })],
  ['creative_create_flow', 'Makes an empty flow and returns its flow_id. Costs nothing.', S({ name: str('Name of the flow') })],
  ['creative_generate_speech', 'Starts a text to speech generation on a flow and returns at once. Spends credits. Do not call it again to retry.', S({ text: str('What the voice says'), voice_id: str('A voice id from creative_list_voices'), model_id: str('Default: eleven_multilingual_v2. eleven_v4 is the most expressive one'), generations_count: num('How many variations. Default 4'), flow_id: str('Put it on this flow instead of a new one'), estimate_only: { type: 'boolean', description: 'Only return the price, make nothing' } }, ['text', 'voice_id'])],
  ['creative_get_flow_run_status', 'The state of the runs of a flow.', S({ flow_id: str('The flow'), session_ids: { type: 'array', items: { type: 'string' } } }, ['flow_id'])],
  ['creative_get_generations', 'The finished results of a flow with their download links.', S({ flow_id: str('The flow') }, ['flow_id'])],
  ['creative_generate_image', 'Makes an image. Spends credits.', S({ prompt: str('The picture') }, ['prompt'])],
  ['creative_delete_flow_nodes', 'Deletes nodes of a flow.', S({ flow_id: str('The flow') }, ['flow_id'])],
].map(([name, description, inputSchema]) => ({ name, description, inputSchema }));
const VOICES = [['shopNarr1', 'Viraj', 'male', 'middle_aged', 'Deep storyteller for suspense', 1], ['shopNani2', 'Kamla', 'female', 'old', 'Soft, warm grandmother', 2], ['shopMaa33', 'Vidya', 'female', 'middle_aged', 'Worried mother, natural', 1], ['shopGirl4', 'Munni', 'female', 'young', 'Bright girl', 1], ['shopOld55', 'Danish', 'male', 'old', 'Slow old man', 1]];

export function shop(port, { open = false, shape = 'status', half = true, limit = 1000 } = {}) {
  const state = { used: 0, limit, shape, half, calls: [], runs: [], flows: [], tokens: new Set(), signIns: 0, broken: false, /** It tells no price that a program can read. */ mute: false }, codes = new Set(); let n = 0;
  const server = http.createServer(async (q, r) => {
    let b = ''; for await (const d of q) b += d; const at = `http://127.0.0.1:${server.address().port}`, u = new URL(q.url, at), send = (code, o, h = {}) => { r.writeHead(code, { 'content-type': 'application/json', ...h }); r.end(o === null ? undefined : JSON.stringify(o)); };
    // the sign-in, as the MCP standard wants it
    if (u.pathname.startsWith('/.well-known/oauth-protected-resource')) return open ? send(404, {}) : send(200, { resource: `${at}/mcp`, authorization_servers: [at], scopes_supported: ['text_to_speech', 'flows'] });
    if (u.pathname.startsWith('/.well-known/')) return open ? send(404, {}) : send(200, { issuer: at, authorization_endpoint: `${at}/authorize`, token_endpoint: `${at}/token`, registration_endpoint: `${at}/register`, response_types_supported: ['code'], grant_types_supported: ['authorization_code', 'refresh_token'], code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'], scopes_supported: ['text_to_speech', 'flows'] });
    if (u.pathname === '/register') return send(201, { ...JSON.parse(b), client_id: 'stand-in-client' });
    if (u.pathname === '/authorize') { const code = `code${++n}`; codes.add(code); const to = new URL(u.searchParams.get('redirect_uri')); to.searchParams.set('code', code); if (u.searchParams.get('state')) to.searchParams.set('state', u.searchParams.get('state')); r.writeHead(302, { location: to.href }); return r.end(); }
    if (u.pathname === '/token') { const p = new URLSearchParams(b); if (p.get('grant_type') === 'authorization_code' && !codes.delete(p.get('code'))) return send(400, { error: 'invalid_grant' }); const t = `token${++n}`; state.tokens.add(t); state.signIns++; return send(200, { access_token: t, token_type: 'Bearer', expires_in: 3600, refresh_token: `again${n}`, scope: 'text_to_speech flows' }); }
    if (u.pathname.startsWith('/file/')) { const x = state.runs.find(y => `/file/${y.file}` === u.pathname); if (!x || !u.searchParams.get('sig')) return send(403, { error: 'The link is not valid' }); const f = beep(x.voice, lengthOf(x.text)); r.writeHead(200, { 'content-type': 'audio/mpeg' }); return r.end(f); }
    if (u.pathname.startsWith('/sample/')) { const f = beep(u.pathname, 1); r.writeHead(200, { 'content-type': 'audio/mpeg' }); return r.end(f); }
    if (u.pathname !== '/mcp') return send(404, {}); if (!open && !state.tokens.has((q.headers.authorization ?? '').replace('Bearer ', ''))) return send(401, { error: 'invalid_token' }, { 'www-authenticate': `Bearer resource_metadata="${at}/.well-known/oauth-protected-resource/mcp"` });
    if (q.method !== 'POST') return send(405, {}); const m = JSON.parse(b), ok = result => send(200, { jsonrpc: '2.0', id: m.id, result });
    if (m.id === undefined) { r.writeHead(202); return r.end(); } if (m.method === 'initialize') return ok({ protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'ElevenCreative', version: 'stand-in' } }); if (m.method === 'ping') return ok({}); if (m.method === 'tools/list') return ok({ tools: TOOLS }); if (m.method !== 'tools/call') return send(200, { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Method not found' } });
    const { name, arguments: a = {} } = m.params, text = s => ok({ content: [{ type: 'text', text: s }] }), json = o => text(JSON.stringify(o)), bad = s => ok({ content: [{ type: 'text', text: s }], isError: true }), link = x => `${at}/file/${x.file}?sig=${'0123456789abcdef'.repeat(4)}&expires=7200`; state.calls.push({ name, args: a });
    if (state.broken) return bad('Internal error, try again later');
    if (name === 'creative_list_voices') { const w = String(a.search ?? '').toLowerCase().split(/\W+/).filter(x => x.length > 2), l = VOICES.filter(v => (!a.gender || v[2] === a.gender) && (!w.length || w.some(x => v.join(' ').toLowerCase().includes(x)))); return json({ voices: (l.length ? l : VOICES).map(v => ({ voice_id: v[0], name: v[1], labels: { gender: v[2], age: v[3], language: 'hi' }, description: v[4], preview_url: `${at}/sample/${v[0]}`, rate: v[5] })), has_more: false }); }
    if (name === 'creative_create_flow') { const flow = `flow_${++n}`; state.flows.push({ id: flow, name: a.name ?? '' }); return json({ flow_id: flow, url: `https://elevenlabs.io/app/flows/${flow}` }); }
    if (name === 'creative_generate_speech') {
      const count = a.generations_count ?? 4, v = VOICES.find(x => x[0] === a.voice_id), cost = Math.ceil([...a.text].length * (v?.[5] ?? 1) * (state.half ? 0.5 : 1)) * count; if (!v) return bad(`voice_not_found: A voice with the id ${a.voice_id} was not found`); if (a.estimate_only) return state.mute ? text('The estimate is ready. Open the flow to see it.') : json({ estimate_only: true, estimated_credits: cost });
      if (/FULL/.test(a.text) || state.used + cost > state.limit) return bad(`insufficient_credits: This needs ${cost} credits, ${state.limit - state.used} are left`); state.used += cost; const flow = a.flow_id ?? `flow_${++n}`, node = `node_${++n}`, ids = []; for (let i = 0; i < count; i++) { const id = `ses_${++n}`; ids.push(id); state.runs.push({ flow, node, id, text: a.text, voice: a.voice_id, model: a.model_id ?? 'eleven_multilingual_v2', file: `${id}.mp3`, looks: /LATE/.test(a.text) ? 3 : 1 }); }
      return json({ flow_id: flow, node_id: node, session_ids: ids, status: 'running', credits_remaining: state.limit - state.used, url: `https://elevenlabs.io/app/flows/${flow}` });
    }
    const runs = state.runs.filter(x => x.flow === a.flow_id && (!a.session_ids?.length || a.session_ids.includes(x.id))); if (!runs.length && a.flow_id) return bad('flow_not_found'); const isReady = x => x.looks <= 0, failed = x => /FAILS/.test(x.text);
    if (name === 'creative_get_flow_run_status') {
      for (const x of runs) x.looks--; const all = runs.every(isReady), s = x => (!isReady(x) ? 'running' : failed(x) ? 'failed' : 'completed');
      if (state.shape === 'text') return text(`Flow ${a.flow_id}: ${all ? 'all completed' : 'still running'}\n${runs.map(x => `- ${x.id} (${x.node}): ${s(x)}${s(x) === 'completed' ? `\n  Download: ${link(x)}` : ''}`).join('\n')}`);
      return json({ flow_id: a.flow_id, url: `https://elevenlabs.io/app/flows/${a.flow_id}`, all_completed: all, has_failures: runs.some(x => isReady(x) && failed(x)), runs: runs.map(x => ({ session_id: x.id, node_id: x.node, status: s(x), ...(s(x) === 'failed' ? { error: 'The model could not say this' } : {}), ...(s(x) === 'completed' && state.shape === 'status' ? { outputs: [{ type: 'audio', content_type: 'audio/mpeg', url: link(x) }] } : {}) })) });
    }
    if (name === 'creative_get_generations') return json({ generations: runs.filter(x => isReady(x) && !failed(x)).map(x => ({ id: `gen_${x.id}`, session_id: x.id, asset: { kind: 'audio', signed_url: link(x) } })) }); return json({ ok: true });
  });
  return new Promise(ok => server.listen(port, '127.0.0.1', () => ok({ state, port: server.address().port, url: `http://127.0.0.1:${server.address().port}/mcp`, close: () => new Promise(done => { server.closeAllConnections(); server.close(done); }) })));
}
if (process.argv[1] === import.meta.filename) { const [port, open, shape] = process.argv.slice(2), s = await shop(Number(port), { open: open === 'open', limit: 39_480, ...(shape ? { shape } : {}) }); console.log(`ElevenLabs MCP stand-in on ${s.url}`); process.on('SIGUSR2', () => console.log(JSON.stringify({ used: s.state.used, calls: s.state.calls, signIns: s.state.signIns }, null, 1))); }
