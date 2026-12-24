// Frame-exact capture through headless Chrome. No npm packages (Node 22+). Run from the project folder.
//   node tools/capture.mjs check                         boot, list shots + captions, report errors
//   node tools/capture.mjs cues                          write data/cues.json (the sound cues, for tools/mix.py)
//   node tools/capture.mjs sheet review/all.jpg [step=0.5] [cols=9]   contact sheet, a frame every `step` s, time-stamped
//   node tools/capture.mjs frames review/full "1.2,8.4"  full-size JPEGs of those times
//   node tools/capture.mjs render renders/out.mp4 [--budget 240] [--mb 24]   THE FINAL FILM, in 3 s parts that survive a
//        stop: renders the parts still missing (with --budget it stops after about that many seconds, 240 by default
//        on Claude web; run the same line again to go on), then joins them with data/mix.wav into one MP4 under --mb MB
//        (default 24: Claude web's file limit is 30 MB; --mb 0 = no limit, best quality, for a computer).
//        Prints "RENDER DONE <file>" or "RENDER PAUSED n/m parts". Editing the project discards the old parts.
//   node tools/capture.mjs render renders/out.mp4 --mb 0 --jobs 4   the same with 4 browsers side by side (a computer with
//        4+ cores: about 3-4x faster; each browser needs ~0.5 GB of memory). render_local.sh picks this for you.
//   node tools/capture.mjs render renders/out.mp4 --bg 240   the same render running on in the background: each call
//        waits up to 240 s and reports (RENDER RUNNING / RENDER DONE); call again until DONE. Best for Claude web.
//   node tools/capture.mjs video renders/out.mp4 [start end] [--draft]   one pass, no parts (quick tests, a short range)
//   node tools/capture.mjs preview                       serve the project and print a URL to watch it in a browser
//   node tools/capture.mjs stylesheet ../style-sheet.png  render sheet.html (the style sheet) to a PNG
//   node tools/capture.mjs stylesheet ../cast-1.png cast.html phase=1   the cast sheet (all characters of a phase: 1, 2, 3, mounts)
//   node tools/capture.mjs chrome                     which browser will render (setup.sh uses this)
//   node tools/capture.mjs bench                         how long each shot takes to draw, slowest first
// CHROME=/path/to/chrome overrides the browser (else Chrome, Chromium, Edge, a Playwright / Puppeteer Chromium, or the
// Chromium that setup.sh installs from npm when the computer has none, is found; CHROME=npm forces that one).
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import crypto from 'node:crypto';

const T_START = Date.now();   // render --budget counts from here, Chrome's start included
process.env.PATH += path.delimiter + path.join(process.env.DIVINE_HOME || path.join(os.homedir(), '.faceless-divine-shorts'), 'bin');   // setup.sh's ffmpeg, if the computer has none
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FPS = +(process.env.FPS || 30);
/** Playwright's own Chromium (cloud sandboxes often have one): ~/.cache/ms-playwright/chromium-NNNN/chrome-linux/chrome */
function playwrightChromes() {
  const out = [];
  for (const base of [process.env.PLAYWRIGHT_BROWSERS_PATH, path.join(os.homedir(), '.cache/ms-playwright'), '/root/.cache/ms-playwright', '/ms-playwright', '/opt/pw-browsers']) {
    if (!base || !fs.existsSync(base)) continue;
    for (const d of fs.readdirSync(base).filter((n) => /^chromium/.test(n)).sort().reverse())
      for (const sub of ['chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-linux/headless_shell', 'chrome-headless-shell-linux64/chrome-headless-shell']) out.push(path.join(base, d, sub));
  }
  for (const kind of ['chrome', 'chrome-headless-shell']) {   // Puppeteer's cache: ~/.cache/puppeteer/chrome/linux-NNN/chrome-linux64/chrome
    const base = path.join(os.homedir(), '.cache/puppeteer', kind);
    if (fs.existsSync(base)) for (const d of fs.readdirSync(base).sort().reverse()) out.push(path.join(base, d, 'chrome-linux64/chrome'), path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell'));
  }
  return out;
}
/** last resort: the Chromium setup.sh installs from npm (@sparticuz/chromium, with its own software WebGL) when the
 *  computer has no browser; it unpacks itself to /tmp/chromium, and again whenever /tmp was cleared */
async function npmChrome() {
  const FH = process.env.DIVINE_HOME || path.join(os.homedir(), '.faceless-divine-shorts');
  const idx = path.join(FH, 'chromium/node_modules/@sparticuz/chromium/build/index.js');
  if (!fs.existsSync(idx)) return null;
  try { return await (await import(pathToFileURL(idx).href)).default.executablePath(); } catch { return null; }
}
const CHROME = process.env.CHROME === 'npm' ? null : [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
  '/usr/bin/chromium-browser', '/usr/lib/chromium/chromium', '/snap/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', ...playwrightChromes()].find((p) => p && fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')));
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] != null ? +args[i + 1] : d; };   // --budget 240
const [mode, ...rest] = args.filter((a, i) => !a.startsWith('--') && !['--budget', '--mb', '--part', '--bg', '--jobs'].includes(args[i - 1]));
if (typeof WebSocket === 'undefined') { console.error('Node.js 22 or newer is needed (this is ' + process.version + ')'); process.exit(1); }

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.otf': 'font/otf',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm' };
function serve(port = 0) {
  return new Promise((res) => {
    const srv = http.createServer((req, r) => {
      const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      const size = fs.statSync(f).size, type = MIME[path.extname(f).toLowerCase()] || 'application/octet-stream';
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (m) {                                                   // byte ranges: video elements need them to seek
        let a = m[1] === '' ? size - +m[2] : +m[1], b = m[1] !== '' && m[2] !== '' ? +m[2] : size - 1;
        a = Math.max(0, a); b = Math.min(b, size - 1);
        if (a > b) { r.writeHead(416, { 'Content-Range': `bytes */${size}` }); r.end(); return; }
        r.writeHead(206, { 'Content-Type': type, 'Content-Length': b - a + 1, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' });
        fs.createReadStream(f, { start: a, end: b }).pipe(r); return;
      }
      r.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(r);
    });
    srv.listen(port, '127.0.0.1', () => res(srv));
  });
}

async function openPage(port, page = 'index.html') {
  const exe = CHROME || await npmChrome();
  if (!exe) throw new Error('Chrome not found: run SKILL/scripts/setup.sh (it installs a Chromium when there is none), install Google Chrome, or set CHROME=/path/to/chrome');
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-chrome-'));
  const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--window-size=1920,1920', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.env.SOFTWARE_GL ? ['--use-angle=swiftshader'] : []), ...(process.getuid?.() === 0 ? ['--no-sandbox', '--disable-dev-shm-usage'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--autoplay-policy=no-user-gesture-required', '--disable-backgrounding-occluded-windows', ...(process.env.CHROME_FLAGS ? process.env.CHROME_FLAGS.split(' ') : []), 'about:blank'], { stdio: 'ignore' });
  let dbg;
  for (let i = 0; i < 200 && !dbg; i++) { try { dbg = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { await sleep(100); } }
  if (!dbg) throw new Error('Chrome did not start');
  const r = await fetch(`http://127.0.0.1:${dbg}/json/new?${encodeURIComponent(`http://127.0.0.1:${port}/${page}?capture=1${process.env.QS || ''}`)}`, { method: 'PUT' });
  const target = await r.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map(), logs = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push('ERROR ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const x = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description || x.exceptionDetails.text); return x.result.value; };
  const close = () => { try { ws.close(); } catch {} chrome.kill('SIGKILL'); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }, 300); };
  try {
    await send('Runtime.enable');
    for (let i = 0; ; i++) {
      const st = await ev('window.OP ? (OP.bootError ? "ERR:" + OP.bootError : OP.ready) : false').catch(() => false);
      if (st === true) break;
      if (typeof st === 'string') throw new Error('boot failed: ' + st + '\n' + logs.join('\n'));
      if (i > 1200) throw new Error('boot timeout\n' + logs.join('\n'));
      await sleep(100);
    }
  } catch (e) { close(); throw e; }   // never leave a Chrome running behind a failed boot
  return { ev, logs, close };
}
const jpg = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
const FRAME = (t, q, label) => `(async () => { await OP.prep(${t}); const d = OP.frame(${t}, ${q}); ${label ? `const cv = document.getElementById('cv'), c = cv.getContext('2d'); c.setTransform(1,0,0,1,0,0); c.fillStyle = '#000'; c.fillRect(0, 0, 250, 86); c.fillStyle = '#fff'; c.font = '700 60px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('${(+t).toFixed(2)}', 14, 64); return cv.toDataURL('image/jpeg', ${q});` : 'return d;'} })()`;

if (mode === 'render' && args.includes('--bg')) {
  // the render runs on in the background; this call only waits up to --bg seconds and reports. Call it again until
  // RENDER DONE. A render that was stopped (a reset sandbox) restarts here and goes on from its finished parts.
  const out = path.resolve(ROOT, rest[0] || 'renders/video.mp4'), dir = out + '.parts', wait = opt('--bg', 240);
  fs.mkdirSync(dir, { recursive: true });
  const pidf = out + '.pid', logf = out + '.log';   // beside the parts folder, which a changed project wipes
  // alive = that pid is still this render (on Linux: not a finished zombie, not a reused pid)
  const alive = (pid) => { try { process.kill(pid, 0); } catch { return false; } try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes('capture.mjs'); } catch { return !fs.existsSync('/proc/self'); } };
  let pid = fs.existsSync(pidf) ? +fs.readFileSync(pidf, 'utf8') : 0;
  const quiet = () => { try { return (Date.now() - fs.statSync(logf).mtimeMs) / 1000; } catch { return 0; } };
  if (pid && alive(pid) && quiet() > 600) {   // no finished part for 10 minutes: stuck, so start it again
    try { process.kill(-pid, 'SIGKILL'); } catch { try { process.kill(pid, 'SIGKILL'); } catch {} }
    console.log('the background render had stopped moving: starting it again from its finished parts'); await sleep(1000); pid = 0;
  }
  if (!pid || !alive(pid)) {
    const argv = process.argv.slice(1).filter((a, i, A) => a !== '--bg' && !(A[i - 1] === '--bg' && /^\d/.test(a)));
    const fd = fs.openSync(logf, 'w');
    const child = spawn(process.execPath, [...argv, '--budget', '0'], { detached: true, stdio: ['ignore', fd, fd], cwd: process.cwd(), env: process.env });
    child.unref(); pid = child.pid; fs.writeFileSync(pidf, String(pid));
    console.log(`render running in the background (pid ${pid}; log: ${path.relative(process.cwd(), logf)})`);
  }
  const tail = () => (fs.existsSync(logf) ? fs.readFileSync(logf, 'utf8') : '').trim().split('\n').slice(-4).join('\n');
  const t = Date.now();
  while ((Date.now() - t) / 1000 < wait && alive(pid)) await sleep(2000);
  const parts = fs.readdirSync(dir).filter((f) => f.endsWith('.ok')).length, last = tail();
  if (alive(pid)) { console.log(`RENDER RUNNING: ${parts} part${parts === 1 ? '' : 's'} done so far. Run the same command again to keep waiting.`); process.exit(0); }
  fs.rmSync(pidf, { force: true }); console.log(last);
  if (/RENDER DONE/.test(last)) process.exit(0);
  console.log('RENDER STOPPED (see the lines above); run the same command again to go on from the finished parts'); process.exit(1);
}
if (mode === 'chrome') {   // which browser this computer will use (setup.sh asks this)
  const exe = CHROME || await npmChrome(); console.log(exe ? `CHROME ${exe}` : 'CHROME NONE'); process.exit(exe ? 0 : 1);
}
const srv = await serve(mode === 'preview' ? 8765 : 0), port = srv.address().port;
if (mode === 'preview') { console.log(`open http://127.0.0.1:${port}/  (Ctrl+C to stop)   style sheet: http://127.0.0.1:${port}/sheet.html`); }
else if (mode === 'stylesheet') {
  if (rest[2]) process.env.QS = '&' + rest[2];                       // e.g. stylesheet ../cast-1.png cast.html phase=1
  const P = await openPage(port, rest[1] || 'sheet.html');
  try {
    const out = path.resolve(ROOT, rest[0] || '../style-sheet.png');
    const d = await P.ev(`document.getElementById('cv').toDataURL('image/png')`);
    fs.writeFileSync(out, Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'));
    if (P.logs.length) console.log(P.logs.join('\n'));
    console.log(out);
  } finally { P.close(); srv.close(); }
}
else {
  const P = await openPage(port);
  try {
    const dur = await P.ev('OP.duration()');
    if (mode === 'check') {
      console.log(`duration ${dur.toFixed(2)} s`);
      for (const s of await P.ev('OP.shots()')) console.log(`${s.id.padEnd(5)} ${s.at.toFixed(2).padStart(6)} → ${s.end.toFixed(2).padStart(6)}  (${(s.end - s.at).toFixed(2)} s)  ${(s.tr || 'cut').padEnd(5)} ${s.note}`);
      const ci = await P.ev('OP.capInfo()');
      console.log(`captions: ${ci.mode}${ci.mode === 'off' ? ' (the default; script.json "captions": "hindi" | "english" | "hinglish" turns them on)' : ''}`); for (const c of await P.ev('OP.captions()')) console.log(`  ${c.s.toFixed(2).padStart(6)}–${c.e.toFixed(2).padEnd(6)} ${c.text}`);
      if (ci.missing.length) console.log(`ERROR captions "${ci.mode}": lines ${ci.missing.join(', ')} have no ${ci.mode === 'english' ? 'cap_en' : 'cap'} text`);
      const shots = await P.ev('OP.shots()');
      fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
      const [fw, fh] = await P.ev('OP.size()'), long = fw > fh;
      fs.writeFileSync(path.join(ROOT, 'data/shots.json'), JSON.stringify({ duration: dur, format: long ? 'long' : 'short', size: [fw, fh], shots }, null, 1));
      console.log(`format: ${long ? 'long video, 16:9' : 'Short, 9:16'} (${fw}x${fh})`);
      { // pacing (the measured rhythm of the best puppet-stage Shorts: a picture change every ~2.6 s, never ~7 s without
        // one, about 63% of the joins hard cuts). A change = a new shot or a beat inside one (an entrance, a pose snap, a card).
        const story = shots.filter((s) => s.id !== 'END'), endAt = shots.find((s) => s.id === 'END')?.at ?? dur;
        const ch = [...story.map((s) => s.at), ...story.flatMap((s) => (s.beats || []).map((b) => s.at + b))].filter((x) => x > 0.2 && x < endAt).sort((x, y) => x - y);
        const pts = [0, ...ch, endAt], gaps = pts.slice(1).map((x, i) => x - pts[i]), long = Math.max(...gaps), at = pts[gaps.indexOf(long)];
        const joins = story.slice(1), cuts = joins.filter((s) => s.tr === 'cut').length;
        const every = endAt / Math.max(1, ch.length + 1);
        // a long video breathes a little more: a change every 2.5-4.5 s, never more than ~9 s without one
        const A = fw > fh ? { e: '2.5-4.5', eMax: 4.8, l: 9, lMax: 10, c: '40-75%', cMin: 0.35 } : { e: '2.3-3.2', eMax: 3.4, l: 7.5, lMax: 8, c: '50-75%', cMin: 0.4 };
        console.log(`PACING: ${ch.length} picture changes before the end card, one every ${every.toFixed(1)} s (aim ${A.e}), longest ${long.toFixed(1)} s at ${at.toFixed(1)} s (aim ≤ ${A.l}), ${Math.round(100 * cuts / Math.max(1, joins.length))}% hard cuts (aim ${A.c})`);
        if (every > A.eMax || long > A.lMax || cuts / Math.max(1, joins.length) < A.cMin) console.log('PACING WARN: add shots or beats (an entrance, a pose snap, a card) where the picture holds too long');
      }
      let bad = 0; for (let t = 0; t < dur; t += 0.25) { try { await P.ev(`(async () => { await OP.prep(${t}); OP.draw(${t}); return 1; })()`); } catch (e) { bad++; console.log(`ERROR at ${t.toFixed(2)}: ${e.message.split('\n')[0]}`); } }
      if (P.logs.length) console.log(P.logs.join('\n'));
      console.log(bad || P.logs.length || ci.missing.length ? 'CHECK FAILED' : 'CHECK OK');
    } else if (mode === 'bench') {   // how long each shot takes to draw (find the slow ones before a long render)
      const res = await P.ev(`(async () => { const out = []; const sh = OP.shots();
        for (const s of sh) { const ts = [0.25, 0.5, 0.75].map((f) => s.at + (s.end - s.at) * f); const a = performance.now();
          for (const t of ts) { await OP.prep(t); OP.draw(t); } const b = performance.now(); OP.frame(ts[1], 0.92); const c = performance.now();
          out.push({ id: s.id, draw: (b - a) / ts.length, jpeg: c - b - (b - a) / ts.length }); } return out; })()`);
      res.sort((x, y) => y.draw - x.draw); let tot = 0;
      for (const r of res) { tot += r.draw; console.log(`${r.id.padEnd(5)} draw ${r.draw.toFixed(0).padStart(5)} ms   +jpeg ${r.jpeg.toFixed(0)} ms`); }
      console.log(`average draw ${(tot / res.length).toFixed(0)} ms a frame`);
    } else if (mode === 'cues') {
      const cues = await P.ev('OP.cues()');
      fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
      const sound = await P.ev('OP.sound ? OP.sound() : null');   // the ambience beds and hits the scenes ask for (tools/mix.py lays them)
      fs.writeFileSync(path.join(ROOT, 'data/cues.json'), JSON.stringify({ duration: dur, moods: await P.ev('OP.moods()'), cues, sound }));
      const nb = sound ? new Set(sound.beds.flat()).size : 0;
      console.log(`data/cues.json: ${cues.length} cues, ${sound ? sound.hits.length : 0} sound hits, ${nb} ambience beds, ${dur.toFixed(2)} s`);
    } else if (mode === 'frames') {
      const dir = path.resolve(ROOT, rest[0] || 'review/frames'); fs.mkdirSync(dir, { recursive: true });
      for (const t of (rest[1] || '0').split(',').map(Number)) { fs.writeFileSync(path.join(dir, `t${t.toFixed(2)}.jpg`), jpg(await P.ev(FRAME(t, 0.92)))); }
      console.log(dir);
    } else if (mode === 'sheet') {
      const out = path.resolve(ROOT, rest[0] || 'review/all.jpg'), step = +(rest[1] || 0.5), cols = +(rest[2] || 9);
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-sheet-')); let n = 0;
      for (let t = step / 2; t < dur; t += step) fs.writeFileSync(path.join(tmp, `f${String(n++).padStart(4, '0')}.jpg`), jpg(await P.ev(FRAME(t, 0.8, true))));
      const rows = Math.ceil(n / cols); fs.mkdirSync(path.dirname(out), { recursive: true });
      const [fw, fh] = await P.ev('OP.size()'), tile = fw > fh ? '384:216' : '216:384';
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'f%04d.jpg'), '-vf', `scale=${tile},tile=${cols}x${rows}:padding=4:color=black`, '-frames:v', '1', '-q:v', '3', out]);
      fs.rmSync(tmp, { recursive: true, force: true });
      if (r.status) throw new Error('ffmpeg: ' + r.stderr); console.log(`${out} (${n} frames, every ${step} s)`);
    } else if (mode === 'render') {
      const out = path.resolve(ROOT, rest[0] || 'renders/video.mp4'), dir = out + '.parts', budget = opt('--budget', fs.existsSync('/mnt/user-data') ? 240 : 0), mb = opt('--mb', 24);
      const N = Math.round(dur * FPS), per = Math.max(1, Math.round(opt('--part', 3) * FPS)), M = Math.ceil(N / per), t0 = Date.now();
      // a fingerprint of everything that changes a frame: an edit after a stop throws the old parts away
      const h = crypto.createHash('sha1');
      const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).forEach((e) => {
        const f = path.join(d, e.name); if (e.isDirectory()) walk(f);
        else if (/\.(js|json|html|css)$/.test(e.name)) h.update(e.name).update(fs.readFileSync(f));
        else if (!/\.(wav|txt)$/.test(e.name)) h.update(e.name + ':' + fs.statSync(f).size); }) : 0;   // photos: name + size
      ['script.json', 'index.html'].forEach((f) => fs.existsSync(path.join(ROOT, f)) && h.update(fs.readFileSync(path.join(ROOT, f))));
      walk(path.join(ROOT, 'src')); walk(path.join(ROOT, 'data')); walk(path.join(ROOT, 'media'));
      const stamp = `${h.digest('hex')} ${FPS} ${per} ${mb}`;
      fs.mkdirSync(dir, { recursive: true });
      const sf = path.join(dir, 'stamp.txt');
      // --jobs N: N browsers render parts side by side (a computer with several cores: about N times faster). Each part
      // is claimed with a lock file, so the helpers (--worker) never draw the same part twice.
      const worker = flags.has('--worker'), jobs = worker ? 1 : Math.max(1, Math.min(16, opt('--jobs', 1)));
      const lockOf = (k) => path.join(dir, `p${String(k).padStart(4, '0')}.lock`);
      if (worker) { if (!fs.existsSync(sf) || fs.readFileSync(sf, 'utf8') !== stamp) { console.log('helper: the project changed, stopping'); process.exit(1); } }
      else {
        if (!fs.existsSync(sf) || fs.readFileSync(sf, 'utf8') !== stamp) { for (const f of fs.readdirSync(dir)) fs.rmSync(path.join(dir, f), { force: true }); fs.writeFileSync(sf, stamp); }
        for (const f of fs.readdirSync(dir)) if (f.endsWith('.lock')) fs.rmSync(path.join(dir, f), { force: true });   // left by a stopped run
      }
      const kids = [];
      for (let j = 1; j < jobs; j++) kids.push(spawn(process.execPath, [fileURLToPath(import.meta.url), 'render', out, '--mb', String(mb), '--part', String(per / FPS), '--budget', String(budget), '--worker'], { stdio: 'inherit', env: process.env }));
      if (jobs > 1) console.log(`rendering with ${jobs} browsers side by side`);
      // one bitrate ceiling for every part, so the joined film stays under `mb` MB (audio 160k); --mb 0 = no ceiling (CRF 20).
      // Each part starts with a half-full 1 s buffer it may spend on top of the ceiling: so a part of `per` frames can
      // reach vk * (per/FPS + 0.5) kbit, and the ceiling is lowered by that much.
      const vk = Math.max(600, Math.min(12000, Math.floor(((mb * 8e6 * 0.96) / dur / 1000 - 160) * (per / FPS) / (per / FPS + 0.5))));
      const enc = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', ...(mb > 0 ? ['-maxrate', `${vk}k`, '-bufsize', `${vk}k`] : []), '-pix_fmt', 'yuv420p',
        '-g', String(FPS * 2), '-bf', '0', '-x264-params', mb > 0 ? 'repeat-headers=1:vbv-init=0.5' : 'repeat-headers=1'];
      let paused = false, ran = 0, t1 = Date.now();   // ran: parts made in this run, since t1
      const okOf = (k) => path.join(dir, `p${String(k).padStart(4, '0')}.ok`), count = () => fs.readdirSync(dir).filter((f) => f.endsWith('.ok')).length;
      const claim = (k) => { try { fs.closeSync(fs.openSync(lockOf(k), 'wx')); return true; } catch { return false; } };
      const pass = async () => {
        for (let k = 0; k < M; k++) {
          const ok = okOf(k), part = ok.replace(/\.ok$/, '.h264');
          if (fs.existsSync(ok)) continue;
          // stop when the next part would end past the budget (at least one part per run, so it always moves on)
          if (budget && ran && (Date.now() - T_START + (Date.now() - t1) / ran) / 1000 > budget) { paused = true; break; }
          if (!claim(k)) continue;                                   // another browser is drawing this part
          if (!ran) t1 = Date.now();
          const f0 = k * per, f1 = Math.min(N, f0 + per), ts = Date.now();
          const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', ...enc, '-f', 'h264', part], { stdio: ['pipe', 'inherit', 'inherit'] });
          for (let i = f0; i < f1; i++) {
            const b = jpg(await P.ev(FRAME(i / FPS, 0.93)));
            if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
          }
          ff.stdin.end(); const code = await new Promise((r) => ff.on('close', r));
          if (code !== 0) throw new Error(`ffmpeg failed on part ${k + 1}`);
          fs.writeFileSync(ok, ''); fs.rmSync(lockOf(k), { force: true }); ran++;
          console.log(`part ${count()}/${M} (${(f0 / FPS).toFixed(1)}-${(f1 / FPS).toFixed(1)} s) ${((Date.now() - ts) / 1000).toFixed(0)} s${worker ? ' [helper]' : ''}`);
        }
      };
      await pass();
      if (kids.length) {
        await Promise.all(kids.map((c) => new Promise((r) => (c.exitCode != null ? r() : c.on('close', r)))));
        if (!paused && count() < M) { for (const f of fs.readdirSync(dir)) if (f.endsWith('.lock')) fs.rmSync(path.join(dir, f), { force: true }); await pass(); }   // a helper stopped early
      }
      const done = count();
      if (worker) console.log('helper done');
      else if (paused || done < M) console.log(`RENDER PAUSED ${done}/${M} parts (${((Date.now() - T_START) / 1000).toFixed(0)} s this run). Run the same command again to go on.`);
      else {
        const all = path.join(dir, 'all.h264'), w = fs.createWriteStream(all);
        for (let k = 0; k < M; k++) { await new Promise((r, j) => { const s2 = fs.createReadStream(path.join(dir, `p${String(k).padStart(4, '0')}.h264`)); s2.on('end', r); s2.on('error', j); s2.pipe(w, { end: false }); }); }
        await new Promise((r) => w.end(r));
        const mix = path.join(ROOT, 'data/mix.wav'), hasMix = fs.existsSync(mix);
        const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', all, ...(hasMix ? ['-i', mix] : ['-f', 'lavfi', '-t', String(dur), '-i', 'anullsrc=r=48000:cl=stereo']),
          // the sound is padded with silence to the film's full length, then cut there: the last frames are never lost
          '-map', '0:v', '-map', '1:a', '-af', 'apad', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', (N / FPS).toFixed(3), '-movflags', '+faststart', out]);
        if (r.status) throw new Error('ffmpeg join: ' + r.stderr);
        fs.rmSync(all, { force: true });
        const size = fs.statSync(out).size / 1e6;
        console.log(`RENDER DONE ${out} (${N} frames, ${size.toFixed(1)} MB${mb > 0 && size > mb ? ` OVER the ${mb} MB limit` : ''}, ${hasMix ? 'with data/mix.wav' : 'SILENT: no data/mix.wav'})`);
        console.log(`(the parts stay in ${path.relative(ROOT, dir)}/ until the project changes; delete the folder to free space)`);
      }
    } else if (mode === 'video') {
      const out = path.resolve(ROOT, rest[0] || 'renders/video.mp4'); fs.mkdirSync(path.dirname(out), { recursive: true });
      const mix = path.join(ROOT, 'data/mix.wav'), hasMix = fs.existsSync(mix), a0 = rest[1] ? +rest[1] : 0, a1 = rest[2] ? Math.min(+rest[2], dur) : dur, n = Math.round((a1 - a0) * FPS);
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
        ...(hasMix ? ['-ss', String(a0), '-t', String(a1 - a0), '-i', mix] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']), '-map', '0:v', '-map', '1:a',
        '-c:v', 'libx264', '-preset', flags.has('--draft') ? 'ultrafast' : 'veryfast', '-crf', flags.has('--draft') ? '28' : '18', '-pix_fmt', 'yuv420p',
        '-af', 'apad', '-c:a', 'aac', '-b:a', '192k', '-t', (n / FPS).toFixed(3), '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
      const t0 = Date.now();
      for (let i = 0; i < n; i++) {
        const b = jpg(await P.ev(FRAME(a0 + i / FPS, flags.has('--draft') ? 0.8 : 0.93)));
        if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
        if (i % 150 === 0) process.stdout.write(`\r${i}/${n} frames`);
      }
      ff.stdin.end(); await new Promise((r) => ff.on('close', r));
      console.log(`\r${out} (${n} frames, ${hasMix ? 'with data/mix.wav' : 'SILENT: no data/mix.wav'}, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    } else console.log('modes: check · cues · sheet · frames · render · video · preview · stylesheet');
  } finally { P.close(); srv.close(); }
}
