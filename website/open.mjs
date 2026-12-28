// OPEN-WEBSITE.cmd starts this (on Linux and Mac: node website/open.mjs). It gets everything ready (only the first time this takes a while), starts the website in a small window and opens the browser.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const HERE = import.meta.dirname, PORT = Number(process.env.SUTRADHAR_PORT ?? 4400), URL_ = `http://localhost:${PORT}`, noBrowser = process.argv.includes('--no-browser'), say = s => console.log(`  ${s}`), sleep = ms => new Promise(r => setTimeout(r, ms));
process.chdir(HERE); console.log('');
const stop = why => { console.log(`\n  ${why}\n`); process.exit(1); };
const [major, minor] = process.versions.node.split('.').map(Number); if (major < 22 || (major === 22 && minor < 22)) stop(`Node.js ${process.versions.node} is too old. Please install the newest one from https://nodejs.org`);

const answers = async () => { try { const r = await fetch(`${URL_}/api/status`, { signal: AbortSignal.timeout(1500) }); return r.ok && 'engine' in await r.json() ? 'ours' : 'other'; } catch (e) { return e?.cause?.code === 'ECONNREFUSED' ? '' : e?.name === 'TimeoutError' ? 'slow' : ''; } };
const browser = () => {
  if (noBrowser) return; const p = process.platform === 'win32' ? spawn('cmd', ['/c', 'start', '""', URL_], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true, windowsHide: true }) : spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [URL_], { detached: true, stdio: 'ignore' });
  p.on('error', () => {}); p.unref();   // no browser found: the address is written in the terminal
};
/** One short code for the content of files, so that a new version is noticed also after a "git pull". */
const mark = (...from) => { const h = createHash('sha1'), walk = p => { const s = fs.statSync(p); if (s.isDirectory()) for (const n of fs.readdirSync(p).sort()) walk(path.join(p, n)); else h.update(path.relative(HERE, p).replaceAll('\\', '/')).update(fs.readFileSync(p)); }; from.forEach(walk); return h.digest('hex'); };
const read = p => { try { return fs.readFileSync(p, 'utf8').trim(); } catch { return ''; } };

if (await answers() === 'ours') { say('The website is open already.'); browser(); process.exit(0); }

const lock = mark('package-lock.json'), lockAt = 'node_modules/.sutradhar';
if (read(lockAt) !== lock) {
  say('Getting the parts of the website. This needs the internet, only this one time.\n');
  const npm = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'), args = ['ci', '--ignore-scripts', '--no-audit', '--no-fund'];
  const r = fs.existsSync(npm) ? spawnSync(process.execPath, [npm, ...args], { stdio: 'inherit' }) : spawnSync(`npm ${args.join(' ')}`, { stdio: 'inherit', shell: true });
  if (r.status !== 0) stop('This did not work. Is the internet on? Then double-click OPEN-WEBSITE.cmd again.'); fs.writeFileSync(lockAt, lock);
}
const page = mark('client', 'shared', 'vite.config.ts', 'package-lock.json'), pageAt = 'dist/.made-from';
if (read(pageAt) !== page) {
  say('Making the page...'); const r = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'warn'], { stdio: 'inherit' });
  if (r.status !== 0 || !fs.existsSync('dist/index.html')) stop('The page could not be made. Show this text to Claude.'); fs.writeFileSync(pageAt, page);
}

say('Starting...');
if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '"Sutradhar (keep this window open)"', '/min', `"${process.execPath}"`, 'server/index.ts'], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true, windowsHide: true }).unref();
else spawn(process.execPath, ['server/index.ts'], { detached: true, stdio: 'ignore' }).unref();
for (let i = 0; i < 60; i++) { if (await answers() === 'ours') { say(`Open: ${URL_}`); browser(); process.exit(0); } await sleep(500); }
if (await answers() === 'other') stop(`Another program uses the address ${URL_}. Close it and try again.`);
say('It did not start. This is what it says:\n'); spawnSync(process.execPath, ['server/index.ts'], { stdio: 'inherit', timeout: 15_000 }); process.exit(1);
