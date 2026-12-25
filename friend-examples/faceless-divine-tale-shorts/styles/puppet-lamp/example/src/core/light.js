// Stage light (numbers measured from 20 top puppet-stage Shorts, kept in our leather look):
//   cutLight(fn, o)   every cut-out gets a warm rim halo from the lamp behind the screen (+ a soft, slightly bigger cast
//                     shadow up and to the right on the cloth). puppet(), creature(), serpent() and chariot() use it.
//   rods(hands, s)    the thin control rods from a puppet's hands down out of the frame
//   stageLight(o)     the finishing grade: dark stage (mean L* ~30), the light pooled behind the action, deep corners
//   dustLight(t)      warm dust rising through the lamp light, on every shot
//   hangers(t, o)     brass lamps, bells and marigold strings hanging from the toran on chains, swinging like pendulums
//   lampReveal(...)   our own reveal: the frame closes into a lamp flame, then opens from it on the next scene
// LIT holds the knobs; LIT.on = false switches the halo and shadow off (style sheets, quick drafts).
import { ctx, setCtx, W, H, clamp, lerp, rnd, noise, rgba, mixc, eio, CAM, TAU, VIEW, sx, sy } from './lib.js';
import { LIGHT } from './leather.js';

export const LIT = {
  on: true, depth: 0, hands: null, pre: null,
  stage: null,
  lift: 0.15,   // how much the stage light dims: 1 = the darkest grade (L* ~31); 0.15 = a little brighter, L* ~40 (the user's choice 2026-12-18)   // a set's hint for the stage light this frame (heaven: dimmer, the pale clouds would be too bright); main.js resets it
  halo: 0.62, haloBlur: 3.5, haloSize: 1.035,              // the warm rim: +24 luma near the edge, halving within ~25 px
  shadow: 0.4, shadowBlur: 6, sdx: 34, sdy: -26, sscale: 1.07,   // the cast shadow on the cloth (blur ~26 px at full size)
};
const Q = 4;                                                // the silhouette is drawn at a quarter of the size: cheap
let QA = null, QB = null;
function bufs(w, h) {
  if (!QA || QA.width !== w || QA.height !== h) { QA = document.createElement('canvas'); QB = document.createElement('canvas'); QA.width = QB.width = w; QA.height = QB.height = h; }
  return [QA.getContext('2d'), QB.getContext('2d')];
}
const reset = (g) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.shadowBlur = 0; g.shadowColor = 'transparent'; };

/** draw fn (a cut-out at the current transform) with its rim halo and cast shadow. o: { dark (0..1, dims both), alpha,
 *  light: false (plain), halo, shadow (strength multipliers) } */
export function cutLight(fn, o = {}) {
  if (!LIT.on || LIT.depth > 0 || o.light === false || (o.alpha != null && o.alpha < 0.95)) { fn(); return; }
  const cv = ctx.canvas, w = Math.ceil(cv.width / Q), h = Math.ceil(cv.height / Q), [a, b] = bufs(w, h);
  const m = ctx.getTransform(), keep = ctx, light = { ...LIGHT };
  reset(a); a.clearRect(0, 0, w, h);
  setCtx(a); a.setTransform(new DOMMatrix([1 / Q, 0, 0, 1 / Q, 0, 0]).multiply(m)); LIT.depth++;
  const pre = LIT.hands ? (LIT.pre = []) : null;              // the hands, found in this pass, for the far rods
  try { fn(); } finally { LIT.depth--; LIT.pre = null; setCtx(keep); Object.assign(LIGHT, light); }
  reset(a); a.globalCompositeOperation = 'source-in'; a.fillStyle = '#000'; a.fillRect(0, 0, w, h); reset(a);
  const k = 1 - 0.75 * clamp(o.dark || 0), z = Math.hypot(m.a, m.b), px = m.e, py = m.f;
  const paste = (src, alpha, op, sc, dx, dy) => {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = op;
    ctx.translate(px + dx, py + dy); ctx.scale(sc, sc); ctx.translate(-px, -py); ctx.drawImage(src, 0, 0, cv.width, cv.height); ctx.restore();
  };
  // 1. the cast shadow: a soft dark copy, a little bigger, up and to the right (z ~ the puppet's size on screen)
  const sh = LIT.shadow * (o.shadow ?? 1) * k;
  if (sh > 0.01) {
    reset(b); b.clearRect(0, 0, w, h); b.filter = `blur(${LIT.shadowBlur}px)`; b.drawImage(QA, 0, 0); b.filter = 'none';
    paste(QB, sh, 'source-over', LIT.sscale, LIT.sdx * z * 1.6, LIT.sdy * z * 1.6);
  }
  // 2. the rim halo: the lamp's light spilling round the cut edge, warm, screened onto whatever is behind
  const hl = LIT.halo * (o.halo ?? 1) * k * clamp(LIGHT.k ?? 1, 0.6, 1.3);
  if (hl > 0.01) {
    reset(b); b.clearRect(0, 0, w, h); b.filter = `blur(${LIT.haloBlur}px)`; b.drawImage(QA, 0, 0); b.filter = 'none';
    b.globalCompositeOperation = 'source-in'; b.fillStyle = mixc(LIGHT.col || '#FFC860', '#FFE6A8', 0.5); b.fillRect(0, 0, w, h); reset(b);
    paste(QB, hl, 'screen', LIT.haloSize, 0, 0);
    paste(QB, hl * 0.5, 'screen', LIT.haloSize * 1.04, 0, 0);
  }
  if (pre && pre.length) { rods(pre.map(([x, y, bk]) => [x * Q, y * Q, bk]), o.rodScale ?? 0.6, o.dark || 0, 'back'); LIT.hands && (LIT.hands.backDone = true); }
  fn();
}

/** remember a hand (arm() calls it at the palm) so the rods can be drawn after the figure */
export function noteHand(back) {
  const p = () => ctx.getTransform().transformPoint(new DOMPoint(0, 30));
  if (LIT.pre && LIT.depth === 1) { const q = p(); LIT.pre.push([q.x, q.y, back]); return; }
  if (!LIT.hands || LIT.depth > 0) return;
  const q = p(); LIT.hands.push([q.x, q.y, back]);
}
/** the control rods: thin sticks from each hand straight down past the bottom of the frame, a little splayed */
export function rods(hands, s = 0.6, dark = 0, which = 'all') {
  if (!hands || !hands.length || LIT.depth > 0) return;
  if (which !== 'all') hands = hands.filter((h) => !!h[2] === (which === 'back'));
  const z = CAM.z || 1, w = clamp(3.6 * z * (s / 0.6), 2, 7), base = ctx.canvas.height + 60;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round';
  for (const [x, y, back] of hands) {
    const ex = x + (back ? -50 : 70) * z;
    ctx.globalAlpha = (back ? 0.7 : 0.85) * (1 - 0.6 * dark);
    ctx.lineWidth = w + 2.4; ctx.strokeStyle = 'rgba(24,12,4,0.55)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, base); ctx.stroke();
    ctx.lineWidth = w; ctx.strokeStyle = back ? '#7A6446' : '#A08A62'; ctx.stroke();
    ctx.fillStyle = '#2A1606'; ctx.beginPath(); ctx.arc(x, y, w * 0.9, 0, TAU); ctx.fill();   // the knot at the hand
  }
  ctx.restore();
}

/** the finishing grade (screen space): the stage goes dark away from the light, which sits behind the action.
 *  o: { at: [x, y] (screen; default the lower middle, where the puppets act), r (reach), dark (0..1), corner } */
export function stageLight(o = {}) {
  const [x, y] = [sx(o.at ? o.at[0] : 540), sy(o.at ? o.at[1] : 1000)], r = o.r ?? 1100,   // o.at in Short-screen points (mapped for a long video)
    dk = (o.dark ?? 1) * (1 - (1 - LIT.lift) * 0.5), dd = (o.dark ?? 1) * LIT.lift;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  // multiply: white leaves the pool as it is; toward the edges a dim, nearly neutral dark (the hues of the mood stay)
  const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
  g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.35, mixc('#FFFFFF', '#E2D8CC', dk));
  g.addColorStop(0.66, mixc('#FFFFFF', '#8C8074', dk)); g.addColorStop(1, mixc('#FFFFFF', '#3A332E', dk));
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = mixc('#FFFFFF', '#CEC8C2', o.dimAbs ?? dd * (o.dim ?? 1)); ctx.fillRect(0, 0, W, H);   // the whole stage a little dimmer
  // the haze veil: a thin layer of the lamp-lit air over everything (lower contrast and colour, like the reference)
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = rgba(o.veil || '#6E6258', 0.1 * dd); ctx.fillRect(0, 0, W, H);
  // deep corners
  const R = Math.hypot(W, H) / 2, v = ctx.createRadialGradient(W / 2, H * 0.5, R * 0.49, W / 2, H * 0.5, R * 1.15);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(8,5,3,${(o.corner ?? 0.6) * dk})`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** warm dust specks rising slowly through the light, twinkling (screen space, so it is on every shot) */
export function dustLight(t, o = {}) {
  const n = o.n ?? 40;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const sp = 8 + rnd(i * 2.1 + 1) * 22, x = ((rnd(i * 3.7 + 2) * W + Math.sin(t * 0.4 + i) * 30) % W + W) % W;
    const y = (((rnd(i * 5.3 + 3) * H - t * sp) % H) + H) % H, r = 1.1 + rnd(i * 7.9 + 4) * 2.4;
    const a = (0.22 + 0.4 * rnd(i * 1.9 + 5)) * (0.6 + 0.4 * Math.sin(t * (1.5 + rnd(i) * 2) + i)) * (o.a ?? 1);
    ctx.fillStyle = `rgba(255,226,160,${a})`; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(255,210,130,${a * 0.25})`; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** our own reveal: the picture closes into a lamp flame at (x, y) (k 0 → 1), and the next scene opens out of it
 *  (k 1 → 2). Drawn over the frame in screen space. */
export function lampReveal(k, x = 540, y = 980) {
  if (k <= 0 || k >= 2) return;
  x = sx(x); y = sy(y);   // Short-screen point → this frame
  const close = k < 1, u = close ? eio(k) : eio(2 - k), R = Math.hypot(W, H);
  const r = lerp(R, 26, u);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(x, y, r * 0.75, x, y, r * 1.08 + 40);
  g.addColorStop(0, 'rgba(10,5,2,0)'); g.addColorStop(1, 'rgba(10,5,2,1)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // the flame at the centre, brightest when the frame is closed
  ctx.globalCompositeOperation = 'screen';
  const f = 1 - Math.abs(1 - k), fl = 1 + noise(k * 9, 4) * 0.12;
  const gl = ctx.createRadialGradient(x, y, 0, x, y, 260 * fl);
  gl.addColorStop(0, `rgba(255,236,170,${0.95 * f})`); gl.addColorStop(0.25, `rgba(255,170,60,${0.55 * f})`); gl.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = gl; ctx.fillRect(x - 300, y - 300, 600, 600);
  ctx.globalCompositeOperation = 'source-over';
  if (f > 0.3) {   // the little flame itself
    ctx.globalAlpha = clamp((f - 0.3) / 0.4);
    ctx.fillStyle = '#FFF2C0'; ctx.beginPath(); ctx.moveTo(x, y - 46 * fl); ctx.quadraticCurveTo(x + 18, y - 6, x, y + 10); ctx.quadraticCurveTo(x - 18, y - 6, x, y - 46 * fl); ctx.fill();
    ctx.fillStyle = '#FF9A2E'; ctx.beginPath(); ctx.moveTo(x, y - 24 * fl); ctx.quadraticCurveTo(x + 9, y + 2, x, y + 9); ctx.quadraticCurveTo(x - 9, y + 2, x, y - 24 * fl); ctx.fill();
  }
  ctx.restore();
}
