// The paper-puppet rig. Three views of the same people, all cut paper held by brass split-pins:
//   person(x, y, s, look, pose, t)      FRONT view (standing, talking, scared, holding things). (x, y) = the hip centre.
//   side(x, y, s, look, pose, t)        PROFILE, facing pose.dir (1 = right, -1 = left): walk / run / creep / stand.
//   face(cx, cy, s, look, o, t)         a CLOSE-UP head and shoulders (reaction shots): cx, cy = the face's centre.
// Each returns { j } (joints: hands, head, feet ... for props and lights) after drawing.
// Feet are at y + FOOT * s for an adult (standY(floor, s, look) gives the hip y for a floor line).
// look: { body: man | woman | child | old | oldw, top: kurta | shirt | sari | salwar | coat | uniform | frock | vest | shawl,
//         hair: short | side | curly | bald | bun | braid | long | pallu | cap | turban, beard: moustache | beard | stubble,
//         glasses, bindi, col: { skin, hair, top, top2, trim, shoe } }
// pose (front): { lean, head (deg), armL/armR: [shoulder°, elbow°] (0 = hanging, 90 = straight out to the side, 160 = up),
//                 legL/legR: [hip°, knee°], hand: 'open' | 'fist', eyes, look (-1..1 pupils), brows, mouth, talk, blink: false }
//   eyes: open | wide | closed | squint | blank · brows: calm | fear | angry | sad · mouth: closed | open | scream | smile | grin
//   talk: true = the mouth moves (dialogue)
// pose (side): { dir, gait: stand | walk | run | creep | tiptoe, ph (phase; default from t), speed, lean, head, armN/armF
//   (override the swing: [shoulder°, elbow°], positive = forward), eyes, brows, mouth, talk, look }
import { ctx, TAU, clamp, lerp, rnd, noise, rad, go, limb, ellPts, smooth, blink, mouth as mouthK, shade, mixc } from './lib.js';
import { piece, P, S, brad, dot, oval, stroke } from './paper.js';

export const BODY = {
  man: { torso: 300, neck: 92, sh: 74, ua: 150, fa: 140, th: 215, sn: 210, hip: 42, hr: [60, 72], w: 1 },
  woman: { torso: 286, neck: 88, sh: 64, ua: 142, fa: 132, th: 206, sn: 200, hip: 46, hr: [56, 68], w: 0.86 },
  child: { torso: 200, neck: 84, sh: 54, ua: 104, fa: 96, th: 146, sn: 140, hip: 34, hr: [64, 74], w: 0.8 },
  old: { torso: 290, neck: 90, sh: 70, ua: 146, fa: 136, th: 210, sn: 205, hip: 40, hr: [58, 70], w: 0.88, lean: 9 },
  oldw: { torso: 270, neck: 86, sh: 60, ua: 136, fa: 128, th: 196, sn: 192, hip: 44, hr: [55, 67], w: 0.84, lean: 12 },
};
const bodyOf = (look) => BODY[look.body] || BODY.man;
/** hip-to-sole height for a look, in units (× s) */
export const footOf = (look) => { const b = bodyOf(look); return b.th + b.sn + 26; };
/** the hip y that puts a figure's feet on floor line gy */
export const standY = (gy, s, look = {}) => gy - footOf(look) * s;
export const DEF = { skin: '#C3875C', hair: '#1E1A20', top: '#D9A13B', top2: '#E6DAC0', trim: '#9E3A2E', shoe: '#4B3426' };
const colOf = (look) => ({ ...DEF, ...(look.col || {}) });
const isSkirt = (top) => ['sari', 'frock', 'shawl'].includes(top);

let seedN = 0;
const cutP = (pts, amp = 1.6) => P(pts, 11 + (seedN++) * 7, amp);
function part(path, col, o = {}) { piece(path, col, { shadow: o.shadow ?? 12, sx: 4, sy: 7, ...o }); }

// ───────────────────────────── faces (front) ─────────────────────────────
function eyesFront(h, s, look, pose, t, seed, rx = 13, gap = 24) {
  const C = colOf(look), e = pose.eyes || 'open', bl = pose.blink === false ? 0 : blink(t, seed), lx = pose.look || 0, ly = pose.lookY || 0;
  for (const dx of [-gap, gap]) {
    const ex = h[0] + dx * s, ey = h[1] + 4 * s;
    if (e === 'closed' || bl > 0.6) { stroke([[ex - rx * s, ey], [ex, ey + 3 * s], [ex + rx * s, ey]], '#2A1A14', 3.2 * s); continue; }
    if (e === 'blank') { oval(ex, ey, rx * s, 9 * s, '#E9F0FF'); continue; }
    const wide = e === 'wide', ry = (wide ? 13 : e === 'squint' ? 5 : 10) * (1 - bl) * s, rr = (wide ? rx + 2 : rx) * s;
    oval(ex, ey, rr, ry, '#F4EEDC');
    ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rr, Math.max(0.5, ry), 0, 0, TAU); ctx.clip();
    dot(ex + lx * 6 * s, ey + 1 * s + ly * 4 * s, (wide ? 4.2 : 5.5) * s, '#16121A');
    if (!wide) dot(ex + lx * 6 * s + 1.8 * s, ey - 1.5 * s, 1.5 * s, '#FFFFFF');
    ctx.restore();
    ctx.strokeStyle = 'rgba(40,20,14,0.6)'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.ellipse(ex, ey, rr, Math.max(0.5, ry), 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
  // brows
  const b = pose.brows || (e === 'wide' ? 'fear' : 'calm'), bc = look.hair === 'bald' || look.body === 'old' || look.body === 'oldw' ? mixc(C.hair, '#888888', 0.2) : C.hair;
  for (const d of [-1, 1]) {
    const inner = b === 'fear' || b === 'sad' ? -27 : b === 'angry' ? -12 : -18, outer = b === 'fear' ? -20 : b === 'sad' ? -16 : b === 'angry' ? -25 : -22;
    stroke([[h[0] + d * (gap - 12) * s, h[1] + inner * s], [h[0] + d * (gap + 12) * s, h[1] + outer * s]], shade(bc, -0.2), 5 * s);
  }
}
function mouthFront(h, s, look, pose, t, seed, y = 42) {
  let m = pose.mouth || 'closed'; const mx = h[0], my = h[1] + y * s;
  if (pose.talk) { const k = mouthK(t, seed); oval(mx, my, 9 * s, (2 + 9 * k) * s, '#3A1414'); return; }
  if (m === 'closed') stroke([[mx - 10 * s, my], [mx, my + 1.5 * s], [mx + 10 * s, my]], '#3A1A14', 3.4 * s);
  else if (m === 'smile') stroke([[mx - 14 * s, my - 3 * s], [mx, my + 5 * s], [mx + 14 * s, my - 3 * s]], '#3A1A14', 3.6 * s);
  else if (m === 'open') oval(mx, my + 2 * s, 9 * s, 8 * s, '#3A1414');
  else if (m === 'scream') { oval(mx, my + 6 * s, 13 * s, 20 * s, '#2A0E0E'); oval(mx, my - 8 * s, 9 * s, 3 * s, '#EDE4D0'); }
  else if (m === 'grin') {
    ctx.save(); ctx.fillStyle = '#1A0808'; ctx.beginPath(); ctx.moveTo(mx - 30 * s, my - 6 * s); ctx.quadraticCurveTo(mx, my + 26 * s, mx + 30 * s, my - 6 * s); ctx.quadraticCurveTo(mx, my + 6 * s, mx - 30 * s, my - 6 * s); ctx.fill();
    ctx.strokeStyle = '#EDE4D0'; ctx.lineWidth = 2.2 * s; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(mx + i * 7 * s, my + 1 * s); ctx.lineTo(mx + i * 7 * s, my + 8 * s - Math.abs(i) * 1.5 * s); ctx.stroke(); } ctx.restore();
  }
}
function faceExtras(h, s, look) {
  const C = colOf(look);
  if (look.beard === 'moustache' || look.beard === 'beard') part(S([[h[0] - 22 * s, h[1] + 34 * s], [h[0], h[1] + 26 * s], [h[0] + 22 * s, h[1] + 34 * s], [h[0] + 14 * s, h[1] + 37 * s], [h[0], h[1] + 33 * s], [h[0] - 14 * s, h[1] + 37 * s]]), C.beardCol || C.hair, { shadow: 3, sy: 2, sx: 1, edge: 1 });
  if (look.beard === 'beard') part(S([[h[0] - 56 * s, h[1] + 6 * s], [h[0] - 30 * s, h[1] + 52 * s], [h[0], h[1] + 90 * s], [h[0] + 30 * s, h[1] + 52 * s], [h[0] + 56 * s, h[1] + 6 * s], [h[0] + 50 * s, h[1] + 60 * s], [h[0], h[1] + 104 * s], [h[0] - 50 * s, h[1] + 60 * s]]), C.beardCol || C.hair, { shadow: 4, edge: 1 });
  if (look.beard === 'stubble') { ctx.save(); ctx.globalAlpha = 0.13; oval(h[0], h[1] + 50 * s, 34 * s, 16 * s, C.hair); ctx.restore(); }
  if (look.glasses) { ctx.save(); ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 3 * s; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(h[0] + d * 24 * s, h[1] + 4 * s, 16 * s, 0, TAU); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(h[0] - 8 * s, h[1]); ctx.lineTo(h[0] + 8 * s, h[1]); ctx.stroke(); ctx.restore(); }
  if (look.bindi) dot(h[0], h[1] - 30 * s, 4.5 * s, '#B0201A');
}

// ───────────────────────────── hair (front) ─────────────────────────────
function hairBack(h, s, look, t, sh) {
  const C = colOf(look), hy = look.hair, sw = noise(t * 0.7, 3) * 6 * s;
  if (hy === 'long') part(S([[h[0] - 64 * s, h[1] - 30 * s], [h[0] + 64 * s, h[1] - 30 * s], [h[0] + 84 * s + sw, h[1] + 150 * s], [h[0] + 60 * s + sw, h[1] + 230 * s], [h[0] - 60 * s + sw, h[1] + 230 * s], [h[0] - 84 * s + sw, h[1] + 150 * s]]), C.hair, { shadow: 10 });
  if (hy === 'braid') { for (let i = 0; i < 6; i++) { const y = h[1] + (60 + i * 34) * s, x = h[0] + 58 * s + sw * i / 6; part(cutP(ellPts(x, y, (15 - i) * s, 20 * s, 0.3, 14)), C.hair, { shadow: 6 }); } }
  if (hy === 'pallu') part(S([[h[0] - 76 * s, h[1] - 10 * s], [h[0], h[1] - 96 * s], [h[0] + 76 * s, h[1] - 10 * s], [h[0] + 96 * s + sw, h[1] + 140 * s], [sh[1][0] + 30 * s + sw, sh[1][1] + 140 * s], [sh[0][0] - 30 * s + sw, sh[0][1] + 140 * s], [h[0] - 96 * s + sw, h[1] + 140 * s]]), C.pallu || C.top, { shadow: 12 });
}
function hairFront(h, s, look, t) {
  const C = colOf(look), hy = look.hair || 'short', c = C.hair;
  const cap = [[h[0] - 62 * s, h[1] - 4 * s], [h[0] - 58 * s, h[1] - 52 * s], [h[0] - 14 * s, h[1] - 82 * s], [h[0] + 44 * s, h[1] - 70 * s], [h[0] + 64 * s, h[1] - 14 * s], [h[0] + 46 * s, h[1] - 38 * s], [h[0] - 26 * s, h[1] - 44 * s]];
  if (hy === 'short' || hy === 'cap' || hy === 'side') part(S(hy === 'side' ? cap.map(([x, y]) => [2 * h[0] - x, y]) : cap), c, { shadow: 8 });
  else if (hy === 'curly') { for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; part(cutP(ellPts(h[0] + Math.cos(a) * 52 * s, h[1] - 18 * s + Math.sin(a) * 58 * s, 24 * s, 22 * s, 0, 12)), c, { shadow: 6 }); } }
  else if (hy === 'bald') { part(S([[h[0] - 62 * s, h[1] - 6 * s], [h[0] - 56 * s, h[1] - 30 * s], [h[0] - 50 * s, h[1] + 10 * s]]), c, { shadow: 4 }); part(S([[h[0] + 62 * s, h[1] - 6 * s], [h[0] + 56 * s, h[1] - 30 * s], [h[0] + 50 * s, h[1] + 10 * s]]), c, { shadow: 4 }); }
  else if (hy === 'bun' || hy === 'braid' || hy === 'long') {
    if (hy === 'bun') part(cutP(ellPts(h[0] + 10 * s, h[1] - 84 * s, 30 * s, 24 * s, 0, 16)), c, { shadow: 8 });
    part(S([[h[0] - 62 * s, h[1] + 14 * s], [h[0] - 60 * s, h[1] - 50 * s], [h[0], h[1] - 80 * s], [h[0] + 60 * s, h[1] - 50 * s], [h[0] + 62 * s, h[1] + 14 * s], [h[0] + 44 * s, h[1] - 36 * s], [h[0] + 4 * s, h[1] - 48 * s], [h[0] - 44 * s, h[1] - 36 * s]]), c, { shadow: 8 });
  } else if (hy === 'pallu') {
    part(S([[h[0] - 62 * s, h[1] + 10 * s], [h[0] - 54 * s, h[1] - 52 * s], [h[0], h[1] - 70 * s], [h[0] + 54 * s, h[1] - 52 * s], [h[0] + 62 * s, h[1] + 10 * s], [h[0] + 40 * s, h[1] - 34 * s], [h[0] - 40 * s, h[1] - 34 * s]]), c, { shadow: 6 });
    part(S([[h[0] - 78 * s, h[1] + 30 * s], [h[0] - 70 * s, h[1] - 60 * s], [h[0], h[1] - 98 * s], [h[0] + 70 * s, h[1] - 60 * s], [h[0] + 78 * s, h[1] + 30 * s], [h[0] + 60 * s, h[1] - 40 * s], [h[0], h[1] - 66 * s], [h[0] - 60 * s, h[1] - 40 * s]]), C.pallu || C.top, { shadow: 10 });
  } else if (hy === 'turban') {
    part(S([[h[0] - 68 * s, h[1] - 8 * s], [h[0] - 66 * s, h[1] - 70 * s], [h[0], h[1] - 108 * s], [h[0] + 66 * s, h[1] - 70 * s], [h[0] + 68 * s, h[1] - 8 * s], [h[0], h[1] - 30 * s]]), C.trim, { shadow: 10 });
    for (let i = 0; i < 3; i++) stroke([[h[0] - 62 * s, h[1] - (24 + i * 24) * s], [h[0], h[1] - (44 + i * 26) * s], [h[0] + 62 * s, h[1] - (24 + i * 24) * s]], 'rgba(0,0,0,0.25)', 3 * s);
  }
  if (hy === 'cap') part(cutP([[h[0] - 56 * s, h[1] - 40 * s], [h[0] - 50 * s, h[1] - 84 * s], [h[0] + 50 * s, h[1] - 84 * s], [h[0] + 56 * s, h[1] - 40 * s]], 2), C.cap || C.top, { shadow: 8 });
}

// ───────────────────────────── FRONT ─────────────────────────────
export function person(x, y, s, look = {}, pose = {}, t = 0) {
  seedN = (look.seed || 1) * 13;
  const B = bodyOf(look), C = colOf(look), W8 = B.w, top = look.top || 'kurta', skirt = isSkirt(top);
  const lean = (pose.lean ?? 0) + (B.lean || 0), Pp = (dx, dy) => [x + dx * s, y + dy * s];
  const breath = Math.sin(t * 1.6 + (look.seed || 0)) * 2.5 * s;
  const neck = go(Pp(0, 0), 180 + lean, B.torso * s + breath), head = go(neck, 180 + lean + (pose.head || 0) * 0.4, B.neck * s);
  const shL = [neck[0] - B.sh * s, neck[1] + 26 * s], shR = [neck[0] + B.sh * s, neck[1] + 26 * s];
  const hipL = Pp(-B.hip, 0), hipR = Pp(B.hip, 0);
  const arm = (sh, a, side) => { const e = go(sh, side * a[0], B.ua * s), w = go(e, side * (a[0] + a[1]), B.fa * s), hd = go(w, side * (a[0] + a[1] + (a[2] || 0)), 30 * s); return [e, w, hd]; };
  const leg = (hp, a) => { const k = go(hp, a[0], B.th * s), an = go(k, a[0] + a[1], B.sn * s); return [k, an]; };
  const sway = pose.sway ?? 0;
  const [eL, wL, hL] = arm(shL, pose.armL || [8 + noise(t * 0.5, 2) * sway, 6], -1), [eR, wR, hR] = arm(shR, pose.armR || [8 + noise(t * 0.5, 4) * sway, 6], 1);
  const [kL, aL] = leg(hipL, pose.legL || [4, 0]), [kR, aR] = leg(hipR, pose.legR || [-4, 0]);
  const LW = 38 * W8 * s, AW = 22 * W8 * s;
  // back pieces
  hairBack(head, s, look, t, [shL, shR]);
  // legs + shoes
  if (!skirt || top === 'frock') {
    const lc = top === 'frock' ? C.skin : C.top2, lw = top === 'frock' ? 0.6 : 1;
    for (const [hp, k, an] of [[hipL, kL, aL], [hipR, kR, aR]]) { part(cutP(limb(hp, k, LW * lw, LW * 0.84 * lw)), lc); part(cutP(limb(k, an, LW * 0.84 * lw, LW * 0.68 * lw)), lc); }
  }
  for (const [an, d] of [[aL, -1], [aR, 1]]) part(cutP(ellPts(an[0] + d * 6 * s, an[1] + 16 * s, 40 * s * W8, 16 * s, 0, 18)), top === 'sari' || top === 'shawl' ? C.skin : C.shoe, { shadow: 6 });
  // the garment
  const hemY = { kurta: 180, shirt: 40, coat: 230, uniform: 30, vest: 30, salwar: 200, frock: 190 }[top];
  if (skirt && top !== 'frock') {
    const ank = Math.max(aL[1], aR[1]) - 6 * s, sw = noise(t * 0.8, 5) * 6 * s;
    part(S([[x - 52 * s, y - 50 * s], [x + 52 * s, y - 50 * s], [x + 76 * s, y + 80 * s], [x + 110 * s + sw, ank], [x, ank + 10 * s], [x - 110 * s + sw, ank], [x - 76 * s, y + 80 * s]]), C.top);
    ctx.save(); ctx.clip(S([[x - 52 * s, y - 50 * s], [x + 52 * s, y - 50 * s], [x + 76 * s, y + 80 * s], [x + 110 * s + sw, ank], [x, ank + 10 * s], [x - 110 * s + sw, ank], [x - 76 * s, y + 80 * s]]));
    stroke([[x - 140 * s, ank - 14 * s], [x, ank - 6 * s], [x + 140 * s, ank - 14 * s]], C.trim, 16 * s); ctx.restore();
    part(S([[shL[0] + 4 * s, shL[1] - 6 * s], [neck[0], neck[1] - 2 * s], [shR[0] - 4 * s, shR[1] - 6 * s], [x + 54 * s, y - 40 * s], [x - 54 * s, y - 40 * s]]), C.trim);   // blouse
    part(S([[shL[0] - 6 * s, shL[1] - 8 * s], [shL[0] + 40 * s, shL[1] - 14 * s], [x + 60 * s, y - 70 * s], [x + 66 * s, y + 10 * s], [x + 20 * s, y - 10 * s], [shL[0] + 8 * s, shL[1] + 60 * s]]), C.top, { shadow: 10 });   // pallu across
  } else if (top === 'frock') {
    part(S([[shL[0] + 2 * s, shL[1] - 6 * s], [neck[0], neck[1] - 4 * s], [shR[0] - 2 * s, shR[1] - 6 * s], [x + 50 * s, y - 30 * s], [x + 110 * s, y + hemY * s], [x, y + (hemY + 8) * s], [x - 110 * s, y + hemY * s], [x - 50 * s, y - 30 * s]]), C.top);
    stroke([[x - 100 * s, y + (hemY - 16) * s], [x, y + (hemY - 8) * s], [x + 100 * s, y + (hemY - 16) * s]], C.trim, 9 * s);
  } else {
    const flare = top === 'shirt' || top === 'uniform' || top === 'vest' ? 64 : 98;
    if (top === 'salwar') part(S([[x - 72 * s, y + 120 * s], [x + 72 * s, y + 120 * s], [x + 80 * s, y + 250 * s], [x - 80 * s, y + 250 * s]]), C.top2);
    part(S([[shL[0] - 4 * s, shL[1] - 6 * s], [neck[0], neck[1] - 4 * s], [shR[0] + 4 * s, shR[1] - 6 * s], [x + flare * s * W8, y + hemY * s], [x, y + (hemY + 8) * s], [x - flare * s * W8, y + hemY * s]]), top === 'coat' ? '#E8E6DE' : C.top);
    if (top === 'coat') { part(S([[neck[0] - 26 * s, neck[1] + 4 * s], [neck[0] + 26 * s, neck[1] + 4 * s], [x + 14 * s, y + hemY * s], [x - 14 * s, y + hemY * s]]), C.top, { shadow: 6 }); }
    if (top === 'uniform') { part(cutP([[x - 66 * s, y - 6 * s], [x + 66 * s, y - 6 * s], [x + 66 * s, y + 14 * s], [x - 66 * s, y + 14 * s]], 1), '#3A2A1C', { shadow: 4 }); dot(x, y + 4 * s, 6 * s, '#C9A24A'); }
    if (top === 'kurta' || top === 'salwar') stroke([[neck[0], neck[1] + 6 * s], [neck[0], neck[1] + 90 * s]], shade(C.top, -0.3), 3 * s);
    if (top === 'shirt' || top === 'uniform') for (let i = 0; i < 4; i++) dot(neck[0], neck[1] + (40 + i * 50) * s, 3.5 * s, shade(C.top, -0.35));
  }
  if (look.scarf || top === 'salwar') part(S([[shL[0] + 6 * s, shL[1] - 12 * s], [neck[0], neck[1] + 34 * s], [shR[0] - 6 * s, shR[1] - 12 * s], [shR[0] + 2 * s, shR[1] + 160 * s], [shR[0] - 30 * s, shR[1] + 160 * s], [neck[0] + 8 * s, neck[1] + 66 * s], [shL[0] + 30 * s, shL[1] + 160 * s], [shL[0] - 2 * s, shL[1] + 160 * s]]), C.trim, { shadow: 10 });
  if (top === 'shawl') part(S([[shL[0] - 16 * s, shL[1] - 14 * s], [neck[0], neck[1] - 10 * s], [shR[0] + 16 * s, shR[1] - 14 * s], [shR[0] + 24 * s, shR[1] + 120 * s], [neck[0], neck[1] + 170 * s], [shL[0] - 24 * s, shL[1] + 120 * s]]), C.pallu || C.trim, { shadow: 12 });
  // arms (in front of the body, like a pinned puppet), then sleeves
  const sleeve = top === 'vest' ? 0 : top === 'sari' || top === 'shawl' ? 0.35 : top === 'frock' ? 0.3 : top === 'coat' || top === 'uniform' ? 1.6 : 0.85;
  const scol = top === 'coat' ? '#E8E6DE' : top === 'sari' ? C.trim : C.top;
  for (const [sh, e, w, hd] of [[shL, eL, wL, hL], [shR, eR, wR, hR]]) {
    part(cutP(limb(sh, e, AW * 1.1, AW * 0.92)), C.skin); part(cutP(limb(e, w, AW * 0.92, AW * 0.7)), C.skin);
    if (sleeve > 0) { const se = sleeve > 1 ? w : [lerp(sh[0], e[0], Math.min(1, sleeve)), lerp(sh[1], e[1], Math.min(1, sleeve))]; part(cutP(limb(sh, sleeve > 1 ? e : se, AW * 1.45, AW * 1.25)), scol); if (sleeve > 1) part(cutP(limb(e, lerp(e[0], w[0], 0.85) !== undefined ? [lerp(e[0], w[0], 0.85), lerp(e[1], w[1], 0.85)] : w, AW * 1.25, AW * 1.05)), scol); }
    if (pose.hand === 'fist') part(cutP(ellPts(hd[0], hd[1] - 6 * s, 17 * s * W8, 17 * s * W8, 0, 14)), C.skin, { shadow: 6 });
    else part(cutP(ellPts((w[0] + hd[0]) / 2, (w[1] + hd[1]) / 2, 17 * s * W8, 22 * s * W8, Math.atan2(hd[0] - w[0], w[1] - hd[1]), 14)), C.skin, { shadow: 6 });
  }
  // neck + head
  part(cutP(limb([neck[0], neck[1] + 22 * s], go(neck, 180 + lean, 44 * s), 20 * s * W8, 20 * s * W8)), shade(C.skin, -0.08));
  if (look.ears !== false && look.hair !== 'pallu' && look.top !== 'shawl') for (const d of [-1, 1]) part(cutP(ellPts(head[0] + d * B.hr[0] * s, head[1] + 8 * s, 12 * s, 18 * s, 0, 12)), shade(C.skin, -0.06), { shadow: 6 });
  part(cutP(ellPts(head[0], head[1], B.hr[0] * s, B.hr[1] * s, rad(-(pose.head || 0) - lean), 30)), C.skin, { shadow: 14 });
  const fs = s * B.hr[0] / 60;
  eyesFront(head, fs, look, pose, t, look.seed || 1);
  dot(head[0], head[1] + 24 * fs, 4 * fs, shade(C.skin, -0.25));
  mouthFront(head, fs, look, pose, t, look.seed || 1);
  faceExtras(head, fs, look);
  hairFront(head, s, look, t);
  if (pose.brads !== false) for (const k of [shL, shR, eL, eR]) brad(k[0], k[1], 7 * s / 0.6);
  return { j: { neck, head, shL, shR, eL, eR, wL, wR, hL, hR, hipL, hipR, kL, kR, aL, aR, top: [head[0], head[1] - B.hr[1] * s] }, s };
}

// ───────────────────────────── SIDE (profile) ─────────────────────────────
export function side(x, y, s, look = {}, pose = {}, t = 0) {
  seedN = (look.seed || 1) * 17;
  const B = bodyOf(look), C = colOf(look), W8 = B.w, top = look.top || 'kurta', skirt = isSkirt(top) && top !== 'frock';
  const d = pose.dir || 1, gait = pose.gait || 'stand';
  const G = [...({ stand: [0, 0, 0, 0], walk: [24, 30, 1.0, 7], run: [40, 70, 1.7, 14], creep: [14, 26, 0.55, 3], tiptoe: [12, 18, 0.7, 4] }[gait] || [0, 0, 0, 0])];
  if (skirt) G[0] *= 0.55;
  const ph = pose.ph ?? t * TAU * G[2] * (pose.speed ?? 1);
  const X = (dx) => x + dx * d * s;
  const bob = -Math.abs(Math.cos(ph)) * G[3] * s;
  const lean = (pose.lean ?? (gait === 'run' ? 12 : gait === 'creep' ? 14 : 3)) + (B.lean || 0);
  const hip = [x, y + bob];
  const neck = go(hip, 180 - d * lean, B.torso * s), head = go(neck, 180 - d * (lean + (pose.head || 0) * 0.5), B.neck * s);
  const sh = [neck[0] - d * 6 * s, neck[1] + 26 * s];
  const legAt = (p) => { const a = Math.sin(p) * G[0], bend = Math.max(0, Math.sin(p + Math.PI / 2)) * G[1] + (gait === 'creep' ? 22 : 0); const k = go(hip, d * a, B.th * s), an = go(k, d * (a - bend), B.sn * s); return [k, an, a]; };
  const armAt = (p, o) => { const a = o ? o[0] : -Math.sin(p) * G[0] * 1.1 + (gait === 'run' ? 10 : 0), el = o ? o[1] : (gait === 'run' ? 70 : 12 + Math.max(0, -Math.sin(p)) * 20); const e = go(sh, d * a, B.ua * s), w = go(e, d * (a + el), B.fa * s), hd = go(w, d * (a + el), 26 * s); return [e, w, hd]; };
  const [kF, aF] = legAt(ph + Math.PI), [kN, aN] = legAt(ph);
  const [eF, wF, hF] = armAt(ph + Math.PI, pose.armF), [eN, wN, hN] = armAt(ph, pose.armN);
  const farC = (c) => shade(c, -0.22), LW = 36 * W8 * s, AW = 20 * W8 * s;
  const shoe = (an, col) => { const toe = [an[0] + d * 52 * s * W8, an[1] + 22 * s], heel = [an[0] - d * 18 * s, an[1] + 22 * s]; part(S([[heel[0], an[1] - 6 * s], [an[0] + d * 22 * s, an[1] + 2 * s], [toe[0], toe[1] - 8 * s], [toe[0] + d * 4 * s, toe[1] + 2 * s], [heel[0] - d * 4 * s, heel[1] + 2 * s]]), col, { shadow: 6 }); };
  const sw = noise(t * 0.9, 7) * 8 * s;
  // long hair / pallu behind
  if (look.hair === 'long' || look.hair === 'braid') part(S([[head[0] - d * 40 * s, head[1] - 50 * s], [head[0] - d * 70 * s, head[1]], [head[0] - d * (80 * s) + sw, head[1] + 200 * s], [head[0] - d * 30 * s + sw, head[1] + 210 * s], [head[0] - d * 10 * s, head[1] + 40 * s]]), C.hair, { shadow: 10 });
  if (look.hair === 'pallu' || top === 'shawl') part(S([[head[0] - d * 10 * s, head[1] - 90 * s], [head[0] + d * 40 * s, head[1] - 60 * s], [head[0] + d * 30 * s, head[1] + 60 * s], [sh[0] - d * 90 * s + sw, sh[1] + 180 * s], [sh[0] - d * 100 * s + sw, sh[1] + 60 * s], [head[0] - d * 74 * s, head[1] - 30 * s]]), C.pallu || C.top, { shadow: 12 });
  // far arm, far leg
  part(cutP(limb(sh, eF, AW, AW * 0.85)), farC(top === 'vest' ? C.skin : C.top)); part(cutP(limb(eF, wF, AW * 0.85, AW * 0.7)), farC(top === 'coat' || top === 'uniform' ? (top === 'coat' ? '#E8E6DE' : C.top) : C.skin)); part(cutP(ellPts(hF[0], hF[1], 15 * s, 18 * s, 0, 12)), farC(C.skin), { shadow: 6 });
  if (!skirt) { const lc = top === 'frock' ? C.skin : C.top2; part(cutP(limb(hip, kF, LW, LW * 0.84)), farC(lc)); part(cutP(limb(kF, aF, LW * 0.84, LW * 0.66)), farC(lc)); }
  shoe(aF, farC(skirt ? C.skin : C.shoe));
  // body
  const hem = { kurta: 175, shirt: 40, coat: 230, uniform: 30, vest: 30, salwar: 200, frock: 180 }[top];
  if (skirt) {
    const ank = Math.max(aF[1], aN[1]) - 4 * s, fl = Math.sin(ph) * 14 * s;
    part(S([[X(-50), y - 40 * s], [X(44), y - 40 * s], [X(70) + fl * d, ank], [X(0), ank + 8 * s], [X(-80) + fl * d, ank]]), C.top);
    ctx.save(); ctx.clip(S([[X(-50), y - 40 * s], [X(44), y - 40 * s], [X(70) + fl * d, ank], [X(0), ank + 8 * s], [X(-80) + fl * d, ank]])); stroke([[X(-120), ank - 12 * s], [X(120), ank - 12 * s]], C.trim, 14 * s); ctx.restore();
  } else if (top === 'salwar') part(S([[X(-50), y + 100 * s], [X(50), y + 100 * s], [aN[0] + d * 10 * s, aN[1] - 10 * s], [aF[0] - d * 10 * s, aF[1] - 10 * s]]), C.top2);
  const torsoCol = top === 'coat' ? '#E8E6DE' : skirt ? C.trim : C.top;
  if (!skirt) { part(cutP(limb(hip, kN, LW, LW * 0.84)), top === 'frock' ? C.skin : C.top2); part(cutP(limb(kN, aN, LW * 0.84, LW * 0.66)), top === 'frock' ? C.skin : C.top2); }
  shoe(aN, skirt ? C.skin : C.shoe);
  const hy = (hem ?? 0) * s, fl = gait === 'stand' ? 0 : Math.sin(ph) * 10 * s;
  const chest = [neck[0] + d * 40 * s, neck[1] + 70 * s], back = [neck[0] - d * 44 * s, neck[1] + 40 * s];
  part(S([[neck[0] - d * 24 * s, neck[1] - 4 * s], [neck[0] + d * 26 * s, neck[1] + 4 * s], chest, [x + d * 48 * s, y - 40 * s + bob], ...(skirt ? [] : [[x + d * (top === 'shirt' || top === 'uniform' || top === 'vest' ? 46 : 70) * s + fl, y + bob + hy], [x - d * (top === 'shirt' || top === 'uniform' || top === 'vest' ? 46 : 66) * s + fl, y + bob + hy]]), [x - d * 46 * s, y - 30 * s + bob], back]), torsoCol);
  if (skirt) part(S([[neck[0] - d * 30 * s, neck[1] - 6 * s], [neck[0] + d * 30 * s, neck[1]], [chest[0] + d * 6 * s, chest[1] + 20 * s], [x - d * 60 * s, y + 40 * s], [back[0] - d * 10 * s, back[1] + 20 * s]]), C.top, { shadow: 10 });   // pallu over the chest
  if (top === 'uniform') part(cutP([[X(-48), y - 8 * s + bob], [X(48), y - 8 * s + bob], [X(48), y + 12 * s + bob], [X(-48), y + 12 * s + bob]], 1), '#3A2A1C', { shadow: 4 });
  if (look.scarf) part(S([[neck[0] - d * 26 * s, neck[1]], [neck[0] + d * 30 * s, neck[1] + 10 * s], [neck[0] - d * 40 * s + sw, neck[1] + 150 * s], [neck[0] - d * 60 * s + sw, neck[1] + 140 * s]]), C.trim, { shadow: 8 });
  // neck, head (profile)
  part(cutP(limb([neck[0], neck[1] + 20 * s], go(neck, 180 - d * lean, 40 * s), 19 * s * W8, 19 * s * W8)), shade(C.skin, -0.08));
  const hs = s * B.hr[0] / 60, hx = head[0], hy2 = head[1];
  part(S([[hx - d * 56 * hs, hy2 - 10 * hs], [hx - d * 40 * hs, hy2 - 60 * hs], [hx + d * 10 * hs, hy2 - 72 * hs], [hx + d * 48 * hs, hy2 - 44 * hs], [hx + d * 56 * hs, hy2 - 6 * hs], [hx + d * 72 * hs, hy2 + 20 * hs], [hx + d * 52 * hs, hy2 + 30 * hs], [hx + d * 52 * hs, hy2 + 50 * hs], [hx + d * 34 * hs, hy2 + 70 * hs], [hx - d * 10 * hs, hy2 + 70 * hs], [hx - d * 44 * hs, hy2 + 40 * hs]]), C.skin, { shadow: 12 });
  // eye, brow, mouth (profile)
  const e = pose.eyes || 'open', bl = blink(t, look.seed || 1), ex = hx + d * 30 * hs, ey = hy2 - 4 * hs;
  if (e === 'closed' || bl > 0.6) stroke([[ex - d * 8 * hs, ey], [ex + d * 6 * hs, ey + 2 * hs]], '#2A1A14', 3 * hs);
  else { const wide = e === 'wide'; oval(ex, ey, (wide ? 9 : 7) * hs, (wide ? 10 : 7) * hs * (1 - bl), '#F4EEDC'); dot(ex + d * (2 + (pose.look ?? 0) * 3) * hs, ey + hs, (wide ? 3.4 : 4.4) * hs, '#16121A'); }
  const br = pose.brows || (e === 'wide' ? 'fear' : 'calm');
  stroke([[ex - d * 12 * hs, ey - (br === 'fear' ? 18 : 15) * hs], [ex + d * 10 * hs, ey - (br === 'fear' ? 24 : br === 'angry' ? 10 : 17) * hs]], shade(C.hair, -0.2), 4.5 * hs);
  const m = pose.talk ? mouthK(t, look.seed || 1) : pose.mouth === 'scream' ? 1 : pose.mouth === 'open' ? 0.5 : 0;
  if (m > 0.05) oval(hx + d * 40 * hs, hy2 + 44 * hs, 7 * hs, (2 + 10 * m) * hs, '#3A1414'); else stroke([[hx + d * 30 * hs, hy2 + 44 * hs], [hx + d * 46 * hs, hy2 + 43 * hs]], '#3A1A14', 3 * hs);
  if (look.beard === 'moustache' || look.beard === 'beard') part(S([[hx + d * 30 * hs, hy2 + 34 * hs], [hx + d * 56 * hs, hy2 + 32 * hs], [hx + d * 50 * hs, hy2 + 40 * hs], [hx + d * 30 * hs, hy2 + 40 * hs]]), C.beardCol || C.hair, { shadow: 3, edge: 1 });
  if (look.beard === 'beard') part(S([[hx - d * 10 * hs, hy2 + 30 * hs], [hx + d * 50 * hs, hy2 + 46 * hs], [hx + d * 36 * hs, hy2 + 86 * hs], [hx - d * 6 * hs, hy2 + 76 * hs]]), C.beardCol || C.hair, { shadow: 4, edge: 1 });
  if (look.glasses) { ctx.save(); ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = 3 * hs; ctx.beginPath(); ctx.arc(ex + d * 2 * hs, ey, 12 * hs, 0, TAU); ctx.moveTo(ex - d * 10 * hs, ey); ctx.lineTo(hx - d * 20 * hs, ey - 4 * hs); ctx.stroke(); ctx.restore(); }
  if (look.bindi) dot(hx + d * 44 * hs, hy2 - 26 * hs, 3.5 * hs, '#B0201A');
  // ear + hair (profile)
  const hstyle = look.hair || 'short';
  if (!['pallu'].includes(hstyle) && top !== 'shawl') part(cutP(ellPts(hx - d * 6 * hs, hy2 + 6 * hs, 11 * hs, 17 * hs, 0, 12)), shade(C.skin, -0.06), { shadow: 6 });
  if (hstyle === 'short' || hstyle === 'side' || hstyle === 'cap' || hstyle === 'curly') part(S([[hx - d * 58 * hs, hy2 + 10 * hs], [hx - d * 50 * hs, hy2 - 54 * hs], [hx + d * 6 * hs, hy2 - 80 * hs], [hx + d * 50 * hs, hy2 - 52 * hs], [hx + d * 40 * hs, hy2 - 34 * hs], [hx - d * 10 * hs, hy2 - 40 * hs], [hx - d * 30 * hs, hy2 - 10 * hs], [hx - d * 40 * hs, hy2 + 20 * hs]]), C.hair, { shadow: 8 });
  else if (hstyle === 'bald') part(S([[hx - d * 58 * hs, hy2 + 8 * hs], [hx - d * 52 * hs, hy2 - 30 * hs], [hx - d * 36 * hs, hy2 - 4 * hs], [hx - d * 40 * hs, hy2 + 24 * hs]]), C.hair, { shadow: 4 });
  else if (['bun', 'braid', 'long'].includes(hstyle)) { part(S([[hx - d * 60 * hs, hy2 + 30 * hs], [hx - d * 54 * hs, hy2 - 50 * hs], [hx + d * 4 * hs, hy2 - 80 * hs], [hx + d * 48 * hs, hy2 - 50 * hs], [hx + d * 36 * hs, hy2 - 36 * hs], [hx - d * 20 * hs, hy2 - 30 * hs], [hx - d * 30 * hs, hy2 + 20 * hs]]), C.hair, { shadow: 8 }); if (hstyle === 'bun') part(cutP(ellPts(hx - d * 62 * hs, hy2 - 30 * hs, 26 * hs, 24 * hs, 0, 14)), C.hair, { shadow: 6 }); }
  else if (hstyle === 'pallu' || top === 'shawl') part(S([[hx - d * 64 * hs, hy2 + 50 * hs], [hx - d * 62 * hs, hy2 - 54 * hs], [hx + d * 6 * hs, hy2 - 90 * hs], [hx + d * 52 * hs, hy2 - 56 * hs], [hx + d * 40 * hs, hy2 - 40 * hs], [hx - d * 16 * hs, hy2 - 50 * hs], [hx - d * 34 * hs, hy2 + 50 * hs]]), C.pallu || C.top, { shadow: 10 });
  else if (hstyle === 'turban') part(S([[hx - d * 64 * hs, hy2 - 4 * hs], [hx - d * 60 * hs, hy2 - 70 * hs], [hx + d * 10 * hs, hy2 - 104 * hs], [hx + d * 58 * hs, hy2 - 58 * hs], [hx + d * 50 * hs, hy2 - 30 * hs], [hx - d * 30 * hs, hy2 - 20 * hs]]), C.trim, { shadow: 10 });
  if (hstyle === 'cap') part(cutP([[hx - d * 50 * hs, hy2 - 44 * hs], [hx - d * 44 * hs, hy2 - 86 * hs], [hx + d * 40 * hs, hy2 - 84 * hs], [hx + d * 50 * hs, hy2 - 44 * hs]], 2), C.cap || C.top, { shadow: 8 });
  // near arm on top
  const nearSleeve = top === 'vest' ? null : top === 'coat' ? '#E8E6DE' : skirt ? C.trim : C.top;
  part(cutP(limb(sh, eN, AW, AW * 0.85)), nearSleeve || C.skin); part(cutP(limb(eN, wN, AW * 0.85, AW * 0.7)), top === 'coat' ? '#E8E6DE' : top === 'uniform' ? C.top : C.skin);
  part(cutP(ellPts(hN[0], hN[1], 15 * s * W8, 18 * s * W8, 0, 12)), C.skin, { shadow: 6 });
  if (pose.brads !== false) for (const k of [sh, eN, hip, kN]) brad(k[0], k[1], 7 * s / 0.6);
  return { j: { neck, head, sh, eN, wN, hN, eF, wF, hF, hip, kN, aN, kF, aF, top: [hx, hy2 - 72 * hs] }, s, d };
}

// ───────────────────────────── CLOSE-UP face ─────────────────────────────
/** a big head and shoulders, the face's centre at (cx, cy), s = 1 is a face ~ 410 px wide. o: the pose fields
 *  (eyes, look, lookY, brows, mouth, talk) plus sweat (0..1), tear, turn (-1..1: a three-quarter turn) */
export function face(cx, cy, s, look = {}, o = {}, t = 0) {
  seedN = (look.seed || 1) * 19;
  const C = colOf(look), tn = o.turn || 0, hy = look.hair || 'short', K = (dx, dy) => [cx + dx * s, cy + dy * s];
  // shoulders + clothes
  const topC = look.top === 'coat' ? '#E8E6DE' : look.top === 'sari' ? C.top : C.top;
  if (hy === 'long' || hy === 'braid') part(S([K(-230, -60), K(230, -60), K(270, 520), K(-270, 520)]), C.hair, { shadow: 20 });
  if (hy === 'pallu' || look.top === 'shawl') part(S([K(-280, -80), K(0, -330), K(280, -80), K(380, 700), K(-380, 700)]), C.pallu || C.top, { shadow: 24 });
  part(cutP([K(-460, 900), K(-400, 350), K(-180, 240), K(180, 240), K(420, 330), K(500, 900)], 4), topC, { shadow: 24 });
  if (look.top === 'sari') { const pl = cutP([K(-460, 900), K(-400, 350), K(-200, 250), K(240, 600), K(60, 900)], 3); part(pl, shade(C.top, -0.18), { shadow: 16 }); ctx.save(); ctx.clip(pl); stroke([K(-200, 250), K(240, 600)], C.trim, 26 * s); ctx.restore(); }
  if (look.top === 'coat') part(cutP([K(-90, 250), K(90, 250), K(40, 900), K(-40, 900)], 4), C.top, { shadow: 10 });
  if (look.scarf) part(cutP([K(-200, 250), K(200, 250), K(240, 330), K(0, 400), K(-240, 330)], 4), C.trim, { shadow: 14 });
  part(cutP([K(-70, 260), K(80, 260), K(70, 130), K(-60, 130)], 2), shade(C.skin, -0.12), { shadow: 10 });
  // ears, head
  for (const d of [-1, 1]) if (hy !== 'pallu' && look.top !== 'shawl') part(cutP(ellPts(cx + (d * 205 - tn * 30) * s, cy + 20 * s, 36 * s, 60 * s, 0, 20)), shade(C.skin, -0.1), { shadow: 12 });
  part(cutP(ellPts(cx, cy, 205 * s, 250 * s, 0, 48), 2), C.skin, { shadow: 26 });
  // eyes
  const bl = o.blink === false ? 0 : blink(t, look.seed || 1), e = o.eyes || 'open', lx = o.look || 0, ly = o.lookY || 0;
  for (const d of [-1, 1]) {
    const ex = cx + (d * 80 + tn * 30) * s, ey = cy + 10 * s, wide = e === 'wide', ry = (wide ? 46 : e === 'squint' ? 16 : 38) * (1 - bl);
    if (e === 'blank') { piece(P(ellPts(ex, ey, 50 * s, 34 * s, 0, 30), 60 + d, 1.2), '#EEF2FF', { shadow: 6 }); continue; }
    if (e === 'closed' || bl > 0.7) { stroke([[ex - 46 * s, ey], [ex, ey + 12 * s], [ex + 46 * s, ey]], '#2A1A14', 7 * s); }
    else {
      piece(P(ellPts(ex, ey, 52 * s, ry * s, 0, 30), 60 + d, 1.2), '#F4EEDC', { shadow: 6, sx: 2, sy: 3 });
      ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, 52 * s, Math.max(1, ry * s), 0, 0, TAU); ctx.clip();
      dot(ex + lx * 26 * s, ey + 2 * s + ly * 14 * s, (wide ? 12 : 17) * s, '#16121A'); dot(ex + lx * 26 * s + 5 * s, ey - 5 * s, 4 * s, '#FFFFFF'); ctx.restore();
    }
    const br = o.brows || (wide ? 'fear' : 'calm');
    const inY = br === 'fear' || br === 'sad' ? -86 : br === 'angry' ? -48 : -64, outY = br === 'fear' ? -64 : br === 'sad' ? -56 : br === 'angry' ? -78 : -70;
    piece(P([[ex - d * 50 * s, ey + inY * s], [ex + d * 48 * s, ey + outY * s], [ex + d * 46 * s, ey + (outY + 14) * s], [ex - d * 48 * s, ey + (inY + 14) * s]].map((p) => (d < 0 ? p : p)), 63 + d, 1), look.body === 'old' || look.body === 'oldw' ? '#8A8278' : '#2A1A14', { shadow: 6 });
  }
  // nose, mouth
  piece(P([K(4 + tn * 30, 30), K(34 + tn * 30, 100), K(6 + tn * 30, 112), K(-22 + tn * 30, 104)], 66, 1.5), shade(C.skin, -0.16), { shadow: 10, sx: -4, sy: 6 });
  const mx = cx + (6 + tn * 30) * s, my = cy + 168 * s, m = o.talk ? mouthK(t, look.seed || 1) : { closed: 0, open: 0.5, scream: 1, smile: -1, grin: -2 }[o.mouth || 'closed'] ?? 0;
  if (m === -1) stroke([[mx - 50 * s, my - 8 * s], [mx, my + 16 * s], [mx + 50 * s, my - 8 * s]], '#3A1A14', 9 * s);
  else if (m === -2) { piece(S([[mx - 110 * s, my - 30 * s], [mx, my + 80 * s], [mx + 110 * s, my - 30 * s], [mx, my + 20 * s]]), '#1A0808', { shadow: 4 }); }
  else if (m < 0.08) stroke([[mx - 40 * s, my], [mx, my + 6 * s], [mx + 40 * s, my]], '#3A1A14', 8 * s);
  else { piece(P(ellPts(mx, my, (30 + 16 * m) * s, (10 + 50 * m) * s, 0, 24), 67, 1.5), '#3A1414', { shadow: 6 }); if (m > 0.5) piece(P([[mx - 30 * s, my - (10 + 40 * m) * s], [mx + 30 * s, my - (10 + 40 * m) * s], [mx + 26 * s, my - (2 + 40 * m) * s], [mx - 26 * s, my - (2 + 40 * m) * s]], 68, 0.6), '#EDE4D0', { shadow: 0 }); }
  // beard, glasses, bindi
  if (look.beard === 'moustache' || look.beard === 'beard') piece(S([K(-80 + tn * 30, 140), K(0 + tn * 30, 118), K(80 + tn * 30, 140), K(60 + tn * 30, 154), K(0 + tn * 30, 140), K(-60 + tn * 30, 154)]), C.beardCol || C.hair, { shadow: 8 });
  if (look.beard === 'beard') piece(S([K(-196, 40), K(-140, 220), K(0, 300), K(140, 220), K(196, 40), K(170, 230), K(0, 340), K(-170, 230)]), C.beardCol || C.hair, { shadow: 10 });
  if (look.beard === 'stubble') { ctx.save(); ctx.globalAlpha = 0.1; oval(cx, cy + 196 * s, 120 * s, 56 * s, C.hair); ctx.restore(); }
  if (look.glasses) { ctx.save(); ctx.strokeStyle = '#141414'; ctx.lineWidth = 9 * s; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + (d * 80 + tn * 30) * s, cy + 10 * s, 64 * s, 0, TAU); ctx.stroke(); } ctx.restore(); }
  if (look.bindi) dot(cx + tn * 30 * s, cy - 90 * s, 13 * s, '#B0201A');
  // hair on top
  if (hy === 'short' || hy === 'side' || hy === 'cap' || hy === 'curly') piece(P([K(-220, -10), K(-210, -170), K(-120, -260), K(20, -290), K(160, -250), K(225, -120), K(215, -20), K(170, -120), K(60, -150), K(-40, -130), K(-150, -140), K(-190, -60)].map(([a, b]) => (hy === 'side' ? [2 * cx - a, b] : [a, b])), 57, 4), C.hair, { shadow: 18 });
  else if (hy === 'bald') { for (const d of [-1, 1]) piece(P([K(d * 215, 20), K(d * 205, -110), K(d * 160, -60), K(d * 170, 40)], 57 + d, 3), C.hair, { shadow: 10 }); }
  else if (hy === 'pallu' || look.top === 'shawl') piece(P([K(-240, 120), K(-230, -160), K(0, -320), K(230, -160), K(240, 120), K(200, -100), K(0, -200), K(-200, -100)], 58, 4), C.pallu || C.top, { shadow: 18 });
  else if (hy === 'turban') piece(P([K(-240, -40), K(-230, -230), K(0, -360), K(230, -230), K(240, -40), K(0, -120)], 59, 4), C.trim, { shadow: 18 });
  else piece(P([K(-215, 60), K(-210, -170), K(0, -280), K(210, -170), K(215, 60), K(170, -110), K(10, -170), K(-170, -110)], 56, 4), C.hair, { shadow: 18 });
  if (hy === 'cap') piece(P([K(-200, -150), K(-180, -300), K(180, -300), K(200, -150)], 61, 3), C.cap || C.top, { shadow: 14 });
  // sweat drop, tear
  if (o.sweat) { const k = clamp(o.sweat), yy = cy - 40 * s + ((t * 30) % 120) * s * k; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 6; ctx.fillStyle = '#CFE3EA'; ctx.beginPath(); ctx.moveTo(cx - 175 * s, yy - 30 * s); ctx.quadraticCurveTo(cx - 160 * s, yy, cx - 168 * s, yy + 10 * s); ctx.arc(cx - 175 * s, yy + 8 * s, 9 * s, 0.2, Math.PI - 0.2); ctx.closePath(); ctx.fill(); ctx.restore(); }
  return { j: { eyeL: K(-80, 10), eyeR: K(80, 10), mouth: [mx, my], chin: K(0, 250), shL: K(-400, 350), shR: K(420, 330) }, s };
}
