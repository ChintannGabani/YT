'use strict';
// "Never Locked" - every frame is drawn here in code. renderFrame(f) returns a 1080x1920 canvas.
const path = require('path');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { W, H, FPS, N, T, KNOCKS, doorAngle, openness, lapse, dayNumber, catPath } = require('./timeline');
GlobalFonts.registerFromPath(path.join(__dirname, 'assets', 'Fraunces.ttf'), 'Fraunces');

// ---------------------------------------------------------------- helpers
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (f, a, b) => clamp((f - a) / (b - a));
const smooth = t => t * t * (3 - 2 * t);
const easeIn = t => t * t * t;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const rgba = (c, a = 1) => `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
const mul = (c, k = 1, a = 1) => rgba([c[0] * 255 * k, c[1] * 255 * k, c[2] * 255 * k], a);
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const C = {
  door: '#5a837d', doorDk: '#3f605c', doorHi: '#7fa9a1', brass: '#e0ab47', brassDk: '#8f6422',
  frame: '#8b7263', frameHi: '#b09583', frameDk: '#5f4c41',
  skin: '#f2c39d', skinDk: '#dc9f7a', blush: '#ef9a80', hair: '#4a352d', hairDk: '#36251f', hairHi: '#6b4e41',
  hood: '#a9bfe2', hoodDk: '#8199c4', hoodHi: '#c6d6ef', pants: '#56648c', pantsDk: '#404b6c', shoe: '#f6f2ea', shoeDk: '#c4bdb0', sole: '#8f8a86',
  cat: '#f79a42', catDk: '#d26d22', catLt: '#fff3e2', pink: '#f0908a', collar: '#2fb7a5', bell: '#ffd866',
};
const DOOR = { l: 430, r: 790, t: 560, b: 1380, w: 360, h: 820 };
const VP = { x: 610, y: 985, d: 1500 };
const MAN = { x: 222, y: 1446, s: 0.86 };

const ellipse = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
const blob = (c, color, x, y, rx, ry, rot = 0) => { c.fillStyle = color; ellipse(c, x, y, rx, ry, rot); c.fill(); };
function capsule(c, x1, y1, r1, x2, y2, r2) {
  const a = Math.atan2(y2 - y1, x2 - x1), d = Math.max(0.001, Math.hypot(x2 - x1, y2 - y1)), k = Math.acos(clamp((r1 - r2) / d, -1, 1));
  c.beginPath(); c.arc(x1, y1, r1, a + k, a - k + TAU); c.arc(x2, y2, r2, a - k, a + k); c.closePath();
}
const limb = (c, color, ...a) => { c.fillStyle = color; capsule(c, ...a); c.fill(); };
function line(c, color, w, pts, close) {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); if (close) c.closePath(); c.stroke();
}
function curve(c, color, w, x0, y0, cx, cy, x1, y1) {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
}
const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
function radial(c, x, y, r0, r1, stops) { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
function linear(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }

// ---------------------------------------------------------------- timeline curves
function floodAmount(f) {
  if (f < T.slam) return 0.34 * Math.pow(1 - f / T.slam, 1.6);
  return f < T.flood ? 0 : Math.pow(prog(f, T.flood, T.end - 1), 1.7);
}

function camera(f) {
  let z, x, y;
  if (f < T.shot2) { const t = smooth(f / T.shot2); z = lerp(1, 1.09, t); x = lerp(540, 566, t); y = lerp(960, 948, t); }
  else if (f < T.lapseEnd) { const t = prog(f, T.shot2, T.lapseEnd); z = lerp(1.44, 1.64, t); x = lerp(336, 318, t); y = lerp(1140, 1160, t); }
  else if (f < T.close) { const t = smooth(prog(f, T.lapseEnd + 6, T.push - 6)); z = lerp(1.64, 1.44, t); x = lerp(318, 386, t); y = lerp(1160, 1148, t); z += 0.05 * easeOut(prog(f, T.push, T.close)); }
  else if (f < T.wide) { const t = prog(f, T.close, T.wide); z = lerp(4.05, 4.5, t); x = 236; y = 1140; }
  else { const t = easeOut(prog(f, T.wide, T.wide + 46)); z = lerp(1.17, 1, t); x = lerp(500, 540, t); y = lerp(1015, 960, t); }
  const a = TAU * f / N;
  x += 2.5 * Math.sin(2 * a); y += 2.5 * Math.sin(3 * a);
  if (f >= T.slam) { const k = 17 * Math.exp(-(f - T.slam) / 3.6); x += k * (rnd(f) - 0.5) * 2; y += k * (rnd(f + 50) - 0.5) * 2; }
  return { z, x, y };
}
const setCam = (c, cam, k = 1) => c.setTransform(cam.z * k, 0, 0, cam.z * k, (W / 2 - cam.x * cam.z) * k, (H / 2 - cam.y * cam.z) * k);
const reset = c => c.setTransform(1, 0, 0, 1, 0, 0);
const toScreen = (cam, x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2];

// ---------------------------------------------------------------- static art: room
const BG = { s: 1.6, x: -60, y: -60, w: 1200, h: 2040 };
const bg = createCanvas(BG.w * BG.s, BG.h * BG.s);
(function paintRoom() {
  const c = bg.getContext('2d'); c.setTransform(BG.s, 0, 0, BG.s, -BG.x * BG.s, -BG.y * BG.s);
  c.fillStyle = linear(c, 0, -60, 0, 1380, [[0, '#7d86a3'], [0.5, '#99a1b8'], [1, '#8b92ab']]); c.fillRect(-60, -60, 1200, 1440);
  for (let i = 0; i < 170; i++) { // plaster
    const x = rnd(i) * 1200 - 60, y = rnd(i + 300) * 1440 - 60, r = 40 + rnd(i + 600) * 170, light = rnd(i + 900) > 0.5;
    c.fillStyle = radial(c, x, y, 0, r, [[0, light ? 'rgba(255,255,255,0.075)' : 'rgba(24,28,60,0.085)'], [1, light ? 'rgba(255,255,255,0)' : 'rgba(24,28,60,0)']]);
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 260; i++) { // trowel marks
    const x = rnd(i + 11) * 1200 - 60, y = rnd(i + 77) * 1400 - 60, l = 20 + rnd(i + 5) * 70, a = rnd(i + 8) * 3;
    curve(c, rnd(i + 40) > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(20,24,50,0.06)', 1 + rnd(i) * 2, x, y, x + l * 0.5 * Math.cos(a), y + 9, x + l * Math.cos(a), y + l * Math.sin(a) * 0.5);
  }
  for (let i = 0; i < 2600; i++) { c.fillStyle = rnd(i + 3) > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(20,22,40,0.1)'; c.fillRect(rnd(i + 1000) * 1200 - 60, rnd(i + 5000) * 1400 - 60, 1.6, 1.6); }
  const crack = (x, y, dir, n, seed) => { const p = [x, y]; for (let i = 0; i < n; i++) { x += dir * (10 + rnd(seed + i) * 26); y += 14 + rnd(seed + i + 40) * 30; p.push(x, y); } line(c, 'rgba(30,34,58,0.42)', 2.4, p); line(c, 'rgba(255,255,255,0.14)', 1.2, p.map((v, i) => v + (i % 2 ? 1.6 : 1.8))); };
  crack(836, 566, 1, 7, 21); crack(384, 470, -1, 6, 90); crack(1010, -20, -1, 8, 55);
  // floor boards, drawn towards the vanishing point
  c.fillStyle = linear(c, 0, 1380, 0, 1980, [[0, '#8d7364'], [0.35, '#97796a'], [1, '#73594c']]); c.fillRect(-60, 1380, 1200, 600);
  const fx = (x0, y) => VP.x + (x0 - VP.x) * (y - VP.y) / (1380 - VP.y);
  for (let i = -14; i < 24; i++) {
    const a = 34 + i * 58, b = a + 58;
    c.fillStyle = rnd(i + 200) > 0.5 ? `rgba(255,226,190,${0.05 + rnd(i + 60) * 0.06})` : `rgba(40,22,18,${0.05 + rnd(i + 61) * 0.1})`;
    poly(c, [[fx(a, 1380), 1380], [fx(b, 1380), 1380], [fx(b, 1980), 1980], [fx(a, 1980), 1980]]); c.fill();
    line(c, 'rgba(38,24,22,0.6)', 2.6, [fx(a, 1380), 1380, fx(a, 1980), 1980]);
    for (let k = 0; k < 2; k++) { const y = 1400 + Math.pow(rnd(i * 3 + k + 500), 1.4) * 540; line(c, 'rgba(38,24,22,0.5)', 2.2, [fx(a, y), y, fx(b, y), y]); }
    for (let k = 0; k < 5; k++) { const u = a + rnd(i * 7 + k) * 58, y = 1390 + rnd(i * 5 + k + 9) * 420, l = 40 + rnd(k + i) * 120; line(c, 'rgba(48,28,22,0.17)', 1.4, [fx(u, y), y, fx(u, y + l), y + l]); }
  }
  // skirting board
  c.fillStyle = C.frame; c.fillRect(-60, 1318, 1200, 62);
  c.fillStyle = C.frameHi; c.fillRect(-60, 1318, 1200, 5); c.fillStyle = 'rgba(40,28,24,0.35)'; c.fillRect(-60, 1334, 1200, 3); c.fillRect(-60, 1372, 1200, 8);
  c.fillStyle = linear(c, 0, 1240, 0, 1318, [[0, 'rgba(20,22,44,0)'], [1, 'rgba(20,22,44,0.22)']]); c.fillRect(-60, 1240, 1200, 78);
  c.fillStyle = linear(c, 0, 1380, 0, 1440, [[0, 'rgba(20,14,16,0.5)'], [1, 'rgba(20,14,16,0)']]); c.fillRect(-60, 1380, 1200, 60);
  // door frame
  c.fillStyle = 'rgba(20,22,44,0.28)'; c.fillRect(384, 524, 452, 856);
  c.fillStyle = C.frame; c.fillRect(394, 528, 432, 852);
  c.fillStyle = C.frameHi; c.fillRect(394, 528, 5, 852); c.fillRect(821, 528, 5, 852); c.fillRect(394, 528, 432, 5);
  c.fillStyle = 'rgba(52,38,32,0.55)'; c.fillRect(410, 546, 3, 834); c.fillRect(807, 546, 3, 834); c.fillRect(410, 546, 400, 3);
  c.fillStyle = C.frame; c.fillRect(380, 508, 460, 24); c.fillStyle = C.frameHi; c.fillRect(380, 508, 460, 5); c.fillStyle = 'rgba(40,28,24,0.5)'; c.fillRect(380, 528, 460, 5);
  c.fillStyle = '#0b0a12'; c.fillRect(DOOR.l, DOOR.t, DOOR.w, DOOR.h);
  // door mat: it said WELCOME the whole time
  c.fillStyle = 'rgba(18,12,14,0.4)'; poly(c, [[478, 1404], [742, 1404], [764, 1464], [456, 1464]]); c.fill();
  c.fillStyle = '#a8835c'; poly(c, [[482, 1398], [738, 1398], [758, 1456], [462, 1456]]); c.fill();
  c.strokeStyle = '#6d4f38'; c.lineWidth = 4; poly(c, [[492, 1403], [728, 1403], [743, 1450], [477, 1450]]); c.stroke();
  for (let i = 0; i < 260; i++) { const y = 1399 + rnd(i) * 56, k = (y - 1398) / 58, x = lerp(484, 464, k) + rnd(i + 70) * lerp(252, 292, k); c.fillStyle = rnd(i + 9) > 0.5 ? 'rgba(255,230,190,0.16)' : 'rgba(60,36,20,0.2)'; c.fillRect(x, y, 3, 2); }
  c.save(); c.translate(610, 1439); c.scale(1, 0.68); c.fillStyle = '#4a3324'; c.font = '700 40px Fraunces'; c.fontVariationSettings = "'wght' 800, 'opsz' 20"; c.textAlign = 'center'; c.letterSpacing = '3px'; c.fillText('WELCOME', 1, 0); c.restore();
})();

// ---------------------------------------------------------------- static art: the world behind the door (360x820 local)
const outside = createCanvas(DOOR.w * 2.4, DOOR.h * 2.4);
(function paintOutside() {
  const c = outside.getContext('2d'); c.scale(2.4, 2.4);
  c.fillStyle = linear(c, 0, 0, 0, 430, [[0, '#f7a867'], [0.45, '#ffcb8c'], [1, '#fff2cf']]); c.fillRect(0, 0, 360, 430);
  c.fillStyle = radial(c, 208, 338, 0, 330, [[0, 'rgba(255,253,236,1)'], [0.12, 'rgba(255,250,222,0.98)'], [0.2, 'rgba(255,240,190,0.6)'], [1, 'rgba(255,220,150,0)']]); c.fillRect(0, 0, 360, 460);
  const cloud = (x, y, s, a) => { c.fillStyle = `rgba(255,247,232,${a})`; [[0, 0, 46, 9], [-26, 4, 30, 7], [30, 4, 38, 7], [4, -8, 22, 9], [22, -5, 18, 8]].forEach(([dx, dy, rx, ry]) => { ellipse(c, x + dx * s, y + dy * s, rx * s, ry * s); c.fill(); }); };
  cloud(86, 150, 1.25, 0.8); cloud(292, 88, 1.05, 0.65); cloud(300, 236, 0.85, 0.75); cloud(40, 262, 0.7, 0.6);
  const hill = (color, pts) => { c.fillStyle = color; c.beginPath(); c.moveTo(-10, 830); c.lineTo(-10, pts[0]); c.bezierCurveTo(...pts.slice(1)); c.lineTo(370, 830); c.closePath(); c.fill(); };
  hill('#eebb85', [402, 60, 350, 120, 396, 180, 404, 0, 0].slice(0, 5).concat([370, 372]));
  hill('#dcb873', [424, 90, 402, 230, 446, 370, 404]);
  hill(linear(c, 0, 430, 0, 560, [[0, '#cdc06d'], [1, '#a8b558']]), [446, 80, 418, 210, 478, 370, 436]);
  // tree
  c.fillStyle = '#7b5a3c'; c.fillRect(66, 414, 7, 40); [[69, 392, 30], [48, 406, 20], [91, 406, 21], [70, 372, 20]].forEach(([x, y, r]) => { blob(c, '#7c9a45', x, y, r, r); }); [[80, 384, 17], [96, 401, 12], [77, 367, 11]].forEach(([x, y, r]) => { blob(c, '#b5c266', x, y, r, r); });
  hill(linear(c, 0, 470, 0, 820, [[0, '#a9bb56'], [0.4, '#8dab4c'], [1, '#6f9142']]), [500, 90, 456, 250, 520, 370, 474]);
  // path
  c.fillStyle = linear(c, 0, 480, 0, 820, [[0, '#fff0c9'], [1, '#f0cf96']]); c.beginPath(); c.moveTo(206, 486); c.bezierCurveTo(246, 530, 96, 580, 128, 668); c.bezierCurveTo(140, 720, 92, 770, 70, 830); c.lineTo(302, 830); c.bezierCurveTo(286, 760, 262, 724, 236, 668); c.bezierCurveTo(196, 590, 284, 540, 216, 486); c.closePath(); c.fill();
  for (let i = 0; i < 150; i++) { const y = 540 + Math.pow(rnd(i + 31), 0.7) * 270, x = rnd(i + 71) * 360, k = (y - 500) / 320, mid = lerp(196, 186, k); if (Math.abs(x - mid) < 24 + 96 * k) continue; blob(c, ['#fff6df', '#ffd257', '#ff9f7a', '#fffbee'][i % 4], x, y, 1.2 + 3 * k, 1.1 + 2.6 * k); }
  [[250, 196, 9], [274, 182, 7], [232, 176, 6]].forEach(([x, y, s]) => { curve(c, 'rgba(110,70,50,0.75)', 2, x - s, y - s * 0.3, x - s * 0.4, y - s * 0.7, x, y); curve(c, 'rgba(110,70,50,0.75)', 2, x, y, x + s * 0.4, y - s * 0.7, x + s, y - s * 0.3); });
})();

// ---------------------------------------------------------------- tally marks
const TALLIES = [];
for (let r = 0; r < 7; r++) for (let k = 0; k < 5; k++) TALLIES.push([40 + k * 70 + rnd(r * 9 + k) * 8, 612 + r * 60 + rnd(r * 5 + k + 50) * 8]);
for (let r = 0; r < 11; r++) for (let k = 0; k < 3; k++) TALLIES.push([858 + k * 72 + rnd(r * 7 + k + 99) * 8, 640 + r * 60 + rnd(r * 3 + k + 150) * 8]);
TALLIES.sort((a, b) => Math.hypot(a[0] - 200, (a[1] - 1010) * 1.1) - Math.hypot(b[0] - 200, (b[1] - 1010) * 1.1));
function drawTallies(c, n) {
  for (let i = 0; i < Math.min(n, TALLIES.length * 5); i++) {
    const [x, y] = TALLIES[(i / 5) | 0], k = i % 5, j = q => (rnd(i * 3 + q) - 0.5) * 6;
    const p = k < 4 ? [x + k * 12 + j(0), y + j(1), x + k * 12 + j(2), y + 40 + j(3)] : [x - 9 + j(0), y + 32 + j(1), x + 47 + j(2), y + 8 + j(3)];
    line(c, 'rgba(28,30,54,0.55)', 4.6, p.map((v, q) => v + (q % 2 ? 1.6 : 1.4))); line(c, 'rgba(236,241,255,0.92)', 3.2, p);
  }
}

// ---------------------------------------------------------------- the man
function hairBack(c, h) {
  if (h < 0.04) return; const L = h * 128;
  c.fillStyle = C.hairDk; c.beginPath(); c.moveTo(-86, -30);
  c.bezierCurveTo(-104 - 14 * h, 10, -104 - 12 * h, 10 + L * 0.7, -88, 22 + L); c.lineTo(-66, 8 + L); c.lineTo(-52, 26 + L * 0.94);
  c.lineTo(52, 26 + L * 0.94); c.lineTo(68, 6 + L); c.lineTo(90, 24 + L); c.bezierCurveTo(104 + 12 * h, 10 + L * 0.7, 104 + 14 * h, 10, 86, -30); c.closePath(); c.fill();
}
function head(c, o) {
  const fx = o.lx * 13, fy = o.ly * 7, b = o.beard, h = o.hair, sh = o.shock;
  hairBack(c, h);
  blob(c, C.skinDk, -84, 4, 15, 21); blob(c, C.skinDk, 84, 4, 15, 21); blob(c, C.blush, -86, 5, 8, 13); blob(c, C.blush, 86, 5, 8, 13);
  c.fillStyle = C.skin; c.beginPath(); c.moveTo(-84, -12); c.bezierCurveTo(-84, -70, -48, -90, 0, -90); c.bezierCurveTo(48, -90, 84, -70, 84, -12); c.bezierCurveTo(84, 48, 50, 82, 0, 82); c.bezierCurveTo(-50, 82, -84, 48, -84, -12); c.closePath(); c.fill();
  c.save(); c.globalAlpha = 0.42; blob(c, C.blush, -54 + fx * 0.8, 26 + fy, 17, 11); blob(c, C.blush, 54 + fx * 0.8, 26 + fy, 17, 11); c.restore();
  // beard
  if (b > 0.01) {
    const L = Math.max(0, b - 0.12) * 150, m = fx * 0.6, sway = o.sway || 0;
    c.save(); c.globalAlpha *= clamp(b / 0.05);
    c.fillStyle = C.hair; c.beginPath(); c.moveTo(-85, -14);
    c.bezierCurveTo(-90, 44, -72 - 10 * b, 84 + L * 0.42, -34 + sway * 0.5, 92 + L * 0.86); c.quadraticCurveTo(-16 + sway, 90 + L * 0.94, -4 + sway, 98 + L); c.quadraticCurveTo(14 + sway, 90 + L * 0.94, 34 + sway * 0.5, 92 + L * 0.84);
    c.bezierCurveTo(72 + 10 * b, 84 + L * 0.42, 90, 44, 85, -14); c.bezierCurveTo(78, 22, 64, 36, 42 + m, 32); c.quadraticCurveTo(20 + m, 20, m, 29); c.quadraticCurveTo(-20 + m, 20, -42 + m, 32); c.bezierCurveTo(-64, 36, -78, 22, -85, -14); c.closePath(); c.fill();
    if (b > 0.2) { c.globalAlpha = 0.75; for (let i = -3; i <= 3; i++) curve(c, i % 2 ? C.hairDk : C.hairHi, 3, i * 17 + m * 0.4, 58 + Math.abs(i) * 2, i * 19, 78 + L * 0.4, i * 11 + sway, 84 + L * (0.86 - Math.abs(i) * 0.1)); }
    c.restore();
  }
  // mouth
  const mx = fx * 0.7, my = 48 + fy * 0.6;
  if (sh > 0.25) { const oy = my + 3 + 10 * sh, rx = 9 + 6 * sh, ry = 5 + 13 * sh; c.save(); ellipse(c, mx, oy, rx, ry); c.fillStyle = '#4a1f22'; c.fill(); c.clip(); blob(c, '#d2685f', mx, oy + ry * 0.72, rx * 0.8, ry * 0.5); c.restore(); }
  else if (o.smile > 0.15) { c.fillStyle = '#4a1f22'; c.beginPath(); c.moveTo(mx - 20, my - 3); c.quadraticCurveTo(mx, my + 1, mx + 20, my - 3); c.quadraticCurveTo(mx, my + 10 + 24 * o.smile, mx - 20, my - 3); c.fill(); }
  else curve(c, b > 0.3 ? C.hairDk : '#9a5b48', 5, mx - 13, my + 3, mx, my - 3 - 5 * o.worry, mx + 13, my + 3);
  // moustache sits over the lip line
  if (b > 0.3) { c.fillStyle = C.hair; c.beginPath(); c.moveTo(mx, my - 21); c.bezierCurveTo(mx + 26, my - 24, mx + 38, my - 8, mx + 45, my + 5); c.bezierCurveTo(mx + 28, my - 1, mx + 14, my - 2, mx, my - 6); c.bezierCurveTo(mx - 14, my - 2, mx - 28, my - 1, mx - 45, my + 5); c.bezierCurveTo(mx - 38, my - 8, mx - 26, my - 24, mx, my - 21); c.fill(); }
  // nose
  blob(c, C.skinDk, fx * 1.45, 17 + fy, 12, 9); blob(c, 'rgba(255,240,222,0.55)', fx * 1.45 - 3, 14 + fy, 5, 3);
  // eyes
  for (const s of [-1, 1]) {
    const ex = s * 33 + fx, ey = -9 + fy, rx = 17 + 4 * sh, ry = 20 + 7 * sh, lid = clamp(o.lid);
    if (o.tired > 0) curve(c, `rgba(176,112,92,${0.65 * o.tired})`, 3.4, ex - 13, ey + ry + 4, ex, ey + ry + 10, ex + 13, ey + ry + 4);
    if (lid > 0.93) { curve(c, C.hairDk, 5, ex - 16, ey + 3, ex, ey + 12, ex + 16, ey + 3); continue; }
    c.save(); ellipse(c, ex, ey, rx, ry); c.fillStyle = '#fdfaf2'; c.fill(); c.clip();
    const pr = 10.5 - 2.6 * sh, px = ex + o.lx * 6.5, py = ey + o.ly * 7.5;
    blob(c, '#2b1d1a', px, py, pr, pr * 1.08);
    if (o.glint > 0) { c.fillStyle = `rgba(255,222,150,${o.glint})`; c.fillRect(px + 0.5, py - pr * 0.8, pr * 0.62, pr * 1.45); } else blob(c, '#ffffff', px + 3.4, py - 4, 3.1, 3.1);
    c.fillStyle = C.skinDk; c.fillRect(ex - 30, ey - ry - 6, 60, 6 + ry * 2 * lid);
    if (o.smile > 0.2) { c.fillStyle = C.skin; ellipse(c, ex, ey + ry + 12, 30, 14 + 10 * o.smile); c.fill(); }
    c.restore();
    const ly = ey - ry + ry * 2 * lid, hw = rx * Math.sqrt(Math.max(0, 1 - Math.pow((ly - ey) / ry, 2)));
    if (lid > 0.04) line(c, C.hairDk, 4.2, [ex - hw, ly, ex + hw, ly]);
      }
  // hair on top
  c.fillStyle = C.hair; c.beginPath(); c.moveTo(-88, -4 + 34 * h);
  c.bezierCurveTo(-100 - 12 * h, -62, -62 - 8 * h, -108 - 10 * h, -10, -108 - 9 * h); c.quadraticCurveTo(-2, -126 - 14 * h, 24, -128 - 18 * h); c.quadraticCurveTo(14, -116 - 8 * h, 22, -108 - 8 * h);
  c.bezierCurveTo(70 + 8 * h, -106 - 6 * h, 102 + 12 * h, -62, 88, -4 + 34 * h); const q = 15 * h; c.quadraticCurveTo(82, -34 - q * 0.4, 68, -50 - q); c.quadraticCurveTo(56, -42 - q, 34, -60 - q); c.quadraticCurveTo(18, -44 - q, -6, -60 - q); c.quadraticCurveTo(-28, -42 - q, -44, -58 - q); c.quadraticCurveTo(-70, -46 - q, -78, -32 - q * 0.4); c.quadraticCurveTo(-84, -20, -88, -4 + 34 * h); c.closePath(); c.fill();
  curve(c, C.hairHi, 4, -58, -84, -26, -102, 8, -98); curve(c, C.hairHi, 3.4, 30, -96, 58, -90, 72, -68);
  for (const s of [-1, 1]) { // brows last, so a big surprise is still readable over the fringe
    const ex = s * 33 + fx, by = -9 + fy - 20 - 7 * sh - 12 - 9 * sh - 3 * o.smile + 6 * clamp(o.lid);
    curve(c, C.hairDk, 9, ex + s * 19, by + 4 + 6 * o.worry, ex + s * 4, by - 4 - 3 * sh, ex - s * 15, by + 2 - 10 * o.worry);
  }
}
function sitBody(c, o) {
  const sl = o.slump * 14, br = o.breath * 4, u = y => y + sl;
  c.fillStyle = C.pantsDk; c.beginPath(); c.moveTo(-92, -96); c.bezierCurveTo(-140, -84, -152, -4, -112, 0); c.lineTo(112, 0); c.bezierCurveTo(152, -4, 140, -84, 92, -96); c.closePath(); c.fill();
  curve(c, 'rgba(255,255,255,0.1)', 5, -122, -58, -134, -36, -124, -16);
  c.fillStyle = C.hood; c.beginPath(); c.moveTo(-58, u(-292 - br)); c.bezierCurveTo(-114, u(-288 - br), -130 - br * 0.6, u(-240), -130 - br * 0.6, -150); c.bezierCurveTo(-130, -110, -128, -84, -122, -66); c.quadraticCurveTo(-117, -50, -100, -50); c.lineTo(100, -50); c.quadraticCurveTo(117, -50, 122, -66); c.bezierCurveTo(128, -84, 130, -110, 130 + br * 0.6, -150); c.bezierCurveTo(130 + br * 0.6, u(-240), 114, u(-288 - br), 58, u(-292 - br)); c.closePath(); c.fill();
  c.fillStyle = C.hoodDk; c.beginPath(); c.roundRect(-121, -72, 242, 24, 11); c.fill();
  blob(c, C.hoodDk, 0, u(-282 - br), 92, 38); blob(c, '#6c82ad', 0, u(-288 - br), 66, 22);
  c.fillStyle = 'rgba(42,50,78,0.75)'; c.beginPath(); c.moveTo(-34, u(-236)); c.lineTo(34, u(-236)); c.lineTo(28, -4); c.lineTo(-28, -4); c.closePath(); c.fill();
  for (const s of [-1, 1]) {
    limb(c, C.pants, s * 50, -206 + sl * 0.3, 42, s * 53, -40, 29); limb(c, C.pantsDk, s * 34, -190 + sl * 0.3, 15, s * 42, -46, 11);
    curve(c, 'rgba(255,255,255,0.13)', 5, s * 64, -230 + sl * 0.3, s * 80, -206, s * 76, -170); curve(c, 'rgba(24,30,52,0.32)', 4, s * 32, -72, s * 54, -62, s * 76, -74);
    c.fillStyle = C.shoe; c.beginPath(); c.moveTo(s * 18, -8); c.bezierCurveTo(s * 16, -46, s * 40, -54, s * 58, -52); c.bezierCurveTo(s * 84, -50, s * 98, -30, s * 97, -8); c.closePath(); c.fill();
    c.fillStyle = C.sole; c.beginPath(); c.roundRect(Math.min(s * 14, s * 100), -11, 86, 12, 5); c.fill();
    line(c, C.shoeDk, 4, [s * 44, -42, s * 70, -40]); line(c, C.shoeDk, 4, [s * 41, -31, s * 74, -29]);
  }
  curve(c, '#eef3fb', 5, -20, u(-262), -26, u(-240), -23, u(-214)); curve(c, '#eef3fb', 5, 20, u(-262), 25, u(-240), 22, u(-218));
  for (const s of [-1, 1]) {
    limb(c, C.hoodDk, s * 110, u(-238), 34, s * 130, -142, 31); limb(c, C.hood, s * 112, u(-240), 30, s * 128, -144, 27);
    limb(c, C.hoodDk, s * 128, -138, 30, s * 36, -112, 25); limb(c, C.hood, s * 126, -142, 26, s * 38, -115, 21);
    limb(c, C.hoodDk, s * 40, -134, 6, s * 34, -96, 6);
  }
  blob(c, C.skinDk, -9, -108, 27, 21, 0.15); blob(c, C.skin, 11, -114, 27, 21, -0.15);
  for (let i = 0; i < 3; i++) curve(c, C.skinDk, 3, -4 + i * 12, -121 + i, -8 + i * 12, -112, -5 + i * 12, -104);
}
function standBack(c, o) {
  const fl = o.flinch, u = y => y + fl * 7, a = o.arm, kn = o.knock;
  for (const s of [-1, 1]) {
    limb(c, C.pants, s * 38, -240, 41, s * 40, -34, 29); curve(c, 'rgba(24,30,52,0.35)', 4, s * 20, -120, s * 40, -108, s * 60, -122);
    c.fillStyle = C.shoe; c.beginPath(); c.roundRect(s * 42 - 35, -40, 70, 40, [20, 20, 8, 8]); c.fill(); c.fillStyle = C.sole; c.beginPath(); c.roundRect(s * 42 - 37, -11, 74, 12, 5); c.fill();
  }
  c.fillStyle = 'rgba(28,34,58,0.6)'; c.beginPath(); c.moveTo(-8, -230); c.lineTo(8, -230); c.lineTo(4, -60); c.lineTo(-4, -60); c.closePath(); c.fill();
  // arms
  const arm = (s, el, ha, fist) => { limb(c, C.hoodDk, s * 104, u(-452), 34, el[0], el[1], 30); limb(c, C.hood, s * 105, u(-454), 30, el[0], el[1], 26); limb(c, C.hoodDk, el[0], el[1], 29, ha[0], ha[1], 24); limb(c, C.hood, el[0], el[1] - 2, 25, ha[0], ha[1], 20); const dx = ha[0] - el[0], dy = ha[1] - el[1], d = Math.hypot(dx, dy); blob(c, C.skin, ha[0] + dx / d * 24, ha[1] + dy / d * 24, fist ? 25 : 20, fist ? 23 : 23); if (fist) for (let i = 0; i < 3; i++) line(c, C.skinDk, 3, [ha[0] + dx / d * 24 - 11 + i * 10, ha[1] + dy / d * 24 - 14, ha[0] + dx / d * 24 - 11 + i * 10, ha[1] + dy / d * 24 - 5]); };
  arm(-1, [-132, u(-336)], [-124, u(-248)], false);
  arm(1, [lerp(132, 168, a), lerp(u(-336), -388 - kn * 16, a)], [lerp(124, 138 - kn * 20, a), lerp(u(-248), -478 - kn * 30, a)], a > 0.5);
  c.fillStyle = C.hood; c.beginPath(); c.moveTo(-58, u(-496)); c.bezierCurveTo(-108, u(-492), -120, u(-456), -120, u(-410)); c.lineTo(-108, -240); c.quadraticCurveTo(-106, -222, -88, -220); c.lineTo(88, -220); c.quadraticCurveTo(106, -222, 108, -240); c.lineTo(120, u(-410)); c.bezierCurveTo(120, u(-456), 108, u(-492), 58, u(-496)); c.closePath(); c.fill();
  c.fillStyle = C.hoodDk; c.beginPath(); c.roundRect(-107, -246, 214, 28, 12); c.fill();
  curve(c, 'rgba(94,114,158,0.55)', 5, -70, u(-380), -76, -320, -66, -262); curve(c, 'rgba(94,114,158,0.55)', 5, 70, u(-380), 78, -320, 66, -262);
  // head from behind
  c.save(); c.translate(0, u(-572) + o.bow * 15); c.scale(1, 1 - o.bow * 0.05);
  c.fillStyle = C.skinDk; c.fillRect(-30, 40, 60, 66); blob(c, C.skinDk, -86, 6, 15, 21); blob(c, C.skinDk, 86, 6, 15, 21);
  c.fillStyle = C.skin; c.beginPath(); c.moveTo(-82, 0); c.bezierCurveTo(-82, 60, -46, 84, 0, 84); c.bezierCurveTo(46, 84, 82, 60, 82, 0); c.closePath(); c.fill();
  c.fillStyle = C.hair; c.beginPath(); c.moveTo(-88, 14); c.bezierCurveTo(-98, -64, -58, -108, -8, -108); c.quadraticCurveTo(0, -126, 24, -127); c.quadraticCurveTo(14, -115, 22, -107); c.bezierCurveTo(70, -104, 98, -62, 88, 14); c.bezierCurveTo(80, 48, 62, 58, 44, 56); c.quadraticCurveTo(30, 68, 14, 58); c.quadraticCurveTo(0, 70, -16, 58); c.quadraticCurveTo(-32, 68, -46, 56); c.bezierCurveTo(-64, 58, -80, 46, -88, 14); c.closePath(); c.fill();
  curve(c, C.hairHi, 4, -8, -66, -46, -56, -58, -18); curve(c, C.hairHi, 4, 4, -68, 44, -60, 58, -22); curve(c, C.hairDk, 4, -4, -60, -14, -20, -30, 26); curve(c, C.hairDk, 4, 8, -58, 18, -16, 30, 24);
  c.restore();
  c.fillStyle = C.hoodDk; c.beginPath(); c.moveTo(-86, u(-500)); c.quadraticCurveTo(0, u(-468), 86, u(-500)); c.quadraticCurveTo(72, u(-404), 0, u(-392)); c.quadraticCurveTo(-72, u(-404), -86, u(-500)); c.closePath(); c.fill(); curve(c, C.hoodHi, 5, -78, u(-492), 0, u(-458), 78, u(-492));
}

// ---------------------------------------------------------------- the cat
function catHead(c, o) { // o.side: 1 faces right (3/4), 0 = back of head, -1 faces left
  const s = o.side;
  for (const k of [-1, 1]) { c.fillStyle = C.cat; c.beginPath(); c.moveTo(k * 35, -12); c.quadraticCurveTo(k * 40, -46, k * 33, -60); c.quadraticCurveTo(k * 14, -50, k * 5, -32); c.closePath(); c.fill(); if (s) { c.fillStyle = C.pink; c.beginPath(); c.moveTo(k * 30, -26); c.quadraticCurveTo(k * 34, -42, k * 30, -50); c.quadraticCurveTo(k * 18, -43, k * 13, -33); c.closePath(); c.fill(); } }
  blob(c, C.cat, 0, 0, 41, 36);
  for (const k of [-1, 0, 1]) curve(c, C.catDk, 6, k * 11 + s * 5, -34, k * 11 + s * 6, -26, k * 9 + s * 6, -18);
  if (!s) { for (const k of [-1, 1]) curve(c, C.catDk, 6, k * 34, 0, k * 24, 4, k * 18, 12); return; }
  curve(c, C.catDk, 5, -s * 38, 2, -s * 30, 4, -s * 24, 2); curve(c, C.catDk, 5, -s * 35, 12, -s * 28, 13, -s * 23, 10);
  blob(c, C.catLt, s * 14, 13, 20, 14);
  for (const k of [-1, 1]) { const x = s * 13 + k * 15; if (o.blink) curve(c, '#3a211a', 4, x - 7, -3, x, 3, x + 7, -3); else { blob(c, '#3a211a', x, -4, 6.4, 8.6); blob(c, '#ffffff', x + 2, -7, 2.5, 2.8); } }
  c.fillStyle = C.pink; c.beginPath(); c.moveTo(s * 15 - 6, 6); c.lineTo(s * 15 + 6, 6); c.lineTo(s * 15, 12); c.closePath(); c.fill();
  curve(c, '#7a4a38', 2.8, s * 15, 12, s * 15 - 2, 18, s * 15 - 8, 18); curve(c, '#7a4a38', 2.8, s * 15, 12, s * 15 + 2, 18, s * 15 + 8, 18);
  for (const k of [-1, 1]) for (const q of [0, 1]) line(c, 'rgba(255,250,240,0.8)', 1.8, [s * 14 + k * 17, 12 + q * 5, s * 14 + k * 43, 8 + q * 11]);
}
function catWalk(c, o) {
  const ang = 0.46 * o.rear, ca = Math.cos(ang), sa = Math.sin(ang), HX = -50, HY = -62;
  const up = (x, y) => { const dx = x - HX, dy = y - HY; return [HX + dx * ca + dy * sa, HY - dx * sa + dy * ca]; }; // body pitches up about the hips
  const leg = (hx, off, far, front) => {
    const t = ((o.stride + off) % 1 + 1) % 1; let x, y;
    if (t < 0.5) { x = lerp(32, -32, t / 0.5); y = 0; } else { const q = (t - 0.5) / 0.5; x = lerp(-32, 32, smooth(q)); y = -17 * Math.sin(Math.PI * q); }
    let fx = hx + x * o.walk, fy = -7 + y * o.walk; const [tx, ty] = front ? up(hx, -62 + o.bob) : [hx, -62 + o.bob];
    if (front) { fx = lerp(fx, (far ? 98 : 114) + o.press * 9, o.rear); fy = lerp(fy, far ? -122 : -142, o.rear) - 12 * Math.sin(Math.PI * o.rear); }
    const mx = (tx + fx) / 2 + (front ? 7 * (1 - o.rear) : -11), my = (ty + fy) / 2 + (front ? 12 * o.rear : 0);
    curve(c, far ? C.catDk : C.cat, 21, tx, ty, mx, my, fx, fy); blob(c, far ? '#e6cdb4' : C.catLt, fx + 4, fy, 14, 9.5, front ? -1.1 * o.rear : 0);
  };
  const pitched = fn => { c.save(); c.translate(HX, HY); c.rotate(-ang); c.translate(-HX, -HY); fn(); c.restore(); };
  leg(-40, 0.5, true, false); leg(56, 0, true, true);
  const sw = o.tail, b = o.bob; const tail = () => { c.beginPath(); c.moveTo(-62, -84 + b); c.bezierCurveTo(-104, -98, -78 + sw * 8, -150, -96 + sw * 16, -186); c.quadraticCurveTo(-104 + sw * 20, -204, -84 + sw * 24, -208); };
  pitched(() => {
    c.lineCap = 'round'; c.strokeStyle = C.cat; c.lineWidth = 19; tail(); c.stroke(); c.save(); c.lineCap = 'butt'; c.strokeStyle = C.catDk; c.setLineDash([11, 19]); tail(); c.stroke(); c.restore();
  });
  leg(-52, 0, false, false);
  pitched(() => {
    const body = () => { c.beginPath(); c.moveTo(-70, -80 + b); c.bezierCurveTo(-60, -106 + b, -18, -100 + b, 10, -96 + b); c.bezierCurveTo(38, -92 + b, 60, -106 + b, 74, -90 + b); c.bezierCurveTo(86, -70 + b, 74, -44 + b, 54, -40 + b); c.bezierCurveTo(22, -32 + b, -22, -34 + b, -48, -38 + b); c.bezierCurveTo(-80, -42 + b, -82, -64 + b, -70, -80 + b); c.closePath(); };
    c.fillStyle = C.cat; body(); c.fill(); c.save(); body(); c.clip(); blob(c, C.catLt, 74, -46 + b, 30, 26); blob(c, C.catLt, 6, -28 + b, 60, 14); for (let i = 0; i < 5; i++) curve(c, C.catDk, 8, -50 + i * 23, -112 + b, -46 + i * 23, -88 + b, -54 + i * 23, -66 + b); c.restore();
  });
  leg(46, 0.5, false, true);
  pitched(() => {
    c.save(); c.translate(92, -118 + b * 1.4 + o.nod * 4); c.rotate(o.nod * 0.06 + ang * 0.72); line(c, C.collar, 11, [-32, 27, -4, 40]); catHead(c, { side: 1, blink: o.blink }); c.restore();
    const bx = 84 + o.bell * 3, by = -70 + b * 1.4; blob(c, C.bell, bx, by, 9.5, 9.5); blob(c, '#a56a12', bx, by + 3, 2.6, 2.6); blob(c, 'rgba(255,255,255,0.8)', bx - 3, by - 3, 2.6, 2.6);
  });
  if (o.rear > 0.6) leg(46, 0.5, false, true); // paw in front of the chin while pushing
}
function catSit(c, o) { // seen from behind, looks back over its shoulder
  const t = o.tail; const tail = () => { c.beginPath(); c.moveTo(34, -14); c.bezierCurveTo(78, 6, 104, 2, 116, -18 - t * 10); c.quadraticCurveTo(124, -36 - t * 16, 108 - t * 4, -46 - t * 18); };
  c.lineCap = 'round'; c.strokeStyle = C.cat; c.lineWidth = 19; tail(); c.stroke(); c.save(); c.lineCap = 'butt'; c.strokeStyle = C.catDk; c.setLineDash([11, 19]); tail(); c.stroke(); c.restore();
  const body = () => { c.beginPath(); c.moveTo(0, -112); c.bezierCurveTo(40, -108, 64, -48, 58, -14); c.quadraticCurveTo(55, 0, 38, 0); c.lineTo(-38, 0); c.quadraticCurveTo(-55, 0, -58, -14); c.bezierCurveTo(-64, -48, -40, -108, 0, -112); c.closePath(); };
  c.fillStyle = C.cat; body(); c.fill(); c.save(); body(); c.clip(); for (let i = 0; i < 4; i++) { curve(c, C.catDk, 8, -30 - i * 3, -92 + i * 22, 0, -74 + i * 22, 30 + i * 3, -92 + i * 22); } c.restore();
  c.save(); c.translate(o.side * 7, -134); line(c, C.collar, 11, [-24, 33, 0, 38, 24, 33]); if (o.side) { blob(c, C.bell, o.side * 12, 44, 9, 9); blob(c, '#a56a12', o.side * 12, 47, 2.4, 2.4); } c.rotate(o.side * 0.07); catHead(c, { side: o.side, blink: o.blink }); c.restore();
}

// ---------------------------------------------------------------- acting
const REST = { lx: 0, ly: 0, lid: 0, tilt: 0, slump: 0, worry: 0, shock: 0, smile: 0, glint: 0 };
const POSES = [ // f = pose reached, d = frames taken to get there
  { f: 52, d: 1, lx: 0.95, ly: -0.1, tilt: 4, worry: 0.2 }, { f: 66, d: 3, lx: 0.1, ly: 0.7, lid: 0.3, tilt: -4, slump: 0.4, worry: 0.5 },
  { f: 76, d: 3, lx: -0.2, ly: 0.3, lid: 1, tilt: -14, slump: 0.7, worry: 0.3 }, { f: 86, d: 3, lx: 0.95, ly: 0, lid: 0.18, tilt: 5, slump: 0.3, worry: 0.6 },
  { f: 95, d: 3, lx: -0.7, ly: -0.5, lid: 0.25, tilt: -7, slump: 0.5, worry: 0.5 }, { f: 104, d: 3, lx: 0, ly: 1, lid: 0.55, tilt: 10, slump: 1, worry: 0.8 },
  { f: 113, d: 3, lx: 0.9, ly: 0.1, lid: 0.35, tilt: 3, slump: 0.6, worry: 0.7 }, { f: 122, d: 3, lx: 0.1, ly: 0.5, lid: 1, tilt: 13, slump: 1, worry: 0.5 },
  { f: 131, d: 3, lx: 0, ly: 0.7, lid: 0.46, tilt: -3, slump: 0.85, worry: 0.8 }, { f: 143, d: 6, lx: 0.05, ly: 0.5, lid: 0.36, tilt: -2, slump: 0.45, worry: 0.8 },
  { f: 151, d: 7, lx: 0, ly: 0.8, lid: 0.52, tilt: -2, slump: 1.15, worry: 0.9 }, { f: 160, d: 4, lx: -0.95, ly: 0.75, lid: 0.2, tilt: -7, slump: 0.95, worry: 0.2 },
  { f: 178, d: 15, lx: 0.1, ly: 1, lid: 0.2, tilt: 1, slump: 0.9, worry: 0.1 }, { f: 193, d: 14, lx: 0.95, ly: 0.7, lid: 0.14, tilt: 7, slump: 0.8, worry: 0.1 },
  { f: 207, d: 4, lx: 1, ly: 0.35, lid: 0.05, tilt: 6, slump: 0.6, worry: 0.3, shock: 0.12 }, { f: 215, d: 3, lx: 1, ly: 0.1, lid: 0.12, tilt: 5, slump: 0.5, worry: 0.4, shock: 0.15 },
  { f: 218, d: 3, lx: 1, ly: 0, lid: 0.42, tilt: 4, slump: 0.4, worry: 0.5, glint: 0.4 }, { f: 226, d: 5, lx: 1, ly: -0.1, lid: 0, tilt: 6, slump: 0.1, worry: 0.5, shock: 1, glint: 1 },
  { f: 236, d: 6, lx: 1, ly: -0.2, lid: 0, tilt: 5, slump: -0.5, worry: 0.6, shock: 1, glint: 1 }, { f: 252, d: 4, lx: 0.95, ly: 0.1, lid: 0, tilt: 3, slump: -0.3, worry: 0.6, shock: 0.8, glint: 1 },
  { f: 272, d: 9, lx: 0.95, ly: 0.1, lid: 0.05, tilt: 7, slump: 0, worry: 0.35, shock: 0, smile: 0.9, glint: 1 }, { f: 300, d: 1, lx: 0.95, ly: 0.1, lid: 0.05, tilt: 7, slump: 0, worry: 0.35, shock: 0, smile: 0.9, glint: 1 },
];
function acting(f) {
  let i = 0; while (i < POSES.length - 1 && f >= POSES[i + 1].f - POSES[i + 1].d) i++;
  const a = { ...REST, ...POSES[Math.max(0, i - 1)] }, b = { ...REST, ...POSES[i] }, t = smooth(prog(f, b.f - b.d, b.f)), o = {};
  for (const k in REST) o[k] = lerp(a[k], b[k], t);
  for (const bl of [57, 168, 185, 262]) { const d = Math.abs(f - bl); if (d < 3) o.lid = Math.max(o.lid, 1 - d / 3 + 0.05); }
  const p = lapse(f); o.beard = Math.pow(clamp((p - 0.17) / 0.83), 1.1); if (f >= T.wide) o.glint = 0; o.hair = Math.pow(p, 1.3); o.tired = smooth(prog(f, 80, 130)) * (1 - 0.7 * prog(f, 262, 276));
  o.breath = Math.sin(f * 0.15) * 0.8 + 2.2 * Math.max(0, Math.sin(Math.PI * prog(f, 137, 151))); o.sway = 3 * Math.sin(f * 0.1);
  return o;
}

// ---------------------------------------------------------------- layers and light
const mk = () => { const cv = createCanvas(W, H); return [cv, cv.getContext('2d')]; };
const [main, M] = mk(), [layA, A] = mk(), [layB, B] = mk(), [layR, R] = mk();
const LQ = 4, lm = createCanvas(W / LQ, H / LQ), LM = lm.getContext('2d'), bl = createCanvas(W / LQ, H / LQ), BL = bl.getContext('2d');

// Draw something on its own layer, light it (multiply), add a rim of door light, put it on the main canvas.
function lit(cam, box, draw, light, rim) {
  const [x0, y0] = toScreen(cam, box[0], box[1]), [x1, y1] = toScreen(cam, box[2], box[3]);
  const bx = clamp(Math.floor(x0), 0, W), by = clamp(Math.floor(y0), 0, H), bw = clamp(Math.ceil(x1), 0, W) - bx, bh = clamp(Math.ceil(y1), 0, H) - by;
  if (bw <= 0 || bh <= 0) return;
  for (const c of [A, B, R]) { reset(c); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none'; c.clearRect(bx, by, bw, bh); c.save(); c.beginPath(); c.rect(bx, by, bw, bh); c.clip(); }
  setCam(A, cam); draw(A); reset(A); B.drawImage(layA, 0, 0);
  A.globalCompositeOperation = 'multiply'; setCam(A, cam); A.fillStyle = light(A); A.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
  reset(A); A.globalCompositeOperation = 'destination-in'; A.drawImage(layB, 0, 0);
  M.save(); reset(M); M.globalCompositeOperation = 'source-over'; M.globalAlpha = 1; M.drawImage(layA, bx, by, bw, bh, bx, by, bw, bh);
  if (rim && rim.a > 0.01) {
    R.drawImage(layB, 0, 0); R.globalCompositeOperation = 'destination-out'; R.filter = `blur(${1.2 * cam.z}px)`; R.drawImage(layB, -rim.dx * cam.z, rim.dy * cam.z); R.filter = 'none';
    R.globalCompositeOperation = 'source-in'; R.fillStyle = rgba(rim.color); R.fillRect(bx, by, bw, bh);
    M.globalCompositeOperation = 'lighter'; M.globalAlpha = rim.a; M.drawImage(layR, bx, by, bw, bh, bx, by, bw, bh);
  }
  M.restore(); for (const c of [A, B, R]) c.restore();
}

const NIGHT = [0.25, 0.30, 0.50], DAWN = [0.78, 0.62, 0.55], WARM = [1, 0.74, 0.42];
function drawDoor(c, f, op, amb) {
  const a = doorAngle(f) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
  const p = (u, v) => { const x = DOOR.r - (DOOR.w - u) * cs, z = (DOOR.w - u) * sn, s = VP.d / (VP.d + z); return [VP.x + (x - VP.x) * s, VP.y + (DOOR.t + v - VP.y) * s]; };
  const quad = (u0, v0, u1, v1) => poly(c, [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)]);
  c.save(); c.beginPath(); c.rect(DOOR.l, DOOR.t, DOOR.w, DOOR.h); c.clip();
  c.fillStyle = C.door; quad(0, 0, 360, 820); c.fill();
  for (const [v, h] of [[34, 210], [276, 250], [558, 220]]) for (const u of [34, 194]) {
    c.fillStyle = C.doorDk; quad(u, v, u + 132, v + h); c.fill(); c.fillStyle = C.door; quad(u + 9, v + 11, u + 123, v + h - 9); c.fill(); c.fillStyle = C.doorHi; quad(u + 9, v + h - 12, u + 123, v + h - 9); c.fill(); quad(u + 120, v + 11, u + 123, v + h - 9); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.06)'; quad(u + 26, v + 30, u + 106, v + h - 28); c.fill();
  }
  for (let i = 0; i < 34; i++) { const u = rnd(i + 4) * 350, v = 640 + rnd(i + 14) * 176, l = 6 + rnd(i + 24) * 26; c.strokeStyle = 'rgba(28,44,42,0.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(...p(u, v)); c.lineTo(...p(u + 4, v + l)); c.stroke(); }
  // light on the door face, then handle
  c.globalCompositeOperation = 'multiply'; c.fillStyle = linear(c, 0, DOOR.t, 0, DOOR.b, [[0, mul(mix3(amb, [0, 0, 0], 0.12))], [0.72, mul(amb)], [1, mul(mix3(amb, WARM, 0.32))]]); quad(-1, -1, 361, 821); c.fill(); c.globalCompositeOperation = 'source-over';
  const [kx, ky] = p(42, 448), kw = Math.max(0.25, cs); c.save(); c.translate(kx, ky); c.scale(kw, 1); const d = 0.42 + 0.4 * op;
  c.fillStyle = rgba([143 * d, 104 * d, 48 * d]); c.beginPath(); c.roundRect(-17, -36, 34, 112, 15); c.fill(); c.fillStyle = rgba([226 * d * 1.25, 172 * d * 1.2, 84 * d * 1.1]); ellipse(c, 0, 0, 22, 22); c.fill(); blob(c, `rgba(255,240,200,${0.5 + 0.3 * op})`, -6, -7, 6, 5);
  blob(c, op < 0.05 ? '#ffd98c' : '#1a120c', 0, 48, 5.5, 6.5); c.fillStyle = op < 0.05 ? '#ffd98c' : '#1a120c'; c.beginPath(); c.moveTo(-3, 50); c.lineTo(3, 50); c.lineTo(5.5, 64); c.lineTo(-5.5, 64); c.closePath(); c.fill(); c.restore();
  c.restore();
  return p(0, 0)[0]; // screen-world x of the free edge
}

// the same little marks for his three knocks (nothing happens) and the cat's single tap (everything happens)
function tapMarks(cam, x, y, t, k) {
  if (t <= 0 || t >= 1) return; M.save(); setCam(M, cam);
  for (const a of [-1.3, -0.6, 0.1]) { const r0 = (13 + 20 * easeOut(t)) * k, r1 = r0 + 22 * (1 - t) * k; line(M, `rgba(255,240,206,${0.95 * (1 - t)})`, 5 * k, [x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1]); }
  M.restore();
}
const DUST = Array.from({ length: 90 }, (_, i) => ({ x: 250 + rnd(i + 1) * 720, y: 640 + rnd(i + 2.5) * 1050, r: 1.2 + rnd(i + 3) * 2.6, s: rnd(i + 4), p: rnd(i + 5) * TAU }));

function renderFrame(f) {
  const cam = camera(f), op = openness(f), leak = 1 + 0.08 * Math.sin(TAU * f / 25), p = lapse(f), closeup = f >= T.close && f < T.wide;
  const cyc = f > T.shot2 && f < T.lapseEnd ? 0.1 * Math.sin(16 * Math.pow(p, 1.7)) * Math.sin(Math.PI * p) : 0; // gentle day/night breathing
  const amb = mix3(NIGHT, DAWN, op * 0.72).map((v, i) => v * (1 + cyc * [1.5, 1.2, 0.7][i]));

  // room
  reset(M); M.globalCompositeOperation = 'source-over'; M.globalAlpha = 1; M.filter = 'none'; M.fillStyle = '#05060d'; M.fillRect(0, 0, W, H);
  if (!closeup) { setCam(M, cam); M.drawImage(bg, BG.x, BG.y, BG.w, BG.h); }
  const tallies = f < T.shot2 ? 0 : Math.floor(TALLIES.length * 5 * Math.pow(prog(f, 58, 137), 1.5)); if (!closeup) drawTallies(M, tallies); else { reset(BL); BL.globalCompositeOperation = 'source-over'; BL.filter = 'none'; setCam(BL, cam, 1 / LQ); BL.drawImage(bg, BG.x, BG.y, BG.w, BG.h); BL.globalAlpha = 0.75; drawTallies(BL, tallies); BL.globalAlpha = 1; reset(M); M.filter = 'blur(8px)'; M.drawImage(bl, -20, -36, W + 40, H + 72); M.filter = 'none'; setCam(M, cam); }
  // soft contact shadows
  const shade = (x, y, rx, ry, a) => { M.save(); M.translate(x, y); M.scale(1, ry / rx); M.fillStyle = radial(M, 0, 0, 0, rx, [[0, `rgba(8,8,20,${a})`], [0.55, `rgba(8,8,20,${a * 0.62})`], [1, 'rgba(8,8,20,0)']]); M.fillRect(-rx, -rx, rx * 2, rx * 2); M.restore(); };
  if (f < T.shot2) { shade(604, 1464, 150, 26, 0.85); const s = 0.35 + 0.65 * op; M.fillStyle = linear(M, 0, 1462, 0, 1920, [[0, `rgba(8,8,20,${0.62 * s})`], [1, 'rgba(8,8,20,0)']]); poly(M, [[556, 1462], [654, 1462], [590, 1940], [330, 1940]]); M.fill(); }
  else { shade(MAN.x, MAN.y + 2, 170, 26, 0.85); if (op > 0.02) { M.fillStyle = linear(M, 330, 1440, -60, 1540, [[0, `rgba(8,8,20,${0.55 * op})`], [1, 'rgba(8,8,20,0)']]); poly(M, [[330, 1440], [110, 1430], [-80, 1500], [-80, 1640], [150, 1462], [320, 1456]]); M.fill(); shade(150, 1190, 190, 300, 0.42 * op); } }
  // sprout, leaning to the light under the door
  if (f >= T.shot2 && !closeup) {
    const g = smooth(prog(f, 64, 137)), bloom = easeOut(prog(f, 238, 262)), sw = 2.5 * Math.sin(f * 0.09); if (g > 0.02) {
      const x = 372, y = 1406, hgt = 132 * g, tx = x + 20 * g + sw, ty = y - hgt; curve(M, '#7fbf6a', 6.5, x, y, x - 8, y - hgt * 0.6, tx, ty);
      [[0.35, -1, 24], [0.55, 1, 27], [0.78, -1, 19]].forEach(([k, s, l]) => { if (g > k * 0.8) { const q = clamp((g - k * 0.8) * 4), lx = lerp(x, tx, k * k) - 5 * (1 - k), ly = lerp(y, ty, k); M.save(); M.translate(lx, ly); M.rotate(s * 0.75 - 0.2); blob(M, s > 0 ? '#93d07b' : '#74b562', s * l * 0.5 * q, -3, l * 0.62 * q, 9 * q); M.restore(); } });
      if (g > 0.9) { const q = (g - 0.9) * 10, r = 7 + 9 * bloom; for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + 0.3; blob(M, '#fff0f0', tx + Math.cos(an) * r * bloom, ty + Math.sin(an) * r * bloom, (4 + 7 * bloom) * q, (4 + 5 * bloom) * q, an); } blob(M, bloom > 0.1 ? '#ffc94f' : '#f3b9c0', tx, ty, (6 + bloom) * q, (7 + bloom) * q); }
    }
  }

  // light map for the room
  reset(LM); LM.globalCompositeOperation = 'source-over'; LM.filter = 'none'; LM.globalAlpha = 1; LM.fillStyle = mul(amb); LM.fillRect(0, 0, W, H); LM.globalCompositeOperation = 'lighter'; setCam(LM, cam, 1 / LQ);
  const freeX = (() => { const a = doorAngle(f) * Math.PI / 180, x = DOOR.r - DOOR.w * Math.cos(a), z = DOOR.w * Math.sin(a), s = VP.d / (VP.d + z); return VP.x + (x - VP.x) * s; })();
  const k1 = 0.09 * leak + 0.62 * op; LM.fillStyle = radial(LM, 610 - 70 * op, 1040, 0, 1000, [[0, mul(WARM, k1)], [0.35, mul(WARM, k1 * 0.5)], [1, mul(WARM, 0)]]); LM.fillRect(-60, -60, 1200, 2040);
  LM.save(); LM.translate(610, 1384); LM.scale(1, 0.3); LM.fillStyle = radial(LM, 0, 0, 60, 380, [[0, mul(WARM, 0.85 * leak * (1 - op))], [0.5, mul(WARM, 0.3 * (1 - op))], [1, mul(WARM, 0)]]); LM.fillRect(-400, -400, 800, 800); LM.restore();
  if (f >= T.shot2) { const k = 0.34 * (1 - 0.7 * op); LM.fillStyle = radial(LM, 236, 1200, 20, 430, [[0, mul([0.6, 0.72, 1], k)], [1, mul([0.6, 0.72, 1], 0)]]); LM.fillRect(-60, 700, 800, 1000); }
  const SX = 742, SY = VP.y - 30, beam = (x, y) => SX + (x - SX) * (y - SY) / (1380 - SY);
  if (op > 0.01) { LM.filter = 'blur(2.5px)'; LM.fillStyle = linear(LM, 0, 1380, 0, 1930, [[0, `rgba(255,214,150,${0.95 * Math.min(1, op * 1.5)})`], [0.5, `rgba(255,190,118,${0.62 * Math.min(1, op * 1.4)})`], [1, `rgba(255,170,96,${0.3 * op})`]]); poly(LM, [[DOOR.l, 1380], [freeX, 1380], [beam(freeX, 1980), 1980], [beam(DOOR.l, 1980), 1980]]); LM.fill(); LM.filter = 'none'; }
  reset(M); M.globalCompositeOperation = 'multiply'; M.imageSmoothingEnabled = true; M.imageSmoothingQuality = 'high'; M.drawImage(lm, 0, 0, W, H); M.globalCompositeOperation = 'source-over';

  // glow round the opening, and the sheet of light falling through it (quarter size: soft and cheap)
  if (op > 0.01 && !closeup) {
    reset(BL); BL.globalCompositeOperation = 'source-over'; BL.globalAlpha = 1; BL.filter = 'none'; BL.fillStyle = '#000'; BL.fillRect(0, 0, W, H); BL.globalCompositeOperation = 'lighter'; setCam(BL, cam, 1 / LQ);
    const gap = () => poly(BL, [[DOOR.l, DOOR.t], [freeX, lerp(DOOR.t, DOOR.t + 80, op)], [freeX, lerp(DOOR.b, DOOR.b - 76, op)], [DOOR.l, DOOR.b]]);
    BL.filter = `blur(${20 * cam.z}px)`; BL.fillStyle = rgba([255, 186, 108], 0.6 * Math.min(1, op * 1.3)); gap(); BL.fill();
    BL.filter = `blur(${6 * cam.z}px)`; BL.fillStyle = rgba([255, 206, 140], 0.34 * op); gap(); BL.fill();
    BL.filter = `blur(${5 * cam.z}px)`; BL.fillStyle = linear(BL, 0, DOOR.t, 0, 1960, [[0, rgba([255, 206, 136], 0.05 * op)], [0.55, rgba([255, 200, 128], 0.2 * op)], [1, rgba([255, 180, 104], 0.02 * op)]]); poly(BL, [[DOOR.l, DOOR.t], [freeX, DOOR.t + 40], [beam(freeX, 1960), 1960], [beam(DOOR.l, 1960), 1960]]); BL.fill(); BL.filter = 'none';
    reset(M); M.globalCompositeOperation = 'lighter'; M.drawImage(bl, 0, 0, W, H); M.globalCompositeOperation = 'source-over';
  }

  // doorway and door
  setCam(M, cam);
  if (!closeup) {
    if (op > 0.002) {
      M.save(); M.beginPath(); M.rect(DOOR.l, DOOR.t, DOOR.w, DOOR.h); M.clip(); M.drawImage(outside, DOOR.l, DOOR.t, DOOR.w, DOOR.h);
      if (f >= T.wide) for (let i = 0; i < 4; i++) { const t = f - T.wide, bx = 700 - t * (1.5 + 0.25 * i) - i * 27, by = 716 + i * 19 - t * 0.35, fl = Math.sin(f * 0.62 + i * 1.7) * 6, w = 11 - i; curve(M, 'rgba(116,70,52,0.85)', 2.6, bx - w, by - fl, bx - w * 0.4, by - 3, bx, by); curve(M, 'rgba(116,70,52,0.85)', 2.6, bx, by, bx + w * 0.4, by - 3, bx + w, by - fl); }
      const ex = f < 20 ? 0.62 : lerp(1, 0.03, smooth(prog(f, T.wide + 3, T.wide + 26))); M.fillStyle = `rgba(255,246,218,${ex})`; M.fillRect(DOOR.l, DOOR.t, DOOR.w, DOOR.h); M.restore();
      M.fillStyle = 'rgba(255,226,168,0.9)'; M.fillRect(DOOR.l - 3, DOOR.t, 9, DOOR.h);
    }
    drawDoor(M, f, op, mix3(amb, [0.62, 0.5, 0.46], op * 0.5));
    // light leaking round the shut door
    M.save(); M.globalCompositeOperation = 'lighter'; const s = leak * (1 - clamp(op * 2.2));
    if (s > 0.01) {
      M.fillStyle = `rgba(255,205,128,${0.95 * s})`; M.fillRect(DOOR.l - 1, 1373, DOOR.w + 2, 8); M.fillStyle = `rgba(255,196,112,${0.85 * s})`; M.fillRect(DOOR.l - 1, DOOR.t, 3.5, DOOR.h); M.fillStyle = `rgba(255,190,104,${0.4 * s})`; M.fillRect(DOOR.l, DOOR.t - 1, DOOR.w, 3);
      M.fillStyle = linear(M, 0, 1290, 0, 1384, [[0, 'rgba(255,170,80,0)'], [1, `rgba(255,176,88,${0.42 * s})`]]); M.fillRect(DOOR.l, 1290, DOOR.w, 94);
      M.fillStyle = linear(M, 384, 0, 476, 0, [[0, 'rgba(255,170,80,0)'], [0.5, `rgba(255,176,88,${0.26 * s})`], [1, 'rgba(255,170,80,0)']]); M.fillRect(384, DOOR.t, 92, DOOR.h);
      M.fillStyle = linear(M, 0, 1380, 0, 1560, [[0, `rgba(255,184,98,${0.4 * s})`], [1, 'rgba(255,170,80,0)']]); poly(M, [[DOOR.l, 1380], [DOOR.r, 1380], [866, 1560], [350, 1560]]); M.fill();
      M.fillStyle = radial(M, 472, 1060, 0, 54, [[0, `rgba(255,206,130,${0.6 * s})`], [1, 'rgba(255,180,90,0)']]); M.fillRect(410, 1000, 124, 124);
    }
    M.restore();
  }

  // people and cat
  const rimC = [255, 190, 110];
  if (f < T.shot2) {
    let kn = 0; for (const k of KNOCKS) kn = Math.max(kn, 1 - Math.abs(f - k) / 2.2); kn = clamp(kn);
    const o = { arm: smooth(prog(f, 14, 20)) * (1 - smooth(prog(f, 36, 44))), knock: kn, bow: smooth(prog(f, 40, 50)), flinch: f >= T.slam ? Math.exp(-(f - T.slam) / 4) : 0 };
    const L = mix3([0.5, 0.56, 0.84], [0.3, 0.25, 0.3], op), dr = c => { c.save(); c.translate(604, 1462); c.scale(0.92, 0.92); standBack(c, o); c.restore(); };
    const box = [390, 760, 830, 1480]; lit(cam, box, dr, c => linear(c, 0, 850, 0, 1470, [[0, mul(L)], [0.75, mul(L, 0.92)], [1, mul(mix3(L, WARM, 0.3))]]), { dx: 5, dy: 1.5, a: 0.35 + 0.65 * op, color: rimC });
    for (const k of KNOCKS) tapMarks(cam, 726, 972, prog(f, k - 1, k + 5), 0.8);
  } else {
    const o = acting(f), inWide = f >= T.wide;
    if (inWide) { // cat already through the door, looks back
      const turn = f < 246 ? 0 : -lerp(0.35, 1, smooth(prog(f, 246, 250))), tail = Math.sin((f - T.wide) * 0.28), dr = c => { c.save(); c.translate(546, 1404); c.scale(1.06, 1.06); catSit(c, { side: turn, tail, blink: f >= 264 && f < 268 }); c.restore(); };
      M.save(); M.fillStyle = 'rgba(60,30,24,0.42)'; poly(M, [[500, 1402], [596, 1402], [560, 1600], [372, 1600]]); M.filter = 'blur(7px)'; M.fill(); M.restore();
      lit(cam, [470, 1180, 710, 1420], dr, c => linear(c, 0, 1220, 0, 1410, [[0, mul([0.86, 0.72, 0.66])], [1, mul([0.66, 0.5, 0.5])]]), { dx: 4.5, dy: 2, a: 0.95, color: [255, 214, 150] });
    }
    // light on the man: cool by default, warm from the door side; in the close-up a hard edge of light slides across his face
    const cool = mix3([0.56, 0.63, 0.93], [0.62, 0.56, 0.68], op).map((v, i) => v * (1 + cyc * [1.4, 1.1, 0.7][i])), warm = mix3([0.78, 0.68, 0.72], [1, 0.9, 0.74], Math.min(1, op * 1.6));
    const light = c => {
      if (closeup) { const e = lerp(1.02, 0.1, easeInOut(prog(f, T.close + 1, T.close + 10))); return linear(c, 96, 1080, 372, 1170, [[0, mul(cool, 0.86)], [clamp(e - 0.07, 0, 1), mul(cool, 0.92)], [clamp(e + 0.05, 0.001, 1), mul([1, 0.9, 0.7])], [1, mul([1, 0.93, 0.78])]]); }
      return linear(c, 90, 1180, 350, 1230, [[0, mul(cool)], [lerp(0.62, 0.3, op), mul(mix3(cool, warm, 0.35))], [1, mul(warm)]]);
    };
    const rim = { dx: 4.5, dy: 0.6, a: closeup ? 0.35 + 0.5 * prog(f, T.close, T.close + 8) : 0.34 + 0.6 * op, color: rimC };
    const place = (c, fn) => { c.save(); c.translate(MAN.x, MAN.y); c.scale(MAN.s, MAN.s); fn(c); c.restore(); };
    lit(cam, [70, 1160, 374, 1460], c => place(c, q => sitBody(q, o)), light, rim);
    const hy = -372 + o.slump * 17 - o.breath * 4; 
    M.save(); setCam(M, cam); M.globalAlpha = 0.5; M.filter = `blur(${6 * cam.z}px)`; blob(M, 'rgba(10,12,34,1)', MAN.x, MAN.y + (hy + 92) * MAN.s, 62, 16); M.restore();
    lit(cam, [60, 960, 384, 1400], c => place(c, q => { q.translate(0, hy + 70); q.rotate(o.tilt * Math.PI / 180); q.translate(0, -70); head(q, o); }), light, rim);
    // cobweb from his shoulder to the door frame
    const web = smooth(prog(f, 106, 134)) * (1 - prog(f, 206, 212)); if (web > 0 && !closeup) {
      M.save(); setCam(M, cam); const sx = 318, sy = 1226 + o.slump * 10, col = `rgba(214,224,250,${0.5 * web})`, ends = [[394, 1096], [394, 1146], [394, 1202], [394, 1262]];
      ends.forEach(e => curve(M, col, 1.6, sx, sy, (sx + e[0]) / 2, (sy + e[1]) / 2 + 7, e[0], e[1])); for (const k of [0.42, 0.64, 0.86]) for (let i = 0; i < 3; i++) { const q = j => { const e = ends[j]; return [lerp(sx, e[0], k), lerp(sy, e[1], k) + 7 * Math.sin(Math.PI * k)]; }, a = q(i), b = q(i + 1); curve(M, col, 1.3, a[0], a[1], (a[0] + b[0]) / 2 - 7, (a[1] + b[1]) / 2, b[0], b[1]); }
      M.restore();
    }
    if (f >= T.catIn && f < T.wide && !closeup) {
      const k = catPath(f), x = k.x + 5 * k.press, y = k.y, cs = 1.06;
      const st = { ...k, bob: -3 * Math.abs(Math.sin(k.stride * TAU)) * k.walk, tail: Math.sin(f * 0.22), nod: Math.sin(k.stride * TAU * 2) * k.walk, bell: Math.sin(k.stride * TAU * 2) * k.walk, blink: f >= 186 && f < 189 };
      M.save(); setCam(M, cam); shade(x, y + 1, 112, 17, 0.7); M.restore();
      lit(cam, [x - 150, y - 270, x + 190, y + 20], c => { c.save(); c.translate(x, y); c.scale(cs, cs); catWalk(c, st); c.restore(); }, c => linear(c, x - 90, 0, x + 130, 0, [[0, mul([0.72, 0.66, 0.82])], [1, mul(mix3([0.86, 0.76, 0.8], [1, 0.9, 0.78], prog(x, 60, 390)))]]), { dx: 3.6, dy: 1, a: 0.25 + 0.5 * prog(x, 120, 398), color: rimC });
      tapMarks(cam, x + 136, y - 158, prog(f, T.push - 1, T.push + 7), 1);
    }
  }

  // light in the air
  reset(M); setCam(M, cam); M.globalCompositeOperation = 'lighter';
  for (const d of DUST) { // floating dust, visible where the light is
    const a = TAU * f / N, x = d.x + 26 * Math.sin(a * (1 + Math.round(d.s * 2)) + d.p) , y = d.y - 16 * Math.sin(a * (1 + Math.round(d.s * 3)) + d.p * 2), near = Math.exp(-Math.pow((y - 1390) / 120, 2)) * (Math.abs(x - 600) < 260 ? 1 : 0.2);
    const v = clamp((0.42 * near + 0.75 * op) * (0.55 + 0.45 * Math.sin(f * 0.11 + d.p * 3))) * (closeup ? 0.7 : 1); if (v < 0.03 || (closeup && x > 128 && x < 330 && y > 985 && y < 1345)) continue; const r = d.r * (closeup ? 1.1 : 1); M.fillStyle = radial(M, x, y, 0, r * 2.4, [[0, `rgba(255,226,170,${v})`], [0.4, `rgba(255,214,150,${v * 0.6})`], [1, 'rgba(255,200,120,0)']]); M.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
  }
  if (f >= T.slam && f < 46) for (let i = 0; i < 46; i++) { // dust shaken loose by the slam
    const t = f - T.slam - rnd(i + 7) * 3; if (t < 0) continue; const x = 392 + rnd(i) * 436 + (rnd(i + 80) - 0.5) * t * 2.4, y = 532 + t * (2 + rnd(i + 20) * 3.4) + 0.14 * t * t, a = 0.42 * clamp(1 - t / (12 + rnd(i + 30) * 20)), r = 1.2 + rnd(i + 60) * 2.8; M.fillStyle = `rgba(214,206,214,${a})`; ellipse(M, x, y, r, r); M.fill();
  }
  M.globalCompositeOperation = 'source-over'; reset(M);

  // vignette
  M.fillStyle = radial(M, 540, 1010, 480, 1330, [[0, 'rgba(4,5,18,0)'], [0.6, `rgba(4,5,18,${0.36 - 0.14 * op})`], [1, `rgba(4,5,18,${0.8 - 0.34 * op})`]]); M.fillRect(0, 0, W, H);

  drawText(M, f, op);

  // the light that opens and closes the loop
  const fl = floodAmount(f); if (fl > 0.002) {
    const [fx, fy] = toScreen(cam, 590, 960); M.globalCompositeOperation = 'lighter'; M.fillStyle = `rgba(255,170,92,${0.6 * fl})`; M.fillRect(0, 0, W, H); M.globalCompositeOperation = 'source-over';
    if (f >= T.flood) { M.fillStyle = radial(M, fx, fy, 0, lerp(240, 3100, Math.pow(fl, 1.12)), [[0, `rgba(255,249,230,${Math.min(1, fl * 2)})`], [0.36, `rgba(255,243,212,${Math.min(1, fl * 1.5)})`], [1, 'rgba(255,220,160,0)']]); M.fillRect(0, 0, W, H); }
  }
  return main;
}

// ---------------------------------------------------------------- words
function setFont(c, size, wght, opsz = 144) { c.font = `${size}px Fraunces`; c.fontVariationSettings = `'wght' ${wght}, 'opsz' ${opsz}, 'SOFT' 100, 'WONK' 0`; }
function glyphs(c, text, x, y, color, a, shadow = 0.75) {
  if (a <= 0) return; c.save(); c.globalAlpha = a; c.shadowColor = `rgba(4,6,20,${shadow})`; c.shadowBlur = 26; c.shadowOffsetY = 4; c.fillStyle = color; c.fillText(text, x, y); c.shadowBlur = 7; c.fillText(text, x, y); c.restore();
}
function drawText(c, f, op) {
  c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  // day counter
  const out = 1 - prog(f, T.push + 4, T.close - 1);
  if (f >= T.slam && f < T.close) {
    c.fillStyle = linear(c, 0, 0, 0, 640, [[0, `rgba(5,7,22,${0.5 * out})`], [0.6, `rgba(5,7,22,${0.34 * out})`], [1, 'rgba(5,7,22,0)']]); c.fillRect(0, 0, W, 640);
    const pop = backOut(prog(f, T.slam, T.slam + 7)), n = dayNumber(f), str = n.toLocaleString('en-US'), end = Math.exp(-Math.max(0, f - T.lapseEnd) / 5) * (f >= T.lapseEnd ? 1 : 0), jump = f > T.shot2 && f < T.lapseEnd ? 0.018 * Math.sin(f * 2.1) : 0;
    c.save(); c.translate(W / 2, 300); c.scale(lerp(1.5, 1, pop) * (1 + jump + 0.13 * end), lerp(1.5, 1, pop) * (1 + jump + 0.13 * end)); c.translate(-W / 2, -300);
    const a = clamp(prog(f, T.slam, T.slam + 3)) * out;
    setFont(c, 52, 620, 40); c.letterSpacing = '20px'; glyphs(c, 'DAY', W / 2 + 10, 202, '#ffe9c4', a * 0.92); c.letterSpacing = '0px';
    setFont(c, 186, 760); const cell = Math.max(...'0123456789'.split('').map(d => c.measureText(d).width)), comma = c.measureText(',').width; let tw = 0; for (const ch of str) tw += ch === ',' ? comma : cell; let x = W / 2 - tw / 2; for (const ch of str) { const w = ch === ',' ? comma : cell; glyphs(c, ch, x + w / 2, 358, '#fffaf0', a); x += w; }
    c.restore();
    // line one, word by word
    const words = ['He', 'waited', 'for', 'it', 'to', 'open.'], fade = 1 - prog(f, 80, 90); setFont(c, 74, 600, 72); const gap = c.measureText(' ').width, ws = words.map(w => c.measureText(w).width), tot = ws.reduce((s, v) => s + v, 0) + gap * 5; let wx = W / 2 - tot / 2;
    words.forEach((w, i) => { const t = prog(f, 14 + i * 2.6, 19 + i * 2.6); glyphs(c, w, wx + ws[i] / 2, 450 + 16 * (1 - easeOut(t)), '#fff3dc', easeOut(t) * fade); wx += ws[i] + gap; });
  }
  // the turn
  if (f >= T.wide) {
    const t1 = prog(f, 238, 245); setFont(c, 86, 520, 100); glyphs(c, 'It was', W / 2, 236 + 20 * (1 - easeOut(t1)), '#fff6e2', easeOut(t1), 0.6);
    setFont(c, 148, 780); const a = 'never', b = 'locked.', sp = c.measureText(' ').width * 1.25, wa = c.measureText(a).width, wb = c.measureText(b).width, k = Math.min(1, 930 / (wa + sp + wb)); 
    c.save(); c.translate(W / 2, 384); c.scale(k, k); const L = -(wa + sp + wb) / 2;
    for (const [w, x, ww, s] of [[a, L, wa, 245], [b, L + wa + sp, wb, 251]]) { const t = prog(f, s, s + 7), z = lerp(1.35, 1, backOut(t)); c.save(); c.translate(x + ww / 2, 0); c.translate(0, -44); c.scale(z, z); c.translate(0, 44); glyphs(c, w, 0, 0, '#fffdf6', clamp(t * 2.2), 0.6); c.restore(); }
    c.restore();
  }
  c.restore();
}

module.exports = { renderFrame, W, H, FPS, N, T, KNOCKS, dayNumber, lapse };
