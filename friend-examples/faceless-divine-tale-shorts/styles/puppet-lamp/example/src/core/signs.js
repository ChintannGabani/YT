// Signs and symbols, all in leather (added 2026-12-18: the devices the best mythology Shorts use to make an idea visible,
// drawn our own way). All exported through St (stage.js). k = 0..1 is the entrance (pass eob/seg of the shot's time).
//   nameTag(x, y, text, o)        a palm-leaf name tag on a cord over a character (o.k, o.t, o.size, o.col)
//   plate(text, o)                a wooden plate hanging on two cords from the toran: a date, a rule, a "don't"
//                                 (o.x, o.y, o.sub, o.num (a red medallion: 1, 2, 3), o.k, o.t, o.col; use it in hud())
//   pothi(x, y, s, o)             a palm-leaf manuscript between wooden covers, its title on the cover (o.title, o.open 0..1)
//   icon(kind, x, y, s, o)        a leather token with a symbol: flame lotus kalash eye moon sun om conch hand swastik grain
//                                 thread tulsi drop star coin cross (= don't) tick (= do); o.k, o.t, o.bare (no token)
//   icons(list, x, y, o)          a row of tokens popping in one after another (o.k 0..1 for the whole row, o.gap, o.s)
//   lampRing(x, y, r, n, k, t, o) a ring of n diyas lighting one by one: time passing (k 0..1; o.moon, o.label)
//   eye(x, y, s, t, o)            a huge see-through leather eye over the scene: a god who watches (o.a, o.look -1..1, o.open)
//   seeds(x, y, n, t, o)          glowing seeds that multiply: a number made visible (o.k 0..1 = 1 → n, o.r, o.col)
//   aura(x, y, r, t, o)           a ring of light round a devotee, a vow, a protection (o.a, o.col, o.n)
//   spotlight(x, y, o)            a beam from above onto (x, y), for an object close-up (o.w, o.a, o.col, o.top)
//   object(kind, x, y, s, t, o)   a big ritual object: thali rice kalash goldpot thread nimbuMirchi coin + any held item
//   streaks(t, o)                 wind spirits: pale streaks flying across (o.n, o.y0, o.y1, o.dir, o.a)
import { ctx, TAU, clamp, lerp, rnd, noise, rgba, shade, mixc, softEll, eob, eo } from './lib.js';
import { leather, strip, inkLine, band, dotField, holes, ellPts, holeRosette, LIGHT, INK } from './leather.js';
import { flame, item } from './puppet.js';

const FONT = (px) => `${px}px Yatra, Poppins, sans-serif`;
const pop = (k) => (k == null ? 1 : Math.max(0.001, eob(clamp(k))));

/** a palm-leaf tag hanging from a little cord, the name in ink */
export function nameTag(x, y, text, o = {}) {
  const k = o.k ?? 1; if (k <= 0) return;
  const size = o.size ?? 48, t = o.t ?? 0;
  ctx.save(); ctx.font = FONT(size); const w = Math.max(140, ctx.measureText(text).width + 74), h = size * 1.5;
  const drop = (1 - eo(clamp(k))) * -50, sw = noise(t * 0.9 + x * 0.01, 4) * 0.04;
  ctx.translate(x, y + drop); ctx.globalAlpha *= clamp(k * 3); ctx.rotate(sw);
  inkLine([[0, -h / 2 - 46], [0, -h / 2 + 2]], 3, rgba('#3A1E0A', 0.9));
  ctx.fillStyle = '#7A1E12'; ctx.beginPath(); ctx.arc(0, -h / 2 - 46, 6, 0, TAU); ctx.fill();
  const pts = [[-w / 2, -h * 0.3], [-w / 2 + 22, -h / 2], [w / 2 - 22, -h / 2], [w / 2, -h * 0.3], [w / 2, h * 0.3], [w / 2 - 22, h / 2], [-w / 2 + 22, h / 2], [-w / 2, h * 0.3]];
  leather(pts, { col: o.col || '#E8D39C', poly: true, edge: 5, holes: 0, glow: 0.8, deco: (I, B) => {
    ctx.strokeStyle = rgba('#5A3A10', 0.25); ctx.lineWidth = 2; for (const yy of [-h * 0.3, h * 0.3]) { ctx.beginPath(); ctx.moveTo(B.x0, yy); ctx.lineTo(B.x1, yy); ctx.stroke(); }
  } });
  holes([[-w / 2 + 18, 0], [w / 2 - 18, 0]], 4.5);
  ctx.fillStyle = o.ink || '#3A1606'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, size * 0.05);
  ctx.restore();
}

/** a wooden plate on two cords from the toran (Short-screen points: draw it in hud()) */
export function plate(text, o = {}) {
  const k = o.k ?? 1; if (k <= 0) return;
  const x = o.x ?? 540, y = o.y ?? 360, t = o.t ?? 0, size = o.size ?? 66, sub = o.sub;
  ctx.save(); ctx.font = FONT(size);
  let w = ctx.measureText(text).width + 120; if (sub) { ctx.font = FONT(size * 0.55); w = Math.max(w, ctx.measureText(sub).width + 120); }
  w = Math.max(o.w ?? 0, w + (o.num != null ? 90 : 0)); const h = size * 1.5 + (sub ? size * 0.75 : 0);
  const yy = lerp(-h, y, eob(clamp(k))), sw = noise(t * 0.7 + x * 0.01, 9) * 0.025 + (1 - clamp(k)) * 0.12;
  // the cords run from the toran's cord (y 56) down to the plate's corners, the plate swinging a little
  ctx.translate(x, yy); ctx.rotate(sw);
  const top = 56 - yy;
  for (const sx of [-1, 1]) { inkLine([[sx * w * 0.32, top], [sx * w * 0.36, -h / 2 + 8]], 3.4, rgba('#2A1408', 0.95)); ctx.fillStyle = '#C9862E'; ctx.beginPath(); ctx.arc(sx * w * 0.36, -h / 2 + 10, 7, 0, TAU); ctx.fill(); }
  const r = 18, pts = [[-w / 2 + r, -h / 2], [w / 2 - r, -h / 2], [w / 2, -h / 2 + r], [w / 2, h / 2 - r], [w / 2 - r, h / 2], [-w / 2 + r, h / 2], [-w / 2, h / 2 - r], [-w / 2, -h / 2 + r]];
  const col = o.col || '#6E3A1A';
  leather(pts, { col, poly: true, edge: 7, holes: 18, glow: 1, deco: (I, B) => {
    band(B, B.y0 + 4, 14, { fillIn: '#C9862E', dots: '#6E2A1A', zig: false });
    band(B, B.y1 - 18, 14, { fillIn: '#C9862E', dots: '#6E2A1A', zig: false });
    for (let i = 0; i < 5; i++) inkLine([[B.x0, B.y0 + 26 + i * (B.h - 52) / 4 + rnd(i) * 6], [B.x1, B.y0 + 24 + i * (B.h - 52) / 4]], 1.4, rgba(INK, 0.22));   // the wood grain
  } });
  let tx = 0;
  if (o.num != null) {   // a red medallion with the rule's number
    tx = 40; const mx = -w / 2 + 58;
    leather(ellPts(mx, 0, 34, 34, 20), { col: '#A8281C', edge: 4, holes: 10, glow: 0.8 });
    ctx.font = FONT(44); ctx.fillStyle = '#FFE7A8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(o.num), mx, 3);
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = FONT(size); ctx.fillStyle = o.ink || '#FFE7A8'; ctx.fillText(text, tx, sub ? -size * 0.32 : size * 0.05);
  if (sub) { ctx.font = FONT(size * 0.55); ctx.fillStyle = '#F3C66A'; ctx.fillText(sub, tx, size * 0.58); }
  ctx.restore();
}

/** a palm-leaf manuscript (pothi): narrow leaves stacked between two wooden covers, tied with a red cord */
export function pothi(x, y, s = 1, o = {}) {
  const open = clamp(o.open ?? 0), t = o.t ?? 0, L = 420, Hh = 64;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot ?? -0.04);
  const cover = (yy, title) => leather([[-L / 2, yy - 14], [L / 2, yy - 14], [L / 2 + 8, yy], [L / 2, yy + 14], [-L / 2, yy + 14], [-L / 2 - 8, yy]], { col: '#5A3018', poly: true, edge: 4, holes: 14, deco: (I, B) => band(B, yy - 5, 10, { fillIn: '#C9862E', zig: false, dots: '#6E2A1A' }) });
  cover(Hh / 2 + 14);
  for (let i = 0; i < 5; i++) {   // the leaves, ink lines of script on each
    const yy = Hh / 2 - 6 - i * 10;
    leather([[-L / 2 + 6, yy - 6], [L / 2 - 6, yy - 6], [L / 2 - 2, yy], [L / 2 - 6, yy + 6], [-L / 2 + 6, yy + 6], [-L / 2 + 2, yy]], { col: '#E3CC92', poly: true, edge: 2, holes: 0, glow: 0.4 });
  }
  if (open > 0) {   // the top leaf lifts and turns, showing its lines of script
    ctx.save(); ctx.translate(-L / 2 + 20, -Hh / 2 + 6); ctx.rotate(-open * 0.5);
    leather([[0, -26], [L - 30, -26], [L - 22, 0], [L - 30, 26], [0, 26], [-8, 0]], { col: '#EAD7A2', poly: true, edge: 3, holes: 0, glow: 0.8, deco: (I, B) => {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) inkLine([[B.x0 + 30 + c * 40, B.cy - 14 + r * 14], [B.x0 + 54 + c * 40 + rnd(c + r * 9) * 8, B.cy - 14 + r * 14]], 2.2, rgba(INK, 0.6));
    } });
    ctx.restore();
  }
  cover(-Hh / 2 - 8 - open * 30);
  for (const sx of [-1, 1]) { ctx.fillStyle = '#2A1408'; ctx.beginPath(); ctx.arc(sx * L * 0.3, -Hh / 2 - 8 - open * 30, 6, 0, TAU); ctx.fill(); }
  // the cord, hanging from the holes with a tassel
  const sw = noise(t * 0.8, 6) * 10;
  inkLine([[L * 0.3, -Hh / 2 - 8], [L * 0.33 + sw * 0.3, Hh / 2 + 40], [L * 0.31 + sw, Hh / 2 + 90]], 4, '#A8281C');
  leather([[L * 0.31 + sw - 8, Hh / 2 + 86], [L * 0.31 + sw + 8, Hh / 2 + 86], [L * 0.31 + sw + 12, Hh / 2 + 120], [L * 0.31 + sw - 12, Hh / 2 + 120]], { col: '#C9862E', poly: true, edge: 2, holes: 0 });
  if (o.title) {   // the title on a cloth band round the bundle
    ctx.font = FONT(o.size ?? 44); const tw = ctx.measureText(o.title).width + 50;
    leather([[-tw / 2, -Hh / 2 - 34 - open * 30], [tw / 2, -Hh / 2 - 34 - open * 30], [tw / 2, -Hh / 2 + 18 - open * 30], [-tw / 2, -Hh / 2 + 18 - open * 30]], { col: '#A8281C', poly: true, edge: 4, holes: 10, glow: 0.9 });
    ctx.fillStyle = '#FFE7A8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.title, 0, -Hh / 2 - 6 - open * 30);
  }
  ctx.restore();
}

// ── symbol tokens ──
const SYM = {
  flame: (t) => { flame(0, 18, 1.3, t, 3); },
  lotus: () => { for (const [a, l, c] of [[-1.0, 38, '#D86A8A'], [1.0, 38, '#D86A8A'], [-0.5, 46, '#E58AA0'], [0.5, 46, '#E58AA0'], [0, 52, '#F0A8B8']]) { ctx.save(); ctx.translate(0, 22); ctx.rotate(a * 0.9); leather([[0, 0], [14, -l * 0.5], [0, -l], [-14, -l * 0.5]], { col: c, edge: 3, holes: 0 }); ctx.restore(); } leather([[-30, 20], [30, 20], [22, 30], [-22, 30]], { col: '#4C7A34', edge: 3, holes: 0 }); },
  kalash: (t) => { ctx.save(); ctx.scale(0.62, 0.62); ctx.translate(0, -24); item('kalash', t); leather(ellPts(0, -48, 26, 22, 14), { col: '#8A5A2A', edge: 3, holes: 0, deco: (I, B) => dotField(B, 9, { r: 1.4, col: rgba(INK, 0.4) }) }); ctx.restore(); },
  eye: () => { leather([[-44, 0], [-20, -22], [20, -22], [44, 0], [20, 22], [-20, 22]], { col: '#F2E6C8', edge: 3, holes: 0 }); leather(ellPts(0, 0, 16, 16, 14), { col: '#5A3A1E', edge: 3, holes: 0 }); ctx.fillStyle = '#120804'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill(); },
  moon: () => { const P = []; for (let i = 0; i <= 16; i++) { const a = -1.9 + i / 16 * 3.8; P.push([Math.cos(a) * 40, Math.sin(a) * 40]); } for (let i = 16; i >= 0; i--) { const a = -1.5 + i / 16 * 3.0; P.push([12 + Math.cos(a) * 30, Math.sin(a) * 34]); } leather(P, { col: '#F0E2B0', edge: 3, holes: 0, poly: true }); },
  sun: () => { for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i / 12 * TAU); leather([[-7, -28], [7, -28], [0, -46]], { col: '#F2A23A', edge: 2, holes: 0, poly: true }); ctx.restore(); } leather(ellPts(0, 0, 26, 26, 18), { col: '#F6C64E', edge: 3, holes: 0 }); holeRosette(0, 0, 11, 8, 2); },
  om: () => { ctx.font = FONT(64); ctx.fillStyle = '#8E2A1E'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ॐ', 0, 4); },
  conch: (t) => { ctx.save(); ctx.scale(0.7, 0.7); ctx.rotate(-0.4); item('conch', t); ctx.restore(); },
  hand: () => { leather([[-20, 34], [20, 34], [24, 0], [26, -26], [18, -28], [14, -6], [12, -42], [4, -44], [2, -10], [-2, -46], [-10, -46], [-10, -10], [-14, -40], [-22, -38], [-20, -2], [-32, -20], [-38, -14], [-24, 14]], { col: '#D7A77B', edge: 3, holes: 0, poly: true }); holeRosette(0, 8, 7, 6, 1.6); },
  swastik: () => { ctx.strokeStyle = '#B3261E'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 30); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.moveTo(0, -30); ctx.lineTo(22, -30); ctx.moveTo(30, 0); ctx.lineTo(30, 22); ctx.moveTo(0, 30); ctx.lineTo(-22, 30); ctx.moveTo(-30, 0); ctx.lineTo(-30, -22); ctx.stroke(); ctx.fillStyle = '#B3261E'; for (const [px, py] of [[13, -13], [13, 13], [-13, 13], [-13, -13]]) { ctx.beginPath(); ctx.arc(px, py, 4.5, 0, TAU); ctx.fill(); } },
  grain: () => { ctx.save(); ctx.rotate(0.5); leather(ellPts(0, 0, 14, 36, 18), { col: '#F4EEDC', edge: 3, holes: 0 }); ctx.restore(); },
  thread: () => { ctx.strokeStyle = '#141014'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 34, 20, -0.2, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#3A3440'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#141014'; ctx.beginPath(); ctx.arc(30, -10, 7, 0, TAU); ctx.fill(); inkLine([[30, -10], [40, 18]], 4, '#141014'); inkLine([[30, -10], [22, 22]], 4, '#141014'); },
  tulsi: () => { inkLine([[0, 34], [0, -30]], 4, '#3A5A22'); for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { ctx.save(); ctx.translate(0, 20 - i * 15); ctx.rotate(sd * 0.9); leather(ellPts(0, -14, 8, 14, 12), { col: '#4F8A3A', edge: 2, holes: 0 }); ctx.restore(); } leather(ellPts(0, -36, 7, 9, 10), { col: '#6A2A4A', edge: 2, holes: 0 }); },
  drop: () => { leather([[0, -40], [18, -10], [26, 12], [14, 32], [0, 36], [-14, 32], [-26, 12], [-18, -10]], { col: '#5AA0C8', edge: 3, holes: 0 }); softEll(-7, 8, 8, 12, '#E8F6FF', 0.7); },
  star: () => { const P = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, r = i % 2 ? 17 : 40; P.push([Math.cos(a) * r, Math.sin(a) * r]); } leather(P, { col: '#F6C64E', edge: 3, holes: 0, poly: true }); },
  coin: () => { leather(ellPts(0, 0, 34, 34, 22), { col: '#E9B640', edge: 4, holes: 12 }); ctx.font = FONT(40); ctx.fillStyle = '#7A4A10'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('₹', 0, 3); },
  cross: () => { for (const a of [0.78, -0.78]) { ctx.save(); ctx.rotate(a); leather([[-9, -40], [9, -40], [9, 40], [-9, 40]], { col: '#B3261E', edge: 3, holes: 0, poly: true }); ctx.restore(); } },
  tick: () => { leather([[-38, 0], [-26, -12], [-10, 6], [28, -36], [40, -24], [-10, 30]], { col: '#4F8A3A', edge: 3, holes: 0, poly: true }); },
};
export const ICONS = Object.keys(SYM);
/** the swastik alone (painted on an altar or a doorway), about 60 units across */
export function swastikMark() { SYM.swastik(); }
/** a symbol on a round leather token (o.bare: the symbol alone) */
export function icon(kind, x, y, s = 1, o = {}) {
  const f = SYM[kind]; if (!f) throw new Error(`no icon "${kind}" (have: ${ICONS})`);
  const k = o.k ?? 1; if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * pop(k), s * pop(k)); ctx.globalAlpha *= clamp(k * 4);
  if (!o.bare) {
    ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, 110, 110, o.glowCol || '#FFC060', 0.35 * (o.glow ?? 1)); ctx.restore();
    leather(ellPts(0, 0, 64, 64, 30), { col: o.col || '#E9D3A0', edge: 6, holes: 14, glow: 0.9, deco: (I, B) => { ctx.strokeStyle = rgba('#8E2A1E', 0.55); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 50, 0, TAU); ctx.stroke(); } });
  }
  f(o.t ?? 0);
  ctx.restore();
}
/** a row of tokens popping in one after another; o.k 0..1 for the whole row */
export function icons(list, x, y, o = {}) {
  const n = list.length, gap = o.gap ?? 170, s = o.s ?? 1, K = o.k ?? 1;
  list.forEach((kind, i) => icon(kind, x + (i - (n - 1) / 2) * gap, y, s, { ...o, k: clamp(K * n - i) }));
}

/** a ring of n diyas lighting one after another (time passing: months of a year, days of a vow) */
export function lampRing(x, y, r, n, k, t, o = {}) {
  const lit = clamp(k) * n;
  ctx.save(); ctx.translate(x, y);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, r * 1.5, r * 1.5, '#FFB54A', 0.18 + 0.25 * clamp(k)); ctx.restore();
  ctx.strokeStyle = rgba('#2A1408', 0.9); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba('#E8B54B', 0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + i / n * TAU, px = Math.cos(a) * r, py = Math.sin(a) * r, on = clamp(lit - i);
    ctx.save(); ctx.translate(px, py); ctx.scale(0.42, 0.42);
    leather([[-50, 0], [50, 0], [30, 30], [-30, 30]], { col: '#B5652B', edge: 4, holes: 8, glow: 0.5 + on });
    if (on > 0) flame(0, -2, on * 1.1, t, i);
    ctx.restore();
  }
  if (o.moon) { const a = -Math.PI / 2 + clamp(k) * TAU; ctx.save(); ctx.translate(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72); ctx.scale(0.6, 0.6); SYM.moon(); ctx.restore(); }
  if (o.label) { ctx.font = FONT(o.size ?? 54); ctx.fillStyle = o.ink || '#FFE7A8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.label, 0, 4); }
  ctx.restore();
}

/** a huge watching eye, see-through, over the scene */
export function eye(x, y, s = 1, t = 0, o = {}) {
  const a = o.a ?? 0.55, open = clamp(o.open ?? 1) * (1 - (Math.sin(t * 0.9) > 0.985 ? 0.8 : 0)), look = o.look ?? 0;
  if (a <= 0 || open <= 0.02) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, 520, 300, o.glowCol || '#FFD27A', 0.3); ctx.restore();
  const hh = 150 * open, P = [[-400, 0], [-240, -hh * 0.9], [0, -hh * 1.25], [240, -hh * 0.9], [400, 0], [240, hh * 0.85], [0, hh * 1.1], [-240, hh * 0.85]];
  leather(P, { col: '#EFE2C2', edge: 10, holes: 28, glow: 1.2, deco: (I, B) => {
    ctx.save(); ctx.beginPath(); ctx.rect(B.x0 - 10, B.y0 - 10, B.w + 20, B.h + 20); ctx.clip();
    const ix = look * 90; leather(ellPts(ix, 0, 120, 120, 30), { col: o.iris || '#6A4220', edge: 8, holes: 16, glow: 0, deco: (I2, B2) => { for (let i = 0; i < 18; i++) { const an = i / 18 * TAU; inkLine([[ix + Math.cos(an) * 50, Math.sin(an) * 50], [ix + Math.cos(an) * 104, Math.sin(an) * 104]], 2.4, rgba(INK, 0.45)); } } });
    ctx.fillStyle = '#0C0604'; ctx.beginPath(); ctx.arc(ix, 0, 48, 0, TAU); ctx.fill();
    softEll(ix - 30, -34, 22, 16, '#FFF4D8', 0.9);
    ctx.restore();
  } });
  for (let i = 0; i < 9; i++) { const u = -0.8 + i * 0.2, px = u * 300; inkLine([[px, -hh * (1.2 - u * u * 0.55)], [px * 1.15, -hh * (1.2 - u * u * 0.55) - 46]], 5, rgba(INK, 0.9)); }   // lashes
  ctx.restore();
}

/** glowing seeds that multiply: k 0 → one seed, 1 → n seeds (a sunflower spiral, so any n packs evenly) */
export function seeds(x, y, n, t, o = {}) {
  const m = Math.max(1, Math.round(lerp(1, n, clamp(o.k ?? 1)))), r = o.r ?? 26, gap = r * 2.3, col = o.col || '#F2C6D0';
  ctx.save(); ctx.translate(x, y);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, gap * Math.sqrt(m) * 0.9 + 80, gap * Math.sqrt(m) * 0.9 + 80, o.glowCol || '#FFC8D8', 0.35); ctx.restore();
  for (let i = 0; i < m; i++) {
    const a = i * 2.39996, d = gap * 0.62 * Math.sqrt(i), px = Math.cos(a) * d, py = Math.sin(a) * d, b = 1 + Math.sin(t * 2 + i) * 0.05;
    ctx.save(); ctx.translate(px, py); ctx.scale(b, b);
    ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, r * 1.9, r * 1.9, '#FFE6EE', 0.4); ctx.restore();
    leather(ellPts(0, 0, r, r, 18), { col, edge: 3, holes: 0, glow: 1, deco: () => softEll(-r * 0.3, -r * 0.3, r * 0.5, r * 0.4, '#FFFFFF', 0.6) });
    ctx.restore();
  }
  ctx.restore();
}

/** a ring of light round a devotee: a vow kept, a protection */
export function aura(x, y, r, t, o = {}) {
  const a = o.a ?? 1; if (a <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= a;
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, r * 1.1, r * 1.1, o.col || '#FFD27A', 0.3, 0.6);
  ctx.strokeStyle = rgba(o.col || '#FFE2A0', 0.8); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba(o.col || '#FFE2A0', 0.35); ctx.lineWidth = 14; ctx.stroke(); ctx.restore();
  const n = o.n ?? 16;
  for (let i = 0; i < n; i++) { const an = i / n * TAU + t * 0.25; ctx.save(); ctx.translate(Math.cos(an) * r, Math.sin(an) * r); ctx.rotate(an + Math.PI / 2); leather([[0, -14], [8, 0], [0, 14], [-8, 0]], { col: '#F6C64E', edge: 2, holes: 0, glow: 1 }); ctx.restore(); }
  ctx.restore();
}

/** a beam of light from above onto (x, y): the object close-up */
export function spotlight(x, y, o = {}) {
  const w = o.w ?? 260, top = o.top ?? y - 1100, a = o.a ?? 1, col = o.col || '#FFE6B0';
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha *= a;
  const g = ctx.createLinearGradient(0, top, 0, y);
  g.addColorStop(0, rgba(col, 0.05)); g.addColorStop(0.7, rgba(col, 0.32)); g.addColorStop(1, rgba(col, 0.5));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w * 0.18, top); ctx.lineTo(x + w * 0.18, top); ctx.lineTo(x + w, y); ctx.lineTo(x - w, y); ctx.closePath(); ctx.fill();
  softEll(x, y, w * 1.1, w * 0.28, col, 0.7);
  for (let i = 0; i < 18; i++) { const u = rnd(i * 3.3), py = lerp(top, y, (rnd(i * 5.1) + (o.t ?? 0) * 0.03 * (1 + rnd(i))) % 1), px = x + (u - 0.5) * lerp(w * 0.3, w * 1.8, (py - top) / (y - top)); softEll(px, py, 3, 3, '#FFF6DA', 0.8); }
  ctx.restore();
}

/** a big ritual object, standing at (x, y) (its base); any held item's name works too (diya, conch, book, lotus ...) */
export function object(kind, x, y, s = 1, t = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const dk = o.dark || 0;
  if (kind === 'thali') {
    leather(ellPts(0, -20, 200, 44, 30), { col: '#D9A441', edge: 6, holes: 24, dark: dk, deco: (I, B) => { ctx.strokeStyle = rgba(INK, 0.4); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -20, 160, 32, 0, 0, TAU); ctx.stroke(); } });
    leather(ellPts(-70, -40, 30, 14, 14), { col: '#B3261E', edge: 3, holes: 0, dark: dk }); leather(ellPts(70, -40, 30, 14, 14), { col: '#F0A22E', edge: 3, holes: 0, dark: dk });
    ctx.save(); ctx.translate(0, -50); ctx.scale(0.8, 0.8); item('diya', t, dk); ctx.restore();
  } else if (kind === 'rice') {   // one grain; o.red 0..1 turns it red (a sin, a curse)
    if (o.plate !== false) leather(ellPts(0, -10, 170, 36, 28), { col: '#D9A441', edge: 6, holes: 20, dark: dk });
    ctx.save(); ctx.translate(0, -40); ctx.rotate(0.35);
    leather(ellPts(0, 0, 22, 54, 20), { col: mixc('#F4EEDC', '#B3261E', clamp(o.red ?? 0)), edge: 4, holes: 0, glow: 1.3, dark: dk, deco: (I, B) => softEll(-6, -16, 8, 20, '#FFFFFF', 0.6) });
    ctx.restore();
  } else if (kind === 'kalash') {   // a kalash with mango leaves and a coconut
    ctx.save(); ctx.scale(2.2, 2.2); ctx.translate(0, -76); item('kalash', t, dk); leather(ellPts(0, -50, 28, 24, 16), { col: '#8A5A2A', edge: 3, holes: 0, dark: dk, deco: (I, B) => dotField(B, 9, { r: 1.4, col: rgba(INK, 0.4) }) });
    leather([[-20, -60], [20, -60], [14, -40], [-14, -40]], { col: '#B3261E', edge: 2, holes: 0, dark: dk }); ctx.restore();
  } else if (kind === 'goldpot') { ctx.save(); ctx.scale(2.4, 2.4); ctx.translate(0, -80); item('moneypot', t, dk); ctx.restore(); }
  else if (kind === 'coin') { ctx.translate(0, -60); SYM.coin(); }
  else if (kind === 'thread') {   // a black thread with knots, hanging in a loop
    const sw = noise(t * 0.8, 2) * 6;
    ctx.strokeStyle = '#141014'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-120, -200); ctx.bezierCurveTo(-130, -40 + sw, 130, -40 - sw, 120, -200); ctx.stroke();
    ctx.strokeStyle = '#3A3440'; ctx.lineWidth = 2; ctx.stroke();
    for (const u of [0.2, 0.5, 0.8]) { const px = lerp(-110, 110, u), py = -200 + Math.sin(u * Math.PI) * 120; ctx.fillStyle = '#141014'; ctx.beginPath(); ctx.arc(px, py, 9, 0, TAU); ctx.fill(); }
  } else if (kind === 'nimbuMirchi') {   // a lemon and seven chillies on a thread, a piece of charcoal at the bottom
    const sw = noise(t * 0.7, 5) * 0.05; ctx.rotate(sw);
    inkLine([[0, -420], [0, -20]], 3, '#E8E0D0');
    leather(ellPts(0, -330, 44, 38, 20), { col: '#E8D040', edge: 4, holes: 0, dark: dk, deco: (I, B) => softEll(-14, -342, 14, 10, '#FFF8C0', 0.7) });
    for (let i = 0; i < 7; i++) { const py = -270 + i * 30, sd = i % 2 ? 1 : -1; ctx.save(); ctx.translate(0, py); ctx.rotate(sd * 1.35); leather([[0, -6], [70, -8], [86, 0], [70, 8], [0, 6]], { col: '#3E8A2E', edge: 3, holes: 0, dark: dk }); leather(ellPts(-4, 0, 7, 7, 8), { col: '#2A5A1A', edge: 2, holes: 0, dark: dk }); ctx.restore(); }
    leather([[-22, -50], [20, -54], [26, -20], [-18, -14]], { col: '#1A1614', edge: 3, holes: 0, glow: 0.4 });
  } else { ctx.save(); ctx.scale(2.2, 2.2); ctx.translate(0, -60); item(kind, t, dk); ctx.restore(); }
  ctx.restore();
}

/** wind spirits: pale streaks flying across the frame (world points; o.dir 1 = to the right) */
export function streaks(t, o = {}) {
  const n = o.n ?? 14, y0 = o.y0 ?? 300, y1 = o.y1 ?? 1100, dir = o.dir ?? 1, a = o.a ?? 0.8, sp = o.speed ?? 900;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const L = 160 + rnd(i * 2.7) * 220, span = 2600, x = ((rnd(i * 3.1) * span + t * sp * (0.7 + rnd(i) * 0.6)) % span) - 760, px = dir > 0 ? x : 1080 - x;
    const py = lerp(y0, y1, rnd(i * 5.9)) + Math.sin(t * 3 + i) * 24, wv = Math.sin(t * 6 + i * 2) * 10;
    const g = ctx.createLinearGradient(px - dir * L, py, px, py);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(240,248,255,${a})`);
    ctx.strokeStyle = g; ctx.lineWidth = 3 + rnd(i * 7) * 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px - dir * L, py + wv); ctx.quadraticCurveTo(px - dir * L / 2, py - wv - 12, px, py); ctx.stroke();
    softEll(px, py, 10, 10, '#FFFFFF', a);
  }
  ctx.restore();
}
