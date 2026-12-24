// Ghosts and creatures (folk beliefs, our own designs). The rule of the style: the ghost is the one PALE thing in the
// frame and carries its own faint light (call ghostLight() from the shot: it adds a pale lamp), and its eyes glint
// red AFTER the light (glint()). No gore, ever: suspense, shadows, reveals.
//   chudail(x, y, s, o, t)       front: white sari, hair over the face, long fingers, BACKWARD feet. (x, y) = hip.
//                                 o: { arms: [[sh°, el°], [sh°, el°]], float (px), hair (0..1 parted), sway }
//   chudailSide(x, y, s, o, t)   profile, facing o.dir; the feet point the other way (heel first). o.reach 0..1, o.walk
//   feet(x, y, s, o, t)          a close-up of two bare feet under a hem: o.back (backward), o.dir, o.hem colour
//   ghostHand(x, y, s, ang, o)   a pale arm and long fingers reaching in from off-screen (ang° 0 = pointing left)
//   pret(x, y, s, o, t)          the hungry one: grey, rib-thin, a swollen belly, a long neck, a tiny mouth
//   pishach(x, y, s, o, t)       a crouching thing: long arms, claws, bald, pointed ears, crawling (o.crawl phase)
//   shadowMan(x, y, s, o, t)     a tall black shape with no face; o.eyes draws two pale eyes
//   sirKata(x, y, s, o, t)       the headless walker: a shawl over empty shoulders, a lantern in hand (no wound shown)
//   doll(x, y, s, o, t)          a cloth doll (gudiya) with button eyes; o.turn turns its head, o.smile
//   treeFace(x, y, s, k, t)      eyes and a mouth opening in a trunk's bark (k 0..1)
//   wellHands(x, y, s, k, t)     wet hair and two hands rising over a well's rim (k 0..1)
//   crows(t, x0, y0, w, h, o)    a flock flapping across; perched(x, y, s, t) one crow sitting
//   ghostLight(x, y, r, k)       the pale self-light; glint(x, y, s, k) the red eye glint (after the light)
import { ctx, TAU, clamp, lerp, rnd, noise, rad, go, limb, ellPts, smooth, shade, rgba, sm } from './lib.js';
import { piece, P, S, brad, dot, oval, stroke } from './paper.js';
import { lamp } from './light.js';

export const PALE = { skin: '#D3CFC4', sari: '#ECE6D6', hair: '#18151C', border: '#9C3B30' };
let sd = 0;
const cutP = (pts, amp = 1.6) => P(pts, 211 + (sd++) * 7, amp);
const part = (path, col, o = {}) => piece(path, col, { shadow: o.shadow ?? 14, sx: 4, sy: 7, ...o });

export function ghostLight(x, y, r = 520, k = 0.55) { lamp(x, y, r, { col: 'ghost', k, glow: false }); }
export function glint(x, y, s = 1, k = 1, col = [255, 70, 40]) {
  if (k <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const r = 26 * s, g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,${col[1] + 60},${col[2] + 40},${k})`); g.addColorStop(0.3, `rgba(${col[0]},${col[1]},${col[2]},${0.8 * k})`); g.addColorStop(1, 'rgba(255,40,20,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function fingers(w, a, s, d, col, n = 4, L = 78) {
  for (let i = -(n - 1) / 2; i <= (n - 1) / 2; i++) { const ang = rad(a + 10 + i * 7); const b = [w[0], w[1] + i * 5 * s], tip = [w[0] + Math.sin(ang) * L * s * d, w[1] + i * 5 * s + Math.cos(ang) * L * s]; part(cutP(limb(b, tip, 4.5 * s, 2.2 * s, 4), 0.6), col, { shadow: 8 }); dot(tip[0], tip[1], 2.6 * s, '#4A4440'); }
}

// ───────── chudail, front ─────────
export function chudail(x, y, s, o = {}, t = 0) {
  sd = 1; const C = { ...PALE, ...(o.col || {}) }, fl = (o.float || 0) * s + Math.sin(t * 1.3) * (o.float ? 6 * s : 0);
  y -= fl;
  const sw = (o.sway ?? 1) * noise(t * 0.6, 2) * 12 * s, X = (dx) => x + dx * s, Y = (dy) => y + dy * s;
  const neck = [X(0), Y(-300)], head = [X(0) + sw * 0.2, Y(-392)], shL = [X(-66), Y(-274)], shR = [X(66), Y(-274)];
  const A = o.arms || [[10 + noise(t * 0.4, 1) * 4, 6], [10 + noise(t * 0.4, 3) * 4, 6]];
  const arm = (sh, a, side) => { const e = go(sh, side * a[0], 150 * s), w = go(e, side * (a[0] + a[1]), 140 * s); return [e, w, side * (a[0] + a[1])]; };
  const [eL, wL, angL] = arm(shL, A[0], -1), [eR, wR, angR] = arm(shR, A[1], 1);
  // hair behind, to the waist (it moves in a wind that isn't there)
  part(S([[head[0] - 70 * s, head[1] - 40 * s], [head[0] + 70 * s, head[1] - 40 * s], [neck[0] + 120 * s + sw, neck[1] + 130 * s], [X(110) + sw * 1.5, Y(-40)], [X(-110) + sw * 1.5, Y(-40)], [neck[0] - 120 * s + sw, neck[1] + 130 * s]]), C.hair, { shadow: 12 });
  // backward feet: the heel in front, the toes behind (seen from the front: soles and heels toward us)
  const ank = Y(420);
  for (const dx of [-36, 36]) {
    const fx = X(dx);
    part(S([[fx - 24 * s, ank - 30 * s], [fx + 24 * s, ank - 30 * s], [fx + 28 * s, ank + 10 * s], [fx + 14 * s, ank + 30 * s], [fx - 14 * s, ank + 30 * s], [fx - 28 * s, ank + 10 * s]]), shade(C.skin, -0.05), { shadow: 8 });
    oval(fx, ank + 18 * s, 18 * s, 10 * s, shade(C.skin, -0.18));          // the heel, facing us
    for (let k = 0; k < 4; k++) dot(fx + (k - 1.5) * 9 * s, ank - 26 * s, 4.5 * s, shade(C.skin, -0.25));   // toe tips peeking from behind
  }
  // the sari: a long A-line, the red border faded, the pallu over one shoulder
  const hem = Y(400), body = S([[shL[0], shL[1] - 6 * s], [neck[0], neck[1] - 8 * s], [shR[0], shR[1] - 6 * s], [X(70), Y(0)], [X(124) + sw, hem], [X(30) + sw, hem + 10 * s], [X(-40) + sw, hem + 4 * s], [X(-116) + sw, hem - 6 * s], [X(-70), Y(0)]]);
  part(body, C.sari, { shadow: 16 });
  ctx.save(); ctx.clip(body); ctx.globalAlpha = 0.8; stroke([[X(-200), hem - 14 * s], [X(40), hem], [X(200), hem - 24 * s]], C.border, 16 * s);
  ctx.globalAlpha = 0.25; for (let i = 0; i < 5; i++) stroke([[X(-50 + i * 25), Y(20)], [X(-70 + i * 40) + sw, hem]], '#9A948A', 2.5 * s); ctx.restore();
  part(S([[shL[0] - 6 * s, shL[1] - 10 * s], [shL[0] + 50 * s, shL[1] - 16 * s], [X(70), Y(-40)], [X(70) + sw, Y(120)], [X(30), Y(60)], [shL[0] + 10 * s, shL[1] + 90 * s]]), shade(C.sari, -0.04), { shadow: 10 });
  // arms, long fingers
  for (const [sh, e, w, ang, side] of [[shL, eL, wL, angL, -1], [shR, eR, wR, angR, 1]]) {
    part(cutP(limb(sh, e, 26 * s, 21 * s)), C.sari); part(cutP(limb(e, w, 17 * s, 12 * s)), C.skin);
    fingers(w, side > 0 ? ang : -ang, s, side, C.skin, 4, 70);
  }
  // neck, head, the veil of hair over the face (o.hair parts it: 0 closed → 1 open, the face shows)
  part(cutP(limb([neck[0], neck[1] + 20 * s], [neck[0], neck[1] - 40 * s], 21 * s, 21 * s)), shade(C.skin, -0.06));
  part(cutP(ellPts(head[0], head[1], 58 * s, 70 * s, 0, 28)), C.skin, { shadow: 14 });
  const open = clamp(o.hair || 0);
  if (open > 0.2) {   // what shows through the parted hair: hollow dark eyes, a thin mouth
    for (const dx of [-22, 22]) oval(head[0] + dx * s, head[1] + 2 * s, 13 * s, 9 * s, '#1A1218');
    stroke([[head[0] - 16 * s, head[1] + 44 * s], [head[0], head[1] + 40 * s], [head[0] + 16 * s, head[1] + 44 * s]], '#3A2020', 3 * s);
  }
  const gapW = open * 34;
  for (const side of [-1, 1]) {
    const inner = side * gapW;
    part(S([[head[0] + side * 76 * s, head[1] - 20 * s], [head[0] + side * 30 * s, head[1] - 84 * s], [head[0] + inner * s, head[1] - 78 * s], [head[0] + (inner + side * 4) * s + sw * 0.3, head[1] + 60 * s], [head[0] + (inner + side * 16) * s + sw * 0.6, head[1] + 220 * s], [head[0] + side * 46 * s + sw * 0.7, head[1] + 200 * s], [head[0] + side * 80 * s + sw * 0.5, head[1] + 120 * s]]), C.hair, { shadow: 10 });
  }
  ctx.save(); ctx.strokeStyle = 'rgba(70,64,80,0.6)'; ctx.lineWidth = 2;
  for (let k = 0; k < 12; k++) { const x0 = head[0] + (k - 6) * 11 * s; ctx.beginPath(); ctx.moveTo(x0, head[1] - 76 * s); ctx.bezierCurveTo(x0 + 10 * s, head[1] + 40 * s, x0 - 12 * s + sw * 0.4, head[1] + 120 * s, x0 + 4 * s + sw * 0.6, head[1] + 210 * s); ctx.stroke(); }
  ctx.restore();
  return { j: { head, eyes: [[head[0] - 22 * s, head[1] + 2 * s], [head[0] + 22 * s, head[1] + 2 * s]], wL, wR, feet: [[X(-36), ank], [X(36), ank]], hem: [x, hem] }, s };
}

// ───────── chudail, profile ─────────
export function chudailSide(x, y, s, o = {}, t = 0) {
  sd = 40; const C = { ...PALE, ...(o.col || {}) };
  const d = o.dir || -1, reach = o.reach ?? 0.6, sw = noise(t * 0.6, 4) * 10 * s;
  const glide = o.walk ? Math.sin(t * 3) * 5 * s : 0; y += glide;
  const X = (dx) => x + dx * d * s, Y = (dy) => y + dy * s, head = [X(18), Y(-420)], sh = [X(0), Y(-320)];
  part(S([[X(-10), Y(-500)], [X(60), Y(-470)], [X(70), Y(-380)], [X(-40) - d * sw, Y(-120)], [X(-110) - d * sw * 1.4, Y(-60)], [X(-100) - d * sw, Y(-200)], [X(-70), Y(-420)]]), C.hair, { shadow: 12 });
  const arm = (dy, k) => { const a = 90 - 60 * (1 - reach) + k; const e = [sh[0] + Math.sin(rad(a)) * 150 * s * d, sh[1] + dy * s + Math.cos(rad(a)) * 150 * s], w = [e[0] + Math.sin(rad(a + 8)) * 140 * s * d, e[1] + Math.cos(rad(a + 8)) * 140 * s]; return [[sh[0], sh[1] + dy * s], e, w, a]; };
  const [s1, e1, w1, a1] = arm(6, 6 + noise(t * 0.5, 1) * 4);
  part(cutP(limb(s1, e1, 20 * s, 17 * s)), shade(C.skin, -0.15)); part(cutP(limb(e1, w1, 17 * s, 12 * s)), shade(C.skin, -0.15)); fingers(w1, a1 + 6, s, d, shade(C.skin, -0.15));
  // feet: the heel leads, the toes trail behind
  const feet = [], fs = o.foot || 1.5, step = o.walk ? Math.sin(t * 3) * 30 : 0;
  for (const [fx, k] of [[50 + step, 0], [-50 - step, 1]]) {
    const ss = s * fs, an = [X(fx), Y(360)];
    const heel = [an[0] + d * 34 * ss, an[1] + 22 * ss], toe = [an[0] - d * 78 * ss, an[1] + 30 * ss];
    part(S([[an[0] + d * 22 * ss, an[1] - 30 * ss], [an[0] + d * 36 * ss, an[1] + 6 * ss], [heel[0] + d * 6 * ss, heel[1] + 8 * ss], [an[0], an[1] + 40 * ss], [toe[0] + d * 20 * ss, toe[1] + 10 * ss], [toe[0], toe[1] + 2 * ss], [toe[0] + d * 6 * ss, toe[1] - 14 * ss], [an[0] - d * 20 * ss, an[1] + 4 * ss], [an[0] - d * 16 * ss, an[1] - 30 * ss]]), k ? shade(C.skin, -0.12) : C.skin, { shadow: 8 });
    for (let q = 0; q < 4; q++) part(cutP(ellPts(toe[0] + d * (4 + q * 9) * ss, toe[1] - 4 * ss + q * 2 * ss, 7.5 * ss - q, 6 * ss - q * 0.6, 0, 10), 0.5), k ? shade(C.skin, -0.12) : C.skin, { shadow: 3 });
    feet.push({ an, heel, toe });
  }
  const body = S([[X(-40), Y(-330)], [X(40), Y(-330)], [X(70), Y(-200)], [X(60), Y(0)], [X(100) + d * sw, Y(300)], [X(40), Y(316)], [X(-60), Y(312)], [X(-110) - d * sw, Y(296)], [X(-70), Y(0)], [X(-60), Y(-200)]]);
  part(body, C.sari, { shadow: 16 });
  ctx.save(); ctx.clip(body); ctx.globalAlpha = 0.8; stroke([[X(-200), Y(296)], [X(200), Y(286)]], C.border, 16 * s); ctx.restore();
  part(S([[X(-50), Y(-340)], [X(30), Y(-345)], [X(-10), Y(-160)], [X(-80) - d * sw, Y(-40)], [X(-96) - d * sw, Y(-80)], [X(-80), Y(-200)]]), shade(C.sari, -0.04), { shadow: 10 });
  part(cutP(limb([X(8), Y(-370)], [X(4), Y(-320)], 20 * s, 22 * s)), shade(C.skin, -0.06));
  part(cutP(ellPts(head[0], head[1], 56 * s, 70 * s, 0.15 * d, 26)), C.skin, { shadow: 14 });
  const [s2, e2, w2, a2] = arm(14, -4 + noise(t * 0.5, 2) * 4);
  part(cutP(limb(s2, e2, 26 * s, 21 * s)), C.sari); part(cutP(limb(e2, w2, 17 * s, 12 * s)), C.skin); fingers(w2, a2 - 4, s, d, C.skin);
  part(S([[X(-60), Y(-470)], [X(20), Y(-500)], [X(80), Y(-450)], [X(96), Y(-330)], [X(80) - d * sw * 0.5, Y(-200)], [X(60), Y(-250)], [X(40) - d * sw * 0.5, Y(-160)], [X(10), Y(-260)], [X(-40), Y(-300)], [X(-70), Y(-400)]]), C.hair, { shadow: 10 });
  brad(sh[0], sh[1], 9 * s); brad(w2[0], w2[1], 7 * s);
  return { j: { head, eye: [head[0] + d * 38 * s, head[1] + 2 * s], sh, w1, w2, feet }, s };
}

// ───────── feet close-up (the reveal) ─────────
export function feet(x, y, s, o = {}, t = 0) {
  sd = 70; const d = o.dir || 1, back = !!o.back, skin = o.skin || '#C3875C', hemC = o.hem || '#7A2E2A', tr = o.trim || '#D9A13B';
  const tw = o.twitch ? Math.max(0, noise(t * 6, 3)) * 8 : 0;
  // two feet in profile; normally the toes point the way she faces (d), BACKWARD feet point the other way
  for (const [dx, k] of [[-150, 1], [110, 0]]) {
    const fd = back ? -d : d, col = k ? shade(skin, -0.14) : skin, F = (u, v) => [x + (dx + u * fd) * s, y + v * s];
    part(S([F(-110, 12), F(-134, -36), F(-118, -96), F(-84, -190), F(6, -190), F(20, -120), F(90, -84), F(170, -44), F(226, -30), F(262, -8), F(250, 12), F(150, 16), F(40, 2), F(-60, 14)]), col, { shadow: 18 });
    for (let q = 4; q >= 0; q--) { const [tx, ty] = F(244 - q * 18, -4 + q * 2 - (q === 0 ? tw : 0)); part(cutP(ellPts(tx, ty, (q ? 15 - q : 22) * s, (q ? 13 - q * 1.2 : 17) * s, 0, 12), 0.5), q ? shade(col, -0.05 * q) : col, { shadow: 5, sy: 3 }); }
    const [nx, ny] = F(254, -10); oval(nx, ny, 9 * s, 6 * s, shade(col, 0.25));
    const [ax, ay] = F(-44, -112); oval(ax, ay, 16 * s, 12 * s, shade(col, -0.1));
    stroke([F(-100, 10), F(150, 14)], 'rgba(40,20,12,0.35)', 3 * s);
    if (o.anklet) { const [cx, cy] = F(-40, -160); ctx.save(); ctx.strokeStyle = '#C9C2B0'; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.ellipse(cx, cy, 64 * s, 12 * s, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  }
  // the hem above them: it fills the top of the frame
  const hp = []; for (let i = 0; i <= 24; i++) hp.push([x - 600 * s + i * 50 * s, y - 170 * s + Math.sin(i * 1.7 + t * 2) * 6 * s - Math.pow((i - 12) / 12, 2) * 40 * s]);
  part(P([[x - 640 * s, y - 2400 * s], [x + 640 * s, y - 2400 * s], ...hp.slice().reverse()], 77, 0), hemC, { shadow: 22 });
  ctx.save(); ctx.globalAlpha = 0.25; for (let i = 0; i < 7; i++) stroke([[x - 300 * s + i * 100 * s, y - 1400 * s], [x - 340 * s + i * 110 * s, y - 180 * s]], '#000000', 3 * s); ctx.restore();
  stroke(hp, tr, 18 * s);
}

// ───────── a reaching hand ─────────
export function ghostHand(x, y, s, ang = 0, o = {}) {
  sd = 90; const col = o.col || PALE.skin, sleeve = o.sleeve || PALE.sari, L = o.len ?? 600;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rad(ang)); ctx.scale(s, s);
  part(cutP([[L, -70], [80, -60], [40, 0], [80, 60], [L, 80]], 3), sleeve, { shadow: 22 });
  part(cutP(ellPts(40, 0, 90, 60, 0, 30), 2), col, { shadow: 18 });
  for (let i = 0; i < 4; i++) { const by = -36 + i * 24, mx = -80 + i * 8 - (o.curl || 0) * 40, my = by + (o.curl || 0) * 30 * (i - 1.5); part(cutP(limb([0, by], [mx, my], 15, 12, 6), 0.6), col, { shadow: 12 }); part(cutP(limb([mx, my], [mx - 70 + (o.curl || 0) * 60, my + (o.curl || 0) * 50], 12, 7, 6), 0.6), col, { shadow: 12 }); oval(mx - 72 + (o.curl || 0) * 60, my + (o.curl || 0) * 50, 8, 5, '#4A4440'); }
  part(cutP(limb([30, 40], [-20, 80], 14, 10, 6), 0.6), col, { shadow: 10 });
  ctx.restore();
}

// ───────── pret ─────────
export function pret(x, y, s, o = {}, t = 0) {
  sd = 110; const sk = o.skin || '#9A9C94', X = (dx) => x + dx * s, Y = (dy) => y + dy * s, sw = noise(t * 0.5, 9) * 8 * s;
  const head = [X(0) + sw, Y(-520)];
  for (const dx of [-30, 30]) { part(cutP(limb([X(dx), Y(0)], [X(dx * 1.2), Y(220)], 12 * s, 9 * s)), shade(sk, -0.1)); part(cutP(limb([X(dx * 1.2), Y(220)], [X(dx * 1.1), Y(430)], 9 * s, 8 * s)), shade(sk, -0.1)); part(cutP(ellPts(X(dx * 1.1 + 10), Y(440), 30 * s, 10 * s, 0, 12)), shade(sk, -0.2), { shadow: 6 }); }
  part(cutP([[X(-80), Y(-10)], [X(80), Y(-10)], [X(90), Y(80)], [X(-90), Y(80)]], 4), '#6A5E4E', { shadow: 10 });   // a ragged cloth
  part(S([[X(-70), Y(-250)], [X(70), Y(-250)], [X(110), Y(-100)], [X(80), Y(0)], [X(-80), Y(0)], [X(-110), Y(-100)]]), sk, { shadow: 16 });   // the swollen belly
  for (let i = 0; i < 4; i++) stroke([[X(-50), Y(-240 + i * 22)], [X(0), Y(-230 + i * 22)], [X(50), Y(-240 + i * 22)]], 'rgba(40,40,40,0.35)', 3 * s);
  for (const side of [-1, 1]) { const sh = [X(side * 60), Y(-250)], e = [X(side * 90), Y(-90)], w = [X(side * 80), Y(60)]; part(cutP(limb(sh, e, 11 * s, 9 * s)), sk); part(cutP(limb(e, w, 9 * s, 7 * s)), sk); fingers(w, side > 0 ? 4 : -4, s * 0.8, side, sk, 4, 60); }
  part(cutP(limb([X(0), Y(-250)], head, 14 * s, 12 * s)), shade(sk, -0.08));   // the long neck
  part(cutP(ellPts(head[0], head[1], 50 * s, 62 * s, 0, 24)), sk, { shadow: 14 });
  for (const dx of [-20, 20]) { oval(head[0] + dx * s, head[1] - 4 * s, 15 * s, 18 * s, '#141014'); }
  oval(head[0], head[1] + 36 * s, 4 * s, 3 * s, '#141014');   // the tiny mouth
  return { j: { head, eyes: [[head[0] - 20 * s, head[1] - 4 * s], [head[0] + 20 * s, head[1] - 4 * s]] }, s };
}

// ───────── pishach ─────────
export function pishach(x, y, s, o = {}, t = 0) {
  sd = 130; const sk = o.skin || '#5E6A5A', d = o.dir || 1, X = (dx) => x + dx * d * s, Y = (dy) => y + dy * s;
  const cr = o.crawl ?? t * 2.2, lift = (k) => Math.max(0, Math.sin(cr + k)) * 30 * s;
  // hind legs, back arm, body, head, front arm
  for (const [k, dx] of [[Math.PI, -120], [0, -90]]) { const hp = [X(dx), Y(-60)], kn = [X(dx - 50), Y(-130)], ft = [X(dx - 30 + Math.sin(cr + k) * 30), Y(0) - lift(k)]; part(cutP(limb(hp, kn, 30 * s, 22 * s)), shade(sk, k ? -0.2 : 0)); part(cutP(limb(kn, ft, 22 * s, 14 * s)), shade(sk, k ? -0.2 : 0)); }
  const fa = (k, col) => { const sh = [X(60), Y(-120)], e = [X(110 + Math.sin(cr + k) * 30), Y(-180)], w = [X(170 + Math.sin(cr + k) * 50), Y(0) - lift(k)]; part(cutP(limb(sh, e, 22 * s, 18 * s)), col); part(cutP(limb(e, w, 18 * s, 12 * s)), col); for (let i = 0; i < 4; i++) { const tip = [w[0] + d * (40 + i * 4) * s, w[1] + (i - 1.5) * 8 * s + 6 * s]; part(cutP(limb(w, tip, 5 * s, 2 * s, 4), 0.5), '#2A2420', { shadow: 6 }); } };
  fa(Math.PI, shade(sk, -0.2));
  part(S([[X(-150), Y(-40)], [X(-160), Y(-110)], [X(-60), Y(-170)], [X(60), Y(-170)], [X(90), Y(-110)], [X(40), Y(-60)], [X(-60), Y(-40)]]), sk, { shadow: 18 });
  for (let i = 0; i < 6; i++) dot(X(-100 + i * 26), Y(-168 + Math.abs(i - 2.5) * 3), 6 * s, shade(sk, -0.3));   // the spine
  const head = [X(110), Y(-190 + Math.sin(cr * 2) * 4)];
  part(cutP([[head[0] - d * 20 * s, head[1] - 30 * s], [head[0] - d * 40 * s, head[1] - 90 * s], [head[0] + d * 6 * s, head[1] - 40 * s]], 1), shade(sk, -0.1), { shadow: 8 });   // pointed ear
  part(S([[head[0] - d * 50 * s, head[1]], [head[0] - d * 30 * s, head[1] - 44 * s], [head[0] + d * 30 * s, head[1] - 40 * s], [head[0] + d * 70 * s, head[1] + 4 * s], [head[0] + d * 50 * s, head[1] + 30 * s], [head[0] - d * 20 * s, head[1] + 34 * s]]), sk, { shadow: 14 });
  oval(head[0] + d * 30 * s, head[1] - 10 * s, 10 * s, 7 * s, '#E8E070');
  stroke([[head[0] + d * 10 * s, head[1] + 18 * s], [head[0] + d * 60 * s, head[1] + 14 * s]], '#1A0E0E', 4 * s);
  fa(0, sk);
  return { j: { head, eye: [head[0] + d * 30 * s, head[1] - 10 * s] }, s };
}

// ───────── shadow man ─────────
export function shadowMan(x, y, s, o = {}, t = 0) {
  const X = (dx) => x + dx * s, Y = (dy) => y + dy * s, sw = noise(t * 0.4, 21) * 6 * s, k = o.alpha ?? 1;
  piece(S([[X(-40), Y(-560)], [X(40), Y(-560)], [X(60), Y(-480)], [X(120), Y(-430)], [X(130) + sw, Y(-100)], [X(90) + sw, Y(440)], [X(-90) + sw, Y(440)], [X(-130) + sw, Y(-100)], [X(-120), Y(-430)], [X(-60), Y(-480)]]), '#07060A', { shadow: 30, shadowA: 0.8, tex: 0.2, edge: 0, alpha: k });
  if (o.eyes) { const e = clamp(o.eyes); oval(X(-18), Y(-510), 9 * s, 5 * s * e, rgba('#F0F0FF', k)); oval(X(18), Y(-510), 9 * s, 5 * s * e, rgba('#F0F0FF', k)); }
  return { j: { eyes: [[X(-18), Y(-510)], [X(18), Y(-510)]], head: [X(0), Y(-510)] }, s };
}

// ───────── sir kata (headless walker) ─────────
export function sirKata(x, y, s, o = {}, t = 0) {
  sd = 150; const X = (dx) => x + dx * s, Y = (dy) => y + dy * s, ph = (o.walk ? t * 4 : 0), d = o.dir || 1, sw = noise(t * 0.6, 8) * 8 * s;
  for (const k of [0, Math.PI]) { const a = Math.sin(ph + k) * 18 * d, kn = go([X(0), Y(0)], a, 215 * s), an = go(kn, a - Math.max(0, Math.sin(ph + k + 1.6)) * 26 * d, 210 * s); part(cutP(limb([X(0), Y(0)], kn, 34 * s, 28 * s)), k ? '#2A2622' : '#3A342C'); part(cutP(limb(kn, an, 28 * s, 22 * s)), k ? '#2A2622' : '#3A342C'); part(cutP(ellPts(an[0] + d * 20 * s, an[1] + 14 * s, 40 * s, 15 * s, 0, 14)), '#1A1612', { shadow: 6 }); }
  part(S([[X(-90), Y(-300)], [X(90), Y(-300)], [X(110) + sw, Y(160)], [X(-110) + sw, Y(160)]]), '#4A3E30', { shadow: 18 });   // the long coat
  part(S([[X(-130), Y(-250)], [X(-70), Y(-330)], [X(0), Y(-300)], [X(70), Y(-330)], [X(130), Y(-250)], [X(140) + sw, Y(-80)], [X(-140) + sw, Y(-80)]]), '#6A5C48', { shadow: 16 });   // the shawl over the shoulders: no head above it
  stroke([[X(-56), Y(-312)], [X(0), Y(-290)], [X(56), Y(-312)]], '#2A221A', 8 * s);
  const sh = [X(90 * d), Y(-260)], e = go(sh, d * 30, 150 * s), w = go(e, d * 20, 140 * s);
  part(cutP(limb(sh, e, 22 * s, 18 * s)), '#4A3E30'); part(cutP(limb(e, w, 18 * s, 14 * s)), '#8A6A50');
  return { j: { hand: [w[0], w[1] + 20 * s], neck: [X(0), Y(-300)] }, s };
}

// ───────── doll ─────────
export function doll(x, y, s, o = {}, t = 0) {
  sd = 170; const X = (dx) => x + dx * s, Y = (dy) => y + dy * s, turn = o.turn || 0;
  part(S([[X(-70), Y(0)], [X(70), Y(0)], [X(50), Y(-130)], [X(-50), Y(-130)]]), o.dress || '#A83A3A', { shadow: 12 });
  stroke([[X(-66), Y(-14)], [X(66), Y(-14)]], '#E0B040', 8 * s);
  for (const side of [-1, 1]) { part(cutP(limb([X(side * 44), Y(-120)], [X(side * 70), Y(-40)], 12 * s, 10 * s)), '#E8D2B0'); part(cutP(limb([X(side * 24), Y(0)], [X(side * 30), Y(60)], 13 * s, 11 * s)), '#E8D2B0'); }
  const hx = X(turn * 20), hy = Y(-190);
  part(cutP(ellPts(hx, hy, 58 * s, 60 * s, 0, 24)), '#E8D2B0', { shadow: 14 });
  part(S([[hx - 64 * s, hy + 30 * s], [hx - 60 * s, hy - 40 * s], [hx, hy - 70 * s], [hx + 60 * s, hy - 40 * s], [hx + 64 * s, hy + 30 * s], [hx + 40 * s, hy - 30 * s], [hx - 40 * s, hy - 30 * s]]), '#1A1418', { shadow: 8 });
  for (const dx of [-20, 20]) { const ex = hx + (dx + turn * 14) * s; dot(ex, hy + 4 * s, 11 * s, '#141014'); ctx.save(); ctx.strokeStyle = '#9A9AA0'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(ex - 5 * s, hy); ctx.lineTo(ex + 5 * s, hy + 8 * s); ctx.moveTo(ex + 5 * s, hy); ctx.lineTo(ex - 5 * s, hy + 8 * s); ctx.stroke(); ctx.restore(); }
  if (o.smile) stroke([[hx - 20 * s + turn * 14 * s, hy + 28 * s], [hx + turn * 14 * s, hy + 38 * s * o.smile], [hx + 20 * s + turn * 14 * s, hy + 28 * s]], '#7A1A1A', 3 * s);
  else stroke([[hx - 8 * s + turn * 14 * s, hy + 30 * s], [hx + 8 * s + turn * 14 * s, hy + 30 * s]], '#7A1A1A', 3 * s);
  return { j: { eyes: [[hx - 20 * s, hy + 4 * s], [hx + 20 * s, hy + 4 * s]], head: [hx, hy] }, s };
}

// ───────── a face in the bark ─────────
export function treeFace(x, y, s, k = 1, t = 0) {
  if (k <= 0) return;
  const X = (dx) => x + dx * s, Y = (dy) => y + dy * s;
  ctx.save(); ctx.globalAlpha *= clamp(k);
  for (const dx of [-38, 38]) piece(P(ellPts(X(dx), Y(0), 24 * s, 16 * s * clamp(k * 1.4), dx > 0 ? -0.2 : 0.2, 16), 300 + dx, 2), '#0C0A0A', { shadow: 4, sy: -3, tex: 0.3 });
  piece(P(ellPts(X(0), Y(80), 40 * s * k, 26 * s * k, 0, 18), 301, 3), '#0C0A0A', { shadow: 4, sy: -3, tex: 0.3 });
  for (const dx of [-1, 1]) stroke([[X(dx * 70), Y(-30)], [X(dx * 30), Y(-24)]], 'rgba(20,14,10,0.7)', 6 * s);
  ctx.restore();
  return { eyes: [[X(-38), Y(0)], [X(38), Y(0)]] };
}

// ───────── a well's rim with hair and hands rising ─────────
export function wellHands(x, y, s, k = 1, t = 0) {
  if (k <= 0) return;
  sd = 190; const X = (dx) => x + dx * s, Y = (dy) => y + dy * s, up = sm(clamp(k)) * 160 * s;
  part(S([[X(-120), Y(20)], [X(-100), Y(-40) - up], [X(0), Y(-70) - up], [X(100), Y(-40) - up], [X(120), Y(20)]]), '#101014', { shadow: 10 });
  for (let i = 0; i < 9; i++) stroke([[X(-90 + i * 22), Y(-40) - up], [X(-96 + i * 24) + Math.sin(t * 2 + i) * 6 * s, Y(30)]], 'rgba(60,70,90,0.6)', 3 * s);
  for (const side of [-1, 1]) {
    const bx = X(side * 170), by = Y(0) - up * 0.6;
    ctx.save(); ctx.translate(bx, by); ctx.scale(side * s * 0.6, s * 0.6); ctx.rotate(rad(-60));
    part(cutP(ellPts(0, 0, 70, 50, 0, 24), 2), '#B8BEC0', { shadow: 12 });
    for (let i = 0; i < 4; i++) part(cutP(limb([-20 + i * 16, -30], [-30 + i * 22, -150 - Math.abs(i - 1.5) * 10], 10, 6, 5), 0.6), '#B8BEC0', { shadow: 10 });
    ctx.restore();
  }
}

// ───────── crows ─────────
function crowShape(x, y, s, flap, d = 1) {
  const w = Math.sin(flap) * 40 * s;
  piece(P([[x - d * 50 * s, y], [x - d * 20 * s, y - 12 * s], [x + d * 26 * s, y - 14 * s], [x + d * 48 * s, y - 6 * s], [x + d * 30 * s, y + 6 * s], [x - d * 10 * s, y + 10 * s], [x - d * 62 * s, y + 14 * s]], 9, 1), '#0E0C10', { shadow: 6, edge: 0, tex: 0.2 });
  piece(P([[x - d * 10 * s, y - 6 * s], [x + d * 16 * s, y - 6 * s], [x + d * 4 * s, y - 10 * s - w], [x - d * 30 * s, y - 20 * s - w * 1.3]], 10, 1), '#16131A', { shadow: 6, edge: 0, tex: 0.2 });
  dot(x + d * 34 * s, y - 8 * s, 2.5 * s, '#C8C0B0');
}
export function crows(t, x0, y0, w, h, o = {}) {
  const { n = 7, s = 1, speed = 160, d = 1 } = o;
  for (let i = 0; i < n; i++) { const x = x0 + ((rnd(i) * w + t * speed * (0.8 + rnd(i * 3) * 0.5)) % (w + 200)) - 100, y = y0 + rnd(i * 5) * h + Math.sin(t * 2 + i) * 10; crowShape(d > 0 ? x : x0 + w - (x - x0), y, s * (0.7 + rnd(i * 7) * 0.5), t * 10 + i, d); }
}
export function perched(x, y, s, t = 0, d = 1) {
  const hop = Math.max(0, Math.sin(t * 0.9)) > 0.97 ? -6 * s : 0, look = noise(t * 0.8, 3) > 0.3 ? -d : d;
  piece(P([[x - look * 40 * s, y + hop], [x - look * 10 * s, y - 30 * s + hop], [x + look * 26 * s, y - 40 * s + hop], [x + look * 50 * s, y - 32 * s + hop], [x + look * 26 * s, y - 20 * s + hop], [x + look * 20 * s, y + hop], [x - look * 70 * s, y + 20 * s + hop]], 11, 1), '#0E0C10', { shadow: 8, edge: 0, tex: 0.2 });
  dot(x + look * 34 * s, y - 34 * s + hop, 3 * s, '#D8D0C0');
  stroke([[x - 6 * s, y + hop], [x - 6 * s, y + 18 * s]], '#2A2420', 3 * s);
}
