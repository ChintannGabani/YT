// Starts the website: http://localhost:4400. It answers only to this computer.
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { CLIENT, HOME, PORT } from './config.ts';
import { closeDb, dbReady, dbText, openDb } from './db.ts';
import * as claude from './claude.ts';
import * as jobs from './jobs.ts';
import { changed, closeAll, connect } from './live.ts';
import { scanAll, unwatch, warm, watch } from './scan.ts';
import { channels, ideas } from './routes/channels.ts';
import { files, media } from './routes/files.ts';
import { guard, isPhone, startPhone, stopPhone } from './phone.ts';
import { stories } from './routes/stories.ts';
import { system } from './routes/system.ts';
import { videos } from './routes/videos.ts';
import { voices } from './routes/voices.ts';
import * as speaking from './voices.ts';
import { Problem } from './util.ts';

const app = express(); app.disable('x-powered-by'); app.set('etag', false);

// Other websites in the same browser must not be able to use this one: right name in the address, own mark on every change.
const names = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);
app.use(guard);
app.use((q, r, next) => {
  if (isPhone(q)) { r.setHeader('x-content-type-options', 'nosniff'); r.setHeader('referrer-policy', 'no-referrer'); next(); return; }      // the phone has its own, stronger rules (phone.ts)
  if (!names.has(q.headers.host ?? '')) { r.status(403).end('Only this computer.'); return; }
  const from = q.headers.origin; if (from && !names.has(from.replace(/^http:\/\//, ''))) { r.status(403).end('Only from this website.'); return; }
  if (!['GET', 'HEAD'].includes(q.method) && q.headers['x-sutradhar'] !== '1') { r.status(403).json({ error: 'This change did not come from the website.' }); return; }
  r.setHeader('x-content-type-options', 'nosniff'); r.setHeader('referrer-policy', 'no-referrer'); r.setHeader('cross-origin-resource-policy', 'same-origin'); next();
});

app.get('/api/live', connect);
app.post('/api/quit', (_q, r) => { r.json({ ok: true }); setTimeout(() => void close(0), 200); });
app.use('/api', (q, _r, next) => { if (!dbReady() && q.path !== '/status') throw new Problem('The database is not running.', 503, { db: false, why: dbText() }); next(); });
app.use('/api/files', files);                          // before the JSON reader, because an upload is a stream
app.use('/api/voices/hook', express.json({ limit: '40mb' }));      // an answer of ElevenLabs that Claude passes on may be long
app.use('/api', express.json({ limit: '4mb' }));
app.use('/api/videos', videos); app.use('/api/channels', channels); app.use('/api/ideas', ideas); app.use('/api/stories', stories); app.use('/api/voices', voices); app.use('/api', system);
app.use('/api', () => { throw new Problem('This address does not exist.', 404); });
app.get('/media/:place/*path', media);

// "npm run dev": Vite has the newest page. The built page here can be old, so this address leads there. A phone cannot open it and keeps the built one.
const newest = process.argv.includes('--dev') ? 'http://localhost:4401' : '';
if (newest) app.get('/{*any}', (q, r, next) => (isPhone(q) ? next() : r.redirect(newest + q.originalUrl)));
const page = path.join(CLIENT, 'index.html');
app.use(express.static(CLIENT, { index: false, setHeaders: (r, p) => { if (p.includes(`${path.sep}assets${path.sep}`)) r.setHeader('cache-control', 'public, max-age=31536000, immutable'); } }));
app.get('/{*any}', (_q, r) => {
  if (!fs.existsSync(page)) { r.status(503).type('html').send('<p style="font:18px system-ui;padding:40px">The page is not built yet. Close this window and double-click OPEN-WEBSITE.cmd again.</p>'); return; }
  r.setHeader('content-security-policy', "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"); r.setHeader('cache-control', 'no-cache'); r.sendFile(page);
});
app.use((e: Error & { type?: string; code?: string }, _q: Request, r: Response, _next: NextFunction) => {
  if (r.headersSent) { r.destroy(); return; }
  if (e instanceof Problem) { r.status(e.status).json({ error: e.message, ...e.extra }); return; } if (e.type === 'entity.parse.failed' || e.type === 'entity.too.large') { r.status(400).json({ error: 'The page sent something wrong.' }); return; }
  if (e.code === 'ENOSPC') { r.status(507).json({ error: 'The disk is full.' }); return; } console.error(e); r.status(500).json({ error: `Something went wrong: ${e.message}` });
});

// the database may be started later than the website: try again until it is there
let first = true;
async function ready() {
  if (await openDb()) { if (first) { first = false; const t = Date.now(); await scanAll(); watch(); await jobs.resume(); await claude.resume(); await startPhone(app); console.log(`  Read all folders in ${((Date.now() - t) / 1000).toFixed(1)} s.`); void warm(); } changed('Home', 'Channels', 'Videos', 'Ideas', 'Notes', 'Files', 'Jobs', 'Settings', 'Tales', 'Desk', 'Voices', 'VoiceTools'); return; }
  console.log(`  MongoDB does not answer (${dbText()}). Trying again.`); setTimeout(() => void ready(), 4000).unref();
}
const server = app.listen(PORT, '127.0.0.1', err => {
  if (err) { console.error((err as NodeJS.ErrnoException).code === 'EADDRINUSE' ? `  Port ${PORT} is busy. The website is probably open already: http://localhost:${PORT}` : err); process.exit(1); }
  console.log(`\n  Sutradhar is open:  ${newest || `http://localhost:${PORT}`}\n  Folder: ${HOME}\n\n  Keep this window open. Close it to stop the website.\n`); void ready().catch(e => console.error(e));
});
// "localhost" has two addresses. Browsers try the second one first, so without this every new connection waits a moment.
const second = app.listen(PORT, '::1', () => {}); second.on('error', () => {});
let ending = false;
async function close(code: number) { if (ending) return; ending = true; unwatch(); stopPhone(); await speaking.shutdown(); await jobs.shutdown(); await claude.shutdown(); closeAll(); for (const x of [server, second]) { x.close(); x.closeAllConnections(); } await closeDb().catch(() => {}); process.exit(code); }
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'] as const) process.on(s, () => void close(0));
process.on('unhandledRejection', e => console.error('!', e));
