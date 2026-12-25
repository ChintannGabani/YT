// The style sheet (style-sheet.png): three frames of the look, the cast, the moods and the rules, all drawn by the kit.
//   node tools/capture.mjs stylesheet ../style-sheet.png
import { setCtx, ctx as _c, W, H, CAM, camMatrix, depth } from './core/lib.js';
import { puppet, flame } from './core/puppet.js';
import * as K from './core/cast.js';
import * as St from './core/stage.js';
import * as Sets from './core/sets.js';
import { capStrip } from './core/captions.js';
import { stageLight, dustLight, LIT } from './core/light.js';

const ff = new FontFace('Yatra', 'url(fonts/YatraOne-Regular.ttf)'); await ff.load(); document.fonts.add(ff);
await document.fonts.load('600 40px Poppins');
const cv = document.getElementById('cv'), S = cv.getContext('2d');
const off = document.createElement('canvas'); off.width = W; off.height = H; const O = off.getContext('2d');
const GY = Sets.GY, standY = (s, c) => GY - (c ? 300 : 430) * s, kneelY = (s) => GY - 156 * s;
globalThis.NOCACHE = true;

/** draw a 1080x1920 frame (fn through the camera [fx, fy, z], then hud on the screen) and place it at x, y, scale k */
function frame(x, y, k, cam, fn, hud, crop = [0, 0, W, H]) {
  setCtx(O); O.setTransform(1, 0, 0, 1, 0, 0); O.globalAlpha = 1; O.globalCompositeOperation = 'source-over'; O.fillStyle = '#000'; O.fillRect(0, 0, W, H);
  Object.assign(CAM, { fx: cam[0], fy: cam[1], z: cam[2], r: 0, sx: 0, sy: 0, base: null });
  LIT.stage = null;
  O.save(); O.setTransform(camMatrix(1)); fn(); O.restore();
  O.save(); if (hud) { const h = LIT.stage || {}; stageLight({ ...h }); dustLight(t); } St.toran(t); if (hud) hud(); O.restore();
  const [cx, cy, cw, ch] = crop; S.drawImage(off, cx, cy, cw, ch, x, y, cw * k, ch * k);
  S.strokeStyle = '#6A3A14'; S.lineWidth = 3; S.strokeRect(x, y, cw * k, ch * k);
}
S.fillStyle = '#120804'; S.fillRect(0, 0, 1920, 1080);
const t = 1.3, FK = 0.36;
// 1 · danger: Yama comes for the boy; his shadow looms on the screen
frame(30, 140, FK, [640, 900, 1.12], () => {
  const yama = () => { St.buffalo(930, GY + 40, 0.66, t, { flip: true }); const [sx, sy] = St.saddle(930, GY + 40, 0.66, true);
    puppet(sx, sy - 40, 0.55, K.YAMA, { seat: 'cross', arm: [80, 30], hold: 'noose', armB: [40, 60], holdB: 'gada', eyes: 'wide' }, t, { flip: true }); };
  const front = Sets.templeNight(t, { mood: 'danger', glow: 0.5, moon: false, post: false, front: 'lamps', templeX: 160,
    behind: () => Sets.shadowOf(yama, { at: [930, GY], scale: 1.8, a: 0.5, dx: 160, blur: 4 }) });
  puppet(410, kneelY(0.6), 0.6, K.BOY, { seat: 'kneel', arm: [58, 52], armB: [52, 46], hand: 'open', handB: 'open', eyes: 'closed', head: 4 }, t, { flip: true });
  yama(); front();
}, () => { St.card(280, 440, 280, 210, '16', { size: 140, rot: -0.06 }); capStrip('*Yamraj* khud aaye'); });
// 2 · divine: Kalantaka, in the clouds of heaven
frame(450, 140, FK, [540, 900, 1.06], () => {
  const front = Sets.heaven(t, {});
  puppet(540, standY(0.72), 0.72, K.SHIVA, { arm: [120, 60], hand: 'bless', armB: [50, 70], holdB: 'trishul' }, t, { flip: true });
  front();
}, () => { St.card(540, 400, 600, 210, 'कालान्तक', { size: 110, col: '#E8B35A' }); capStrip('Shiv kehlaaye *Kaalantak*'); });
// 3 · a king's hall, a sage at court
frame(870, 140, FK, [540, 930, 1.1], () => {
  const front = Sets.palaceHall(t, {});
  puppet(330, standY(0.62), 0.62, K.KING, { arm: [70, 30], hand: 'open' }, t);
  puppet(760, standY(0.62), 0.62, K.SAGE, { arm: [100, 60], hand: 'bless', armB: [20, 40], holdB: 'pot' }, t, { flip: true });
  front();
}, () => capStrip('Raja ne *pranaam* kiya'));
// the cast, on one lit screen
frame(1395, 140, 0.46, [540, 960, 1], () => { St.screen('night', t, { lamp: [540, 700] });
  const row = [K.VISHNU, K.KRISHNA, K.PARVATI, K.ASURA]; row.forEach((lk, i) => puppet(150 + i * 260, 830, 0.36, lk, { arm: [15, 30], hand: 'open' }, t, { flip: i > 1 }));
  const row2 = [K.RAMA, K.LAKSHMI, K.MOTHER, K.VILLAGER]; row2.forEach((lk, i) => puppet(150 + i * 260, 1290, 0.36, lk, { arm: [15, 30], hand: 'open' }, t, { flip: i > 1 }));
}, null, [0, 380, 1080, 1100]);
// header + notes
S.textBaseline = 'alphabetic'; S.fillStyle = '#F6D58C'; S.font = '64px Yatra'; S.fillText('Puppet Lamp', 40, 92);
S.font = '30px Yatra'; S.fillStyle = '#E0A85A'; S.fillText('दीये की रोशनी में चमड़े की कठपुतलियाँ  ·  a lamp-lit leather shadow-puppet play', 470, 78);
S.font = '600 20px Poppins'; S.fillStyle = '#B8875A'; S.fillText('our own design on the shared Tholu Bommalata folk tradition · faceless-divine-tale-shorts', 470, 112);
const notes = ['124 looks + animals, serpents, a chariot', '12 scenes: temples, homes, a wedding, the sea', 'a camera move in every shot', '12 moods of lamp light (below)', 'name tags, plates, tokens: ideas made visible', 'a picture change every ~2.6 s, mostly cuts', 'Shorts 9:16 or long videos 16:9', 'captions optional (off): Hindi or English', 'the toran on top = the channel\'s mark', 'Hindi voice (Kokoro), Indian-style music, -14 LUFS'];
S.font = '600 19px Poppins'; S.fillStyle = '#EED6A6'; notes.forEach((n, i) => S.fillText('• ' + n, 1400, 676 + i * 26));
const moods = Object.entries(St.MOODS); moods.forEach(([m, c], i) => { const x = 1400 + (i % 6) * 84, y = 948 + Math.floor(i / 6) * 66;
  const g = S.createRadialGradient(x + 36, y + 20, 3, x + 36, y + 20, 48); g.addColorStop(0, c.hot); g.addColorStop(0.5, c.mid); g.addColorStop(1, c.rim);
  S.fillStyle = g; S.fillRect(x, y, 72, 38); S.fillStyle = '#EED6A6'; S.font = '600 15px Poppins'; S.fillText(m, x + 2, y + 55); });
const rules = [['HOOK', '0-3 s an impossible fact · 3-8 s a question ("कैसे?") · 8-13 s the story\'s name on the title plate'],
  ['STORY', 'backstory → problem → 1-3 spoken lines → the divine turn → the payoff answers the hook → moral → comment prompt'],
  ['STAGE', 'picture to every edge · the camera never stops · close on faces · light follows the mood · a move on every key word'],
  ['NEVER', 'AI pictures · other channels\' designs or clips · mocking a faith · gore · a detail the sources don\'t give']];
rules.forEach(([h, r], i) => { S.font = '26px Yatra'; S.fillStyle = '#E8A44A'; S.fillText(h, 30, 880 + i * 52); S.font = '600 20px Poppins'; S.fillStyle = '#EED6A6'; S.fillText(r, 150, 880 + i * 52); });
window.OP = { ready: true };
