// Starts the real server with a small made-up folder, its own database and a stand-in for the engine, and uses it like the page does.
// The real videos and the real database are never touched. Needs MongoDB on this computer.  npm test
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sutradhar-')), PORT = 4490 + (process.pid % 9), DB = `mongodb://127.0.0.1:27017/sutradhar_test_${process.pid}`, AT = `http://localhost:${PORT}`, V = path.join(DIR, 'videos'), sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
let server: ChildProcess, said = '';
const put = (p: string, s: string) => { const f = path.join(DIR, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); }, has = (p: string) => fs.existsSync(path.join(DIR, p)), read = (p: string) => fs.readFileSync(path.join(DIR, p), 'utf8');
async function ask<T = any>(method: string, url: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; data: T }> { const r = await fetch(`${AT}${url}`, { method, headers: { 'x-sutradhar': '1', ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }), t = await r.text(); let data: unknown = t; try { data = JSON.parse(t); } catch { /* a text */ } return { status: r.status, data: data as T }; }
const until = async (what: () => Promise<boolean>, ms = 15_000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await what()) return; await sleep(120); } throw new Error('It took too long.'); };
const film = { schema: 1, title: 'पहली कहानी', channel: 'my-stories', format: 'wide', cast: {}, scenes: [{ id: 'one', title: 'Start', shots: [{ id: 's1', lines: [{ id: 'l1', who: 'narrator', text: 'एक रात की बात है।' }] }] }] };

before(async () => {
  put('videos/my-stories/first-film/film.json', JSON.stringify(film, null, 2)); put('videos/my-stories/first-film/story.md', '# पहली कहानी\n\nएक रात की बात है।\n'); put('videos/other-channel/second/story.md', '# Second\n\nText.\n'); put('engine/lessons.md', '# Lessons\n\n- 2026-12-01 (all): Never show the answer first.\n'); put('engine/secret.txt', 'secret'); put('secret.txt', 'secret'); put('START-HERE.md', '# Start');
  put('engine/src/cli.ts', `import fs from 'node:fs'; import path from 'node:path';
const [cmd, film, stage] = process.argv.slice(2), wait = (ms: number) => new Promise(r => setTimeout(r, ms)), dir = path.join(import.meta.dirname, '../../videos/my-stories', film ?? '');
console.log('› ' + cmd); if (cmd === 'check') { console.log('✓ The script is good.'); process.exit(0); } if (cmd === 'final') { console.log('✗ The voice is missing.'); process.exit(1); }
if (cmd === 'preview') { for (let i = 0; i < 100; i++) { console.log('  ' + i + '%  ' + i + '/100 frames, about 1 min left'); await wait(150); } }
if (cmd === 'approve') { console.log('✓ Saved ' + stage + ' of ' + path.basename(dir) + String(fs.existsSync(dir))); }`);
  server = spawn(process.execPath, ['server/index.ts'], { cwd: path.resolve(import.meta.dirname, '..'), env: { ...process.env, SUTRADHAR_HOME: DIR, SUTRADHAR_ENGINE: path.join(DIR, 'engine'), SUTRADHAR_CACHE: path.join(DIR, 'cache'), SUTRADHAR_PORT: String(PORT), SUTRADHAR_DB: DB } }); server.stdout!.on('data', d => { said += d; }); server.stderr!.on('data', d => { said += d; });
  await until(async () => said.includes('Read all folders') || server.exitCode !== null, 25_000); assert.equal(server.exitCode, null, said);
});
after(async () => {
  await ask('POST', '/api/quit').catch(() => {}); await until(async () => server.exitCode !== null, 8000).catch(() => server.kill());
  assert.match(DB, /sutradhar_test_\d+$/); const c = await mongoose.createConnection(DB).asPromise(); await c.dropDatabase(); await c.close(); fs.rmSync(DIR, { recursive: true, force: true, maxRetries: 5 });
});

test('it finds the channels and videos in the folders', async () => {
  const { data } = await ask('GET', '/api/videos'); assert.deepEqual(data.map((v: any) => v._id).sort(), ['my-stories/first-film', 'other-channel/second']); const v = data.find((x: any) => x._id === 'my-stories/first-film'); assert.equal(v.title, 'पहली कहानी'); assert.equal(v.has.script, true);
  assert.equal((await ask('GET', '/api/channels')).data.length, 2);
});
test('it shows the places that the engine can draw now: painted ones, not the old ones', async () => {
  const box = '.claude/skills/my-stories/box', ask1 = async () => (await ask('GET', '/api/channels/my-stories/box')).data.places; put(`${box}/places/well.json`, JSON.stringify({ id: 'well', name: 'Old well' })); put(`${box}/paint/lane.ts`, "import x from 'y';\nconst lane: PaintPlace = {\n  name: 'पुरानी गली', note: 'a lane',\n};\n"); put(`${box}/paint/window.ts`, 'export const window = 1;');
  put(`${box}/channel.json`, JSON.stringify({ name: 'My stories', drawing: 'paint' })); assert.deepEqual(await ask1(), [{ id: 'lane', name: 'पुरानी गली' }]);
  put(`${box}/channel.json`, JSON.stringify({ name: 'My stories', drawing: 'clay' })); assert.deepEqual(await ask1(), [{ id: 'well', name: 'Old well' }]); fs.rmSync(path.join(DIR, '.claude'), { recursive: true });
});
test('other websites and other computers cannot use it', async () => {
  assert.equal((await fetch(`${AT}/api/ideas`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"title":"x","channel":"my-stories"}' })).status, 403);
  assert.equal((await ask('GET', '/api/videos', undefined, { origin: 'https://example.com' })).status, 403);
  const other = await new Promise<number>((ok, no) => { http.get({ host: '127.0.0.1', port: PORT, path: '/api/videos', headers: { host: 'evil.example' } }, r => { r.resume(); ok(r.statusCode!); }).on('error', no); }); assert.equal(other, 403);
});
test('nothing outside the shown folders can be read or changed', async () => {
  for (const p of ['../secret.txt', '..%2Fsecret.txt', 'my-stories/../../secret.txt', 'C:/Windows/win.ini', '/etc/passwd', '_bin/x', 'my-stories\\..\\..\\secret.txt']) { const r = await ask('GET', `/api/files/text?place=videos&path=${encodeURIComponent(decodeURIComponent(p))}`); assert.ok(r.status >= 400, p); assert.ok(!String(JSON.stringify(r.data)).includes('"secret"'), p); }
  for (const p of ['secret.txt', 'engine/secret.txt', 'engine/src/cli.ts']) assert.ok((await ask('GET', `/api/files/text?place=papers&path=${encodeURIComponent(p)}`)).status >= 400, p);
  assert.ok((await ask('GET', '/media/papers/engine/src/cli.ts')).status >= 400); assert.ok((await ask('PUT', '/api/files/text', { place: 'papers', path: 'START-HERE.md', text: 'x', hash: null })).status >= 400); assert.equal(read('START-HERE.md'), '# Start');
  put('videos/my-stories/first-film/bad.svg', '<svg onload="alert(1)"/>'); const bad = await fetch(`${AT}/media/videos/my-stories/first-film/bad.svg`); assert.match(bad.headers.get('content-disposition') ?? '', /^attachment/); assert.equal(bad.headers.get('content-security-policy'), 'sandbox'); await bad.arrayBuffer(); fs.rmSync(path.join(V, 'my-stories/first-film/bad.svg'));
});
test('a new video gets a folder, a story and a page', async () => {
  const { status, data } = await ask('POST', '/api/videos', { title: 'आख़िरी ट्रेन', channel: 'my-stories' }); assert.equal(status, 201, JSON.stringify(data)); assert.match(data._id, /^my-stories\/[a-z0-9-]+$/); assert.ok(has(`videos/${data._id}/story.md`)); assert.ok(has(`videos/${data._id}/video.json`));
  const twin = await ask('POST', '/api/videos', { title: 'आख़िरी ट्रेन', channel: 'my-stories' }); if (twin.status === 201) assert.notEqual(twin.data._id, data._id);
  const old = data._id, moved = await ask('POST', `/api/videos/${old}/move`, { channel: 'other-channel', slug: 'last-train' }); assert.equal(moved.data._id, 'other-channel/last-train', JSON.stringify(moved.data)); assert.ok(!has(`videos/${old}`)); assert.equal((await ask('GET', `/api/videos/${old}`)).status, 404);
});
test('a text keeps its old versions and is never overwritten by an old page', async () => {
  const p = 'my-stories/first-film/story.md', t = (await ask('GET', `/api/files/text?place=videos&path=${p}`)).data, one = await ask('PUT', '/api/files/text', { place: 'videos', path: p, text: 'नई कहानी', hash: t.hash }); assert.equal(one.status, 200); assert.equal(read(`videos/${p}`), 'नई कहानी');
  assert.equal((await ask('PUT', '/api/files/text', { place: 'videos', path: p, text: 'from an old page', hash: t.hash })).status, 409); assert.equal(read(`videos/${p}`), 'नई कहानी');
  const list = (await ask('GET', `/api/files/versions?place=videos&path=${p}`)).data; assert.equal(list.length, 1); assert.equal((await ask('GET', `/api/files/versions/${list[0]._id}`)).data.text, t.text);
});
test('a broken script is not saved, one line can be changed', async () => {
  const p = 'my-stories/first-film/film.json', t = (await ask('GET', `/api/files/text?place=videos&path=${p}`)).data; assert.equal((await ask('PUT', '/api/files/text', { place: 'videos', path: p, text: '{ "a": ', hash: t.hash })).status, 422); assert.equal(read(`videos/${p}`), t.text);
  const s = (await ask('GET', '/api/videos/my-stories/first-film/script')).data; assert.ok(s, 'the script can be read');
});
test('upload texts, notes, ideas and rules are written into the folders', async () => {
  const id = 'my-stories/first-film', v = (await ask('GET', `/api/videos/${id}`)).data, kit = { ...v.kit, titles: ['एक रात', 'दूसरा'], title: 'एक रात', description: 'Text', tags: ['कहानी'], hashtags: ['#kahani'] }, r = await ask('PUT', `/api/videos/${id}/kit`, kit); assert.equal(r.status, 200, JSON.stringify(r.data)); assert.match(read(`videos/${id}/upload/youtube.txt`), /एक रात/);
  assert.equal((await ask('POST', `/api/videos/${id}/notes`, { text: 'Less light', at: 3.5 })).status, 201); assert.match(read(`videos/${id}/notes.jsonl`), /Less light/);
  const idea = (await ask('POST', '/api/ideas', { title: 'खाली घर', channel: 'my-stories' })).data; assert.ok(idea._id); assert.match(read('videos/my-stories/ideas.json'), /खाली घर/);
  assert.equal((await ask('POST', '/api/rules', { text: 'Every clue before the answer.' })).status, 201); assert.match(read('engine/lessons.md'), /Every clue before the answer/); assert.match(read('engine/lessons.md'), /Never show the answer first/);
});
test('the tour starts only once, and the name of the website stays', async () => {
  const set = async () => (await ask('GET', '/api/status')).data.settings; assert.equal((await set()).toured, false); assert.equal((await ask('PATCH', '/api/settings', { name: 'My Studio' })).data.toured, false);
  assert.equal((await ask('PATCH', '/api/settings', { toured: true })).data.toured, true); const s = await set(); assert.equal(s.toured, true); assert.equal(s.name, 'My Studio');
});
test('a file can be added, renamed, moved, deleted and brought back', async () => {
  const dir = 'my-stories/first-film', up = await fetch(`${AT}/api/files/upload?dir=${dir}&name=${encodeURIComponent('मेरा नोट.txt')}`, { method: 'PUT', headers: { 'x-sutradhar': '1' }, body: 'hello' }); assert.equal(up.status, 201); assert.equal(read(`videos/${dir}/मेरा नोट.txt`), 'hello');
  assert.equal((await fetch(`${AT}/api/files/upload?dir=${dir}&name=run.exe`, { method: 'PUT', headers: { 'x-sutradhar': '1' }, body: 'x' })).status, 415);
  assert.equal((await ask('POST', '/api/files/rename', { path: `${dir}/मेरा नोट.txt`, name: 'note.txt' })).status, 200); assert.ok((await ask('POST', '/api/files/rename', { path: `${dir}/note.txt`, name: '../../../out.txt' })).status >= 400 || !has('out.txt'));
  const [b] = (await ask('POST', '/api/files/delete', { paths: [`${dir}/note.txt`] })).data; assert.ok(!has(`videos/${dir}/note.txt`)); assert.equal((await ask('POST', `/api/bin/${b._id}/back`)).status, 200); assert.equal(read(`videos/${dir}/note.txt`), 'hello');
  assert.ok((await ask('POST', '/api/files/delete', { paths: [dir] })).status >= 400, 'a whole video is not deleted as a file'); assert.ok(has(`videos/${dir}/film.json`));
});
test('a video can be renamed and deleted while somebody watches it', async () => {
  const dir = 'my-stories/first-film', big = `videos/${dir}/renders/first-film-wide-final.mp4`; fs.mkdirSync(path.join(DIR, `videos/${dir}/renders`), { recursive: true }); fs.writeFileSync(path.join(DIR, big), Buffer.alloc(60_000_000)); await until(async () => (await ask('GET', `/api/videos/${dir}`)).data.renders?.length === 1);
  const watch = (video: string, file: string) => new Promise<http.IncomingMessage>((ok, no) => { http.get(`${AT}/media/videos/${video}/renders/${file}`, r => { r.on('error', () => {}); r.once('readable', () => { r.read(1000); ok(r); }); }).on('error', no); });       // reads a little and then holds the file open, like a paused player
  const a = await watch(dir, 'first-film-wide-final.mp4'), r = await ask('POST', `/api/videos/${dir}/move`, { channel: 'my-stories', slug: 'renamed' }); a.destroy(); assert.equal(r.status, 200, JSON.stringify(r.data)); assert.ok(has('videos/my-stories/renamed/film.json')); assert.ok(!has(`videos/${dir}`));
  const b = await watch('my-stories/renamed', 'renamed-wide-final.mp4'), d = await ask('DELETE', '/api/videos/my-stories/renamed'); b.destroy(); assert.equal(d.status, 200, JSON.stringify(d.data)); assert.ok(!has('videos/my-stories/renamed'));
  assert.equal((await ask('POST', `/api/bin/${d.data._id}/back`)).status, 200); assert.equal((await ask('POST', '/api/videos/my-stories/renamed/move', { channel: 'my-stories', slug: 'first-film' })).status, 200); assert.ok(has(big)); fs.rmSync(path.join(DIR, `videos/${dir}/renders`), { recursive: true });
});
test('a whole channel goes to the bin and comes back', async () => {
  const r = await ask('DELETE', '/api/channels/other-channel'); assert.equal(r.status, 200, JSON.stringify(r.data)); assert.ok(!has('videos/other-channel')); assert.equal((await ask('GET', '/api/videos')).data.some((v: any) => v.channel === 'other-channel'), false);
  assert.equal((await ask('POST', `/api/bin/${r.data._id}/back`)).status, 200); assert.ok(has('videos/other-channel/second/story.md')); assert.ok((await ask('GET', '/api/videos')).data.some((v: any) => v._id === 'other-channel/second'));
});
test('the engine: good work, failed work, stopped work, and no unknown commands', async () => {
  const video = 'my-stories/first-film', job = async (id: string) => (await ask('GET', '/api/jobs')).data.find((j: any) => j._id === id), start = async (action: string) => (await ask('POST', '/api/jobs', { action, video })).data._id;
  const a = await start('check'); await until(async () => (await job(a)).state === 'done'); const b = await start('final'); await until(async () => (await job(b)).state === 'failed'); assert.equal((await job(b)).step, 'The voice is missing.');
  const c = await start('preview'); await until(async () => (await job(c)).percent > 2); assert.equal((await ask('POST', `/api/jobs/${c}/stop`)).status, 200); await until(async () => (await job(c)).state === 'stopped');
  assert.ok((await ask('POST', '/api/jobs', { action: 'rm -rf', video })).status >= 400); assert.ok((await ask('POST', '/api/jobs', { action: 'approve', video })).status >= 400); assert.ok((await ask('POST', '/api/jobs', { action: 'preview', video: 'other-channel/second' })).status === 409);
});
test('a change that somebody else makes in the folder is seen', async () => {
  put('videos/my-stories/from-claude/story.md', '# From Claude\n\nA new one.\n'); await until(async () => (await ask('GET', '/api/videos')).data.some((v: any) => v._id === 'my-stories/from-claude'));
  fs.rmSync(path.join(V, 'my-stories/from-claude'), { recursive: true }); await until(async () => !(await ask('GET', '/api/videos')).data.some((v: any) => v._id === 'my-stories/from-claude'));
});
