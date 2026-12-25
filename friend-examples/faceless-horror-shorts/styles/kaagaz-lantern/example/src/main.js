// Kaagaz Lantern. Boot: fonts → script (format) → timing → title/end cards → shots. Then draw(t) renders film time t:
//   the shot through the camera (a move that never stops; depth() layers move with parallax)
//   → the LIGHT MAP (light.js: everything is dark except what a lamp, the moon, a torch or lightning lights)
//   → what the shot's draw() returned (eye glints, rain: things that shine in the dark)
//   → the transition from the previous shot → vignette + grain → the title card. No subtitles.
// A shot: { id, at, draw(lt, d, t) → fn?, move, ease, roll, focus, hand, shake, punch, tr, trDur, vig, note }
//   move: [[fx, fy, z], ...] the world point at the frame's centre and the zoom, start → end (3+ keys = a curve; a 4th
//         number = that key's time in s). ease: 'glide' (default: never stops) · 'lin' · 'io' · 'o'
//   roll: [deg0, deg1] a Dutch tilt · hand: px of HANDHELD wobble (a POV, a nervous camera; 6-20)
//   shake(lt, d) → px of camera shake now (a slam, a scare) · punch: true = the shot starts with a zoom punch + shake
//   tr: 'dissolve' (default) · 'cut' · 'smash' (a scare cut: hard cut, zoom punch, shake) · 'flash' (white frame)
//       · 'dip' (through black) · 'black' (hold black for trDur, then cut in: the silence before a scare)
import { W, H, PX, setFormat, setCtx, screenT, clamp, lerp, eio, eo, noise, CAM, SHOT, camMatrix, grain, isLong } from './core/lib.js';
import { T, loadTiming } from './core/timing.js';
import { buildOverlays, drawOverlays, endCard, OV } from './core/cards.js';
import { beginLight, applyLight } from './core/light.js';
import { vignette } from './core/fx.js';

const cv = document.getElementById('cv'), MAIN = cv.getContext('2d');
let off, OFF;
const OP = (window.OP = { ready: false });
let S = [];

const shotEnd = (i) => (i < S.length - 1 ? S[i + 1].at : T.dur);
const EASE = { glide: (u) => u - 0.35 * Math.sin(u * 2 * Math.PI) / (2 * Math.PI), lin: (u) => u, io: eio, o: eo };
function pathAt(keys, k, us) {
  const n = keys.length;
  if (n === 1) return keys[0];
  if (k > 1) { const a = pathAt(keys, 0.99, us), b = pathAt(keys, 1, us); return b.map((v, j) => (j === 2 ? b[2] * Math.pow(b[2] / a[2], (k - 1) / 0.01) : v + (v - a[j]) * (k - 1) / 0.01)); }
  let i, f;
  if (us) { i = 0; while (i < n - 2 && k > us[i + 1]) i++; f = clamp((k - us[i]) / Math.max(1e-6, us[i + 1] - us[i])); }
  else { const x = clamp(k) * (n - 1); i = Math.min(n - 2, Math.floor(x)); f = x - i; }
  const P = (j) => { const q = keys[clamp(j, 0, n - 1)]; return [q[0], q[1], Math.log(q[2] ?? 1)]; };
  const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), f2 = f * f, f3 = f2 * f;
  const v = [0, 1, 2].map((j) => n === 2 ? lerp(p1[j], p2[j], f) :
    0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * f + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * f2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * f3));
  return [v[0], v[1], Math.exp(v[2])];
}
function autoMove(i, sh, d) {
  const [x, y] = sh.focus || [W / 2, H / 2], p = clamp(d * 35, 50, 170), z = clamp(d * 0.022, 0.04, 0.12);
  return [
    [[x, y + p * 0.3, 1.0], [x, y - p * 0.2, 1 + z]], [[x - p / 2, y, 1.06], [x + p / 2, y - 10, 1.06 + z / 2]],
    [[x, y - p * 0.4, 1.04 + z * 1.5], [x, y, 1.02]], [[x + p / 2, y - p * 0.2, 1.08], [x - p / 2, y, 1.04 + z]],
  ][i % 4];
}
function cameraFor(sh, i, lt, d, t) {
  const u = lt / d, ease = EASE[sh.ease || 'glide'] || EASE.glide;
  const k = u <= 1 ? ease(u) : 1 + (u - 1) * (sh.ease === 'io' ? 0 : sh.ease === 'o' ? 0.1 : sh.ease === 'lin' ? 1 : 0.65);
  const keys = sh.move || (sh._auto ||= autoMove(i, sh, d));
  const us = keys.some((q) => q.length > 3) ? keys.map((q, j) => (q.length > 3 ? clamp(q[3] / d) : j / (keys.length - 1))) : null;
  let [fx, fy, z] = pathAt(keys, k, us);
  let r = sh.roll ? lerp(sh.roll[0], sh.roll[1], clamp(k, 0, 1.2)) * Math.PI / 180 : 0;
  let sa = sh.shake ? sh.shake(lt, d) : 0;
  if (sh.punch || sh.tr === 'smash') { const pk = Math.exp(-lt * 7); z *= 1 + 0.07 * pk; sa = Math.max(sa, 16 * pk); }
  const hd = sh.hand || 0;   // handheld: slow wandering + a little roll
  if (hd) { fx += noise(t * 0.9, 31) * hd * 2.2 + noise(t * 2.3, 32) * hd * 0.6; fy += noise(t * 0.8, 33) * hd * 1.6 + noise(t * 2.1, 34) * hd * 0.5; r += noise(t * 0.7, 35) * hd * 0.0009; }
  return { fx: fx + noise(t * 0.23, 11) * 5, fy: fy + noise(t * 0.19, 12) * 5, z, r: r + noise(t * 0.17, 13) * 0.0016,
    sx: sa ? noise(t * 24, 3) * sa : 0, sy: sa ? noise(t * 27, 7) * sa : 0 };
}
function renderShot(c, i, t) {
  const sh = S[i], d = Math.max(0.05, shotEnd(i) - sh.at), lt = t - sh.at;
  setCtx(c);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.shadowColor = 'transparent'; c.filter = 'none';
  c.fillStyle = '#000'; c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  Object.assign(CAM, cameraFor(sh, i, lt, d, t));
  if (sh._zmax == null) { let zm = 0; for (let u = 0; u <= 1.3; u += 0.05) zm = Math.max(zm, cameraFor(sh, i, u * d, d, sh.at + u * d).z); sh._zmax = zm; }
  Object.assign(SHOT, { id: sh.id, at: sh.at, zmax: sh._zmax, t, lt });
  beginLight();
  c.setTransform(camMatrix(1));
  c.save(); const post = sh.draw(lt, d, t); c.restore();
  applyLight();
  if (typeof post === 'function') { c.save(); c.setTransform(camMatrix(1)); post(); c.restore(); }
  return sh;
}
function black(a) { if (a <= 0) return; screenT(MAIN); MAIN.globalAlpha = clamp(a); MAIN.fillStyle = '#000'; MAIN.fillRect(0, 0, W, H); MAIN.globalAlpha = 1; }

function draw(t) {
  t = clamp(t, 0, T.dur - 1e-4);
  let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], lt = t - sh.at, tr = i > 0 ? sh.tr || 'dissolve' : 'cut';
  const td = sh.trDur ?? (tr === 'dip' ? 0.5 : tr === 'flash' ? 0.25 : tr === 'black' ? 0.8 : 0.45);
  if (tr === 'dissolve' && lt < td) {
    renderShot(MAIN, i - 1, t); renderShot(OFF, i, t);
    setCtx(MAIN); MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.globalAlpha = eio(lt / td); MAIN.drawImage(off, 0, 0); MAIN.globalAlpha = 1;
  } else if (tr === 'black' && lt < td) {
    setCtx(MAIN); MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.fillStyle = '#000'; MAIN.fillRect(0, 0, cv.width, cv.height);
  } else {
    renderShot(MAIN, i, t); setCtx(MAIN);
    if (tr === 'flash' && lt < td) { screenT(MAIN); MAIN.globalAlpha = 1 - lt / td; MAIN.fillStyle = '#F4F2FF'; MAIN.fillRect(0, 0, W, H); MAIN.globalAlpha = 1; }
    if (tr === 'smash' && lt < 0.06) { screenT(MAIN); MAIN.globalAlpha = 0.85; MAIN.fillStyle = '#FFFFFF'; MAIN.fillRect(0, 0, W, H); MAIN.globalAlpha = 1; }
    if (tr === 'dip' && lt < td) black(1 - lt / td);
  }
  const nx = S[i + 1];
  if (nx && nx.tr === 'dip') black(1 - (nx.at - t) / (nx.trDur ?? 0.5));
  setCtx(MAIN);
  vignette(sh.vig ?? 0.6);
  grain(t, 0.06);
  black(1 - Math.min(clamp(t / 0.35), clamp((T.dur - t) / 0.7)));
  drawOverlays(t);
}

(async () => {
  try {
    const q = new URLSearchParams(location.search);
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    setFormat(script.format || 'short', +(q.get('px') || script.px || 1));
    cv.width = Math.round(W * PX); cv.height = Math.round(H * PX);
    off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height; OFF = off.getContext('2d');
    const yf = new FontFace('Yatra', 'url(fonts/YatraOne-Regular.ttf)'); await yf.load(); document.fonts.add(yf);
    await Promise.all(['600 70px Poppins', '700 100px Poppins'].map((f) => document.fonts.load(f)));
    await loadTiming();
    buildOverlays(script);
    const { buildShots } = await import(`./${script.shots || 'shots.js'}`);
    const { shots, cues } = buildShots(script);
    shots.sort((a, b) => a.at - b.at);
    if (OV.endStart != null) {
      const late = shots.filter((s) => s.at >= OV.endStart - 0.05); if (late.length) console.warn(`shots after the end card are dropped: ${late.map((s) => s.id)}`);
      S = shots.filter((s) => s.at < OV.endStart - 0.05);
      S.push({ id: 'END', at: OV.endStart, draw: endCard, move: [[W / 2, H / 2, 1.0], [W / 2, H / 2 - 20, 1.04]], vig: 0.5, tr: 'dip', note: 'end card (automatic, from script.brand)' });
    } else S = shots;
    OP.script = script;
    OP.size = () => ({ w: cv.width, h: cv.height, fps: script.format === 'long' ? 24 : 30, format: script.format || 'short' });
    OP.duration = () => T.dur;
    OP.draw = draw;
    OP.frame = (t, qq = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', qq); };
    OP.shots = () => S.map((s, i) => ({ id: s.id, at: +s.at.toFixed(3), end: +shotEnd(i).toFixed(3), tr: i ? s.tr || 'dissolve' : 'cut', note: s.note || '' }));
    OP.captions = () => [];
    OP.cues = () => cues.slice().sort((a, b) => a.t - b.t);
    OP.prep = async () => {};
    OP.ready = true;
    if (!q.has('capture')) {
      if (q.has('t')) draw(+q.get('t'));
      else {
        const audio = new Audio('data/mix.wav'); let t0 = null;
        const btn = document.getElementById('play'); btn.hidden = false;
        btn.onclick = () => { btn.hidden = true; t0 = performance.now(); audio.currentTime = 0; audio.play().catch(() => {}); };
        const loop = (now) => { const t = t0 == null ? 0 : (now - t0) / 1000; draw(t); if (t0 != null && t > T.dur) { t0 = null; btn.hidden = false; } requestAnimationFrame(loop); };
        requestAnimationFrame(loop);
      }
    }
  } catch (e) { OP.bootError = String((e && e.stack) || e); console.error(e); }
})();
