// Puppet Lamp. Boot: fonts → script + timing → overlays → shots. Then draw(t) renders film time t:
//   the current shot through the camera (a move that never stops; depth() layers move with parallax)
//   → the transition from the previous shot (by default a cut, and a 12-frame dissolve on every third join, the measured
//     rhythm; or per shot 'cut', 'dissolve', 'flash', 'dip', 'lamp' (the frame closes into a lamp flame and opens on the next scene),
//     'page' (the old scene turns away like a book page, right to left: use it into and out of a scripture card))
//   → the stage light (dark stage, light pooled behind the action, deep corners) → dust in the light → the toran
//   → film grain → title card, tag and captions.
// A shot: { id, at, draw(lt, d, t), move, ease, roll, focus, shake(lt, d) → px, tr, trDur, light: [x, y] (screen point the
//   light pools on; default the lower middle), dark (0..1, how dark the stage is: 1 default), lampAt: [x, y] (for 'lamp'),
//   capY: the caption strip's height for this shot (default 1378, under the floor; ~470 when the action is low),
//   beats: [seconds into the shot] (picture changes inside the shot: an entrance, a pose snap, a card: for the pacing check), note }
//   move: [[fx, fy, z], [fx, fy, z], ...]  the world point at the frame's centre and the zoom, from the shot's start to
//         its end (3+ keys = a curved path through them, evenly spaced; a 4th number = that key's time in seconds). Pans, tilts, push-ins and pull-backs are all
//         moves: [[400, 900, 1.1], [700, 900, 1.1]] pans right; [[540, 700, 1.5], [540, 900, 1.0]] pulls back.
//   ease: 'glide' (default: never stops, a little faster mid-shot) · 'lin' · 'io' (eases to a stop: rare) · 'o'
//   roll: [deg0, deg1] a slow tilt of the frame · focus: [x, y] for the automatic move when `move` is left out
//   The camera keeps moving past the shot's end, so a dissolve never freezes the old shot.
//   Old style still works: { zoom, z0, cam: [x, y], pan: [dx, dy] } (a push toward cam).
import { W, H, setCtx, clamp, lerp, eio, eo, noise, CAM, SHOT, camMatrix, grain, setFormat, VIEW } from './core/lib.js';
import { T, loadTiming } from './core/timing.js';
import { buildOverlays, drawOverlays, captionList, endCard, OV, CAP } from './core/captions.js';
import { stageLight, dustLight, lampReveal, LIT } from './core/light.js';
import { toran, TORAN, SCREEN, OVER, flushOver, setLang, loadImages, buildLineTags, drawLineTags } from './core/stage.js';
import { curtain } from './core/sets.js';
import { SND, sndReset } from './core/sound.js';
import { buildShots } from './shots.js';

const cv = document.getElementById('cv'), MAIN = cv.getContext('2d');
const off = document.createElement('canvas'); off.width = W; off.height = H;
const OFF = off.getContext('2d');
const OP = (window.OP = { ready: false });
let S = [];

const shotEnd = (i) => (i < S.length - 1 ? S[i + 1].at : T.dur);
const EASE = {
  glide: (u) => u - 0.35 * Math.sin(u * 2 * Math.PI) / (2 * Math.PI),   // speed 0.65 → 1.35 → 0.65: never stops
  lin: (u) => u, io: eio, o: eo,
};
/** the camera key at k (0..1, past 1 = carry on at the end speed) along keys [[fx, fy, z], ...] (zoom in log space) */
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
/** a gentle move for a shot that gives none: push, pan, pull back, tilt ... in turn, at about 35 px and 2% zoom a second */
function autoMove(i, sh, d) {
  const [x, y] = sh.focus || [540, 900], p = clamp(d * 35, 50, 170), z = clamp(d * 0.022, 0.04, 0.12);
  return [
    [[x, y + p * 0.3, 1.0], [x, y - p * 0.2, 1 + z]],                    // push in, rising a little
    [[x - p / 2, y, 1.06], [x + p / 2, y - 10, 1.06 + z / 2]],         // pan right
    [[x, y - p * 0.4, 1.04 + z * 1.5], [x, y, 1.02]],                  // pull back (a reveal)
    [[x + p / 2, y - p * 0.2, 1.08], [x - p / 2, y, 1.04 + z]],        // pan left, pushing
    [[x, y - p * 0.6, 1.1], [x, y + p * 0.3, 1.1 + z / 2]],            // tilt down
    [[x - p / 3, y + p * 0.2, 1.12 + z], [x + p / 3, y, 1.04]],        // drift and pull back
  ][i % 6];
}
function cameraFor(sh, i, lt, d, t) {
  const u = lt / d, ease = EASE[sh.ease || 'glide'] || EASE.glide;
  const k = u <= 1 ? ease(u) : 1 + (u - 1) * (sh.ease === 'io' ? 0 : sh.ease === 'o' ? 0.1 : sh.ease === 'lin' ? 1 : 0.65);
  let fx, fy, z;
  if (!sh.move && (sh.zoom != null || sh.z0 != null || sh.cam || sh.pan)) {         // the old style: a push toward cam
    const [cx, cy] = sh.cam || [540, 960], pan = sh.pan || [0, 0], kk = eio(clamp(u));
    z = (sh.z0 ?? 1) + (sh.zoom ?? 0.05) * kk;
    fx = cx + (W / 2 - pan[0] * kk - cx) / z; fy = cy + (H / 2 - pan[1] * kk - cy) / z;
  } else {
    const keys = sh.move || (sh._auto ||= autoMove(i, sh, d));
    const us = keys.some((q) => q.length > 3) ? keys.map((q, j) => (q.length > 3 ? clamp(q[3] / d) : j / (keys.length - 1))) : null;
    [fx, fy, z] = pathAt(keys, k, us);
  }
  const r = sh.roll ? lerp(sh.roll[0], sh.roll[1], clamp(k, 0, 1.2)) * Math.PI / 180 : 0;
  const sa = sh.shake ? sh.shake(lt, d) : 0;
  // a slow breath on every shot, so the frame is never dead still
  return { fx: fx + noise(t * 0.23, 11) * 5, fy: fy + noise(t * 0.19, 12) * 5, z, r: r + noise(t * 0.17, 13) * 0.0016,
    sx: sa ? noise(t * 24, 3) * sa : 0, sy: sa ? noise(t * 27, 7) * sa : 0, ox: 0, oy: 0, base: null };
}
function renderShot(c, i, t) {
  const sh = S[i], d = Math.max(0.05, shotEnd(i) - sh.at), lt = t - sh.at;
  setCtx(c);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.shadowColor = 'transparent'; c.filter = 'none';
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  Object.assign(CAM, cameraFor(sh, i, lt, d, t));
  if (sh._zmax == null) { let zm = 0; for (let u = 0; u <= 1.3; u += 0.05) zm = Math.max(zm, cameraFor(sh, i, u * d, d, sh.at + u * d).z); sh._zmax = zm; }
  Object.assign(SHOT, { id: sh.id, at: sh.at, zmax: sh._zmax });
  OVER.shot = SND.tag = i;   // text cards drawn by this shot queue under its index (they fade with it)
  c.setTransform(camMatrix(1));
  c.save(); sh.draw(lt, d, t); c.restore();
  return sh;
}
/** the join into shot i: its own tr, else the measured rhythm (cuts, a dissolve on every third join) */
const trOf = (i) => (i === 0 ? 'cut' : S[i].tr || (i % 3 === 0 ? 'dissolve' : 'cut'));
function black(a) { if (a <= 0) return; MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.globalAlpha = clamp(a); MAIN.fillStyle = '#000'; MAIN.fillRect(0, 0, W, H); MAIN.globalAlpha = 1; }

function draw(t) {
  t = clamp(t, 0, T.dur - 1e-4);
  let i = S.length - 1; while (i > 0 && S[i].at > t) i--;
  const sh = S[i], lt = t - sh.at, tr = trOf(i);
  const td = sh.trDur ?? (tr === 'dip' ? 0.5 : tr === 'flash' ? 0.4 : tr === 'lamp' ? 0.55 : tr === 'page' ? 0.75 : 0.4);
  TORAN.t = null; LIT.stage = null; OVER.q = []; sndReset();
  let alphaOf = () => 1;   // each queued card's alpha, by its shot
  if (tr === 'dissolve' && lt < td) {
    renderShot(MAIN, i - 1, t); renderShot(OFF, i, t);
    setCtx(MAIN); MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.globalAlpha = eio(lt / td); MAIN.drawImage(off, 0, 0); MAIN.globalAlpha = 1;
    const e = eio(lt / td); alphaOf = (s) => (s === i ? e : 1 - e);
  } else if (tr === 'page' && lt < td) {
    // a page turn: the new scene lies under, the old one folds away from the right edge to the left
    renderShot(OFF, i - 1, t); renderShot(MAIN, i, t);
    const e = eio(lt / td), x = W * (1 - e), sk = 90 * Math.sin(e * Math.PI);
    setCtx(MAIN); MAIN.setTransform(1, 0, 0, 1, 0, 0);
    MAIN.save(); MAIN.beginPath(); MAIN.moveTo(0, 0); MAIN.lineTo(x + sk, 0); MAIN.lineTo(x - sk, H); MAIN.lineTo(0, H); MAIN.closePath(); MAIN.clip();
    MAIN.drawImage(off, 0, 0);
    const g = MAIN.createLinearGradient(x - 160, 0, x + 10, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,8,2,0.55)');
    MAIN.fillStyle = g; MAIN.fillRect(0, 0, W, H); MAIN.restore();
    // the turning leaf: a thin warm paper edge with a soft shadow on the new scene
    MAIN.save(); MAIN.strokeStyle = 'rgba(255,231,168,0.85)'; MAIN.lineWidth = 5; MAIN.shadowColor = 'rgba(0,0,0,0.6)'; MAIN.shadowBlur = 30;
    MAIN.beginPath(); MAIN.moveTo(x + sk, 0); MAIN.lineTo(x - sk, H); MAIN.stroke(); MAIN.restore();
    alphaOf = (s) => (s === i ? clamp(e * 2.2 - 1.2) : 1 - clamp(e * 1.6));   // the new card appears once the page has mostly turned
  } else {
    renderShot(MAIN, i, t); setCtx(MAIN);
    if (tr === 'flash' && lt < td) { MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.globalAlpha = 1 - lt / td; MAIN.fillStyle = '#FFF6E0'; MAIN.fillRect(0, 0, W, H); MAIN.globalAlpha = 1; }
    if (tr === 'dip' && lt < td) { black(1 - lt / td); alphaOf = () => clamp(lt / td); }
  }
  // the next shot dips to black: fade this one out first
  const nx = S[i + 1];
  if (nx && nx.tr === 'dip') { const a = clamp((nx.at - t) / (nx.trDur ?? 0.5)); black(1 - a); const pa = alphaOf; alphaOf = (s) => pa(s) * a; }
  const vs = S[i];
  setCtx(MAIN);
  const hint = LIT.stage || {};
  stageLight({ ...hint, at: vs.light || hint.at, dark: vs.dark ?? hint.dark ?? 1 });
  dustLight(t);
  flushOver(alphaOf);   // the text cards (verses, pages, numbers, diagrams) sit above the stage light, so they always read
  if (OP.script?.curtain) {   // script.json "curtain": true: the film opens and closes on a puppet-stage curtain
    const k = Math.min(clamp((t - 0.15) / 1.35), clamp((T.dur - t) / 1.1));
    if (k < 1) { setCtx(MAIN); curtain(k, t); }
  }
  if (TORAN.t != null) toran(TORAN.t, 0, { now: true });
  if (tr === 'lamp' && lt < td) lampReveal(1 + lt / td, ...(sh.lampAt || [540, 980]));
  if (nx && nx.tr === 'lamp' && nx.at - t < (nx.trDur ?? 0.55)) lampReveal(1 - (nx.at - t) / (nx.trDur ?? 0.55), ...(nx.lampAt || [540, 980]));
  grain(t, 0.05);
  black(1 - Math.min(clamp(t / 0.35), clamp((T.dur - t) / 0.7)));
  CAP.yShot = VIEW.long ? null : vs.capY ?? null;   // a long video keeps its captions at the bottom
  drawLineTags(t);   // the corner tags from script.json lines' "src" / "read"
  drawOverlays(t);
}

(async () => {
  try {
    const yf = new FontFace('Yatra', 'url(fonts/YatraOne-Regular.ttf)'); await yf.load(); document.fonts.add(yf);
    await Promise.all(['600 70px Poppins', '700 100px Poppins'].map((f) => document.fonts.load(f)));
    const script = await (await fetch('script.json', { cache: 'no-store' })).json();
    setFormat(script.format || 'short');   // 'short' (9:16, 1080x1920) or 'long' (16:9, 1920x1080)
    cv.width = off.width = W; cv.height = off.height = H;
    await loadTiming();
    setLang(script);
    await loadImages(script.images || []);   // public-domain page scans in the project folder, for scan()
    buildOverlays(script);
    buildLineTags(script, T.lines);
    const { shots, cues } = buildShots(script);
    shots.sort((a, b) => a.at - b.at);
    if (OV.endStart != null) {
      const late = shots.filter((s) => s.at >= OV.endStart - 0.05); if (late.length) console.warn(`shots after the end card are dropped: ${late.map((s) => s.id)}`);
      S = shots.filter((s) => s.at < OV.endStart - 0.05);
      S.push({ id: 'END', at: OV.endStart, draw: endCard, move: [[540, 960, 1.0], [540, 930, 1.04]], tr: 'lamp', lampAt: [540, 1000], light: [540, 880], dark: 0.4, note: 'end card (automatic, from script.brand): the film closes into a lamp flame, the diya lights' });
    } else S = shots;
    OP.script = script;
    OP.duration = () => T.dur;
    OP.size = () => [W, H];
    OP.draw = draw;
    OP.frame = (t, q = 0.92) => { draw(t); return cv.toDataURL('image/jpeg', q); };
    OP.shots = () => S.map((s, i) => ({ id: s.id, at: +s.at.toFixed(3), end: +shotEnd(i).toFixed(3), tr: trOf(i), beats: s.beats || [], note: s.note || '' }));
    OP.captions = () => captionList().map((c) => ({ s: +c.s.toFixed(3), e: +c.e.toFixed(3), text: c.text }));
    OP.capInfo = () => ({ mode: OV.captions, missing: OV.missing });
    OP.cues = () => cues.slice().sort((a, b) => a.t - b.t);
    OP.moods = () => T.lines.map((l) => { draw((l.start + l.end) / 2); return SCREEN.name || ''; });   // the light at each line: tools/mix.py picks the music from it
    // the sound map for tools/mix.py: which ambience beds play when (from the scenes drawn), and one-shot hits
    OP.sound = () => {
      // samples every 0.5 s (1 s in a film over 5 min) and just after every cut; a new hit's time is then pinned to
      // ~1/16 s by halving the gap (a few extra draws); the beds hold from each sample to the next
      const step = T.dur > 300 ? 1 : 0.5, ts = new Set();
      for (let t = 0; t < T.dur; t += step) ts.add(+t.toFixed(3));
      for (const sh of S) if (sh.at > 0) ts.add(+Math.min(T.dur - 0.01, sh.at + 0.05).toFixed(3));
      const times = [...ts].sort((a, b) => a - b), beds = [], hits = [];
      const look = (t) => { draw(t); return { b: [...SND.beds], h: new Set(SND.hits) }; };
      let prev = new Set(), pt = 0;
      for (const t of times) {
        const r = look(t);
        for (const h of r.h) if (!prev.has(h)) {
          let a = pt, b = t;                                   // the hit began between a and b
          if (t > 0) for (let k = 0; k < 4; k++) { const m = (a + b) / 2; if (look(m).h.has(h)) b = m; else a = m; }
          hits.push([+b.toFixed(2), h.split('|')[0]]);
        }
        prev = r.h; pt = t; beds.push(r.b);
      }
      return { times, beds, hits };
    };
    OP.prep = async () => {};
    TORAN.defer = true; OVER.defer = true;
    OP.ready = true;
    const q = new URLSearchParams(location.search);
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
