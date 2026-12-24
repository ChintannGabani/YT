// The sets sheet: every ready scene (src/core/sets.js) with a puppet for scale, and the depth effects.
//   node tools/capture.mjs stylesheet ../sets-sheet.png sets.html          (sets.html?t=2&big=templeNight: one scene, full size)
//   node tools/capture.mjs stylesheet ../sets-sheet-2.png sets.html set=2  (page 2: the Purana places, visions, effects)
import { setCtx, ctx, W, H, CAM, camMatrix, hud, setFormat } from './core/lib.js';
import { puppet } from './core/puppet.js';
import * as K from './core/cast.js';
import * as St from './core/stage.js';
import * as Sets from './core/sets.js';
import { capStrip } from './core/captions.js';
import { stageLight, dustLight, LIT } from './core/light.js';

const ff = new FontFace('Yatra', 'url(fonts/YatraOne-Regular.ttf)'); await ff.load(); document.fonts.add(ff);
await document.fonts.load('600 40px Poppins');
const q0 = new URLSearchParams(location.search); if (q0.get('format')) setFormat(q0.get('format'));   // sets.html?format=long: the 16:9 frame
const cv = document.getElementById('cv'), S = cv.getContext('2d');
const off = document.createElement('canvas'); off.width = W; off.height = H; const O = off.getContext('2d');
const q = new URLSearchParams(location.search), t = +(q.get('t') || 1.3), GY = Sets.GY;
const standY = (s, c) => GY - (c ? 300 : 430) * s, kneelY = (s) => GY - 156 * s, seatY = (s) => GY - 110 * s;
const cam = (q.get('cam') || '540,960,1').split(',').map(Number);
if (q.has('nocache')) globalThis.NOCACHE = true;

const SCENES = [
  ['templeNight', 'मंदिर · रात', () => { const f = Sets.templeNight(t, {}); puppet(470, kneelY(0.6), 0.6, K.BOY, { seat: 'kneel', arm: [58, 52], armB: [52, 46], hand: 'open', handB: 'open', eyes: 'closed' }, t, { flip: true }); f(); }],
  ['ashram', 'आश्रम', () => { const f = Sets.ashram(t, { mood: 'dusk', sunY: 640, lit: true }); puppet(470, standY(0.6), 0.6, K.SAGE, { arm: [40, 30], hand: 'open' }, t); f(); }],
  ['heaven', 'स्वर्ग', () => { const f = Sets.heaven(t, {}); puppet(540, standY(0.7), 0.7, K.SHIVA, { arm: [110, 60], hand: 'bless', armB: [40, 60], holdB: 'trishul' }, t); f(); }],
  ['palaceHall', 'महल', () => { const f = Sets.palaceHall(t, {}); puppet(560, standY(0.62), 0.62, K.KING, { arm: [60, 30], hand: 'open' }, t, { flip: true }); f(); }],
  ['forest', 'वन', () => { const f = Sets.forest(t, {}); puppet(420, standY(0.6), 0.6, K.RAMA, { arm: [40, 30], armB: [30, 10], holdB: 'bow' }, t); f(); }],
  ['riverbank', 'नदी तट', () => { const f = Sets.riverbank(t, {}); puppet(560, standY(0.58), 0.58, K.MOTHER, { arm: [60, 60], hand: 'open' }, t, { flip: true }); f(); }],
  ['kailash', 'कैलाश', () => { const f = Sets.kailash(t, {}); puppet(540, seatY(0.7), 0.7, K.SHIVA, { seat: 'cross', arm: [40, 120], hand: 'open', armB: [30, 110], eyes: 'closed' }, t); f(); }],
  ['shadow + ghost', 'छाया · प्रेत', () => {
    const f = Sets.templeNight(t, { mood: 'danger', moon: false, front: 'none', post: false });
    Sets.shadowOf(() => puppet(800, standY(0.6), 0.6, K.YAMA, { arm: [80, 30], hold: 'noose', armB: [40, 50], holdB: 'gada' }, t, { flip: true }), { at: [800, GY], scale: 1.8, a: 0.5, blur: 4, dx: 180 });
    puppet(400, kneelY(0.58), 0.58, K.BOY, { seat: 'kneel', arm: [58, 52], armB: [52, 46], hand: 'open', handB: 'open', eyes: 'closed' }, t, { flip: true });
    Sets.ghost(() => puppet(820, standY(0.55), 0.55, K.YAMA, { arm: [80, 30], hand: 'open' }, t, { flip: true }), { a: 0.5 });
    f();
  }],
  ['sea', 'सागर', () => { const f = Sets.sea(t, { shore: 'left' }); const top = Sets.lotusThrone(640, GY + 20, 0.95, t); puppet(640, top - 430 * 0.62, 0.62, K.VISHNU, { arm: [100, 40], hand: 'bless', armB: [40, 70], holdB: 'conch' }, t); f(); }],
  ['void', 'अंधेरा मंच', () => { St.screen('void', t, { lamp: [540, 1000] }); St.ground(GY, 'stone', t); puppet(540, standY(0.66), 0.66, K.YAMA, { arm: [90, 20], hold: 'noose', armB: [40, 50], holdB: 'gada', eyes: 'wide' }, t, { flip: true }); }],
  ['yagna · ember', 'यज्ञ', () => { const f = Sets.ashram(t, { mood: 'ember', front: 'none' }); Sets.yagna(560, GY + 30, 0.8, t); puppet(250, kneelY(0.56), 0.56, K.SAGE, { seat: 'kneel', arm: [70, 40], hand: 'open', armB: [50, 40] }, t); Sets.bonfire(930, GY + 40, 0.5, t); f(); }],
  ['egg · crowd', 'ब्रह्मांड · सेना', () => {
    St.screen('night', t, { lamp: [540, 900] }); St.stars(t, 40, 900); St.ground(GY, 'earth', t);
    Sets.cosmicEgg(540, GY - 260, 0.72, t, { crack: 0.15 });
    Sets.crowd(() => { for (let i = 0; i < 7; i++) puppet(-40 + i * 190, standY(0.5) + (i % 2) * 30, 0.5, i % 2 ? K.ASURA : K.KING, { arm: [130, 10], hold: 'spear', walk: 0.3 }, t + i * 0.4, { light: false, seed: i + 3 }); }, { k: 0 });
    Sets.palm(80, GY + 10, 0.9, t, { lean: 0.4 });
  }],
  // ── the everyday places and the signs (2026-12-18) ──
  ['village', 'गाँव', () => { const f = Sets.village(t, { mood: 'day' }); puppet(560, standY(0.56), 0.56, K.VILLAGER, { arm: [40, 40], hold: 'diya', walk: 0.4 }, t); f(); }],
  ['courtyard', 'आँगन · तुलसी', () => { const f = Sets.courtyard(t, { tulsi: 330 }); puppet(700, kneelY(0.58), 0.58, K.MOTHER, { seat: 'kneel', arm: [70, 80], hold: 'diya', armB: [60, 80] }, t, { flip: true }); f(); }],
  ['wedding', 'विवाह मंडप', () => { const f = Sets.wedding(t, {}); puppet(260, standY(0.5), 0.5, K.KING, { arm: [60, 60], hand: 'open' }, t); puppet(820, standY(0.5), 0.5, K.SITA, { arm: [60, 60], hand: 'open' }, t, { flip: true }); f(); }],
  ['cityFire', 'जलती लंका', () => { const f = Sets.cityFire(t, { gold: true }); St.streaks(t, { n: 10, y0: 500, y1: 1000 }); f(); }],
  ['name · plate · pothi', 'नाम · तख्ती · पोथी', () => {
    const f = Sets.ashram(t, { mood: 'dusk', front: 'none', hutX: false });
    puppet(560, standY(0.62), 0.62, K.SAGE, { arm: [40, 30], hand: 'open' }, t); St.nameTag(560, standY(0.62) - 330, 'ऋषि मेधा', { t });
    St.pothi(560, GY + 130, 0.9, { title: 'पद्म पुराण', open: 0.7, t }); f();
    hud(() => St.plate('16 दिसंबर', { sub: 'खरमास शुरू', y: 360, t, num: 1 }));
  }],
  ['icons · lamp ring', 'प्रतीक · दीप चक्र', () => {
    const f = Sets.templeNight(t, { mood: 'twilight', front: 'none', moon: false });
    puppet(540, kneelY(0.58), 0.58, K.MOTHER, { seat: 'kneel', arm: [120, 100], hand: 'pray', handB: 'pray', armB: [110, 100], eyes: 'closed' }, t);
    St.icons(['flame', 'lotus', 'kalash'], 540, 760, { s: 0.9, t });
    St.lampRing(540, 470, 170, 12, 0.6, t, { moon: true, label: '1 वर्ष', size: 44 }); f();
  }],
  ['eye · seeds · aura', 'दृष्टि · बीज · कवच', () => {
    St.screen('void', t, { lamp: [540, 960] }); St.ground(GY, 'stone', t);
    St.aura(320, kneelY(0.5) - 130, 230, t); puppet(320, kneelY(0.5), 0.5, K.MOTHER, { seat: 'kneel', arm: [120, 100], hand: 'pray', handB: 'pray', armB: [110, 100], eyes: 'closed' }, t);
    St.seeds(790, 960, 49, t, { k: 1, r: 20 });
    St.eye(540, 470, 0.95, t, { a: 0.6, look: 0.3 });
  }],
  ['spotlight · objects', 'वस्तुएँ', () => {
    St.screen('void', t, { lamp: [540, 1100] }); St.ground(GY, 'stone', t, { rug: 540 });
    St.spotlight(540, GY - 20, { w: 300, t }); St.object('nimbuMirchi', 540, GY - 40, 1.3, t);
    St.object('rice', 210, GY + 60, 0.7, t, { red: 0.6 }); St.object('kalash', 880, GY + 70, 0.7, t);
    St.icons(['thread', 'coin', 'cross', 'tick'], 540, 520, { s: 0.75, gap: 150, t });
  }],
  ['silhouette · danger', 'छाया · संकट', () => {
    const f = Sets.templeNight(t, { mood: 'danger', moon: false, front: 'none' });
    Sets.silhouette(() => { puppet(380, standY(0.6), 0.6, K.ASURA, { arm: [120, 20], hold: 'sword' }, t); puppet(740, standY(0.6), 0.6, K.KING, { arm: [90, 30], hand: 'open' }, t, { flip: true }); });
    f();
  }],
];
// ── page 2 (sets.html?set=2): the Purana and epic places, visions and effects (2026-12-22) ──
const SCENES2 = [
  ['dwaraka', 'द्वारका', () => { const f = Sets.dwaraka(t, {}); puppet(560, standY(0.56), 0.56, K.KRISHNA, { arm: [60, 40], hand: 'bless' }, t); f(); }],
  ['dwaraka sinks', 'डूबती द्वारका', () => { const f = Sets.dwaraka(t, { sink: 0.6 }); f(); }],
  ['battlefield', 'युद्धभूमि', () => { const f = Sets.battlefield(t, { crows: true }); puppet(560, standY(0.56), 0.56, K.ASHWATTHAMA, { arm: [30, 20], hand: 'open', eyes: 'closed' }, t); f(); }],
  ['shoreCamp', 'तट पर शिविर', () => { const f = Sets.shoreCamp(t, { mood: 'night' }); Sets.peopleRow(t, { n: 4, x0: 200, x1: 880, seat: 'cross', s: 0.46, flip: 'in' }); f(); }],
  ['throneRoom', 'राजसभा', () => { const f = Sets.throneRoom(t, {}); puppet(540, f.seat - 110 * 0.62, 0.62, K.KING, { seat: 'cross', arm: [60, 40], hand: 'open' }, t); f(); }],
  ['court · yama', 'यम की सभा', () => { const f = Sets.court(t, { yama: true }); puppet(540, f.seat - 110 * 0.62, 0.62, K.YAMA, { seat: 'cross', arm: [80, 30], hold: 'noose', armB: [40, 60], holdB: 'gada' }, t); puppet(200, standY(0.5), 0.5, K.CHITRAGUPTA, { arm: [60, 70], hold: 'pen', armB: [50, 70], holdB: 'book' }, t); f(); }],
  ['yamaPuri', 'यमपुरी', () => { const f = Sets.yamaPuri(t, {}); Sets.ghost(() => puppet(540, standY(0.45) + 80, 0.45, K.SOUL, { walk: 0.5, arm: [20, 20] }, t), { a: 0.6 }); puppet(380, standY(0.5) + 80, 0.5, K.YAMADUTA, { arm: [80, 30], hold: 'noose', walk: 0.5 }, t); f(); }],
  ['longRoad · fire', 'दक्षिण मार्ग', () => { const f = Sets.longRoad(t, { kind: 'fire' }); f(); }],
  ['longRoad · flowers', 'पूर्व मार्ग', () => { const f = Sets.longRoad(t, { kind: 'flowers' }); f(); }],
  ['vaitarani', 'वैतरणी', () => { const f = Sets.vaitarani(t, {}); f(); }],
  ['reading', 'पुराण पाठ', () => { const f = Sets.reading(t, {}); f(); }],
  ['snowVillage', 'हिम गाँव', () => { const f = Sets.snowVillage(t, {}); puppet(560, standY(0.5), 0.5, K.SAGE, { arm: [30, 20], hand: 'open' }, t); f(); }],
  ['hilltop', 'पहाड़ी', () => { const f = Sets.hilltop(t, {}); puppet(540, f.top - 430 * 0.5, 0.5, K.KALKI, { arm: [120, 20], hold: 'sword' }, t); f(); }],
  ['courtroom · today', 'आज की अदालत', () => { const f = Sets.courtroom(t, {}); puppet(300, standY(0.55), 0.55, K.TODAY_MAN, { arm: [40, 70], hold: 'phone' }, t); puppet(800, standY(0.55), 0.55, K.TODAY_WOMAN, { arm: [40, 30], hand: 'open' }, t, { flip: true }); f(); }],
  ['vishwaroop', 'विश्वरूप', () => { St.screen('void', t, { lamp: [540, 900] }); St.stars(t, 40, 900); St.ground(GY, 'stone', t); Sets.vishwaroop(540, GY - 400, 0.8, t, {}); puppet(260, kneelY(0.42), 0.42, K.ARJUNA, { seat: 'kneel', arm: [120, 100], hand: 'pray', handB: 'pray', armB: [110, 100] }, t); }],
  ['spirit serpent', 'शेषनाग', () => { const f = Sets.sea(t, { shore: 'left', mood: 'twilight' }); puppet(260, seatY(0.55), 0.55, K.BALARAMA, { seat: 'cross', arm: [40, 120], hand: 'open', eyes: 'closed' }, t); Sets.spiritSerpent([260, GY - 300], [900, GY - 80], 0.8, t); f(); }],
  ['peopleRow · crowd', 'जनसमूह', () => { const f = Sets.village(t, { mood: 'day' }); Sets.peopleRow(t, { n: 7, s: 0.5, flip: 'alt' }); Sets.peopleRow(t, { n: 6, s: 0.42, y: GY - 430 * 0.42 - 60, dark: 0.35, seed: 4 }); f(); }],
  ['fog · embers · snow', 'धुंध · अंगारे · हिम', () => { const f = Sets.templeNight(t, { mood: 'night', front: 'none' }); Sets.fog(t, {}); Sets.embers(t, {}); Sets.snow(t, {}); f(); }],
  ['split', 'दो दृश्य', () => { Sets.split(() => { const f = Sets.kailash(t, {}); puppet(540, seatY(0.6), 0.6, K.SHIVA, { seat: 'cross', arm: [40, 120], hand: 'open', eyes: 'closed' }, t); f(); }, () => { const f = Sets.village(t, { mood: 'dusk' }); puppet(540, standY(0.55), 0.55, K.TODAY_MAN, { arm: [40, 70], hold: 'phone' }, t); f(); }, { k: 1 }); }],
  ['focusDim · pieces', 'केंद्र · वस्तुएँ', () => { const f = Sets.ashram(t, { mood: 'dusk', front: 'none', hutX: false, yagna: 540 }); Sets.parijata(180, GY + 20, 0.8, t); Sets.pyau(880, GY + 30, 0.7, t); Sets.sprout(380, GY + 60, 1, t, { k: 1 }); Sets.woodpile(720, GY + 60, 0.7); f(); hud(() => Sets.focusDim(540, GY - 100, 300, 0.6)); }],
  ['bull of dharma', 'धर्म का बैल', () => { const f = Sets.ashram(t, { mood: 'day', front: 'none' }); St.buffalo(120, GY + 20, 0.5, t, { bull: true, legs: 4 }); St.buffalo(640, GY + 20, 0.5, t, { bull: true, legs: 1 }); f(); }],
  ['curtain', 'परदा', () => { const f = Sets.templeNight(t, {}); f(); hud(() => Sets.curtain(0.35, t)); }],
];
const LIST = q.get('set') === '2' ? SCENES2 : SCENES;
function frame(fn) {
  setCtx(O); O.setTransform(1, 0, 0, 1, 0, 0); O.globalAlpha = 1; O.globalCompositeOperation = 'source-over'; O.fillStyle = '#000'; O.fillRect(0, 0, W, H);
  Object.assign(CAM, { fx: cam[0], fy: cam[1], z: cam[2] || 1, r: 0, sx: 0, sy: 0, base: null });
  O.save(); O.setTransform(camMatrix(1)); fn(); O.restore();
  Sets.hangers(t); const h = LIT.stage || {}; stageLight({ ...h }); LIT.stage = null; dustLight(t); St.toran(t);
}
const big = q.get('big');
if (big) {
  cv.width = W; cv.height = H;
  frame(LIST.find((s) => s[0] === big)[2]); S.drawImage(off, 0, 0);
} else {
  const cw = W > H ? 720 : 520, ch = Math.round(cw * H / W), gap = 20, lab = 60;
  cv.width = 4 * cw + 5 * gap; cv.height = Math.ceil(LIST.length / 4) * (ch + lab) + gap;
  S.fillStyle = '#120804'; S.fillRect(0, 0, cv.width, cv.height);
  S.font = '600 30px Poppins'; S.textAlign = 'center';
  LIST.forEach(([en, hi, fn], i) => {
    const x = gap + (i % 4) * (cw + gap), y = gap + Math.floor(i / 4) * (ch + lab);
    frame(fn); S.drawImage(off, x, y, cw, ch);
    S.fillStyle = '#F2D59A'; S.fillText(`${en} · ${hi}`, x + cw / 2, y + ch + 40);
  });
}
window.OP = { ready: true };
