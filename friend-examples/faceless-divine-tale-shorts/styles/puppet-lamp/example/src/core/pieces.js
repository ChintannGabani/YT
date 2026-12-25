// More leather set pieces (added 2026-12-18, the shapes the best puppet-stage Shorts use, drawn our own way):
//   palm(x, y, s, t, o)          a coconut palm: a ringed, curving trunk, swaying fronds, coconuts (o.lean -1..1, o.dark)
//   waves(y, t, o)               a row of curling leather waves with punched spray, rolling (o.col, o.rows, o.speed, o.dark)
//   lotusThrone(x, y, s, t, o)   a big lotus seat for a god (stand or sit on it); returns the y of its top (o.col, o.glow)
//   cosmicEgg(x, y, s, t, o)     the golden egg of creation, banded and punched, glowing (o.crack 0..1 opens it)
//   yagna(x, y, s, t, o)         a square fire altar (havan kund) with tall leather flames and sparks (o.size 0..1.5)
//   bonfire(x, y, s, t, o)       crossed logs and a fire (o.size)
//   hangers(t, o)                brass lamps, bells and marigold strings hanging from the toran, swinging like pendulums
//                                (o.at: [[x, len, kind], ...] with kind 'lamp' | 'bell' | 'flowers'; screen space)
// sets.js adds the sea scene (Sets.sea), the void and ember moods live in stage.js, and Sets.crowd draws silhouette armies.
import { ctx, W, H, TAU, clamp, lerp, rnd, noise, rgba, shade, mixc, softEll } from './lib.js';
import { leather, strip, inkLine, band, dotField, holes, ellPts, holeRosette, LIGHT, INK } from './leather.js';
import { flame } from './puppet.js';
import { bed } from './sound.js';

/** a coconut palm standing at (x, y) */
export function palm(x, y, s = 1, t = 0, o = {}) {
  const dk = o.dark || 0, lean = o.lean ?? 0.35, sw = noise(t * 0.5 + x * 0.01, 7) * 0.05;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const top = [lean * 170, -620], C = [[0, 0], [lean * 30, -200], [lean * 90, -420], top];
  leather(strip(C, 46, 30), { col: '#7A5530', edge: 5, holes: 0, dark: dk, deco: (I, B) => {
    for (let i = 1; i < 13; i++) { const k = i / 13, cx = lerp(0, top[0], k * k), cy = lerp(0, top[1], k); inkLine([[cx - 22, cy + 6], [cx + 22, cy - 2]], 2.6, rgba(INK, 0.55)); }
  } });
  ctx.translate(top[0], top[1]); ctx.rotate(sw);
  for (const [cx, cy] of [[-18, 26], [16, 30], [0, 44]]) leather(ellPts(cx, cy, 20, 22, 14), { col: '#6A4A1E', edge: 3, holes: 0, dark: dk });
  for (let i = 0; i < 8; i++) {   // fronds: long leaves that droop, each a strip with a leaflet fringe
    const a = -Math.PI / 2 + (i - 3.5) * 0.46 + noise(t * 0.7 + i, 11) * 0.06, L = 300 + (i % 3) * 40, droop = 120 + (Math.abs(i - 3.5)) * 40;
    const ex = Math.cos(a) * L, ey = Math.sin(a) * L * 0.55 + droop, mx = Math.cos(a) * L * 0.55, my = Math.sin(a) * L * 0.55 - 40;
    const P = [[0, 0], [mx, my], [ex, ey]], left = [], right = [];
    for (let k = 0; k <= 10; k++) {
      const u = k / 10, px = (1 - u) * (1 - u) * 0 + 2 * (1 - u) * u * mx + u * u * ex, py = 2 * (1 - u) * u * my + u * u * ey;
      const w = 34 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + 4, nx = -(ey - 0) / L, ny = ex / L;
      left.push([px + nx * w, py + ny * w + (k & 1) * 8]); right.unshift([px - nx * w, py - ny * w + (k & 1) * 8]);
    }
    leather([...left, ...right], { col: i % 2 ? '#4E7A36' : '#3F6A2E', edge: 4, holes: 0, dark: dk, poly: true, deco: () => inkLine(P, 3, rgba(INK, 0.6)) });
  }
  ctx.restore();
}

/** a row of rolling waves across the frame, crest line at y */
export function waves(y, t = 0, o = {}) {
  const col = o.col || '#2F6A70', dk = o.dark || 0, step = o.step ?? 150, sp = o.speed ?? 30, amp = o.amp ?? 1;
  const x0 = -900 - ((t * sp) % step), pts = [[-1000, y + 520]];
  for (let x = x0; x < W + 1000; x += step) {
    const b = Math.sin(t * 1.2 + x * 0.01) * 10 * amp;
    pts.push([x, y + 40 + b], [x + step * 0.35, y - 30 * amp + b], [x + step * 0.62, y - 46 * amp + b], [x + step * 0.78, y - 18 * amp + b], [x + step * 0.7, y + 4 + b]);
  }
  pts.push([W + 1000, y + 520]);
  leather(pts, { col, poly: true, edge: 5, holes: 0, dark: dk, glow: 0.7, deco: (I, B) => {
    for (let k = 0; k < 4; k++) inkLine(Array.from({ length: 60 }, (_, j) => [-1000 + j * 60 - ((t * sp) % 60), y + 70 + k * 46 + Math.sin(j * 0.8 + t + k) * 6]), 2.4, rgba('#E6F2EE', 0.35 - k * 0.06));
  } });
  const spray = [];   // punched spray along each crest
  for (let x = x0; x < W + 1000; x += step) for (let k = 0; k < 4; k++) spray.push([x + step * (0.4 + k * 0.1), y - 22 * amp + k * 8 + Math.sin(t * 1.2 + x * 0.01) * 10 * amp]);
  holes(spray, 3, dk);
}

/** a big lotus for a god: layered petals, a seed pod top; returns the top's y (stand the puppet's feet there) */
export function lotusThrone(x, y, s = 1, t = 0, o = {}) {
  const col = o.col || '#E58AA0', dk = o.dark || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if ((o.glow ?? 1) > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, -120, 360, 200, '#FFD27A', 0.35 * (o.glow ?? 1)); ctx.restore(); }
  leather([[-200, 0], [200, 0], [150, 40], [-150, 40]], { col: '#3E6E3A', poly: true, edge: 4, holes: 10, dark: dk });   // the leaf pad
  const petal = (a, len, w, c, d) => {
    ctx.save(); ctx.rotate(a);
    leather([[0, 0], [-w, -len * 0.45], [0, -len], [w, -len * 0.45]], { col: c, edge: 4, holes: 9, dark: d, deco: () => inkLine([[0, -10], [0, -len + 20]], 2.4, rgba(INK, 0.45)) });
    ctx.restore();
  };
  ctx.translate(0, -10);
  for (const a of [-1.25, 1.25, -0.85, 0.85]) petal(a, 190, 52, shade(col, -0.18), Math.min(1, dk + 0.15));
  for (const a of [-0.45, 0.45, 0]) petal(a, 230, 60, col, dk);
  leather([[-150, -40], [150, -40], [120, 6], [-120, 6]], { col: '#E2B24A', poly: true, edge: 4, holes: 12, dark: dk, deco: (I, B) => dotField(B, 26, { col: rgba(INK, 0.45), r: 3 }) });
  ctx.restore();
  return y - 50 * s;
}

/** the golden cosmic egg (Hiranyagarbha), standing at (x, y) */
export function cosmicEgg(x, y, s = 1, t = 0, o = {}) {
  const dk = o.dark || 0, cr = clamp(o.crack || 0), pulse = 0.75 + 0.25 * Math.sin(t * 1.6);
  ctx.save(); ctx.translate(x, y - 330 * s); ctx.scale(s, s);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, 460, 520, '#FFCF6A', 0.45 * pulse); softEll(0, 0, 260, 300, '#FFF0B8', 0.25 * pulse); ctx.restore();
  const shellPts = (sx) => Array.from({ length: 30 }, (_, i) => { const a = i / 30 * TAU; return [Math.cos(a) * 230 * sx, Math.sin(a) * 320 - (Math.sin(a) < 0 ? Math.sin(a) * 40 : 0)]; });
  const half = (side) => {
    ctx.save(); ctx.translate(side * cr * 90, -cr * 60); ctx.rotate(side * cr * 0.35);
    ctx.beginPath(); ctx.rect(side < 0 ? -400 : 0, -400, 400, 800); ctx.clip();
    leather(shellPts(1), { col: '#D9A23A', edge: 6, holes: 16, dark: dk, deco: (I, B) => {
      for (const yy of [-160, -40, 80, 200]) band(B, yy, 26, { fillIn: '#B9782A', dots: '#FFE7A0' });
      for (let i = 0; i < 5; i++) holeRosette(-120 + i * 60, -100 + (i & 1) * 120, 14, 8, 2.6);
    } });
    ctx.restore();
  };
  if (cr > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, 120 + cr * 300, 200 + cr * 300, '#FFFBEA', 0.9 * cr); ctx.restore(); }
  half(-1); half(1);
  if (cr > 0 && cr < 0.5) inkLine([[0, -300], [-20, -200], [16, -100], [-14, 0], [12, 100], [-6, 200]], 4, rgba(INK, 0.9 * (1 - cr * 2)));
  ctx.restore();
}

export function flames(t, size, seed, col = ['#C23A16', '#F07A22', '#FFC24A']) {   // layered leather flame tongues, flickering
  for (let layer = 0; layer < 3; layer++) {
    const n = 7 - layer, w = 230 - layer * 50;
    const pts = [[-w, 0]];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, h = (260 - layer * 70) * size * (0.65 + 0.45 * Math.sin(u * Math.PI)) * (1 + noise(t * 6 + i * 1.7 + layer, seed) * 0.22);
      pts.push([-w + (i + 0.15) * 2 * w / n, -h * 0.35], [-w + (i + 0.5) * 2 * w / n + noise(t * 4 + i, seed + 2) * 14, -h], [-w + (i + 0.85) * 2 * w / n, -h * 0.35]);
    }
    pts.push([w, 0]);
    leather(pts, { col: col[layer], poly: true, edge: layer ? 3 : 4, holes: 0, glow: 1.4, alpha: 0.95 });
  }
}
/** a square fire altar with a tall fire */
export function yagna(x, y, s = 1, t = 0, o = {}) {
  bed('fire');
  const size = o.size ?? 1, dk = o.dark || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, -200 * size, 520, 420 * size, '#FF9A3A', 0.45 + noise(t * 5, 6) * 0.08); ctx.restore();
  ctx.save(); ctx.translate(0, -110); flames(t, size, 3); ctx.restore();
  for (let i = 0; i < 14; i++) {   // sparks rising
    const ph = (t * (0.5 + rnd(i) * 0.5) + rnd(i * 3)) % 1, sx = (rnd(i * 7) - 0.5) * 300 + Math.sin(t * 3 + i) * 20;
    ctx.fillStyle = rgba('#FFD27A', (1 - ph) * 0.9); ctx.beginPath(); ctx.arc(sx, -150 - ph * 600 * size, 3 + rnd(i) * 3, 0, TAU); ctx.fill();
  }
  for (let r = 0; r < 3; r++) leather([[-260 + r * 18, -110 + r * 40], [260 - r * 18, -110 + r * 40], [260 - r * 18, -70 + r * 40], [-260 + r * 18, -70 + r * 40]], { col: shade('#A0522D', -0.08 * r), poly: true, edge: 4, holes: 20, dark: dk, deco: (I, B) => { for (let x = B.x0 + 40; x < B.x1; x += 80) inkLine([[x + (r & 1) * 40, B.y0], [x + (r & 1) * 40, B.y1]], 2.4, rgba(INK, 0.6)); } });
  ctx.restore();
}
/** crossed logs and a fire */
export function bonfire(x, y, s = 1, t = 0, o = {}) {
  bed('fire');
  const size = o.size ?? 0.8;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, -160 * size, 420, 340 * size, '#FF8A30', 0.4 + noise(t * 5, 8) * 0.08); ctx.restore();
  ctx.save(); ctx.translate(0, -20); ctx.scale(0.75, 0.9); flames(t, size, 9); ctx.restore();
  for (const a of [-0.35, 0.35, 0]) { ctx.save(); ctx.rotate(a); leather([[-190, -26], [190, -26], [190, 6], [-190, 6]], { col: '#5A3A1E', poly: true, edge: 4, holes: 10, deco: (I, B) => inkLine([[B.x0, B.cy], [B.x1, B.cy]], 2, rgba(INK, 0.5)) }); ctx.restore(); }
  ctx.restore();
}

/** lamps, bells and flower strings hanging on chains from the toran (screen space; call before St.toran) */
export function hangers(t, o = {}) {
  const items = o.at || (W > H ? [[220, 170, 'lamp'], [700, 110, 'flowers'], [1760, 120, 'flowers'], [2240, 190, 'bell']] : [[150, 230, 'lamp'], [380, 140, 'flowers'], [700, 160, 'flowers'], [930, 250, 'bell']]);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (W > H) ctx.scale(0.78, 0.78);   // a long video: x in frame pixels / 0.78
  for (const [x, len, kind] of items) {
    const per = 3.2 + rnd(x) * 0.6, sw = (2.2 * Math.PI / 180) * Math.sin(t * TAU / per + rnd(x * 3) * TAU);   // a pendulum: ±2°, ~3.2 s
    ctx.save(); ctx.translate(x, 52); ctx.rotate(sw);
    if (kind === 'flowers') {
      for (let k = 0; k < Math.floor(len / 26); k++) leather(ellPts(0, 14 + k * 26, 13, 12, 12), { col: k % 3 === 1 ? '#F0A22E' : '#E2762A', edge: 3, holes: 0, glow: 0.4 });
      leather([[0, len + 4], [16, len + 30], [0, len + 70], [-16, len + 30]], { col: '#4F8A3A', edge: 3, holes: 0 });
    } else {
      for (let yy = 0; yy < len; yy += 22) leather(ellPts(0, yy + 11, 6, 12, 10), { col: '#B9862E', edge: 3, holes: 0, glow: 0.3 });
      ctx.translate(0, len);
      if (kind === 'lamp') {
        leather([[-46, 0], [46, 0], [30, 34], [-30, 34]], { col: '#B5652B', edge: 4, holes: 8, glow: 0.8, deco: (I, B) => band(B, 10, 12, { fillIn: '#E2B24A', zig: false }) });
        for (const sx of [-30, 0, 30]) flame(sx, -2, 0.55, t, 70 + x + sx);
      } else {
        ctx.scale(0.75, 0.75);
        leather([[-20, 0], [20, 0], [34, 40], [52, 130], [70, 150], [-70, 150], [-52, 130], [-34, 40]], { col: '#C99A3E', holes: 12, glow: 1, deco: (I, B) => band(B, 110, 16, { fillIn: '#8E5A1E', dots: '#F2C870' }) });
        leather(ellPts(0, 162 + Math.sin(t * TAU / per) * 4, 16, 16, 12), { col: '#8E5A1E', edge: 3, holes: 0 });
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
