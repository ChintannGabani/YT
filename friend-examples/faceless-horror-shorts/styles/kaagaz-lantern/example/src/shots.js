// "Raat Ka Niyam #1 · Do Aawaazein" (a Short, 9:16). One shot per line mostly, placed with L(i) (line i starts).
// Shot fields: see main.js (move, ease, roll, hand, shake, punch, tr: dissolve | cut | smash | flash | dip | black).
// cue(t, type, { gain, dur }) adds a sound for tools/mix.py: wind crickets heartbeat step run creak slam breath riser
// whoosh sting stinger crows fire thud (music beds come from script.music).
// Framing: on(x, y, z, sy, sx) = the camera key that shows world point (x, y) at screen height sy (and x sx) at zoom z.
// Walking: side() walks in place; move the hip at walkV(s, gait, speed) px/s so the feet don't slide.
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob, sm, rnd, noise, TAU, depth, soft } from './core/lib.js';
import { L, Le, At } from './core/timing.js';
import { person, side, face, standY } from './core/rig.js';
import * as K from './core/cast.js';
import * as G from './core/creatures.js';
import * as Sets from './core/sets.js';
import { lantern, win } from './core/props.js';
import { fog, motes, groundMist } from './core/fx.js';
import { lamp, night } from './core/light.js';
import { piece, P } from './core/paper.js';

const RAMU = K.FARMER, MAA = K.MOTHER;
const on = (x, y, z, sy = H / 2, sx = W / 2) => [x + (W / 2 - sx) / z, y + (H / 2 - sy) / z, z];
export const walkV = (s, gait = 'walk', speed = 1) => ({ walk: 657, run: 1670, creep: 300, tiptoe: 330 }[gait] || 0) * s * speed;
const back = (col = '#141828', x0 = -1700, x1 = W + 1700) => piece(P([[x0, -1700], [x1, -1700], [x1, H + 1700], [x0, H + 1700]], 5, 0), col, { shadow: 0, tex: 0.6, edge: 0 });
/** Ramu walking in profile with his lantern; returns the lantern's light point */
function ramuWalk(x, y, s, t, o = {}) {
  const r = side(x, y, s, RAMU, { dir: o.dir ?? 1, gait: o.gait || 'walk', speed: o.speed ?? 0.8, armN: o.armN || [18, 52], eyes: o.eyes, brows: o.brows, look: o.look }, t);
  const [hx, hy] = r.j.hN;
  return lantern(hx + (o.dir ?? 1) * 4 * s, hy - 10 * s, 0.82 * s, { light: o.light ?? 1500 * Math.max(0.6, s), swing: o.swing ?? 0.1 }, t);
}
/** a figure's shadow lying on the ground at gy, falling away from a light (len: length, skew: lean; + falls left) */
function shadowOf(fn, gx, gy, o = {}) {
  soft(() => { ctx.translate(gx, gy); ctx.transform(1, 0, o.skew ?? 0.6, -(o.len ?? 1), 0, 0); ctx.translate(-gx, -gy); fn(); }, o.down ?? 3, { black: '#06040A', alpha: o.a ?? 0.62 });
}
/** dark leaves near the lens (close-ups outdoors) */
function leavesNear(t) {
  depth(0.5, () => soft(() => { for (let i = 0; i < 10; i++) { const x = rnd(i) * W * 1.4 - W * 0.2, y = rnd(i * 3) * 500 - 100 + noise(t * 0.4, i) * 12; piece(P([[x, y], [x + 60, y - 40], [x + 120, y], [x + 60, y + 90]], i, 3), '#0E1410', { shadow: 0, tex: 0, edge: 0 }); } }, 6));
}

export function buildShots() {
  const GY = Sets.floorY(), shots = [], cues = [];
  const cue = (t, type, o = {}) => cues.push({ t: Math.max(0, t), type, ...o });
  const shot = (i, draw, o = {}) => shots.push({ id: `L${i}`, at: i === 0 ? 0 : L(i) - 0.12, draw, ...o });
  const shotAt = (id, at, draw, o = {}) => shots.push({ id, at, draw, ...o });

  // 0 · THE RULE. Under the old peepal a pale woman stands between the roots, hair over her face. Push in.
  shot(0, (lt, d, t) => {
    const front = Sets.peepalNight(t, { x: 760, nk: 0.9 });
    G.ghostLight(430, 860, 760, 0.65);
    G.chudail(430, standY(GY, 0.72), 0.72, {}, t);
    fog(t, { y: GY - 60, a: 0.3, h: 200 });
    front();
    return () => motes(t, { n: 18, a: 0.3, col: '#C8D4FF' });
  }, { move: [[540, 980, 1.0], on(430, 800, 1.55, 760)], note: 'hook: the rule, the ghost on screen in 0 s' });
  cue(0, 'wind', { dur: 9, gain: 0.5 }); cue(0.05, 'riser', { dur: 3.6, gain: 0.4 });

  // 1 · his face in the lantern light: eyes pinned to the side
  shot(1, (lt, d, t) => {
    back('#141A2C'); night('#10142A');
    leavesNear(t);
    face(540, 900, 1.15, RAMU, { eyes: 'wide', look: 0.9, brows: 'fear', sweat: 0.4 }, t);
    lamp(560, 1700, 1500, { flick: 3, k: 1.1 });
  }, { move: [[540, 980, 1.0], [540, 940, 1.08]], tr: 'cut' });

  // 2-3 · wide: the village road, Ramu small with his lantern; the title card comes on line 3
  {
    const s = 0.42, x0 = 60, v = walkV(s, 'walk', 0.8), y = standY(GY + 110, s, RAMU);
    shot(2, (lt, d, t) => {
      const front = Sets.villageRoad(t, { road: 'side', tree: 900, treeS: 0.85, hutX: 120 });
      ramuWalk(x0 + v * lt, y, s, t);
      front();
    }, { move: [[480, 1000, 1.0], [760, 980, 1.08]], ease: 'lin', tr: 'dissolve' });
  }
  cue(L(2), 'crickets', { dur: 14, gain: 0.35 });
  cue(L(3) - 0.1, 'whoosh', { gain: 0.5 });

  // 4 · tracking beside him: fields and huts slide past at their own depths
  {
    const s = 0.9, x0 = -200, v = walkV(s, 'walk', 0.8), y = standY(GY + 120, s, RAMU), d = L(5) - L(4);
    shot(4, (lt, dd, t) => {
      const front = Sets.villageRoad(t, { road: 'side', tree: false, hutX: 600 });
      ramuWalk(x0 + v * lt, y, s, t);
      front();
    }, { move: [on(x0 + 60, y - 120, 1.12), on(x0 + 60 + v * d, y - 120, 1.12)], ease: 'lin' });
    for (let k = 0; k < 6; k++) cue(L(4) + k * 0.62, 'step', { gain: 0.35 });
  }

  // 5 · close on the lantern swinging as he walks
  {
    const s = 0.9, x0 = 1300, v = walkV(s, 'walk', 0.8), y = standY(GY + 120, s, RAMU), d = L(6) - L(5);
    shot(5, (lt, dd, t) => {
      const front = Sets.villageRoad(t, { road: 'side', tree: false, hutX: 1900 });
      ramuWalk(x0 + v * lt, y, s, t);
      front();
    }, { move: [[x0 + 150, y - 30, 2.3], [x0 + 150 + v * d, y - 40, 2.45]], ease: 'lin', hand: 4 });
  }

  // 6 · the old peepal looms: tilt up from the small walker to its crown; crows lift off
  {
    const s = 0.5, x0 = -60, v = walkV(s, 'walk', 0.7), y = standY(GY + 110, s, RAMU);
    shot(6, (lt, d, t) => {
      const front = Sets.villageRoad(t, { road: 'side', tree: 640, treeS: 1.2, hutX: -400 });
      ramuWalk(x0 + v * lt, y, s, t, { speed: 0.7 });
      if (lt > 0.8) G.crows(lt - 0.8, -200, 300, 1500, 300, { n: 6, s: 0.8, speed: 380 });
      front();
    }, { move: [[480, 1220, 1.12], [600, 760, 1.0]] });
    cue(L(6) + 0.9, 'crows', { gain: 0.5 });
  }

  // 7 · he stops dead: front, medium. The voice comes from behind.
  shot(7, (lt, d, t) => {
    const front = Sets.villageRoad(t, { road: 'side', tree: 820, treeS: 1.1, fore: false });
    const s = 1.25, y = standY(GY + 150, s, RAMU), wide = lt > 0.8;
    const r = person(540, y, s, RAMU, { armR: [24, 52], eyes: wide ? 'wide' : 'open', look: wide ? 0.9 : 0, brows: wide ? 'fear' : 'calm', head: wide ? 6 : 0 }, t);
    lantern(r.j.hR[0] + 6, r.j.hR[1] - 6, 1.0, { light: 1700 }, t);
    front();
  }, { move: [on(540, 640, 1.3, 760), on(540, 600, 1.45, 760)], tr: 'cut' });
  cue(L(7) + 0.7, 'sting', { gain: 0.35 });

  // 8 · "Ramu!" — what is behind him: only the dark peepal and the fog. Handheld.
  shot(8, (lt, d, t) => {
    const front = Sets.peepalNight(t, { x: 600, nk: 0.85 });
    const k = 0.25 + 0.2 * Math.max(0, noise(t * 3, 9));
    G.ghostLight(520, 1150, 420, k);
    fog(t, { y: GY - 100, a: 0.35, h: 260, speed: 30 });
    front();
  }, { move: [[540, 1020, 1.0], [560, 960, 1.3]], hand: 12, tr: 'cut' });
  cue(L(8) - 0.3, 'breath', { gain: 0.3 });

  // 9 · "his mother's voice": his face, eyes sliding back over his shoulder
  shot(9, (lt, d, t) => {
    back('#141A2C'); night('#10142A'); leavesNear(t);
    face(540, 900, 1.15, RAMU, { eyes: 'wide', look: -0.95, brows: 'sad', mouth: 'open', sweat: 0.5 }, t);
    lamp(520, 1700, 1500, { flick: 3, k: 1.1 });
  }, { move: [[540, 960, 1.05], [520, 930, 1.16]], tr: 'cut' });

  // 10 · he stands frozen on the road, the lantern low; pull back to the empty dark around him
  shot(10, (lt, d, t) => {
    const front = Sets.villageRoad(t, { road: 'side', tree: -300, treeS: 1, hutX: 1500 });
    const s = 0.9, y = standY(GY + 120, s, RAMU);
    const r = side(620, y, s, RAMU, { dir: 1, gait: 'stand', armN: [4, 10], eyes: 'wide', look: -1, head: -4 }, t);
    lantern(r.j.hN[0], r.j.hN[1] - 8, 0.74, { light: 1300, swing: 0.04 }, t);
    fog(t, { y: GY + 40, a: 0.25, h: 200 });
    front();
  }, { move: [on(620, y0(GY, 0.9) - 300, 1.5), [560, 980, 1.02]] });
  function y0(gy, s) { return standY(gy + 120, s, RAMU); }

  // 11 · "but mother was at home": far off, the hut's window glows; she is inside, cooking
  shot(11, (lt, d, t) => {
    const front = Sets.hutOutside(t, { x: 560, winFace: () => { back('#C88A4A'); const s = 0.42, y = Sets.floorY() - 300; person(760, y, s, MAA, { armL: [40, 60], armR: [30, 70] }, t); } });
    front();
  }, { move: [[540, 1000, 1.0], on(780, Sets.floorY() - 355, 1.7, 900)], tr: 'dissolve' });

  // 12 · "then a second time": his eye, close
  shot(12, (lt, d, t) => {
    back('#141A2C'); night('#10142A');
    face(540, 900, 1.15, RAMU, { eyes: 'wide', look: -0.9, brows: 'fear', sweat: 0.8, blink: false }, t);
    lamp(520, 1700, 1500, { flick: 3, k: 1.1 });
  }, { move: [on(448, 910, 2.6, 900), on(448, 910, 2.9, 900)], hand: 5, tr: 'cut' });
  cue(L(12), 'heartbeat', { dur: 6, gain: 0.55 });

  // 13 · "Ramu... ruk ja beta": she is there now, beside the trunk, coming out of the dark
  shot(13, (lt, d, t) => {
    const front = Sets.peepalNight(t, { x: 640, nk: 0.85 });
    const k = sm(seg(lt, 0.1, d * 0.9));
    G.ghostLight(380, 900, 820, 0.15 + 0.55 * k);
    ctx.save(); ctx.globalAlpha = 0.15 + 0.85 * k; G.chudail(380, standY(GY, 0.8), 0.8, { arms: [[14 + 20 * k, 10], [10, 6]] }, t); ctx.restore();
    fog(t, { y: GY - 80, a: 0.32, h: 240 });
    front();
  }, { move: [[540, 1000, 1.0], on(380, 760, 1.6, 820)], hand: 10, tr: 'cut' });

  // 14 · his throat goes dry: close, eyes shut tight for a moment
  shot(14, (lt, d, t) => {
    back('#141A2C'); night('#10142A'); leavesNear(t);
    face(540, 900, 1.15, RAMU, { eyes: lt > 0.5 && lt < 1.3 ? 'closed' : 'wide', look: 0.2, brows: 'fear', sweat: 1 }, t);
    lamp(540, 1700, 1500, { flick: 3, k: 1.1 });
  }, { move: [[540, 960, 1.1], [540, 920, 1.22]], tr: 'cut' });
  cue(L(14) + 0.6, 'breath', { gain: 0.25 });

  // 15-16 · he doesn't answer and walks on without looking back; far behind, she steps out from the tree
  {
    const s = 0.8, x0 = 200, v = walkV(s, 'walk', 0.75), y = standY(GY + 120, s, RAMU), d = L(17) - L(15);
    shot(15, (lt, dd, t) => {
      const front = Sets.villageRoad(t, { road: 'side', tree: false, hutX: 2200 });
      depth(0.6, () => { Sets.peepal(330, GY - 40, 0.9, 3, { thread: true }); const k = sm(seg(lt, 1.8, 3.2)); if (k > 0) { ctx.save(); ctx.globalAlpha = k * 0.9; G.ghostLight(470, GY - 250, 400, 0.6 * k); G.chudail(470, standY(GY - 40, 0.32), 0.32, {}, t); ctx.restore(); } });
      ramuWalk(x0 + v * lt, y, s, t, { speed: 0.75, eyes: 'wide', look: 1 });
      front();
    }, { move: [on(x0 - 120, y - 100, 1.05), on(x0 - 120 + v * d * 0.8, y - 100, 1.12)], ease: 'lin' });
    for (let k = 0; k < 8; k++) cue(L(15) + k * 0.66, 'step', { gain: 0.35 });
  }

  // 17 · no third call. Silence: wide, he is a small light going away along the road
  {
    const s = 0.36, x0 = 620, v = walkV(s, 'walk', 0.75), y = standY(GY + 110, s, RAMU);
    shot(17, (lt, d, t) => {
      const front = Sets.villageRoad(t, { road: 'side', tree: -150, treeS: 0.9, hutX: 1300 });
      ramuWalk(x0 + v * lt, y, s, t, { speed: 0.75 });
      fog(t, { y: GY + 40, a: 0.35, h: 260, speed: 14 });
      front();
    }, { move: [[520, 1000, 1.04], [560, 990, 1.1]] });
  }

  // 18 · on the road in the lantern light: his long shadow walking with him
  {
    const s = 1.0, x0 = -900, v = walkV(s, 'walk', 0.7), gy = GY + 120, y = standY(gy, s, RAMU), d = L(19) - L(18);
    const draw2 = (lt, t, ghost, o = {}) => {
      const x = x0 + v * lt;
      night('#1B2244'); back('#2A3460', x - 3000, x + 3000);
      piece(P([[x - 3000, gy - 20], [x + 3000, gy - 30], [x + 3000, H + 1700], [x - 3000, H + 1700]], 71, 4), '#9A8664', { shadow: 0 });
      for (let i = Math.floor((x - 2000) / 140); i < (x + 2000) / 140; i++) piece(P([[0, 0], [22, -4], [26, 8], [2, 10]].map(([a, b]) => [i * 140 + rnd(i) * 100 + a, gy + 20 + rnd(i * 3) * 900 + b]), i, 1), rnd(i * 5) > 0.5 ? '#7E6C50' : '#B09A74', { shadow: 5, sx: 2, sy: 3 });
      shadowOf(() => side(x, y, s, RAMU, { dir: 1, gait: 'walk', speed: 0.7, armN: [18, 52] }, t), x, gy, { len: 0.95, skew: 0.5 });
      if (ghost) { const k = ghost(lt); if (k > 0) shadowOf(() => G.chudailSide(x - 330, gy - 360 * 0.95, 0.95, { dir: 1, reach: 0.15, walk: true }, t), x - 330, gy, { len: 0.95, skew: 0.5, a: 0.62 * k }); }
      if (o.legs) { side(x, y, s, RAMU, { dir: 1, gait: 'walk', speed: 0.7, armN: [18, 52] }, t); }
      lamp(x + 240, gy - 380, ghost ? 2600 : 1900, { flick: 3, k: 1.1 });
      return x;
    };
    shot(18, (lt, dd, t) => { draw2(lt, t, null, { legs: true }); }, { move: [on(x0 - 160, gy + 330, 1.05), on(x0 - 160 + v * d, gy + 360, 1.1)], ease: 'lin', tr: 'dissolve' });
    // 19 · beside his shadow, a second one: long hair
    const x1 = x0 + v * (L(19) - L(18)), d2 = L(20) - L(19);
    shot(19, (lt, dd, t) => { draw2(lt + (L(19) - L(18)), t, (u) => sm(seg(u - (L(19) - L(18)), 0.5, 1.6))); }, { move: [on(x1 - 380, gy + 860, 1.25), on(x1 - 440 + v * d2, gy + 840, 1.3)], ease: 'lin', tr: 'cut' });
    // 20 · "long hair": push in on the second shadow's head
    const x2 = x0 + v * (L(20) - L(18));
    shot(20, (lt, dd, t) => { draw2(lt + (L(20) - L(18)), t, () => 1); }, { move: [on(x2 - 640, gy + 820, 1.7), on(x2 - 600 + v * (L(21) - L(20)), gy + 820, 2.0)], ease: 'lin', tr: 'cut' });
    cue(L(19) + 0.8, 'riser', { dur: 3.5, gain: 0.5 });
  }

  // 21 · SCARE: her feet behind his, pale, turned the wrong way
  shot(21, (lt, d, t) => {
    back('#141828'); night('#141A30');
    piece(P([[-1700, 1150], [W + 1700, 1140], [W + 1700, H + 1700], [-1700, H + 1700]], 72, 4), '#9A8664', { shadow: 0 });
    for (let i = 0; i < 30; i++) piece(P([[0, 0], [1, 0], [1, 1]].map(([a, b]) => [rnd(i) * W * 1.6 - W * 0.3 + a * 20, 1400 + rnd(i * 3) * 500 + b * 12]), i, 1), '#7E6C50', { shadow: 4 });
    G.feet(560, 1320, 1.25, { back: true, dir: 1, skin: G.PALE.skin, hem: G.PALE.sari, trim: G.PALE.border, twitch: true }, t);
    lamp(1050, 1150, 1300, { flick: 3, k: 1.25 });
    G.ghostLight(560, 1250, 700, 0.45);
  }, { move: [[560, 1180, 1.0], [560, 1200, 1.12]], tr: 'smash' });
  cue(L(21) + Le(21) - L(21) - 0.35, 'stinger', { gain: 1 });

  // 22 · he runs: fast track, shaking, the lantern swinging wild
  {
    const s = 0.9, x0 = -300, v = walkV(s, 'run', 1), y = standY(GY + 120, s, RAMU), d = L(23) - L(22);
    shot(22, (lt, dd, t) => {
      const front = Sets.villageRoad(t, { road: 'side', tree: false, hutX: 3000 });
      ramuWalk(x0 + v * lt, y, s, t, { gait: 'run', speed: 1, armN: [40, 70], swing: 0.4, eyes: 'wide', brows: 'fear' });
      front();
    }, { move: [on(x0 + 160, y - 80, 1.1), on(x0 + 160 + v * d, y - 80, 1.1)], ease: 'lin', shake: () => 7, tr: 'cut' });
    cue(L(22), 'run', { dur: 2.4, gain: 0.6 }); cue(L(22), 'heartbeat', { dur: 6, gain: 0.6 });
  }

  // 23 · straight home: he races to the door
  {
    const s = 0.8, x0 = -500, v = walkV(s, 'run', 1), y = standY(GY + 60, s, RAMU);
    shot(23, (lt, d, t) => {
      const front = Sets.hutOutside(t, { x: 600 });
      ramuWalk(Math.min(x0 + v * lt, 300), y, s, t, { gait: 'run', speed: 1, armN: [40, 70], swing: 0.35, eyes: 'wide' });
      front();
    }, { move: [[200, 980, 1.08], [420, 1000, 1.0]], shake: () => 5, tr: 'cut' });
  }

  // 24 · the door slams; he leans against it inside, panting
  shot(24, (lt, d, t) => {
    Sets.hutInside(t, { doorX: 540, window: false, chulhaX: 1200, shelf: false, fireR: 1300 });
    const s = 1.2, y = standY(GY, s, RAMU);
    person(540, y, s, RAMU, { armL: [22, 8], armR: [22, 8], hand: 'open', eyes: 'wide', mouth: 'open', brows: 'fear', lean: -3 + Math.sin(t * 6) * 1.5, talk: lt < 1.6 }, t);
    lamp(980, 1000, 1300, { col: 'fire', flick: 9, k: 0.9 });
  }, { move: [on(540, 700, 1.25, 820), on(540, 680, 1.32, 820)], punch: true, tr: 'cut' });
  cue(L(24) - 0.05, 'slam', { gain: 0.9 }); cue(L(24) + 0.3, 'breath', { gain: 0.4 });

  // 25 · inside: Ma at the chulha, her back to him. Pull back.
  shot(25, (lt, d, t) => {
    Sets.hutInside(t, { doorX: 140, chulhaX: 860, winX: 520, fireR: 1100 });
    const sR = 0.62; person(150, standY(GY + 40, sR, RAMU), sR, RAMU, { eyes: 'wide', armL: [12, 10], armR: [12, 10] }, t);
    const s = 0.85; side(640, standY(GY + 30, s, MAA), s, MAA, { dir: 1, gait: 'stand', armN: [50, 40], armF: [44, 46] }, t);
  }, { move: [on(640, 900, 1.45), [540, 980, 1.02]], tr: 'dissolve' });
  cue(L(25), 'fire', { dur: 26, gain: 0.35 });

  // 26 · she turns and smiles
  shot(26, (lt, d, t) => {
    Sets.hutInside(t, { doorX: -400, chulhaX: 1000, winX: 120, fireR: 1300 });
    const s = 1.25; person(520, standY(GY + 40, s, MAA), s, MAA, { mouth: lt > 0.3 ? 'smile' : 'closed', head: -4, look: -0.3 }, t);
  }, { move: [on(520, 560, 1.3, 760), on(520, 540, 1.48, 760)], tr: 'cut' });

  // 27 · "I called you three times, beta": her face, close, the fire on one cheek
  shot(27, (lt, d, t) => {
    back('#2A1E26'); night('#1E1620');
    face(540, 900, 1.15, MAA, { talk: true, look: -0.2 }, t);
    lamp(1000, 1500, 1500, { col: 'fire', flick: 9, k: 1.1 }); lamp(200, 900, 700, { col: 'cool', k: 0.25, glow: false });
  }, { move: [[540, 960, 1.05], [540, 930, 1.15]], tr: 'cut' });

  // 28 · "why didn't you answer?": medium, her head tilts; the frame tilts with it
  shot(28, (lt, d, t) => {
    Sets.hutInside(t, { doorX: -400, chulhaX: 1000, winX: 120, fireR: 1300 });
    const s = 1.25; person(520, standY(GY + 40, s, MAA), s, MAA, { talk: lt < d - 0.4, head: 10 * sm(seg(lt, 0, 1)), look: -0.4 }, t);
  }, { move: [on(520, 560, 1.4, 760), on(520, 540, 1.55, 760)], roll: [0, -4], tr: 'cut' });

  // 29 · relief: he breathes out
  shot(29, (lt, d, t) => {
    back('#2A1E26'); night('#1E1620');
    face(540, 900, 1.15, RAMU, { eyes: 'closed', mouth: lt > 0.6 ? 'smile' : 'open', brows: 'sad', sweat: 0.4 }, t);
    lamp(60, 1500, 1500, { col: 'fire', flick: 9, k: 1.05 });
  }, { move: [[540, 930, 1.15], [540, 960, 1.05]], tr: 'cut' });
  cue(L(29) + 0.3, 'breath', { gain: 0.45 });

  // 30 · then his eyes drop to her feet (his eyes) → tilt down her sari to the hem
  shot(30, (lt, d, t) => {
    back('#2A1E26'); night('#1E1620');
    face(540, 900, 1.15, RAMU, { eyes: 'open', lookY: 1, look: 0.1, brows: 'calm', sweat: 0.4 }, t);
    lamp(60, 1500, 1500, { col: 'fire', flick: 9, k: 1.05 });
  }, { move: [[540, 960, 1.1], [540, 940, 1.16]], tr: 'cut' });
  shotAt('L30b', At(30, 0.45), (lt, d, t) => {
    Sets.hutInside(t, { doorX: -400, chulhaX: 1000, winX: 120, fireR: 1300, window: false, shelf: false });
    const s = 1.1; side(560, standY(GY + 30, s, MAA), s, MAA, { dir: 1, gait: 'stand', armN: [50, 40], armF: [44, 46] }, t);
  }, { move: [on(560, 800, 1.6), on(560, 1330, 1.9)], ease: 'io', tr: 'cut' });
  cue(At(30, 0.45), 'riser', { dur: 2.2, gain: 0.5 });

  // 31 · SCARE: hers are backward too
  shot(31, (lt, d, t) => {
    back('#2A1E26'); night('#1E1620');
    piece(P([[-1700, 1160], [W + 1700, 1150], [W + 1700, H + 1700], [-1700, H + 1700]], 73, 4), '#6E5038', { shadow: 0 });
    G.feet(540, 1340, 1.25, { back: true, dir: 1, skin: MAA.col.skin, hem: MAA.col.top, trim: MAA.col.trim, anklet: true, twitch: true }, t);
    lamp(1020, 1250, 1300, { col: 'fire', flick: 9, k: 1.3 });
  }, { move: [[540, 1200, 1.0], [540, 1220, 1.14]], tr: 'smash' });
  cue(L(31) - 0.12, 'stinger', { gain: 1 });

  // 32 · outside: the door shut, the window glowing, his lantern left burning in the dirt
  shot(32, (lt, d, t) => {
    const front = Sets.hutOutside(t, { x: 560 });
    lantern(300, Sets.floorY() + 150, 0.8, { rot: -1.35, light: 900, k: 0.9 }, t);
    front();
  }, { move: [on(480, 1100, 1.35), [540, 980, 1.0]], tr: 'dip', trDur: 0.6 });
  cue(L(32), 'wind', { dur: 8, gain: 0.45 });

  // 33 · the window: her shape inside, turning to look out. Two red points.
  shot(33, (lt, d, t) => {
    let eyes = null;
    const front = Sets.hutOutside(t, { x: 560, winK: 0.7, winFace: () => { back('#D08A48'); const s = 0.9, y = Sets.floorY() - 40; const r = person(780, y, s, { ...MAA, col: { ...MAA.col, skin: '#1A1214', top: '#120C0E', pallu: '#120C0E', trim: '#120C0E', hair: '#0A0808' } }, { head: 4, eyes: 'blank', brads: false }, t); eyes = r.j.head; } });
    front();
    return () => { if (eyes) { const k = sm(seg(lt, 1.0, 1.8)); G.glint(eyes[0] - 13, eyes[1] + 5, 0.55, k); G.glint(eyes[0] + 13, eyes[1] + 5, 0.55, k); } };
  }, { move: [on(780, Sets.floorY() - 360, 1.6, 900), on(780, Sets.floorY() - 360, 2.3, 900)], tr: 'cut' });
  cue(L(33) + 1.1, 'sting', { gain: 0.6 });

  // 34 · "next rule, next night": the peepal far off, the pale figure under it again; crows
  shot(34, (lt, d, t) => {
    const front = Sets.villageRoad(t, { road: 'side', tree: 640, treeS: 1.0, hutX: 100 });
    G.ghostLight(560, GY - 150, 400, 0.5);
    G.chudail(560, standY(GY + 20, 0.22), 0.22, {}, t);
    G.crows(t, -300, 400, 1700, 300, { n: 5, s: 0.7, speed: 200 });
    front();
  }, { move: [on(600, 1000, 1.4), [560, 960, 1.05]], tr: 'dissolve' });
  cue(L(34), 'crows', { gain: 0.35 });

  return { shots, cues };
}
