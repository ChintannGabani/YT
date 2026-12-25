// Light, weather and finishing effects: rain, hail, lightning, god rays, dust, lens flare, grades, vignette,
// the gold lotus emblem. Pure functions of time (seeded randomness), so every frame renders the same twice.
import { ctx, C, W, H, TAU, clamp, lerp, rnd, noise, rgba, mixc, shade, lg, rg, circle, ell, line, poly, smooth, softEll, glow } from './lib.js';
import { bed, hit } from './sound.js';

/** rain streaks. o: { n, speed, angle (rad from vertical), len, a, color, x0, x1, y0, y1, seed } */
export function rain(t, o = {}) {
  bed('rain');
  const n = o.n ?? 220, sp = o.speed ?? 1500, ang = o.angle ?? 0.18, len = o.len ?? 46, a = o.a ?? 0.45, seed = o.seed ?? 1;
  const x0 = o.x0 ?? -200, x1 = o.x1 ?? W + 200, y0 = o.y0 ?? -100, y1 = o.y1 ?? H + 100, span = y1 - y0 + len;
  ctx.save(); ctx.strokeStyle = rgba(o.color || '#C9D4E8', a); ctx.lineCap = 'round';
  const dx = Math.sin(ang), dy = Math.cos(ang);
  for (let i = 0; i < n; i++) {
    const r1 = rnd(i * 1.37 + seed * 9), r2 = rnd(i * 4.11 + seed), z = 0.5 + rnd(i * 2.9 + seed * 3) * 0.8;
    const p = (r2 * span + t * sp * z) % span, y = y0 + p - len, x = lerp(x0, x1, r1) + (y - y0) * dx / dy;
    ctx.lineWidth = 1.2 + z * 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * len * z, y + dy * len * z); ctx.stroke();
  }
  ctx.restore();
}
/** hailstones bouncing on the ground at groundY */
export function hail(t, o = {}) {
  bed('rain');
  const n = o.n ?? 60, gy = o.groundY ?? 1500, seed = o.seed ?? 2;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const per = 0.9 + rnd(i + seed) * 0.6, ph = (t + rnd(i * 3 + seed) * per) % per, x = rnd(i * 7 + seed) * (W + 100) - 50, r = 4 + rnd(i * 5) * 5;
    const fall = clamp(ph / (per * 0.6)), y = lerp(-60, gy, fall * fall), bounce = ph > per * 0.6 ? Math.sin((ph - per * 0.6) / (per * 0.4) * Math.PI) * 26 : 0;
    ctx.globalAlpha = 0.85; circle(x + (ph > per * 0.6 ? (ph - per * 0.6) * 60 : 0), y - bounce, r, '#E8F0FA'); circle(x - r * 0.3, y - bounce - r * 0.3, r * 0.4, '#FFFFFF');
  }
  ctx.restore();
}
/** a lightning bolt from (x, y0) to y1 with branches; a: brightness 0..1 */
export function lightning(x, y0, y1, a = 1, seed = 1) {
  if (a <= 0) return;
  if (a > 0.5) hit('thunder');
  const pts = [[x, y0]]; let cx = x;
  const n = 12;
  for (let i = 1; i <= n; i++) { cx += (rnd(seed * 13 + i) - 0.5) * 90; pts.push([cx, lerp(y0, y1, i / n)]); }
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = a;
  softEll(x, lerp(y0, y1, 0.4), 420, 700, '#9C96FF', 0.35);
  const bolt = (P, w) => { ctx.beginPath(); P.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.lineWidth = w; ctx.stroke(); };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = rgba('#B7B2FF', 0.5); bolt(pts, 16);
  ctx.strokeStyle = '#FFFFFF'; bolt(pts, 4.5);
  for (let b = 0; b < 3; b++) {
    const k = 3 + b * 3, P = [pts[k]]; let bx = pts[k][0], by = pts[k][1];
    for (let i = 0; i < 4; i++) { bx += (rnd(seed + b * 7 + i) - 0.3) * 70 * (b % 2 ? -1 : 1); by += 50; P.push([bx, by]); }
    ctx.strokeStyle = rgba('#FFFFFF', 0.8); bolt(P, 2.2);
  }
  ctx.restore();
}
/** a whole-frame flash (lightning or a divine burst) */
export function flash(a, color = '#FFFFFF') { if (a <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = clamp(a); ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore(); }
/** lightning flicker envelope: brightness at time t for strikes at the given times */
export function strikes(t, times, dur = 0.35) {
  let a = 0; for (const s of times) { const d = t - s; if (d >= 0 && d < dur) a = Math.max(a, (d < 0.05 ? 1 : d < 0.1 ? 0.35 : d < 0.15 ? 0.9 : 1 - (d - 0.15) / (dur - 0.15))); }
  return clamp(a);
}

/** god rays: soft wedges of light from (x, y). o: { n, len, spread (rad), dir (rad, 0 = down), a, color, t } */
export function godRays(x, y, o = {}) {
  const n = o.n ?? 9, len = o.len ?? 1800, sp = o.spread ?? 1.1, dir = o.dir ?? 0, a = o.a ?? 0.35, t = o.t || 0, col = o.color || '#FFF1C8';
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const ang = dir + (i / (n - 1) - 0.5) * sp + noise(t * 0.2 + i, i) * 0.03, w = 0.03 + rnd(i * 3.7) * 0.06, al = a * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.7 + i * 2)));
    const dx = Math.sin(ang), dy = Math.cos(ang);
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(ang - w) * len, y + Math.cos(ang - w) * len); ctx.lineTo(x + Math.sin(ang + w) * len, y + Math.cos(ang + w) * len); ctx.closePath();
    ctx.fillStyle = lg(x, y, x + dx * len, y + dy * len, [[0, rgba(col, al)], [0.6, rgba(col, al * 0.35)], [1, rgba(col, 0)]]); ctx.fill();
  }
  ctx.restore();
}
/** a radial burst of light (divine revelation) at (x, y) */
export function burst(x, y, r, a = 1, t = 0, col = '#FFF3C4') {
  if (a <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  softEll(x, y, r * 1.6, r * 1.6, '#FFD978', 0.5 * a); softEll(x, y, r * 0.6, r * 0.6, '#FFFFFF', 0.8 * a);
  ctx.restore();
  godRays(x, y, { n: 18, len: r * 3, spread: TAU, dir: t * 0.05, a: 0.35 * a, t, color: col });
}
/** floating dust / sparkle motes. o: { n, x0, x1, y0, y1, color, size, a, rise } */
export function dust(t, o = {}) {
  const n = o.n ?? 40, x0 = o.x0 ?? 0, x1 = o.x1 ?? W, y0 = o.y0 ?? 0, y1 = o.y1 ?? H, col = o.color || '#FFF1C4', sz = o.size ?? 3, seed = o.seed ?? 5;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const h = y1 - y0, x = lerp(x0, x1, rnd(i * 2.1 + seed)) + noise(t * 0.3 + i, i) * 30, y = y1 - ((rnd(i * 3.7 + seed) * h + t * (o.rise ?? 18) * (0.5 + rnd(i))) % h);
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (1 + rnd(i) * 2) + i)), r = sz * (0.5 + rnd(i * 5.3) * 1.2);
    softEll(x, y, r * 3, r * 3, col, (o.a ?? 0.8) * tw * 0.5); circle(x, y, r * 0.6, rgba('#FFFFFF', (o.a ?? 0.8) * tw));
  }
  ctx.restore();
}
/** the title card's lens flare: a thin horizontal streak with a bright four-point star */
export function lensFlare(x, y, w = 1000, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = a;
  ctx.fillStyle = lg(x - w / 2, 0, x + w / 2, 0, [[0, rgba('#E7B54B', 0)], [0.3, rgba('#E7B54B', 0.5)], [0.5, rgba('#FFF2CC', 0.95)], [0.7, rgba('#E7B54B', 0.5)], [1, rgba('#E7B54B', 0)]]);
  ctx.fillRect(x - w / 2, y - 2, w, 4);
  softEll(x, y, 120, 120, '#FFE7A8', 0.6); softEll(x, y, 26, 26, '#FFFFFF', 1);
  for (const [ang, l] of [[0.42, 175], [-0.42, 175], [Math.PI / 2, 60]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = lg(-l, 0, l, 0, [[0, rgba('#FFFFFF', 0)], [0.5, rgba('#FFFFFF', 0.9)], [1, rgba('#FFFFFF', 0)]]); ctx.fillRect(-l, -1.5, l * 2, 3); ctx.restore(); }
  ctx.restore();
}

/** colour grade over everything drawn so far: 'night' | 'storm' | 'dusk' | 'warm' | 'cool' | 'divine'; k = strength */
export function grade(kind, k = 1) {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const full = () => ctx.fillRect(0, 0, W, H);
  if (kind === 'night') {
    ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = 0.55 * k; ctx.fillStyle = '#808080'; full();
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.85 * k; ctx.fillStyle = '#3B3F72'; full();
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.12 * k; ctx.fillStyle = '#1C2450'; full();
  } else if (kind === 'storm') {
    ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = 0.6 * k; ctx.fillStyle = '#808080'; full();
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.8 * k; ctx.fillStyle = '#4A4866'; full();
  } else if (kind === 'dusk') {
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.45 * k; ctx.fillStyle = '#FFB27A'; full();
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.1 * k; ctx.fillStyle = '#7A3C6E'; full();
  } else if (kind === 'warm') {
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.5 * k; ctx.fillStyle = '#FFB866'; full();
  } else if (kind === 'cool') {
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.5 * k; ctx.fillStyle = '#5B7BB8'; full();
  } else if (kind === 'divine') {
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.18 * k; ctx.fillStyle = '#FFD98A'; full();
  }
  ctx.restore();
}
/** vignette: darker edges + a darker bottom band (helps the subtitles), in screen space */
export function vignette(a = 0.5, bottom = 0.35) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = rg(W / 2, H * 0.45, Math.max(W, H) * 0.32, Math.max(W, H) * 0.78, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]); ctx.fillRect(0, 0, W, H);
  // the bottom band: light at the puppets' feet, deeper under the caption strip (YouTube's title sits there); warm, so
  // cream floors go brown, not grey
  if (bottom > 0) { ctx.fillStyle = lg(0, H * 0.62, 0, H, [[0, 'rgba(26,10,3,0)'], [0.25, `rgba(26,10,3,${bottom * 0.18})`], [0.45, `rgba(26,10,3,${bottom * 0.6})`], [1, `rgba(26,10,3,${bottom})`]]); ctx.fillRect(0, H * 0.62, W, H * 0.38); }
  ctx.restore();
}
export function rainbow(x, y, r, a = 0.5) {
  if (a <= 0) return;
  const cols = ['#FF5A5A', '#FFA24A', '#FFE35A', '#6BD06B', '#5AB4FF', '#7A6BFF', '#B06BFF'];
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = a;
  cols.forEach((c, i) => { ctx.beginPath(); ctx.arc(x, y, r - i * 14, Math.PI * 1.05, Math.PI * 1.95); ctx.strokeStyle = rgba(c, 0.55); ctx.lineWidth = 16; ctx.stroke(); });
  ctx.restore();
}
/** a small flock of birds flapping across the sky */
export function birds(t, o = {}) {
  const n = o.n ?? 6, y = o.y ?? 400, sp = o.speed ?? 60, col = o.color || '#2B2A33', s = o.s ?? 1;
  for (let i = 0; i < n; i++) {
    const x = ((rnd(i * 3) * 600 + t * sp) % (W + 400)) - 200 + i * 40, yy = y + rnd(i * 7) * 120 + Math.sin(t * 1.5 + i) * 10, f = Math.sin(t * 9 + i * 1.7) * 0.6, w = 18 * s * (0.7 + rnd(i) * 0.6);
    ctx.beginPath(); ctx.moveTo(x - w, yy - w * f * 0.8); ctx.quadraticCurveTo(x - w * 0.4, yy - w * 0.3, x, yy); ctx.quadraticCurveTo(x + w * 0.4, yy - w * 0.3, x + w, yy - w * f * 0.8);
    ctx.strokeStyle = col; ctx.lineWidth = 3 * s; ctx.lineCap = 'round'; ctx.stroke();
  }
}

/** the end-card emblem: a gold lotus inside a thin gold ring with a star above. s = scale (ring radius ~ 150 px at 1) */
export function lotusEmblem(x, y, s = 1, t = 0, a = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 10, 230, 230, '#FFCF6A', 0.28); softEll(0, 20, 110, 90, '#FFE3A0', 0.35); ctx.restore();
  ctx.beginPath(); ctx.arc(0, 0, 150, 0, TAU); ctx.strokeStyle = rgba('#E9BC5A', 0.85); ctx.lineWidth = 2.5; ctx.stroke();
  for (let i = 0; i < 72; i++) { const ang = i / 72 * TAU, r0 = i % 6 ? 143 : 138; line([[Math.cos(ang) * r0, Math.sin(ang) * r0], [Math.cos(ang) * 147, Math.sin(ang) * 147]], rgba('#E9BC5A', 0.5), 1.5); }
  // star at the top of the ring
  ctx.save(); ctx.translate(0, -112); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, 30, 30, '#FFF2C4', 0.9);
  for (const ang of [0, Math.PI / 2]) { ctx.save(); ctx.rotate(ang); ctx.fillStyle = lg(-22, 0, 22, 0, [[0, rgba('#FFFFFF', 0)], [0.5, '#FFFFFF'], [1, rgba('#FFFFFF', 0)]]); ctx.fillRect(-22, -1.5, 44, 3); ctx.restore(); }
  ctx.restore();
  // rays behind the lotus
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 14; i++) { const ang = -Math.PI / 2 + (i / 13 - 0.5) * 2.2, l = 70 + (i % 2) * 20; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(Math.cos(ang - 0.04) * l, 30 + Math.sin(ang - 0.04) * l); ctx.lineTo(Math.cos(ang + 0.04) * l, 30 + Math.sin(ang + 0.04) * l); ctx.closePath(); ctx.fillStyle = rgba('#FFE7A8', 0.25 + 0.15 * Math.sin(t * 2 + i)); ctx.fill(); }
  ctx.restore();
  // petals: back row, middle row, front row
  const petal = (ang, len, wid, y0, c0, c1) => {
    ctx.save(); ctx.translate(0, y0); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-wid, -len * 0.35, -wid * 0.6, -len * 0.85, 0, -len); ctx.bezierCurveTo(wid * 0.6, -len * 0.85, wid, -len * 0.35, 0, 0); ctx.closePath();
    ctx.fillStyle = lg(0, -len, 0, 0, [[0, c0], [1, c1]]); ctx.fill(); ctx.strokeStyle = rgba('#8A5A12', 0.5); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -len * 0.8); ctx.strokeStyle = rgba('#FFF4CF', 0.5); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  };
  for (const a2 of [-1.25, 1.25]) petal(a2, 70, 26, 60, '#E9B04A', '#9C6A1E');
  for (const a2 of [-0.85, 0.85]) petal(a2, 86, 30, 60, '#F2C75E', '#A8741F');
  for (const a2 of [-0.42, 0.42]) petal(a2, 98, 32, 60, '#F7D774', '#B8862B');
  petal(0, 108, 34, 60, '#FFE9A0', '#C9912E');
  ctx.beginPath(); ctx.ellipse(0, 66, 92, 14, 0, 0, Math.PI); ctx.fillStyle = rgba('#C9912E', 0.6); ctx.fill();
  ctx.restore();
}
