// Puts pictures of a video side by side, so movement and shot changes can be checked by eye.
// node strip.mjs <video> [--from 0] [--every 12] [--count 16] [--cols 8] [--width 230] [--safe] [--out file.png]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2), opt = { from: '0', every: '12', count: '16', cols: '8', width: '230' };
let video = '', safe = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--safe') safe = true;
  else if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i];
  else video = args[i];
}
if (!video) { console.log('Use: node strip.mjs <video> [--from seconds] [--every frames] [--count pictures] [--cols n] [--width px] [--safe] [--out file.png]'); process.exit(1); }
if (!fs.existsSync(video)) { console.log(`No such video: ${video}`); process.exit(1); }
for (const k of ['from', 'every', 'count', 'cols', 'width']) if (!(Number(opt[k]) >= (k === 'from' ? 0 : 1))) { console.log(`--${k} needs a number`); process.exit(1); }

const run = (tool, a) => { const r = spawnSync(tool, a, { encoding: 'utf8', windowsHide: true }); if (r.error) { console.log(`${tool} was not found. Run: studio doctor`); process.exit(1); } return r; };
const size = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'default=nw=1:nk=1', video]).stdout.trim().split(/\s+/).map(Number);
const [w, h, length] = size, from = Number(opt.from);
if (!w) { console.log(`This is not a video I can read: ${video}`); process.exit(1); }
if (from >= length) { console.log(`--from ${from} is after the end (${length.toFixed(1)} s)`); process.exit(1); }

// Google's safe box for vertical video ads, measured from its template: x 48 to 887, y 288 to 1247 at 1080 x 1920
const vertical = h > w, k = w / 1080, box = safe && vertical ? `drawbox=x=${Math.round(48 * k)}:y=${Math.round(288 * k)}:w=${Math.round(840 * k)}:h=${Math.round(960 * k)}:color=lime:t=${Math.max(2, Math.round(6 * k))},` : '';
if (safe && !vertical) console.log('The safe box is only for vertical video, so it was left out.');
const count = Number(opt.count), cols = Math.min(Number(opt.cols), count), rows = Math.ceil(count / cols), out = opt.out ?? path.join(path.dirname(video), `${path.parse(video).name}-strip.png`);
const r = run('ffmpeg', ['-v', 'error', '-y', '-ss', String(from), '-i', video, '-vf', `select='not(mod(n,${Number(opt.every)}))',${box}scale=${Number(opt.width)}:-2,tile=${cols}x${rows}:padding=4:color=white`, '-fps_mode', 'vfr', '-frames:v', '1', out]);
if (r.status !== 0) { console.log(r.stderr.trim()); process.exit(1); }
console.log(`${out}\nleft to right, then down: from ${from} s, one picture every ${opt.every} frames`);
