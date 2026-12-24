// "मार्कण्डेय: जिससे मौत भी हार गई" (the Kalantaka legend). Mostly one shot per script line, placed with L(i) (line i
// starts); lines that belong together share one longer shot (8-10, 17-18, 21-22, 26-27, 29-30) so the camera can
// travel through the beat instead of cutting.
// Shot fields: id, at, draw(lt, d, t), move [[fx, fy, z(, sec)], ...] (see main.js), ease, roll, tr ('cut' | 'dissolve' |
// 'flash' | 'dip' | 'lamp'; left out = the measured rhythm: cuts, a dissolve on every third join), trDur, shake, light,
// dark, capY, beats (picture changes inside the shot, for the pacing check), note. cue(t, type, {dur, gain, pan}) adds a sound (tools/mix.py: whoosh pop thud
// slam sparkle tock alarm bell chant slide).
// Floor line GY: puppets stand on it, the caption strip sits just below it. Waist heights: standY(s), kneelY(s), seatY(s).
// Framing: on(x, y, z, sy, sx) = the camera key that shows world point (x, y) at screen height sy (and x sx) at zoom z.
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob, sm, rnd, noise, rgba, softEll, TAU, depth, hud, VIEW, cardX } from './core/lib.js';
import { L, Le, At } from './core/timing.js';
import { puppet, flame } from './core/puppet.js';
import * as K from './core/cast.js';
import * as St from './core/stage.js';
import * as Sets from './core/sets.js';
import { birds } from './core/fx.js';
import { leather, holes, LIGHT } from './core/leather.js';

const GY = 1270;
const standY = (s, child) => GY - (child ? 300 : 430) * s;
const kneelY = (s) => GY - 156 * s;
const seatY = (s) => GY - 110 * s;
const face = (waist, s) => waist - 350 * s;                    // about where a puppet's face is
const on = (x, y, z, sy = 960, sx = 540) => {   // (sx, sy) are Short-screen points; in 16:9 they map like hud() does
  const s = VIEW.long ? VIEW.s : 1, oy = VIEW.long ? 70 : 0;
  return [x - (sx - 540) * s / (z * VIEW.k), y - ((sy - 960) * s + oy) / (z * VIEW.k), z];
};
const MESSENGER = { ...K.ASURA, skin: '#2E2A3A', lower: '#1E1A26', trim: '#6A5A8A', crown: 'horns', crownCol: '#2A2238', seed: 31 };

// ───────────── the film's own places ─────────────
/** dawn hills: the road Yama leaves by */
function dawnRoad(t, o = {}) {
  St.screen('dawn', t, { lamp: [300, 900] });
  depth(0.15, () => St.sunDisc(200, 600, 70, t));
  depth(0.25, () => birds(t, { n: 5, y: 420, speed: 40, s: 1.1 }));
  Sets.mountains(GY - 40, t, { col: '#6A4A58', seed: 3 });
  St.ground(GY, 'earth', t);
  Sets.motes(t, { n: 12 });
  return () => Sets.fore(() => Sets.fgPlants(t, { side: 'right' }), { d: 1.4, blur: 3 });
}
const omGlyphs = (t, x, y, a = 1) => {
  ctx.save(); ctx.font = '64px Yatra'; ctx.textAlign = 'center'; ctx.fillStyle = '#FFE9A8';
  for (let i = 0; i < 5; i++) { const ph = (t * 0.35 + i / 5) % 1; ctx.globalAlpha = a * Math.sin(ph * Math.PI) * 0.9; ctx.fillText('ॐ', x + Math.sin(i * 2.1 + t) * 70, y - ph * 420); }
  ctx.restore();
};
/** Yama's noose flying from (x0, y0) to (x1, y1); k = 0..1 */
function noose(x0, y0, x1, y1, k, ring = 0) {
  const x = lerp(x0, x1, k), y = lerp(y0, y1, k) - Math.sin(k * Math.PI) * 220;
  ctx.save(); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x) / 2, Math.min(y0, y) - 160 * Math.sin(k * Math.PI), x, y);
  ctx.strokeStyle = LIGHT.edge; ctx.lineWidth = 10; ctx.stroke(); ctx.strokeStyle = '#D9B26A'; ctx.lineWidth = 4.5; ctx.stroke();
  const rx = lerp(40, ring || 40, ring ? 1 : 0), ry = rx * 0.45;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.strokeStyle = LIGHT.edge; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = '#D9B26A'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
}
/** Yama on his buffalo at x (facing left); walk 0/1; returns the rider's hand point for the noose */
function yamaRide(x, s, t, o = {}) {
  St.buffalo(x, GY + 40, s, t, { flip: true, walk: o.walk || 0, dark: o.dark });
  const [sx, sy] = St.saddle(x, GY + 40, s, true), rs = s * 0.83;
  puppet(sx, sy - 40, rs, K.YAMA, { seat: 'cross', arm: o.arm || [60, 40], hold: o.hold ?? 'noose', hand: o.hand, armB: [40, 60], holdB: 'gada', eyes: 'wide', head: o.head || 0 }, t, { flip: true, dark: o.dark });
  return [sx - 150 * rs / 0.5, sy - 260 * rs / 0.5];
}
const BOY_PRAY = { seat: 'kneel', arm: [58, 52], armB: [52, 46], hand: 'open', handB: 'open', eyes: 'closed', head: 4 };
const BOY_HUG = { seat: 'kneel', arm: [48, 66], armB: [44, 60], hand: 'open', handB: 'open', eyes: 'closed', head: 8 };

export function buildShots() {
  const shots = [], cues = [];
  const cue = (t, type, o = {}) => cues.push({ t: Math.max(0, t), type, ...o });
  const shot = (i, draw, o = {}) => shots.push({ id: `L${i}`, at: i === 0 ? 0 : L(i) - 0.12, draw, ...o });
  const off = (j, i) => L(j) - (i === 0 ? 0 : L(i) - 0.12);      // when line j starts, in shot i's own time

  // 0 · the hook: close on the praying boy, pulling back to the temple; his death is fixed at sixteen
  shot(0, (lt, d, t) => {
    const front = Sets.templeNight(t, { glow: 0.45 });
    puppet(470, kneelY(0.6), 0.6, K.BOY, BOY_PRAY, t, { flip: true });
    front();
    hud(() => St.card(800, 520, 300, 220, '16', { size: 160, scale: eob(seg(lt, 0.7, 1.2)) || 0.001, rot: 0.06 }));
    St.toran(t);
  }, { move: [on(450, face(kneelY(0.6), 0.6), 1.75, 760), [540, 930, 1.04]], tr: 'cut', beats: [0.7] });
  cue(0.05, 'bell', { gain: 0.8 }); cue(0.8, 'slam', { gain: 0.6 });

  // 1 · Yama himself comes: he rides in from the right, his shadow huge on the screen
  shot(1, (lt, d, t) => {
    const x = lerp(1450, 830, eo(seg(lt, 0, 2.0))), walk = lt < 2.0 ? 1 : 0;
    const front = Sets.templeNight(t, { mood: St.moodMix('night', 'danger', eo(seg(lt, 0, 1.2))), glow: 0.3, post: false, front: 'bells,lamps',
      behind: () => Sets.shadowOf(() => yamaRide(x, 0.62, t, { walk }), { at: [x, GY], scale: 1.7, a: 0.4 * eo(seg(lt, 0.2, 1.4)), dx: -220, dy: -90, blur: 5 }) });
    puppet(400, kneelY(0.6), 0.6, K.BOY, { ...BOY_PRAY, eyes: 'wide', head: 0 }, t, { flip: true });
    yamaRide(x, 0.62, t, { walk });
    front();
    St.toran(t);
  }, { move: [[820, 900, 1.06], [620, 930, 1.14]], tr: 'cut' });
  cue(L(1), 'thud', { gain: 0.9 }); cue(L(1) + 0.2, 'alarm', { dur: 1.6, gain: 0.5 });

  // 2 · ... and went back empty-handed: the camera follows him away over the hills at dawn
  shot(2, (lt, d, t) => {
    const front = dawnRoad(t);
    const x = lerp(560, 1250, eio(seg(lt, 0.1, d + 0.4)));
    St.buffalo(x, GY + 40, 0.62, t, { walk: 1, dark: 0.2 });
    const [sx, sy] = St.saddle(x, GY + 40, 0.62, false);
    puppet(sx, sy - 40, 0.52, K.YAMA, { seat: 'cross', arm: [20, 30], handB: 'open', armB: [10, 10], head: 12 }, t, { dark: 0.2 });
    front();
    hud(() => St.card(330, 520, 360, 170, 'खाली हाथ', { size: 74, scale: eob(seg(lt, 0.5, 0.9)) || 0.001, col: '#E3B26A', rot: -0.05 }));   // fixed to the screen: the pan can't push it out
    St.toran(t);
  }, { move: [[500, 900, 1.08], [780, 880, 1.1]] });
  cue(L(2), 'whoosh');

  // 3 · Kaise? a quick push into the boy's face
  shot(3, (lt, d, t) => {
    St.screen('void', t, { lamp: [560, 700] });   // a black stage, one pool of light: the hook's question
    puppet(560, 1420, 1.25, K.BOY, { arm: [20, 30], armB: [10, 10], eyes: 'closed', head: -4 }, t, { flip: true });
    St.ground(GY, 'stone', t); St.diyas(GY + 60, t, 4, 80, 1000, 0.55);   // the floor in front: a waist-up close-up
    Sets.fore(() => Sets.fgPillars({ x: VIEW.long ? [VIEW.x0 + 110, VIEW.x1 - 110] : [VIEW.x0 - 20, VIEW.x1 + 20] }), { blur: 4 });
    St.card(250, 520, 240, 260, '?', { size: 200, scale: eob(seg(lt, 0.05, 0.4)) || 0.001, col: '#E9C27A' });
    St.toran(t);
  }, { move: [[560, 760, 1.0], [600, 690, 1.14]], roll: [0, -1.4], ease: 'lin', tr: 'cut', light: [560, 760] });
  cue(L(3), 'pop', { gain: 1.1 });

  // 4 · the title: tilt down from the light to the lingam (the title plate is drawn by the overlay)
  shot(4, (lt, d, t) => {
    const front = Sets.heaven(t, { ry: 980, r: 720 });
    St.lingam(540, GY + 30, 1.0, { glow: 0.9 + Math.sin(t * 2.2) * 0.1 });
    St.diyas(GY + 60, t, 4, 120, 960, 0.6);
    front();
    St.toran(t);
  }, { move: [[540, 720, 1.16], [540, 940, 1.04]], tr: 'flash' });
  cue(L(4), 'sparkle'); cue(L(4) + 0.1, 'chant', { dur: 3, gain: 0.6 });

  // 5 · the sage and his wife have no child: a slow pan from their hut to them
  shot(5, (lt, d, t) => {
    const front = Sets.ashram(t, { mood: 'dusk', sunY: 720, lit: true, treeX: 930 });
    depth(0.3, () => birds(t, { n: 4, y: 520, speed: 34 }));
    puppet(500, standY(0.6), 0.6, K.SAGE, { arm: [12, 20], armB: [-4, 8], head: 14, eyes: 'closed' }, t);
    const grief = lt > 2.2;   // a pose snap: she lifts her hand to her face
    puppet(740, standY(0.58), 0.58, K.MOTHER, grief ? { arm: [150, 120], hand: 'open', armB: [0, 10], head: 22, eyes: 'closed' } : { arm: [18, 40], hand: 'open', armB: [0, 10], head: 16 }, t, { flip: true });
    front();
    St.nameTag(500, standY(0.6) - 350, 'ऋषि मृकण्डु', { k: seg(lt, 0.2, 0.6), t });   // a name tag the first time we meet him
    St.toran(t);
  }, { move: [[300, 860, 1.12], [600, 900, 1.15]], beats: [2.2] });

  // 6 · years of penance: suns and moons pass while the camera slowly pulls back
  shot(6, (lt, d, t) => {
    const k = (lt / Math.max(0.1, d)) * 2 % 1, night = Math.sin(k * Math.PI), ang = k * Math.PI;
    const front = Sets.ashram(t, { mood: St.moodMix('day', 'night', night), lamp: [540, 800], sun: false, hutX: false, treeX: 120, treeS: 0.8, stars: night > 0.5,
      behind: () => depth(0.15, () => { const x = 540 - Math.cos(ang) * 440, y = 760 - Math.sin(ang) * 400; if (night < 0.5) St.sunDisc(x, y, 70, t); else St.moonDisc(x, y, 56); }) });
    puppet(560, seatY(0.68), 0.68, K.SAGE, { seat: 'cross', arm: [40, 120], hand: 'open', armB: [30, 110], eyes: 'closed', still: false }, t);
    St.lingam(800, GY + 30, 0.55, { glow: 0.4 });
    front();
    St.toran(t);
  }, { move: [[560, 980, 1.26], [560, 900, 1.02]], beats: [1.6] });
  [0.6, 1.4, 2.2].forEach((x) => cue(L(6) + x, 'tock', { gain: 0.8 }));

  // 7 · Shiva is pleased, and asks a hard question: he comes down from the sky in a glow, the camera follows him down
  shot(7, (lt, d, t) => {
    const front = Sets.heaven(t, { ry: 720 });
    const down = eo(seg(lt, 0, 1.4)), sy = standY(0.66) - (1 - down) * 620;
    St.rays(640, sy - 160, 300 + 160 * (1 - down), t, 0.6 + 0.4 * (1 - down));
    puppet(640 + Math.sin(down * Math.PI) * 30, sy, 0.66, K.SHIVA, { arm: [110, 60], hand: 'bless', armB: [40, 60], holdB: 'trishul' }, t, { alpha: clamp(lt / 0.35), flip: true });
    puppet(280, kneelY(0.55), 0.55, K.SAGE, { seat: 'kneel', arm: [70, 80], hand: 'open', armB: [60, 80], head: 10 }, t);
    front();
    St.toran(t);
  }, { move: [[600, 560, 1.16], [580, 760, 1.18, 1.4], [520, 880, 1.12]], tr: 'flash' });
  cue(L(7), 'sparkle'); cue(L(7) + 1.2, 'chant', { dur: 1.6, gain: 0.4 });

  // 8-10 · the choice: the camera goes to the first card, crosses to the second, then pushes in on the chosen one
  const t9 = off(9, 8), t10 = off(10, 8);
  shot(8, (lt, d, t) => {
    const front = Sets.heaven(t, { ry: 640, a: 0.55 });
    const pick = lt < t9 ? 0 : lt < t10 ? 1 : 2;
    puppet(540, standY(0.6), 0.6, K.SHIVA, { arm: [70, 30], hand: 'open', armB: [40, 60], holdB: 'trishul' }, t, { flip: pick === 1 });
    front();
    const a1 = eob(seg(lt, 0.1, 0.5)), a2 = eob(seg(lt, t9 + 0.1, t9 + 0.5)), fall = seg(lt, t10 + 0.3, t10 + 1.2), glowR = eo(seg(lt, t10 + 0.2, t10 + 0.9));
    ctx.save(); ctx.globalAlpha = 1 - seg(lt, t10 + 0.2, t10 + 0.8) * 0.75;
    St.card(230, 470 + fall * 60, 330, 250, '100 साल\nमूर्ख पुत्र', { size: 76, size2: 46, scale: a1 || 0.001, col: '#C9B48A', rot: -0.05 - fall * 0.2 }); ctx.restore();
    if (glowR) St.rays(850, 470, 260, t, glowR * 0.9);
    if (a2) St.card(850, 470, 330, 250, '16 साल\nज्ञानी भक्त', { size: 76, size2: 46, scale: a2 * (1 + glowR * 0.1), col: '#F2C870', rot: 0.05 });
    St.toran(t);
  }, { move: [[480, 860, 1.06, 0], [380, 820, 1.14, t9 - 0.2], [720, 800, 1.14, t10 - 0.1], on(800, 520, 1.34, VIEW.long ? 660 : 560, 640)], beats: [t9 + 0.1, t10 + 0.2] });
  cue(L(8) + 0.1, 'pop'); cue(L(9) + 0.1, 'pop'); cue(L(10) + 0.2, 'sparkle');

  // 11 · Markandeya is born: light, and the camera moves in on him
  shot(11, (lt, d, t) => {
    const front = Sets.ashram(t, { mood: 'dawn', sunY: 520, lit: true, treeX: 960 });
    St.rays(560, standY(0.5) - 120, 380, t, eo(seg(lt, 0, 1)) * 0.8);
    puppet(560, standY(0.5, true), 0.5, K.BOY, { arm: [100, 70], hand: 'bless', armB: [10, 20] }, t, { rise: seg(lt, 0.1, 0.7) });
    puppet(330, standY(0.58), 0.58, K.MOTHER, { arm: [70, 60], hand: 'open', armB: [20, 20] }, t);
    puppet(800, standY(0.6), 0.6, K.SAGE, { arm: [70, 80], hand: 'open', armB: [30, 40] }, t, { flip: true });
    front();
    St.nameTag(560, standY(0.5, true) - 340, 'मार्कण्डेय', { k: seg(lt, 0.7, 1.1), t });
    St.toran(t);
  }, { move: [[540, 960, 1.0], [560, 850, 1.2]] });
  cue(L(11), 'chant', { dur: 2.5, gain: 0.5 });

  // 12 · a devotee from childhood: the temple by day, panning from its door to the boy
  shot(12, (lt, d, t) => {
    const front = Sets.templeNight(t, { mood: 'day', lamp: [420, 820], stars: false, moon: false, sun: 860, templeX: 220, lx: 330, ls: 0.66, glow: 0.3, lit: false, front: 'lamps' });
    puppet(600, standY(0.5, true), 0.5, K.BOY, { arm: [80, 100], hand: 'open', armB: [70, 100], handB: 'open', eyes: 'closed' }, t, { flip: true });
    front();
    Sets.hangers(t);
    St.toran(t);
  }, { move: [[300, 880, 1.16], [540, 930, 1.1]] });
  cue(L(12) + 0.3, 'bell', { gain: 0.5 });

  // 13 · every year the parents worry more: their courtyard at twilight, a ring of lamps lights one a year
  shot(13, (lt, d, t) => {
    const front = Sets.courtyard(t, { mood: 'twilight', tulsi: 215, rangoli: 560, door: 960, lamps: [-300, 1340] });
    puppet(400, standY(0.6), 0.6, K.SAGE, { arm: [30, 120], hand: 'open', armB: [-4, 8], head: 16, eyes: 'closed' }, t);
    puppet(700, standY(0.58), 0.58, K.MOTHER, { arm: [14, 50], hand: 'open', armB: [0, 10], head: 18, eyes: 'closed' }, t, { flip: true });
    front();
    const k = seg(lt, 0, d * 0.9), yr = Math.min(15, 1 + Math.floor(k * 15));
    hud(() => St.lampRing(cardX(540, 1330), VIEW.long ? 690 : 480, VIEW.long ? 175 : 135, 15, k, t, { label: String(yr), size: 96 }));   // beside them in 16:9
    St.toran(t);
  }, { move: [[520, 900, 1.04], [600, 820, 1.2]], beats: [1.7] });
  cue(L(13), 'tock', { gain: 0.7 }); cue(L(13) + 1.1, 'tock', { gain: 0.7 }); cue(L(13) + 2.2, 'tock', { gain: 0.7 });

  // 14 · at fifteen he learns the truth: from the father, across to the boy's face
  shot(14, (lt, d, t) => {
    const front = Sets.ashram(t, { mood: 'dusk', sun: false, lit: true, treeX: 1000, hutX: 120 });
    puppet(380, standY(0.62), 0.62, K.SAGE, { arm: [80, 30], hand: 'open', armB: [10, 20], talk: 1, head: 8 }, t);
    const shock = lt > 1.2;   // a pose snap: the truth lands
    puppet(shock ? 700 : 680, standY(0.55, true), 0.55, K.BOY, shock ? { arm: [120, 100], hand: 'open', armB: [6, 10], eyes: 'wide', lean: -6 } : { arm: [10, 20], armB: [6, 10], eyes: 'open' }, t, { flip: true });
    front();
    St.toran(t);
  }, { move: [on(380, face(standY(0.62), 0.62), 1.3, 700), on(680, face(standY(0.55, true), 0.55), 1.55, 700, 520)], beats: [1.2] });

  // 15 · but he was not afraid
  shot(15, (lt, d, t) => {
    Sets.heaven(t, { ry: 760, a: 0.6, front: 'none' });
    puppet(560, 1420, 1.25, K.BOY, { arm: [40, 120], hand: 'open', armB: [30, 110], eyes: 'closed' }, t, { flip: true });
    St.ground(GY, 'cloud', t);   // the floor in front: a waist-up close-up
    Sets.fore(() => Sets.fgClouds(t), { blur: 4 });
    St.toran(t);
  }, { move: [[520, 800, 1.0], [580, 700, 1.12]] });
  cue(L(15), 'chant', { dur: 2.2, gain: 0.5 });

  // 16 · day and night he chants by the lingam: a slow sweep round him
  shot(16, (lt, d, t) => {
    const front = Sets.templeNight(t, { glow: 0.6 });
    const r16 = eo(seg(lt, 2.3, 3.0)); if (r16) St.rays(520, seatY(0.62) - 140, 380 * r16, t, 0.6 * r16);   // his japa begins to glow
    puppet(520, seatY(0.62), 0.62, K.BOY, { seat: 'cross', arm: [40, 120], hand: 'open', armB: [30, 110], eyes: 'closed', talk: 0.6 }, t, { flip: true });
    omGlyphs(t, 520, 760);
    front();
    St.toran(t);
  }, { move: [[720, 900, 1.12], [430, 930, 1.2]], roll: [0.6, -0.6], beats: [2.3] });
  cue(L(16), 'chant', { dur: Le(16) - L(16), gain: 0.55 });

  // 17-18 · Yama's messengers come, shadowy and see-through ... and a ring of light drives them back
  const t18 = off(18, 17);
  shot(17, (lt, d, t) => {
    const back = lt >= t18, lb = lt - t18, ring = back ? eo(seg(lb, 0, 0.8)) : 0;
    const push = back ? eio(seg(lb, 0.4, 1.6)) * 300 : 0, come = eo(seg(lt, 0, 1.8));
    const xs = [0, 170].map((dx) => lerp(1350, 770, come) + dx + push);
    const msg = () => xs.forEach((x, k) => puppet(x, standY(0.5) + k * 10, 0.5, MESSENGER, { arm: back ? [100, 20] : [70, 20], hand: 'open', armB: [20, 10], walk: back || come < 1 ? 1 : 0, eyes: 'wide' }, t, { flip: true, dark: k * 0.3, seed: 40 + k }));
    const front = Sets.templeNight(t, { mood: St.moodMix('night', 'danger', 0.35), glow: 0.7, front: 'bells,lamps',
      behind: () => Sets.shadowOf(msg, { at: [xs[0], GY], scale: 1.5, a: 0.35, dx: -120, dy: -60, blur: 6 }) });
    if (ring) St.rays(400, seatY(0.58) - 120, 360 * ring, t, 0.75);   // the glow of his japa, behind him
    puppet(400, seatY(0.58), 0.58, K.BOY, { seat: 'cross', arm: [40, 120], hand: 'open', armB: [30, 110], eyes: 'closed', talk: 0.5 }, t, { flip: true });
    if (ring) { omGlyphs(t, 400, 800, ring); St.aura(400, seatY(0.58) - 110, 150 + 90 * ring, t, { a: ring }); }   // the ring of his japa
    Sets.ghost(msg, { a: 0.85, glow: 0.35 });
    front();
    St.toran(t);
  }, { move: [[420, 920, 1.12, 0], [780, 880, 1.16, t18 - 0.3], [540, 900, 1.08, t18 + 0.8], [520, 910, 1.0]], beats: [t18] });
  cue(L(17), 'alarm', { dur: 1.8, gain: 0.45 }); cue(L(18) + 0.1, 'whoosh'); cue(L(18) + 0.2, 'sparkle');

  // 19 · Yama himself, on his buffalo: the camera tilts up from the hooves to his face; his shadow fills the screen
  shot(19, (lt, d, t) => {
    const x = lerp(1400, 860, eo(seg(lt, 0, 1.6))), walk = lt < 1.6 ? 1 : 0;
    const front = Sets.templeNight(t, { mood: 'danger', glow: 0.4, moon: false, post: false, front: 'lamps',
      behind: () => Sets.shadowOf(() => yamaRide(x, 0.7, t, { walk }), { at: [x, GY], scale: 1.9, a: 0.5, dx: -300, dy: -140, blur: 5 }) });
    yamaRide(x, 0.7, t, { walk });
    front();
    St.toran(t);
  }, { move: [[880, 1160, 1.3], on(850, 760, 1.24, VIEW.long ? 820 : 700)], tr: 'cut', shake: (lt) => (lt < 1.6 ? 3 : 0) });
  cue(L(19), 'thud'); cue(L(19) + 0.6, 'thud', { gain: 0.7 });

  // 20 · he holds the lingam tight: in close
  shot(20, (lt, d, t) => {
    const front = Sets.templeNight(t, { mood: 'danger', glow: 0.55, moon: false, lx: 420, templeX: 330 });
    puppet(560, kneelY(0.62), 0.62, K.BOY, BOY_HUG, t, { flip: true });
    front();
    St.toran(t);
  }, { move: [[520, 1060, 1.45], [470, 1000, 1.7]] });

  // 21-22 · the noose flies (the camera follows it) ... and falls on the lingam too
  const t22 = off(22, 21);
  shot(21, (lt, d, t) => {
    const landed = lt >= t22;
    const front = Sets.templeNight(t, { mood: 'danger', glow: 0.5, moon: false, lx: 300, front: 'bells,lamps' });
    puppet(440, kneelY(0.56), 0.56, K.BOY, BOY_HUG, t, { flip: true });
    const [hx, hy] = yamaRide(880, 0.6, t, { arm: landed ? [80, 10] : [lerp(150, 80, eo(seg(lt, 0, 0.5))), 10], hand: 'fist', hold: '' });
    noose(hx, hy, 360, GY - 120, landed ? 1 : eo(seg(lt, 0.3, 1.2)), landed ? 150 : 0);
    front();
    St.toran(t);
  }, { move: [on(860, 800, 1.3, 700), [560, 920, 1.25, 1.0], [380, 1040, 1.45, t22], [370, 1060, 1.55]], tr: 'cut', shake: (lt) => (lt > t22 && lt < t22 + 0.3 ? 8 : 0), beats: [t22] });
  cue(L(21) + 0.3, 'whoosh', { gain: 1.2 }); cue(L(22), 'slam', { gain: 0.7 });

  // 23 · a flame rises from the lingam: the camera rises with it
  shot(23, (lt, d, t) => {
    const front = Sets.templeNight(t, { mood: St.moodMix('danger', 'divine', eo(seg(lt, 0, 1.2))), glow: 1, moon: false, stars: false, lx: 540, templeX: 180, post: false });
    St.rays(540, GY - 300, 700 * eo(seg(lt, 0, 0.8)), t, 1);
    const up = eo(seg(lt, 0, 1.2));
    for (let i = 0; i < 5; i++) flame(440 + i * 50, GY - 160 - Math.sin(i) * 20 - up * 40, (2.4 + up * 1.2) + Math.sin(i * 1.7) * 0.6, t, i + 3);
    front();
    St.toran(t);
  }, { move: [[540, 1120, 1.3], [540, 800, 1.08]], tr: 'flash', trDur: 0.5 });
  cue(L(23), 'slam'); cue(L(23) + 0.1, 'sparkle', { dur: 1.6 });

  // 24 · Mahadev appears, in anger: his shadow towers on the screen, the camera looks up at him
  shot(24, (lt, d, t) => {
    const up = eob(seg(lt, 0, 1.0));
    const shiva = () => puppet(560, lerp(GY + 200, standY(0.78), up), 0.78, K.SHIVA, { arm: [lerp(20, 120, up), 40], hand: 'fist', armB: [50, 70], holdB: 'trishul', eyes: 'wide', head: -4 }, t, { flip: true });
    const front = Sets.templeNight(t, { mood: St.moodMix('divine', 'danger', 0.45), lamp: [540, 700], glow: 1, moon: false, stars: false, lx: false, templeX: 120, post: false,
      behind: () => { depth(0.3, () => St.rays(540, 700, 760, t, 0.95, '#F08A3A')); Sets.shadowOf(shiva, { at: [560, GY], scale: 1.6, a: 0.35 * up, dy: -60, blur: 6 }); } });
    St.lingam(540, GY + 30, 0.7, { glow: 1 });
    shiva();
    front();
    St.toran(t);
  }, { move: [[560, 960, 1.02], on(560, face(standY(0.78), 0.78), 1.3, 620)], roll: [-0.8, 0.4], tr: 'cut' });
  cue(L(24), 'slam', { gain: 0.9 }); cue(L(24) + 0.2, 'chant', { dur: 2.5, gain: 0.6 });

  // 25 · one kick, and Yama falls: the camera swings with the fall
  shot(25, (lt, d, t) => {
    const front = Sets.templeNight(t, { mood: St.moodMix('divine', 'danger', 0.6), lamp: [380, 760], glow: 0.8, moon: false, stars: false, lx: false, templeX: -100, post: 1060, front: 'bells,lamps',
      behind: () => depth(0.3, () => St.rays(380, 760, 560, t, 0.7, '#F08A3A')) });
    puppet(380, standY(0.72), 0.72, K.SHIVA, { arm: [lerp(60, 100, eo(seg(lt, 0.2, 0.5))), 10], hand: 'open', armB: [50, 70], holdB: 'trishul', eyes: 'wide', lean: lerp(0, 8, eo(seg(lt, 0.2, 0.5))) }, t);
    const fall = eio(seg(lt, 0.4, 1.3));
    ctx.save(); ctx.translate(760 + fall * 120, GY); ctx.rotate(fall * 1.35);
    puppet(0, -430 * 0.6, 0.6, K.YAMA, { arm: [lerp(30, 150, fall), 20], hand: 'open', armB: [lerp(10, 120, fall), 10], handB: 'open', eyes: 'wide' }, t, { flip: true });
    ctx.restore();
    front();
    St.toran(t);
  }, { move: [[460, 880, 1.16], [740, 960, 1.1]], tr: 'cut', shake: (lt) => (lt > 0.4 && lt < 0.8 ? 14 : 0) });
  cue(L(25) + 0.45, 'thud', { gain: 1.2 });

  // 26-27 · Kalantaka: from his face, the camera pulls back as the names appear
  const t27 = off(27, 26);
  shot(26, (lt, d, t) => {
    const front = Sets.heaven(t, { ry: 700, r: 720 });
    puppet(540, standY(0.72), 0.72, K.SHIVA, { arm: [120, 60], hand: 'bless', armB: [50, 70], holdB: 'trishul' }, t, { flip: true });
    front();
    const second = lt >= t27, k = second ? eob(seg(lt, t27 + 0.05, t27 + 0.45)) : eob(seg(lt, 0.05, 0.45));
    hud(() => St.card(cardX(540, 930), 470, second ? 520 : 600, second ? 190 : 210, second ? 'काल का अंत' : 'कालान्तक', { size: second ? 86 : 110, scale: k || 0.001, col: second ? '#F2C870' : '#E8B35A' }));
    St.toran(t);
  }, { move: [on(540, face(standY(0.72), 0.72), 1.7, 900), [540, 860, 1.04]], tr: 'cut', beats: [t27] });
  cue(L(26), 'slam'); cue(L(26) + 0.05, 'bell'); cue(L(27), 'pop');

  // 28 · at the gods' plea, Yama is given life again: from the praying gods across to Yama rising
  shot(28, (lt, d, t) => {
    const front = Sets.heaven(t, { ry: 760, a: 0.5 });
    depth(0.82, () => {
      puppet(120, standY(0.42) - 160, 0.42, K.INDRA, { arm: [10, 140], armB: [5, 140], hand: 'pray', handB: 'pray' }, t, { dark: 0.15 });
      puppet(-80, standY(0.42) - 150, 0.42, K.BRAHMA, { arm: [10, 140], armB: [5, 140], hand: 'pray', handB: 'pray' }, t, { dark: 0.2 });
    });
    Sets.haze(GY - 100, { d: 0.85, a: 0.18, h: 300 });
    puppet(330, standY(0.66), 0.66, K.SHIVA, { arm: [80, 30], hand: 'bless', armB: [40, 60], holdB: 'trishul' }, t);
    const rise = eo(seg(lt, 0.6, 2.2));
    ctx.save(); ctx.translate(780, GY); ctx.rotate((1 - rise) * 1.3);
    puppet(0, -430 * 0.58, 0.58, K.YAMA, { arm: [lerp(20, 80, rise), lerp(10, 100, rise)], hand: 'open', armB: [lerp(10, 70, rise), lerp(10, 100, rise)], handB: 'open', eyes: rise > 0.5 ? 'open' : 'closed' }, t, { flip: true });
    ctx.restore();
    front();
    St.toran(t);
  }, { move: [[200, 860, 1.12], [600, 900, 1.12], [700, 920, 1.15]], beats: [1.4] });
  cue(L(28) + 0.6, 'sparkle', { dur: 1.8 });

  // 29-30 · the boon: Shiva blesses the kneeling boy ... who rises, sixteen for ever
  const t30 = off(30, 29);
  shot(29, (lt, d, t) => {
    const front = Sets.heaven(t, { ry: 740, rx: lerp(540, 720, eo(seg(lt, t30 - 0.3, t30 + 0.6))) });
    puppet(330, standY(0.7), 0.7, K.SHIVA, { arm: [110, 60], hand: 'bless', armB: [40, 60], holdB: 'trishul' }, t);
    const rise = eo(seg(lt, t30, t30 + 0.8));
    if (rise <= 0) puppet(720, kneelY(0.6), 0.6, K.BOY, { seat: 'kneel', arm: [80, 100], hand: 'open', armB: [70, 100], handB: 'open', eyes: 'closed' }, t, { flip: true });
    else {
      St.rays(720, standY(0.62, true) - 140, 340 * rise, t, 0.8 * rise);
      puppet(720, lerp(kneelY(0.6), standY(0.62, true), rise), 0.62, K.BOY, { arm: [lerp(80, 110, rise), 60], hand: 'bless', armB: [10, 20] }, t, { flip: true });
    }
    front();
    if (lt > t30) hud(() => St.card(560, 470, 330, 240, '16\nसदा', { size: 108, size2: 54, lh: 60, scale: eob(seg(lt, t30 + 0.2, t30 + 0.6)) || 0.001 }));
    St.toran(t);
  }, { move: [[520, 900, 1.04, 0], [620, 880, 1.12, t30], on(720, face(standY(0.62, true), 0.62), 1.38, 760, 600)], beats: [t30] });
  cue(L(29), 'sparkle'); cue(L(30) + 0.3, 'pop');

  // 31-32 · so how did death lose? Not by fear. By devotion.
  shot(31, (lt, d, t) => {
    const front = Sets.templeNight(t, { glow: 0.7 });
    puppet(470, kneelY(0.6), 0.6, K.BOY, BOY_PRAY, t, { flip: true });
    front();
    hud(() => St.card(790, 520, 280, 240, '?', { size: 180, scale: eob(seg(lt, 0.1, 0.45)) || 0.001 }));
    St.toran(t);
  }, { move: [on(460, face(kneelY(0.6), 0.6), 1.45, 800), [520, 930, 1.08]], tr: 'lamp', lampAt: [470, 1030] });
  cue(L(31), 'pop');
  shot(32, (lt, d, t) => {
    Sets.heaven(t, { ry: 700, a: 0.9, front: 'none' });
    puppet(560, 1420, 1.25, K.BOY, { arm: [40, 120], hand: 'open', armB: [30, 110], eyes: 'closed' }, t, { flip: true });
    St.ground(GY, 'cloud', t);   // the floor in front: a waist-up close-up
    Sets.fore(() => Sets.fgClouds(t), { blur: 4 });
    const a = (Le(32) - L(32)) * 0.45;
    if (lt > a) hud(() => St.card(540, 440, 380, 170, 'भक्ति', { size: 100, scale: eob(seg(lt, a, a + 0.4)) || 0.001 }));
    St.toran(t);
  }, { move: [[540, 780, 1.0], [600, 700, 1.12]] });
  cue(L(32) + 0.1, 'chant', { dur: 2.4, gain: 0.5 }); cue(At(32, 0.5), 'sparkle');

  // 33 · the temple where this is worshipped today: tilt down from its tower to the lamps; people walk in
  shot(33, (lt, d, t) => {
    St.screen('dawn', t, { lamp: [540, 700] });
    depth(0.15, () => St.sunDisc(840, 560, 76, t));
    depth(0.25, () => birds(t, { n: 6, y: 380, speed: 46 }));
    Sets.mountains(GY - 120, t, { col: '#7A5A6A', seed: 4 });
    St.ground(GY, 'stone', t);
    Sets.lampPost(150, GY + 10, 0.95, t); Sets.lampPost(930, GY + 10, 0.95, t);
    St.temple(540, GY, 1.25, { lit: true, t });
    St.diyas(GY + 60, t, 6, 70, 1010, 0.6);
    for (let k = 0; k < 3; k++) {
      const x = lerp(1250 + k * 130, 760 + k * 120, eo(seg(lt, 0.2 + k * 0.3, d)));
      puppet(x, standY(0.4) + 120, 0.4, k === 1 ? K.MOTHER : K.VILLAGER, { arm: [60, 90], hold: 'diya', armB: [10, 10], walk: 1 }, t, { flip: true, seed: 60 + k, dark: 0.15 });
    }
    Sets.motes(t, { n: 14 });
    Sets.fore(() => Sets.fgLamps(t, { n: 5 }), { d: 1.35, blur: 2 });
    Sets.hangers(t);
    hud(() => St.plate('तिरुक्कडवूर', { sub: 'तमिलनाडु', x: cardX(540, 1480), y: VIEW.long ? 520 : 400, size: VIEW.long ? 88 : 66, k: seg(lt, 1.5, 2.1), t }));   // the place, on a hanging plate
    St.toran(t);
  }, { move: [[540, 560, 1.26], [600, 960, 1.04]], beats: [1.5] });
  cue(L(33), 'bell', { gain: 0.8 });

  // 34 · Har Har Mahadev
  shot(34, (lt, d, t) => {
    const front = Sets.heaven(t, { ry: 720 });
    puppet(380, standY(0.68), 0.68, K.SHIVA, { arm: [110, 60], hand: 'bless', armB: [40, 60], holdB: 'trishul' }, t);
    puppet(760, standY(0.5, true), 0.5, K.BOY, { arm: [80, 100], hand: 'open', armB: [70, 100], handB: 'open' }, t, { flip: true });
    front();
    hud(() => St.card(cardX(540, 1350), 440, 640, 180, 'हर हर महादेव', { size: 92, scale: eob(seg(lt, 0.2, 0.6)) || 0.001 }));
    St.toran(t);
  }, { move: [[640, 860, 1.2], [540, 900, 1.04]] });
  cue(L(34) + 0.2, 'bell', { gain: 0.6 });

  return { shots, cues };
}
