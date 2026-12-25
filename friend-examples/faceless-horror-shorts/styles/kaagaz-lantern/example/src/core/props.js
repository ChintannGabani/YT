// Props, all cut paper. Lit things ALSO need a lamp() call for their light (most helpers here do it for you when
// o.light !== false; the light follows the current transform, so props work inside depth() layers too).
//   lantern(x, y, s, o, t)  hurricane lantern; (x, y) = the top of the handle. o: lit, rot (rad), light (radius)
//   torch(x, y, s, ang, o)  a flashlight pointing ang° (0 = right); o.on adds the beam (o.len, o.spread)
//   phone(x, y, s, o)       a phone (o.rot rad); o.on: the screen lights the face above it
//   diya(x, y, s, o, t)     a clay lamp · chulha(x, y, s, o, t) clay stove with fire · matka(x, y, s) water pot
//   charpai(x, y, s)        a woven cot, (x, y) = the middle of its frame
//   door(x, y, w, h, o)     a wooden door, (x, y) = top-left; o.open 0..1 (a dark gap), o.col, o.nimbu (nimbu-mirchi)
//   win(x, y, w, h, o)      a window with bars; o.lit (warm glow inside), o.dark (pitch black), o.face (fn drawn inside)
//   nimbu(x, y, s, t)       lemon and chillies on a thread, swinging
//   clock(x, y, s, o)       a wall clock; o.h, o.m (the time)
//   truck(x, y, s, o, t)    an Indian goods truck in profile, (x, y) = the ground under the middle; o.dir, o.lights
//   bulb(x, y, s, o, t)     a hanging bulb; o.flick seed, o.off · tube(x, y, w, o, t) a tube light (o.flick, o.col)
//   lampPost(x, y, s, o, t) a street / platform lamp
//   bench(x, y, s) · bed(x, y, s) hospital bed · drip(x, y, s) · signal(x, y, s, o) railway signal
//   mirror(x, y, w, h, fn)  a mirror; fn draws what it shows (in the same coordinates, clipped)
import { ctx, TAU, clamp, lerp, rnd, noise, rad, ellPts, limb, smooth, shade, rgba } from './lib.js';
import { piece, P, S, box, brad, dot, oval, stroke } from './paper.js';
import { lamp, beam } from './light.js';

export function lantern(x, y, s = 1, o = {}, t = 0) {
  const lit = o.lit !== false, rot = o.rot || 0, sw = o.swing ? Math.sin(t * 2.2) * o.swing : 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot + sw); ctx.scale(s, s);
  ctx.strokeStyle = '#2A1E14'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 18, 22, Math.PI, 0); ctx.stroke();
  piece(P([[-26, 40], [26, 40], [20, 30], [-20, 30]], 3, 1), '#4A3A2A', { shadow: 6 });
  piece(S([[-30, 42], [30, 42], [36, 80], [28, 116], [-28, 116], [-36, 80]]), lit ? '#F7D48A' : '#6B6658', { shadow: 8 });
  if (lit) { const f = 1 + noise(t * 9, 3) * 0.12; oval(0, 84, 8, 18 * f, '#FFF6D8'); }
  ctx.strokeStyle = '#3A2A1A'; ctx.lineWidth = 3; for (const dx of [-14, 14]) { ctx.beginPath(); ctx.moveTo(dx, 42); ctx.lineTo(dx * 1.1, 116); ctx.stroke(); }
  piece(P([[-32, 116], [32, 116], [26, 128], [-26, 128]], 5, 1), '#4A3A2A', { shadow: 6 });
  if (lit && o.light !== false) lamp(0, 80, (o.light || 760) / s, { flick: o.flick ?? 3, k: o.k ?? 1 });
  ctx.restore();
  return [x + Math.sin(-(rot + sw)) * 80 * s, y + Math.cos(rot + sw) * 80 * s];
}
export function torch(x, y, s = 1, ang = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rad(ang)); ctx.scale(s, s);
  piece(P([[-70, -12], [20, -12], [40, -22], [40, 22], [20, 12], [-70, 12]], 7, 1), o.col || '#2E3440', { shadow: 8 });
  oval(40, 0, 5, 20, o.on ? '#FFF6D8' : '#8A8F98');
  if (o.on && o.light !== false) beam(40, 0, 0, (o.len || 1400) / s, o.spread || 20, { k: o.k ?? 1.1, col: o.col2 || 'warm' });
  ctx.restore();
}
export function phone(x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
  piece(P([[-34, -64], [34, -64], [34, 64], [-34, 64]], 9, 0.8), '#1A1C22', { shadow: 8 });
  if (o.on) { ctx.fillStyle = o.screen || '#CFE0FF'; ctx.fillRect(-28, -56, 56, 108); if (o.light !== false) lamp(0, -40, (o.light || 520) / s, { col: 'phone', k: o.k ?? 0.9 }); }
  ctx.restore();
}
export function diya(x, y, s = 1, o = {}, t = 0) {
  piece(S([[x - 40 * s, y - 10 * s], [x + 40 * s, y - 10 * s], [x + 30 * s, y + 12 * s], [x - 30 * s, y + 12 * s]]), '#A0522D', { shadow: 6 });
  if (o.lit !== false) { const f = 1 + noise(t * 8, o.flick ?? 5) * 0.2; oval(x + 26 * s, y - 24 * s * f, 6 * s, 16 * s * f, '#FFE9A8'); oval(x + 26 * s, y - 18 * s, 3 * s, 7 * s, '#FFFFFF'); if (o.light !== false) lamp(x + 26 * s, y - 24 * s, o.light || 380, { flick: o.flick ?? 5, k: o.k ?? 0.9 }); }
}
export function chulha(x, y, s = 1, o = {}, t = 0) {
  piece(P([[x - 110 * s, y], [x - 100 * s, y - 90 * s], [x + 100 * s, y - 90 * s], [x + 110 * s, y]], 21, 3), '#8A5A3A', { shadow: 12 });
  piece(P([[x - 50 * s, y], [x - 46 * s, y - 60 * s], [x + 46 * s, y - 60 * s], [x + 50 * s, y]], 22, 2), '#1A100C', { shadow: 0 });
  if (o.lit !== false) {
    for (let i = 0; i < 3; i++) { const f = 1 + noise(t * 7 + i, 9 + i) * 0.3; piece(S([[x + (i - 1) * 24 * s - 14 * s, y - 4 * s], [x + (i - 1) * 24 * s, y - (50 + i * 6) * s * f], [x + (i - 1) * 24 * s + 14 * s, y - 4 * s]]), i === 1 ? '#FFD27A' : '#F08A3A', { shadow: 0, tex: 0.2, edge: 0 }); }
    if (o.light !== false) lamp(x, y - 40 * s, o.light || 700, { col: 'fire', flick: 9, k: o.k ?? 1 });
  }
  if (o.pot) piece(S([[x - 80 * s, y - 90 * s], [x - 90 * s, y - 150 * s], [x - 40 * s, y - 190 * s], [x + 40 * s, y - 190 * s], [x + 90 * s, y - 150 * s], [x + 80 * s, y - 90 * s]]), '#3A3430', { shadow: 10 });
}
export function matka(x, y, s = 1) { piece(S([[x - 30 * s, y - 120 * s], [x + 30 * s, y - 120 * s], [x + 70 * s, y - 60 * s], [x + 50 * s, y], [x - 50 * s, y], [x - 70 * s, y - 60 * s]]), '#9A5A34', { shadow: 12 }); stroke([[x - 64 * s, y - 70 * s], [x + 64 * s, y - 70 * s]], 'rgba(255,230,190,0.35)', 4 * s); }
export function charpai(x, y, s = 1) {
  const w = 420 * s, h = 70 * s;
  for (const dx of [-1, 1]) for (const k of [0, 1]) piece(box(x + dx * w / 2 - 12 * s, y - (k ? 10 : 0) * s, 24 * s, 110 * s, 30 + dx + k, 1), k ? '#4A3020' : '#5E3E26', { shadow: 8 });
  piece(P([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2 + 10 * s, y + h / 2], [x - w / 2 - 10 * s, y + h / 2]], 33, 2), '#C9A66B', { shadow: 14 });
  ctx.save(); ctx.strokeStyle = 'rgba(80,50,20,0.5)'; ctx.lineWidth = 3 * s;
  for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(x + i * 26 * s - 30 * s, y - h / 2); ctx.lineTo(x + i * 26 * s + 30 * s, y + h / 2); ctx.moveTo(x + i * 26 * s + 30 * s, y - h / 2); ctx.lineTo(x + i * 26 * s - 30 * s, y + h / 2); ctx.stroke(); }
  ctx.restore();
  piece(box(x - w / 2 - 12 * s, y - h / 2 - 6 * s, w + 24 * s, 14 * s, 34, 1), '#6E4A2E', { shadow: 6 });
}
export function door(x, y, w, h, o = {}) {
  const open = clamp(o.open || 0), col = o.col || '#5A3E2A';
  piece(box(x - 18, y - 18, w + 36, h + 18, 41, 2), o.frame || '#3A2A1E', { shadow: 14 });
  piece(box(x, y, w, h, 42, 1), '#050407', { shadow: 0, tex: 0.1 });   // the dark behind
  if (o.inside) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); o.inside(); ctx.restore(); }
  const dw = w * (1 - open * 0.85);
  for (const [k, dx] of [[0, 0], [1, w - dw / 2]]) { if (o.single && k) continue; const ww = o.single ? dw : dw / 2, xx = o.single ? x : x + (k ? w - ww : 0);
    piece(box(xx, y, ww, h, 43 + k, 1.5), col, { shadow: 10 });
    for (let i = 1; i < 4; i++) stroke([[xx + 6, y + h * i / 4], [xx + ww - 6, y + h * i / 4]], 'rgba(20,10,6,0.4)', 4);
    dot(xx + (k ? 14 : ww - 14), y + h * 0.5, 6, '#B08A4A'); }
  if (o.nimbu) nimbu(x + w / 2, y - 10, 0.8, o.t || 0);
}
export function win(x, y, w, h, o = {}) {
  piece(box(x - 16, y - 16, w + 32, h + 32, 51, 2), o.frame || '#3A2A1E', { shadow: 14 });
  piece(box(x, y, w, h, 52, 1), o.lit ? '#F2B860' : o.sky || '#141A30', { shadow: 0, tex: 0.3 });
  if (o.face) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); o.face(); ctx.restore(); }
  for (let i = 1; i < (o.bars ?? 4); i++) piece(box(x + w * i / (o.bars ?? 4) - 4, y, 8, h, 53 + i, 0.6), '#2A1E16', { shadow: 6 });
  if (o.shutters) for (const side of [-1, 1]) piece(box(side < 0 ? x - w * 0.5 - 16 : x + w + 16, y - 10, w * 0.5, h + 20, 56 + side, 1.5), o.shutter || '#4E3A28', { shadow: 10 });
  if (o.lit && o.light !== false) lamp(x + w / 2, y + h / 2, o.light || Math.max(w, h) * 2.4, { k: o.k ?? 0.8, flick: 11 });
}
export function nimbu(x, y, s = 1, t = 0) {
  const sw = Math.sin(t * 1.7) * 0.12;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw); ctx.scale(s, s);
  stroke([[0, 0], [0, 150]], '#D8D0C0', 2.5);
  oval(0, 30, 20, 24, '#D8C83A'); stroke([[-8, 20], [-2, 16]], 'rgba(255,255,255,0.5)', 2);
  for (let i = 0; i < 5; i++) { const yy = 64 + i * 18; piece(S([[-6, yy], [6, yy], [i % 2 ? 26 : -26, yy + 40], [i % 2 ? 22 : -22, yy + 46]]), i % 2 ? '#3A7A2A' : '#B8281C', { shadow: 4, edge: 1 }); }
  oval(0, 190, 16, 20, '#D8C83A');
  ctx.restore();
}
export function clock(x, y, s = 1, o = {}) {
  piece(P(ellPts(x, y, 90 * s, 90 * s, 0, 32), 61, 2), '#5A3E2A', { shadow: 14 });
  piece(P(ellPts(x, y, 74 * s, 74 * s, 0, 32), 62, 1), '#E8DFC8', { shadow: 4 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dot(x + Math.sin(a) * 62 * s, y - Math.cos(a) * 62 * s, 4 * s, '#2A1E16'); }
  const h = ((o.h ?? 12) % 12 + (o.m ?? 0) / 60) / 12 * TAU, m = (o.m ?? 0) / 60 * TAU;
  stroke([[x, y], [x + Math.sin(h) * 38 * s, y - Math.cos(h) * 38 * s]], '#1A1410', 8 * s);
  stroke([[x, y], [x + Math.sin(m) * 56 * s, y - Math.cos(m) * 56 * s]], '#1A1410', 5 * s);
  dot(x, y, 7 * s, '#8A2A1A');
}
export function truck(x, y, s = 1, o = {}, t = 0) {
  const d = o.dir || 1, X = (dx) => x + dx * d * s, Y = (dy) => y + dy * s, bob = o.moving ? Math.sin(t * 9) * 3 * s : 0;
  // cargo body, cab, bumper, wheels
  piece(P([[X(-420), Y(-140) + bob], [X(110), Y(-140) + bob], [X(110), Y(-500) + bob], [X(-420), Y(-500) + bob]], 71, 3), o.body || '#B8642A', { shadow: 18 });
  for (let i = 0; i < 5; i++) stroke([[X(-410), Y(-170 - i * 70) + bob], [X(100), Y(-170 - i * 70) + bob]], 'rgba(40,20,10,0.35)', 4 * s);
  piece(P([[X(-400), Y(-470) + bob], [X(80), Y(-470) + bob], [X(80), Y(-420) + bob], [X(-400), Y(-420) + bob]], 72, 2), o.trim || '#2A6A8A', { shadow: 6 });
  piece(P([[X(120), Y(-140) + bob], [X(330), Y(-140) + bob], [X(330), Y(-300) + bob], [X(280), Y(-440) + bob], [X(120), Y(-450) + bob]], 73, 3), o.cab || '#E2B23A', { shadow: 18 });
  piece(P([[X(150), Y(-300) + bob], [X(290), Y(-300) + bob], [X(260), Y(-410) + bob], [X(150), Y(-415) + bob]], 74, 2), o.lights ? '#3A4250' : '#1E2430', { shadow: 4 });
  piece(box(Math.min(X(100), X(340)), Y(-150) + bob, 240 * s, 30 * s, 75, 2), '#3A3A40', { shadow: 6 });
  for (const wx of [-300, -180, 230]) { piece(P(ellPts(X(wx), Y(-50), 62 * s, 62 * s, 0, 24), 76 + wx, 2), '#141418', { shadow: 10 }); oval(X(wx), Y(-50), 24 * s, 24 * s, '#6A6A70'); }
  if (o.lights) { oval(X(330), Y(-200) + bob, 14 * s, 18 * s, '#FFF6D8'); beam(X(340), Y(-200) + bob, d > 0 ? 0 : 180, o.len || 1500, 14, { k: 1.1 }); }
  if (o.tail) { oval(X(-420), Y(-180) + bob, 10 * s, 12 * s, '#FF4030'); lamp(X(-430), Y(-180) + bob, 160, { col: 'red', k: 0.8, glow: true }); }
  if (o.cabin) lamp(X(210), Y(-350) + bob, 220, { col: 'warm', k: 0.5 });
  return { cab: [X(210), Y(-360) + bob], door: [X(220), Y(-260) + bob] };
}
export function bulb(x, y, s = 1, o = {}, t = 0) {
  stroke([[x, y - (o.wire ?? 200) * s], [x, y]], '#141414', 3 * s);
  let k = o.off ? 0 : 1; if (o.flick != null) { const n = noise(t * 6, o.flick); k *= n > 0.55 ? 0.1 : n > 0.45 ? 0.6 : 1; }
  oval(x, y + 20 * s, 18 * s, 24 * s, k > 0.5 ? '#FFF2C8' : '#6A6458');
  if (k > 0 && o.light !== false) lamp(x, y + 24 * s, o.light || 900, { k: (o.k ?? 1) * k, flick: o.flick ?? 4 });
  return k;
}
export function tube(x, y, w, o = {}, t = 0) {
  let k = o.off ? 0 : 1; if (o.flick != null) { const n = noise(t * 8, o.flick); k = n > 0.5 ? 0.05 : n > 0.4 ? 0.5 : 1; }
  piece(box(x - w / 2, y - 10, w, 20, 81, 1), '#3A3A40', { shadow: 6 });
  ctx.fillStyle = k > 0.5 ? '#F0F6FF' : '#7A8088'; ctx.fillRect(x - w / 2 + 10, y - 5, w - 20, 10);
  if (k > 0 && o.light !== false) lamp(x, y + 60, o.light || 900, { col: o.col || 'cool', k: k * (o.k ?? 0.6), glow: true });
  return k;
}
export function lampPost(x, y, s = 1, o = {}, t = 0) {
  piece(box(x - 10 * s, y - 640 * s, 20 * s, 640 * s, 91, 1), '#2A2A30', { shadow: 12 });
  stroke([[x, y - 630 * s], [x + 70 * s, y - 650 * s], [x + 110 * s, y - 610 * s]], '#2A2A30', 10 * s);
  piece(P([[x + 80 * s, y - 610 * s], [x + 140 * s, y - 610 * s], [x + 130 * s, y - 590 * s], [x + 90 * s, y - 590 * s]], 92, 1), '#3A3A40', { shadow: 6 });
  let k = o.off ? 0 : 1; if (o.flick != null) { const n = noise(t * 5, o.flick); k *= n > 0.6 ? 0.15 : 1; }
  oval(x + 110 * s, y - 586 * s, 18 * s, 8 * s, k > 0.5 ? '#FFF0C0' : '#5A5650');
  if (k > 0 && o.light !== false) lamp(x + 110 * s, y - 560 * s, o.light || 900, { col: o.col || 'warm', k: k * (o.k ?? 0.9) });
}
export function bench(x, y, s = 1) {
  for (const dx of [-160, 160]) piece(box(x + dx * s - 8 * s, y - 100 * s, 16 * s, 100 * s, 95 + dx, 1), '#2A2A30', { shadow: 8 });
  piece(box(x - 200 * s, y - 110 * s, 400 * s, 22 * s, 96, 1.5), '#6A4A30', { shadow: 10 });
  piece(box(x - 200 * s, y - 210 * s, 400 * s, 18 * s, 97, 1.5), '#6A4A30', { shadow: 10 });
  piece(box(x - 200 * s, y - 170 * s, 400 * s, 18 * s, 98, 1.5), '#6A4A30', { shadow: 10 });
}
export function bed(x, y, s = 1, o = {}) {
  piece(box(x - 300 * s, y - 120 * s, 600 * s, 40 * s, 101, 1), '#B8BCC4', { shadow: 12 });
  for (const dx of [-290, 280]) piece(box(x + dx * s, y - 120 * s, 12 * s, 120 * s, 102 + dx, 0.6), '#8A9098', { shadow: 6 });
  piece(box(x - 300 * s, y - 260 * s, 14 * s, 260 * s, 104, 0.6), '#8A9098', { shadow: 6 });
  piece(S([[x - 290 * s, y - 120 * s], [x - 280 * s, y - 160 * s], [x + 290 * s, y - 165 * s], [x + 300 * s, y - 118 * s]]), o.sheet || '#E4E8EE', { shadow: 10 });
  piece(S([[x - 280 * s, y - 160 * s], [x - 270 * s, y - 190 * s], [x - 170 * s, y - 192 * s], [x - 160 * s, y - 158 * s]]), '#F0F2F6', { shadow: 6 });
  if (o.body) piece(S([[x - 170 * s, y - 165 * s], [x - 120 * s, y - 230 * s], [x + 200 * s, y - 215 * s], [x + 280 * s, y - 170 * s]]), o.sheet || '#D8DCE4', { shadow: 10 });
}
export function drip(x, y, s = 1) {
  piece(box(x - 5 * s, y - 520 * s, 10 * s, 520 * s, 111, 0.5), '#8A9098', { shadow: 6 });
  piece(S([[x - 40 * s, y - 520 * s], [x + 40 * s, y - 520 * s], [x + 34 * s, y - 420 * s], [x - 34 * s, y - 420 * s]]), 'rgba(220,235,240,0.8)', { shadow: 6 });
  stroke([[x, y - 420 * s], [x + 30 * s, y - 300 * s], [x + 80 * s, y - 200 * s]], 'rgba(220,235,240,0.7)', 2.5 * s);
}
export function signal(x, y, s = 1, o = {}) {
  piece(box(x - 10 * s, y - 700 * s, 20 * s, 700 * s, 121, 1), '#2A2A30', { shadow: 10 });
  piece(box(x - 40 * s, y - 760 * s, 80 * s, 160 * s, 122, 1.5), '#1A1A1E', { shadow: 10 });
  const red = o.red !== false; oval(x, y - 725 * s, 18 * s, 18 * s, red ? '#FF5040' : '#3A1A1A'); oval(x, y - 645 * s, 18 * s, 18 * s, red ? '#1A3A1A' : '#60FF80');
  if (o.light !== false) lamp(x, y - (red ? 725 : 645) * s, 300, { col: red ? 'red' : [120, 255, 140], k: 0.9 });
}
export function mirror(x, y, w, h, fn) {
  piece(box(x - 20, y - 20, w + 40, h + 40, 131, 2), '#6A4A2A', { shadow: 16 });
  piece(box(x, y, w, h, 132, 0.8), '#5A6478', { shadow: 0, tex: 0.25 });
  if (fn) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); fn(); ctx.restore(); }
  ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(x + w * 0.1, y); ctx.lineTo(x + w * 0.35, y); ctx.lineTo(x + w * 0.05, y + h * 0.6); ctx.lineTo(x, y + h * 0.4); ctx.fill(); ctx.restore();
}
export { stroke, dot, oval };
