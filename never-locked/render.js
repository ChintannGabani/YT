'use strict';
// node render.js  ->  never-locked.mp4   (draws frames in parallel, makes the sound, joins them)
const { spawn, fork, spawnSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { W, H, FPS, N } = require('./timeline');
const CHUNK = 20, OUT = path.join(__dirname, 'never-locked.mp4');

async function worker(ids, dir) {
  const { renderFrame } = require('./scene');
  for (const id of ids) {
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,noise=c0s=4:c0f=t+u', // light grain keeps the dark gradients smooth
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '15', '-bf', '0', '-threads', '1', '-profile:v', 'high', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-f', 'h264', path.join(dir, `seg_${id}.h264`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((ok, bad) => ff.on('close', c => (c ? bad(new Error('ffmpeg ' + c)) : ok())));
    for (let f = id * CHUNK; f < Math.min(N, (id + 1) * CHUNK); f++) { const px = renderFrame(f).getContext('2d').getImageData(0, 0, W, H).data; if (!ff.stdin.write(Buffer.from(px.buffer, px.byteOffset, px.byteLength))) await new Promise(r => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await done;
  }
}
function run(cmd, args) { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) throw new Error(`${cmd} failed: ${r.stderr}`); return r.stderr + r.stdout; }

async function mainJob() {
  const t0 = Date.now(), base = process.env.BUILD_DIR || os.tmpdir(), dir = fs.mkdtempSync(path.join(base, 'never-locked-')), chunks = Math.ceil(N / CHUNK), n = Math.max(1, Math.min(3, os.cpus().length - 1)), wav = path.join(dir, 'audio.wav');
  const jobs = Array.from({ length: n }, (_, k) => new Promise((ok, bad) => fork(__filename, ['--worker', dir, ...Array.from({ length: chunks }, (_, i) => i).filter(i => i % n === k).map(String)]).on('close', c => (c ? bad(new Error('worker failed')) : ok()))));
  jobs.push(new Promise((ok, bad) => fork(path.join(__dirname, 'audio.js'), [wav]).on('close', c => (c ? bad(new Error('audio failed')) : ok()))));
  await Promise.all(jobs); console.log(`frames and sound: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const lufs = +/I:\s+(-?[\d.]+) LUFS\s+Threshold/.exec(run('ffmpeg', ['-hide_banner', '-i', wav, '-af', 'ebur128', '-f', 'null', '-']))[1], gain = -14 - lufs; // YouTube plays at about -14 LUFS
  const all = path.join(dir, 'all.h264'); fs.writeFileSync(all, Buffer.concat(Array.from({ length: chunks }, (_, i) => fs.readFileSync(path.join(dir, `seg_${i}.h264`))))); // plain streams join exactly, so timing stays perfect
  run('ffmpeg', ['-v', 'error', '-y', '-f', 'h264', '-framerate', String(FPS), '-i', all, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.84:level=false:attack=2:release=60`,
    '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-t', String(N / FPS), '-movflags', '+faststart', OUT]);
  fs.rmSync(dir, { recursive: true }); console.log(`${OUT}  (sound ${lufs} LUFS, gain ${gain.toFixed(1)} dB)  total ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
if (process.argv[2] === '--worker') worker(process.argv.slice(4).map(Number), process.argv[3]).catch(e => { console.error(e); process.exit(1); });
else mainJob().catch(e => { console.error(e); process.exit(1); });
