// "Raat Ka Niyam #2 · Khaali Sadak" (a LONG video, 16:9). The same engine and kit as the Short; only the framing
// changes: W = 1920, H = 1080, the floor line GY = 80% down. Shots hold a little longer than in a Short (the long
// channels cut every 8-13 s; we cut every 3-6 s and keep the camera moving).
// Shot fields: see main.js. cue() types: see tools/mix.py.
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob, sm, rnd, noise, TAU, depth, soft } from './core/lib.js';
import { L, Le, At } from './core/timing.js';
import { person, side, face, standY } from './core/rig.js';
import * as K from './core/cast.js';
import * as G from './core/creatures.js';
import * as Sets from './core/sets.js';
import { lantern, truck, nimbu, bulb } from './core/props.js';
import { fog, motes, groundMist } from './core/fx.js';
import { lamp, night, beam } from './core/light.js';
import { piece, P, S, box, stroke, oval, dot } from './core/paper.js';

const BALWANT = K.DRIVER, CHHOTU = { ...K.CLEANER, seed: 21 };
const BABA = { ...K.SHOPKEEPER, body: 'old', beard: 'beard', seed: 22, col: { ...K.SHOPKEEPER.col, beardCol: '#E4E0D8', skin: '#A87450' } };
const on = (x, y, z, sy = H / 2, sx = W / 2) => [x + (W / 2 - sx) / z, y + (H / 2 - sy) / z, z];
const back = (col = '#141828') => piece(P([[-3000, -2000], [W + 3000, -2000], [W + 3000, H + 2000], [-3000, H + 2000]], 5, 0), col, { shadow: 0, tex: 0.6, edge: 0 });
const WAVE = (t) => [[12, 8], [150 + Math.sin(t * 5) * 14, 18 + Math.sin(t * 5 + 1) * 10]];

/** the woman in white, waving with her lantern in the other hand */
function woman(x, y, s, t, o = {}) {
  G.ghostLight(x, y - 300 * s, 900 * s, o.glow ?? 0.55);
  const r = G.chudail(x, y, s, { arms: o.arms || WAVE(t), hair: o.hair || 0 }, t);
  lantern(r.j.wL[0] - 4 * s, r.j.wL[1] - 6 * s, 0.9 * s, { light: 900 * s / 0.5, k: 0.8 }, t);
  return r;
}
/** inside the cab, seen through the windscreen: Balwant drives (left), Chhotu beside him; road lights sweep across */
function cabFront(t, o = {}) {
  night('#0C0E1C', 1);
  back('#16120F');
  piece(P([[W * 0.08, 110], [W * 0.92, 110], [W * 0.9, 560], [W * 0.1, 560]], 11, 3), '#1C2440', { shadow: 10 });   // the rear window: night sky
  piece(P([[W * 0.08, 470], [W * 0.92, 450], [W * 0.9, 560], [W * 0.1, 560]], 15, 6), '#0E1220', { shadow: 0, edge: 0 });   // dark land through it
  for (const sx of [W * 0.33, W * 0.67]) {   // seat backs: rounded, with a stitched seam, so they read as seats
    piece(S([[sx - 250, 900], [sx - 240, 470], [sx - 180, 400], [sx + 180, 400], [sx + 240, 470], [sx + 250, 900]]), '#2E1C1A', { shadow: 18, tex: 0.5 });
    stroke([[sx - 190, 880], [sx - 180, 480], [sx + 180, 480], [sx + 190, 880]], 'rgba(0,0,0,0.35)', 5);
  }
  const s = 0.95, hipY = 960;
  const b = person(W * 0.33, hipY, s, BALWANT, { armL: [24, -150], armR: [24, -150], eyes: 'open', brows: 'angry', blink: o.bBlink, ...(o.b || {}) }, t);
  const c = person(W * 0.67, hipY, s, CHHOTU, { armL: [10, 8], armR: [10, 8], ...(o.c || {}) }, t);
  piece(P([[-400, 840], [W + 400, 830], [W + 400, H + 400], [-400, H + 400]], 12, 4), '#3A2E28', { shadow: 22 });   // the dashboard
  for (let i = 0; i < 3; i++) { oval(W * 0.5 + (i - 1) * 70, 900, 22, 22, '#141418'); oval(W * 0.5 + (i - 1) * 70, 900, 14, 14, i === 1 ? '#C8E880' : '#E8C080'); }
  lamp(W * 0.5, 920, 600, { col: [255, 200, 120], k: 0.5, glow: false });
  ctx.save(); ctx.lineWidth = 34; ctx.strokeStyle = '#141416'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
  ctx.beginPath(); ctx.ellipse(W * 0.33, 780 + Math.sin(t * 1.3) * 3, 230, 90, Math.sin(t * 0.9) * 0.04, 0, TAU); ctx.stroke(); ctx.restore();
  const sw = Math.sin(t * 2.2) * 0.16; ctx.save(); ctx.translate(W * 0.5, 60); ctx.rotate(sw); nimbu(0, 0, 0.9, 0); ctx.restore();
  // road lights passing over them (a lamp that slides across every few seconds), and the dash glow
  const pass = ((t * (o.speed ?? 0.33)) % 1);
  if (o.pass !== false) lamp(lerp(-600, W + 600, pass), 260, 900, { col: [255, 210, 150], k: 0.75 * Math.sin(pass * Math.PI), glow: false });
  lamp(W * 0.5, 1300, 1500, { col: 'cool', k: o.cool ?? 0.35, glow: false });
  // the dashboard glow from below, on each face (a cab at night: warm, low, enough to read them)
  for (const fx of [W * 0.33, W * 0.67]) lamp(fx, 640, 620, { col: [255, 190, 120], k: o.face ?? 0.62, glow: false, flick: 1 });
  // the windscreen frame, near the lens
  depth(1.25, () => { for (const side of [-1, 1]) piece(P(side < 0 ? [[-400, -200], [W * 0.05, -200], [-80, H + 200], [-400, H + 200]] : [[W + 400, -200], [W * 0.95, -200], [W + 80, H + 200], [W + 400, H + 200]], 13 + side, 3), '#0C0A0A', { shadow: 24 }); });
  return { b, c };
}
/** the view through the windscreen; k = how close the woman is (0 = far, 1 = here), side: -1 left verge, 0 the middle */
function pov(t, o = {}) {
  return Sets.cab(t, { nk: 0.8, speed: o.speed ?? 1, wheel: false, road: (vx, vy, bot) => {
    if (o.k == null) return;
    const k = clamp(o.k), e = k * k, x = vx + (o.side ?? 1) * lerp(30, 980, e) * (o.side === 0 ? 0 : 1), y = lerp(vy + 6, bot + 380, e), s = lerp(0.03, 0.9, e);
    woman(x, y - 452 * s, s, t, { arms: o.arms, hair: o.hair, glow: 0.4 + 0.3 * e });
  } });
}
/** the truck on the highway in profile, its lights on; the world slides past at `speed` px/s */
function truckRun(t, o = {}) {
  const front = Sets.highway(t, { speed: o.speed ?? 900, moon: false, nk: 0.8 });
  const GY = Sets.floorY();
  truck(o.x ?? W * 0.5, GY + 80, o.s ?? 0.9, { lights: true, moving: true, cabin: true, tail: true, len: 1700 }, t);
  return front;
}
/** a truck's door window, close, with a handprint on the outside of the glass */
function truckWindow(t, k = 1) {
  night('#141828');
  back('#1A1E30');
  piece(P([[-600, 120], [W + 600, 100], [W + 600, H + 300], [-600, H + 300]], 21, 3), '#E2B23A', { shadow: 24 });
  piece(P([[200, 200], [W - 260, 190], [W - 300, 820], [240, 830]], 22, 3), '#1A2030', { shadow: 8, tex: 0.3 });   // the glass
  ctx.save(); ctx.globalAlpha = 0.12; piece(P([[300, 210], [700, 210], [420, 820], [260, 820]], 23, 2), '#FFFFFF', { shadow: 0, edge: 0 }); ctx.restore();
  if (k > 0) {   // the print: a pale palm and five long thin fingers, smudged
    ctx.save(); ctx.globalAlpha = 0.6 * k;
    const x = 1060, y = 600;
    piece(S([[x - 90, y + 40], [x - 100, y - 60], [x, y - 100], [x + 100, y - 60], [x + 90, y + 50], [x, y + 110]]), '#DDE4EE', { shadow: 0, tex: 0.8, edge: 0 });
    // a thumb low on the side, four long fingers close together and slightly spread, each with two knuckle bumps
    const F = [[-1.05, 175, -70, 30], [-0.3, 300, -66, -40], [-0.1, 345, -22, -60], [0.1, 330, 22, -58], [0.3, 285, 64, -40]];   // angle, length, base dx, dy
    for (const [a, L, dx, dy] of F) {
      const bx = x + dx, by = y + dy;
      const tx = bx + Math.sin(a) * L, ty = by - Math.cos(a) * L, nx = Math.cos(a), ny = Math.sin(a);
      const w0 = 22, w1 = 12, k1 = 0.38, k2 = 0.7, kx = (f) => bx + (tx - bx) * f, ky = (f) => by + (ty - by) * f;
      piece(S([[bx - nx * w0, by - ny * w0], [kx(k1) - nx * (w0 - 2), ky(k1) - ny * (w0 - 2)], [kx(k2) - nx * (w1 + 3), ky(k2) - ny * (w1 + 3)], [tx - nx * w1, ty - ny * w1], [tx + Math.sin(a) * 12, ty - Math.cos(a) * 12],
        [tx + nx * w1, ty + ny * w1], [kx(k2) + nx * (w1 + 3), ky(k2) + ny * (w1 + 3)], [kx(k1) + nx * (w0 - 2), ky(k1) + ny * (w0 - 2)], [bx + nx * w0, by + ny * w0]]), '#DDE4EE', { shadow: 0, tex: 0.8, edge: 0 });
    }
    ctx.restore();
  }
  lamp(W * 0.5, -100, 1500, { k: 0.85, flick: 4 });
}

export function buildShots() {
  const GY = Sets.floorY(), shots = [], cues = [];
  const cue = (t, type, o = {}) => cues.push({ t: Math.max(0, t), type, ...o });
  const shot = (i, draw, o = {}) => shots.push({ id: `L${i}`, at: i === 0 ? 0 : L(i) - 0.12, draw, ...o });
  const shotAt = (id, at, draw, o = {}) => shots.push({ id, at, draw, ...o });
  const span = (i, j) => L(j + 1) - L(i);

  // 0 · the rule: a woman in white at the edge of an empty highway, waving her lantern into the headlights
  shot(0, (lt, d, t) => {
    const front = Sets.highway(t, { nk: 0.8, moon: false });
    beam(-200, GY - 40, -4, 2600, 9, { k: 0.9 });
    woman(1240, standY(GY + 40, 0.62), 0.62, t);
    fog(t, { y: GY - 60, a: 0.3, h: 180, x0: -400, x1: W + 400 });
    front();
  }, { move: [[W / 2, H / 2, 1.0], on(1240, 560, 1.4, 470)], note: 'hook: the rule + the ghost at 0 s' });
  cue(0, 'wind', { dur: 7, gain: 0.5 }); cue(0.1, 'riser', { dur: 3, gain: 0.35 });
  // 1 · from the cab: she slides past the window
  shot(1, (lt, d, t) => pov(t, { k: sm(seg(lt, 0, d + 0.6)), side: 1 }), { move: [[W / 2, H / 2, 1.0], [W / 2, H / 2 - 10, 1.05]], tr: 'cut' });
  cue(L(1), 'rumble', { dur: 4, gain: 0.5 });
  // 2 · the truck on the night road (title card)
  shot(2, (lt, d, t) => truckRun(t), { move: [[W / 2 - 100, H / 2 + 40, 1.08], [W / 2 + 60, H / 2, 1.0]], tr: 'dip' });
  cue(L(2), 'rumble', { dur: span(2, 2) + 0.5, gain: 0.45 }); cue(L(2) - 0.1, 'whoosh', { gain: 0.5 });

  // 3 · Balwant: twenty years on these roads
  shot(3, (lt, d, t) => cabFront(t, { c: { eyes: 'open', look: 0.5 } }), { move: [on(W * 0.33, 480, 1.7, 460), on(W * 0.33, 480, 1.85, 460)], tr: 'dissolve' });
  // 4 · and Chhotu, the new cleaner
  shot(4, (lt, d, t) => cabFront(t, { c: { mouth: 'smile', look: -0.6, head: -6 } }), { move: [on(W * 0.67, 480, 1.85, 460), on(W * 0.67, 480, 1.7, 460)], tr: 'cut' });

  // 5 · the old dhaba: the truck pulls in
  shot(5, (lt, d, t) => {
    const front = Sets.dhaba(t, { x: 1240, name: 'पुराना ढाबा' });
    truck(lerp(-200, 260, eo(clamp(lt / 2.6))), GY + 60, 0.75, { lights: true, tail: true, cabin: true, moving: lt < 2.6 }, t);
    front();
  }, { move: [on(900, 640, 1.2), [W / 2, H / 2, 1.0]], tr: 'dissolve' });
  cue(L(5), 'rumble', { dur: 3, gain: 0.4 }); cue(L(5), 'crickets', { dur: 18, gain: 0.3 });
  // 6 · Baba leans to Chhotu
  shot(6, (lt, d, t) => {
    const front = Sets.dhaba(t, { x: 1500 });
    person(820, standY(GY + 20, 0.82, BABA), 0.82, BABA, { head: 10, lean: 6, talk: lt > d * 0.6, look: 0.6, armR: [30, 40] }, t);
    person(1160, standY(GY + 20, 0.8), 0.8, CHHOTU, { look: -0.6, mouth: 'smile' }, t);
    front();
  }, { move: [on(990, 480, 1.35), on(990, 470, 1.5)], tr: 'cut' });
  // 7-8 · "Beta, aaj amavas hai. Raste mein koi haath dikhaye, toh rukna mat."
  shot(7, (lt, d, t) => {
    back('#1C1610'); night('#140E0C');
    face(W * 0.5, 560, 0.95, BABA, { talk: true, brows: 'sad', look: 0.4 }, t);
    lamp(W * 0.8, 900, 1300, { col: 'fire', flick: 9, k: 1.1 }); lamp(W * 0.1, 200, 700, { col: 'cool', k: 0.2, glow: false });
  }, { move: [[W / 2, 560, 1.0], [W / 2 - 40, 520, 1.25]], tr: 'cut' });
  // 9 · Chhotu laughs it off
  shot(9, (lt, d, t) => {
    back('#1C1610'); night('#140E0C');
    face(W * 0.5, 560, 0.95, CHHOTU, { mouth: lt > 0.2 ? 'open' : 'smile', eyes: 'squint', look: -0.4 }, t);
    lamp(W * 0.8, 900, 1300, { col: 'fire', flick: 9, k: 1.1 });
  }, { move: [[W / 2, 540, 1.05], [W / 2, 550, 1.1]], tr: 'cut' });
  // 10 · Balwant says nothing; he finishes his tea
  shot(10, (lt, d, t) => {
    const front = Sets.dhaba(t, { x: 600 });
    const s = 0.85, r = person(1250, standY(GY + 30, s), s, BALWANT, { armR: [20, 150 * sm(seg(lt, 0.6, 1.6)) - 20 * sm(seg(lt, 2.6, 3.4))], eyes: lt > 1.2 && lt < 2.4 ? 'closed' : 'open', look: -0.4 }, t);
    piece(P([[-14, -30], [14, -30], [11, 10], [-11, 10]].map(([a, b]) => [r.j.hR[0] + a, r.j.hR[1] + b - 20]), 31, 1), '#D8C8A0', { shadow: 6 });
    front();
  }, { move: [on(1250, 420, 1.45), on(1250, 410, 1.6)], tr: 'dissolve' });

  // 11 · midnight: back on the road
  shot(11, (lt, d, t) => truckRun(t, { x: W * 0.4 }), { move: [[W * 0.35, H / 2, 1.15], [W * 0.5, H / 2 - 20, 1.0]], tr: 'dip', trDur: 0.7 });
  cue(L(11), 'rumble', { dur: span(11, 14) + 0.6, gain: 0.4 });
  // 12 · only darkness ahead
  shot(12, (lt, d, t) => pov(t, {}), { move: [[W / 2, H / 2, 1.0], [W / 2, H / 2 - 20, 1.08]], tr: 'cut' });
  // 13 · and the two yellow lines of the headlights: low and close on the truck's nose
  shot(13, (lt, d, t) => truckRun(t, { x: W * 0.32, s: 1.4 }), { move: [on(W * 0.32 + 460, GY - 150, 1.5), on(W * 0.32 + 700, GY - 120, 1.35)], tr: 'cut' });
  // 14 · Chhotu getting sleepy; Balwant wide awake
  shot(14, (lt, d, t) => cabFront(t, { c: { eyes: lt > 1 ? 'closed' : 'squint', head: 14 * sm(seg(lt, 0.5, 2.5)), lean: 4 } }), { move: [[W / 2, 500, 1.15], [W / 2 + 60, 500, 1.25]], tr: 'dissolve' });

  // 15 · then, at the side of the road, a woman
  shot(15, (lt, d, t) => pov(t, { k: 0.15 + 0.3 * lt / d, side: 1 }), { move: [[W / 2, H / 2, 1.0], on(W / 2 + 180, 360, 1.5, 420)], tr: 'cut' });
  cue(L(15), 'sting', { gain: 0.45 });
  // 16 · white sari, a lantern in her hand
  shot(16, (lt, d, t) => {
    const front = Sets.highway(t, { nk: 0.8, moon: false });
    beam(-200, GY - 40, -3, 2400 + lt * 200, 9, { k: 0.9 });
    woman(1100, standY(GY + 40, 0.7), 0.7, t);
    front();
  }, { move: [on(1100, 600, 1.25), on(1100, 520, 1.55)], tr: 'cut' });
  // 17 · waving
  shot(17, (lt, d, t) => {
    Sets.highway(t, { nk: 0.8, moon: false, fore: false }); beam(-400, GY - 40, -3, 2600, 9, { k: 0.9 });
    woman(1000, standY(GY + 40, 1.1), 1.1, t);
  }, { move: [on(1100, 200, 1.7), on(1080, 190, 1.85)], tr: 'cut' });
  // 18 · "Ustad, roko! Akeli aurat hai."
  shot(18, (lt, d, t) => cabFront(t, { c: { talk: true, eyes: 'wide', look: -0.8, armR: [100 + Math.sin(t * 6) * 8, 40], head: -6 } }), { move: [[W / 2, 520, 1.2], on(W * 0.6, 470, 1.45, 470)], hand: 6, tr: 'cut' });
  // 19 · Balwant doesn't stop
  shot(19, (lt, d, t) => {
    back('#16120F'); night('#0C0E1C');
    face(W * 0.5, 560, 0.95, BALWANT, { brows: 'angry', look: 0, blink: false }, t);
    lamp(W * 0.5, 1300, 1400, { col: [255, 200, 120], k: 0.8, glow: false }); const pass = (t * 0.33) % 1; lamp(lerp(-400, W + 400, pass), 200, 900, { col: [255, 210, 150], k: 0.7 * Math.sin(pass * Math.PI), glow: false });
  }, { move: [[W / 2, 560, 1.0], [W / 2, 560, 1.12]], tr: 'cut' });
  // 20 · eyes on the road: she slides past the windscreen
  shot(20, (lt, d, t) => pov(t, { k: 0.5 + 0.5 * lt / d, side: 1 }), { move: [[W / 2, H / 2, 1.0], [W / 2 + 40, H / 2, 1.04]], tr: 'cut' });
  // 21 · left behind: the side mirror, her small light falling away
  shot(21, (lt, d, t) => {
    back('#0E1020'); night('#10142A');
    piece(P([[200, 160], [1100, 140], [1160, 960], [240, 980]], 41, 3), '#2A2A30', { shadow: 24 });
    ctx.save(); const clip = P([[250, 200], [1060, 190], [1110, 920], [290, 935]], 42, 2); ctx.clip(clip);
    piece(P([[0, 0], [W, 0], [W, H], [0, H]], 43, 0), '#1A2040', { shadow: 0 }); piece(P([[0, 560], [W, 560], [W, H], [0, H]], 44, 2), '#22222A', { shadow: 0 });
    piece(P([[660, 560], [700, 560], [1200, H], [160, H]], 45, 2), '#34343C', { shadow: 0 });
    const s = lerp(0.3, 0.08, eo(lt / d)); woman(lerp(820, 700, lt / d), 560 - 452 * s + 4, s, t, { glow: 0.5 });
    lamp(650, 1000, 600, { col: 'red', k: 0.5 }); ctx.restore();
    piece(clip, 'rgba(0,0,0,0)', { shadow: 0, tex: 0, edge: 6, edgeCol: '#101014' });
  }, { move: [[680, 560, 1.15], [680, 560, 1.28]], tr: 'cut' });
  // 22 · "Kaise aadmi ho, ustad?"
  shot(22, (lt, d, t) => cabFront(t, { c: { talk: true, brows: 'angry', look: -0.8, head: -6 } }), { move: [on(W * 0.67, 480, 1.6, 470), on(W * 0.67, 480, 1.75, 470)], tr: 'cut' });
  // 23 · he says nothing
  shot(23, (lt, d, t) => cabFront(t, { b: { brows: 'angry', look: 0 }, c: { look: -0.8 } }), { move: [on(W * 0.33, 470, 1.6, 460), on(W * 0.33, 470, 1.8, 460)], tr: 'cut' });

  // 24 · ten minutes later: the empty highway, silence
  shot(24, (lt, d, t) => truckRun(t, { x: W * 0.62, s: 0.55 }), { move: [[W / 2, H / 2 - 60, 1.0], [W / 2 + 80, H / 2 - 60, 1.05]], tr: 'black', trDur: 0.8 });
  cue(L(24), 'crickets', { dur: 5, gain: 0.25 });
  // 25 · the same woman, again at the roadside
  shot(25, (lt, d, t) => pov(t, { k: 0.2 + 0.25 * lt / d, side: 1 }), { move: [[W / 2, H / 2, 1.0], on(W / 2 + 200, 360, 1.5, 420)], tr: 'cut' });
  cue(L(25) + 0.3, 'sting', { gain: 0.6 });
  // 26 · same sari, same lantern, same hand: the exact same picture as before
  shot(26, (lt, d, t) => {
    const front = Sets.highway(t, { nk: 0.8, moon: false });
    beam(-200, GY - 40, -3, 2400 + lt * 200, 9, { k: 0.9 });
    woman(1100, standY(GY + 40, 0.7), 0.7, t);
    front();
  }, { move: [on(1100, 600, 1.25), on(1100, 520, 1.55)], tr: 'cut' });
  // 27 · Chhotu goes pale
  shot(27, (lt, d, t) => {
    back('#16120F'); night('#0C0E1C');
    face(W * 0.5, 560, 0.95, CHHOTU, { eyes: 'wide', brows: 'fear', mouth: 'open', sweat: 0.8, look: 0.6 }, t);
    lamp(W * 0.5, 1300, 1400, { col: 'cool', k: 0.9, glow: false });
  }, { move: [[W / 2, 560, 1.05], [W / 2, 540, 1.25]], tr: 'cut' });
  cue(L(27), 'heartbeat', { dur: 10, gain: 0.5 });
  // 28 · the truck was so fast: how did she get here on foot?
  shot(28, (lt, d, t) => truckRun(t, { x: W * 0.5, speed: 1600 }), { move: [[W / 2, H / 2, 1.1], [W / 2 + 40, H / 2, 1.15]], shake: () => 3, tr: 'cut' });
  // 29 · Balwant speeds up
  shot(29, (lt, d, t) => cabFront(t, { speed: 0.8, b: { brows: 'angry', eyes: 'wide' }, c: { eyes: 'wide', brows: 'fear', look: -0.8 } }), { move: [[W / 2, 520, 1.15], [W / 2, 500, 1.3]], shake: () => 4, tr: 'cut' });
  cue(L(29), 'rumble', { dur: 4, gain: 0.7 });

  // 30-31 · the third time she is there; this time in the MIDDLE of the road
  shot(30, (lt, d, t) => pov(t, { speed: 1.6, k: 0.15 + 0.2 * lt / d, side: 1 }), { move: [[W / 2, H / 2, 1.0], [W / 2, H / 2, 1.05]], tr: 'cut' });
  shot(31, (lt, d, t) => pov(t, { speed: 1.6, k: 0.3 + 0.35 * lt / d, side: 0, arms: [[6, 4], [6, 4]] }), { move: [[W / 2, H / 2, 1.05], on(W / 2, 330, 1.45, 420)], hand: 6, tr: 'cut' });
  cue(L(31), 'riser', { dur: span(31, 32), gain: 0.6 });
  // 32 · he grips the wheel; Chhotu screams; the truck does not stop
  shot(32, (lt, d, t) => cabFront(t, { speed: 1, b: { eyes: 'wide', brows: 'angry', mouth: 'closed' }, c: { eyes: 'wide', mouth: 'scream', armL: [120, 30], armR: [120, 30] } }), { move: [[W / 2, 520, 1.2], [W / 2, 500, 1.35]], shake: (lt) => 4 + lt * 3, tr: 'cut' });
  // 33 · SCARE: she fills the windscreen, her hair parts, then she is gone through them
  shot(33, (lt, d, t) => {
    const k = 0.7 + 0.32 * lt / 0.9;
    if (lt < 1.0) { pov(t, { speed: 1.8, k: Math.min(1.02, k), side: 0, hair: sm(seg(lt, 0.2, 0.7)), arms: [[40, 40], [40, 40]] }); }
    else { night('#05050A'); back('#000000'); }
  }, { move: [[W / 2, H / 2, 1.0], [W / 2, H / 2 - 40, 1.2]], tr: 'smash' });
  cue(L(33) - 0.1, 'stinger', { gain: 1 });

  // 34 · Chhotu looks back, shaking
  shot(34, (lt, d, t) => {
    back('#16120F'); night('#0C0E1C');
    face(W * 0.5, 560, 0.95, CHHOTU, { eyes: 'wide', brows: 'fear', mouth: 'open', look: -1, turn: -0.6, sweat: 1 }, t);
    lamp(W * 0.2, 1200, 1300, { col: 'red', k: 0.6, glow: false }); lamp(W * 0.6, 1300, 1200, { col: 'cool', k: 0.6, glow: false });
  }, { move: [[W / 2, 560, 1.1], [W / 2 - 40, 560, 1.2]], hand: 5, tr: 'cut' });
  // 35 · the road behind: empty
  shot(35, (lt, d, t) => {
    const front = Sets.highway(t, { nk: 0.8, moon: false });
    lamp(W * 0.1, GY - 100, 700, { col: 'red', k: 0.5 });
    fog(t, { y: GY - 40, a: 0.35, h: 220, x0: -400, x1: W + 400, speed: 10 });
    front();
  }, { move: [[W / 2, H / 2, 1.1], [W / 2, H / 2, 1.0]], tr: 'cut' });
  cue(L(35), 'wind', { dur: 5, gain: 0.4 });

  // 36 · before dawn, the next dhaba: Balwant tells him
  shot(36, (lt, d, t) => {
    const front = Sets.dhaba(t, { x: 1500, name: 'हाईवे ढाबा', night: '#1E2240', nk: 1.2 });
    truck(160, GY + 60, 0.7, { lights: false }, t);
    person(1000, standY(GY + 20, 0.8), 0.8, BALWANT, { talk: true, look: 0.6, head: 4 }, t);
    person(1300, standY(GY + 20, 0.78), 0.78, CHHOTU, { eyes: 'wide', look: -0.6 }, t);
    front();
  }, { move: [[W / 2 + 100, H / 2, 1.05], on(1150, 460, 1.4)], tr: 'dip', trDur: 0.8 });
  cue(L(36), 'crickets', { dur: 14, gain: 0.25 });
  // 37 · twenty years ago, a friend of his stopped on that road: a truck by the verge in the fog, the cab door open
  shot(37, (lt, d, t) => {
    const front = Sets.highway(t, { nk: 0.8, moon: false, night: '#1A1E30' });
    truck(1050, GY + 60, 0.85, { lights: true, len: 900, body: '#7A5A3A', cab: '#9A8A50' }, t);
    piece(P([[1100, GY - 270], [1180, GY - 280], [1240, GY - 100], [1150, GY - 90]], 51, 2), '#2A2620', { shadow: 12 });
    lantern(1300, GY + 40, 0.6, { rot: -1.4, light: 500, k: 0.7 }, t);
    fog(t, { y: GY - 100, a: 0.4, h: 300, x0: -400, x1: W + 400, speed: 12 });
    front();
  }, { move: [[1000, H / 2, 1.15], [1050, H / 2 - 20, 1.3]], tr: 'dissolve', trDur: 0.8, vig: 0.75 });
  // 38 · that truck was never found: it fades into the fog
  shot(38, (lt, d, t) => {
    const front = Sets.highway(t, { nk: 0.8, moon: false, night: '#1A1E30' });
    ctx.save(); ctx.globalAlpha = 1 - sm(seg(lt, 0.3, d)); truck(1050, GY + 60, 0.85, { lights: false, body: '#7A5A3A', cab: '#9A8A50' }, t); ctx.restore();
    fog(t, { y: GY - 100, a: 0.45 + 0.2 * lt / d, h: 320, x0: -400, x1: W + 400, speed: 12 });
    front();
  }, { move: [[1050, H / 2 - 20, 1.3], [1050, H / 2 - 40, 1.4]], tr: 'dissolve', vig: 0.75 });

  // 39 · Chhotu sets down his glass and looks at the truck's window
  shot(39, (lt, d, t) => {
    const front = Sets.dhaba(t, { x: 2200, name: 'हाईवे ढाबा', night: '#1E2240', nk: 1.2 });
    truck(600, GY + 60, 0.8, { lights: false }, t);
    side(1350, standY(GY + 20, 0.85), 0.85, CHHOTU, { dir: -1, gait: 'stand', eyes: 'wide', head: -4, armN: [30 - 30 * sm(seg(lt, 0.5, 1.5)), 40] }, t);
    bulb(1100, GY - 520, 1, { wire: 80, light: 1100 }, t);
    front();
  }, { move: [on(1100, 520, 1.2), on(900, 480, 1.35)], tr: 'dip' });
  // 40-41 · on the glass, from the outside, a handprint: long, thin fingers
  shot(40, (lt, d, t) => truckWindow(t, 1), { move: [[W / 2, H / 2, 1.0], on(1060, 520, 1.6)], tr: 'cut' });
  cue(L(40) + 0.4, 'sting', { gain: 0.8 });
  shot(41, (lt, d, t) => truckWindow(t, 1), { move: [on(1060, 460, 1.8), on(1060, 420, 2.2)], tr: 'cut' });

  // 42 · remember the rule: far down the road, a small lantern in the dark
  shot(42, (lt, d, t) => {
    const front = Sets.highway(t, { nk: 0.8, moon: false });
    woman(1500, standY(GY - 60, 0.18), 0.18, t, { glow: 0.5 });
    fog(t, { y: GY - 60, a: 0.3, h: 200, x0: -400, x1: W + 400 });
    front();
  }, { move: [on(1500, 700, 1.6), [W / 2, H / 2, 1.0]], tr: 'dissolve' });
  cue(L(42), 'wind', { dur: 6, gain: 0.4 });

  return { shots, cues };
}
