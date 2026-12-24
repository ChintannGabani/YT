// Jointed leather puppets. One figure builder (figure) + looks for the gods, rakshasas and people (cast.js).
// A figure is drawn at its waist, facing right, about 1000 units tall with its crown; puppet() places, scales, flips and
// gives it the puppet's life: a slow bob, a sway, arms that lag and swing on their pins.
//
//   puppet(x, y, s, look, pose, t, o)      x, y = waist on screen · s = scale (0.7 ≈ 780 px tall) · t = film time
//   pose: { arm: [shoulder°, elbow°], armB: [..], head: tilt°, lean: °, walk: 0..1, seat: 'cross' | 'kneel',
//           hand: 'open' | 'fist' | 'bless' | 'pray', handB, hold: item, holdB: item, eyes: 'open' | 'closed' | 'wide',
//           talk: 0..1 (nods while speaking), still: true (no idle motion) }
//   angles: 0 = arm hanging down, 90 = pointing forward, 160 = raised high; elbow bends the forearm forward.
//   o: { flip (face left), dark 0..1 (further back), alpha, seed, rods: true (control rods from the hands: OFF by default, the house look has no rods),
//        rise / drop: 0..1 (an entrance: lifted up from below / dropped in from above with a bounce; pass seg(lt, a, a + 0.5)),
//        light: false (no rim halo and cast shadow) }
// The look keys are listed in cast.js. Items a hand can hold: ITEM_NAMES.
import { ctx, TAU, clamp, lerp, rnd, noise, rgba, shade, mixc, eo, eob, softEll } from './lib.js';
import { cutLight, noteHand, rods, LIT } from './light.js';
import { leather, holes, inkLine, band, pleats, dotField, holeRosette, holeLine, pin, ellPts, strip, INK, LIGHT } from './leather.js';

const D = Math.PI / 180;
const GOLD = '#E3A93A', GOLD_D = '#B97A22', RED = '#B8322C', WHITE = '#EFE6CF', STEEL = '#D8D3C4', WOOD = '#8A5A2C';
const SKIN = { blue: '#4A79C9', ash: '#93B6D2', brown: '#C98C57', fair: '#DDA878', dark: '#3F604A', demon: '#8B3A2C',
  red: '#C8582E', gold: '#DDA543', white: '#E9E1CF', black: '#2E3654', green: '#4E7E58', grey: '#8C8A86', deepbrown: '#7A4A2E', violet: '#6A4A8A' };
export { SKIN };

// ---------- props held in a hand (drawn in hand space, upright; up = negative y; the grip is at 0, 0) ----------
const shaft = (y0, y1, dk, w = 6, col = WOOD) => leather([[-w, y0], [w, y0], [w + 1, y1], [-w - 1, y1]], { col, poly: true, edge: 3, holes: 0, dark: dk });
const ITEMS = {
  trishul(t, dk) {
    shaft(-330, 250, dk);
    leather([[-62, -360], [-50, -420], [-40, -370], [-18, -345], [-8, -440], [0, -470], [8, -440], [18, -345], [40, -370], [50, -420], [62, -360], [36, -318], [-36, -318]], { col: STEEL, edge: 4, holes: 14, holeR: 2, dark: dk });
    leather([[-26, -300], [26, -300], [30, -270], [-30, -270]], { col: GOLD, edge: 3, holes: 0, dark: dk });
    leather(ellPts(0, -250, 22, 16, 18), { col: RED, edge: 3, holes: 0, dark: dk });   // the damaru tied on
  },
  gada(t, dk) {
    shaft(-40, 230, dk, 6, GOLD_D);
    leather(ellPts(0, -95, 48, 60, 24), { col: GOLD, edge: 5, holes: 14, dark: dk, deco: (I, B) => { band(B, B.cy - 10, 20, { dots: RED }); } });
    leather([[-10, -168], [10, -168], [0, -196]], { col: GOLD, edge: 3, holes: 0, dark: dk });
  },
  chakra(t, dk) {
    ctx.save(); ctx.translate(0, -70); ctx.rotate(t * 3.2);
    leather(ellPts(0, 0, 62, 62, 36), { col: '#F2C04E', edge: 5, holes: 0, dark: dk, deco: () => {
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; inkLine([[Math.cos(a) * 14, Math.sin(a) * 14], [Math.cos(a) * 52, Math.sin(a) * 52]], 4); }
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 52, 0, TAU); ctx.stroke(); } });
    holeRosette(0, 0, 8, 6, 2.2);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; leather([[Math.cos(a - 0.12) * 60, Math.sin(a - 0.12) * 60], [Math.cos(a) * 82, Math.sin(a) * 82], [Math.cos(a + 0.12) * 60, Math.sin(a + 0.12) * 60]], { col: '#F2C04E', poly: true, edge: 2, holes: 0, glow: 0.6, dark: dk }); }
    ctx.restore();
  },
  noose(t, dk) {
    ctx.save(); ctx.strokeStyle = LIGHT.edge; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(0, 70, 44, 58, 0.2 + noise(t * 0.8, 4) * 0.15, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#D9B26A'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
  },
  lotus(t, dk) {
    leather([[-3, 0], [3, 0], [4, 120], [-4, 120]], { col: '#4E7A3A', poly: true, edge: 2, holes: 0, dark: dk });
    for (const [a, l] of [[-0.9, 50], [-0.45, 62], [0, 70], [0.45, 62], [0.9, 50]]) {
      ctx.save(); ctx.rotate(a); leather([[0, 0], [16, -l * 0.5], [0, -l], [-16, -l * 0.5]], { col: '#E88DA2', edge: 3, holes: 0, dark: dk }); ctx.restore();
    }
  },
  pot(t, dk) {   // kamandalu
    leather([[-30, 20], [30, 20], [42, 60], [30, 100], [-30, 100], [-42, 60]], { col: '#A9692E', edge: 4, holes: 10, dark: dk });
    leather([[-8, -10], [8, -10], [10, 22], [-10, 22]], { col: '#A9692E', edge: 3, holes: 0, dark: dk });
  },
  flute(t, dk) { leather([[-170, -8], [120, -8], [120, 8], [-170, 8]], { col: WOOD, poly: true, edge: 3, holes: 0, dark: dk, deco: (I, B) => band(B, -6, 12, { zig: false, dots: '#2A170B' }) }); },
  diya(t, dk) {
    leather([[-50, 0], [50, 0], [30, 30], [-30, 30]], { col: '#B5652B', edge: 4, holes: 10, dark: dk });
    flame(0, -2, 1, t);
  },
  sword(t, dk) {
    leather([[-11, -20], [11, -20], [13, -250], [0, -300], [-13, -250]], { col: STEEL, poly: true, edge: 4, holes: 0, dark: dk, deco: () => inkLine([[0, -30], [0, -270]], 2.4, rgba(INK, 0.5)) });
    leather([[-36, -26], [36, -26], [36, -8], [-36, -8]], { col: GOLD, poly: true, edge: 3, holes: 0, dark: dk });
    shaft(-8, 46, dk, 7, '#5A3418'); leather(ellPts(0, 54, 11, 11, 12), { col: GOLD, edge: 3, holes: 0, dark: dk });
  },
  khadga(t, dk) {   // the curved sword (Kali, Durga)
    leather([[-12, -20], [12, -20], [34, -120], [70, -230], [74, -268], [46, -236], [6, -126]], { col: STEEL, edge: 4, holes: 0, dark: dk, deco: () => inkLine([[0, -30], [20, -120], [52, -220]], 2.4, rgba(INK, 0.45)) });
    leather([[-34, -26], [34, -26], [34, -8], [-34, -8]], { col: GOLD, poly: true, edge: 3, holes: 0, dark: dk });
    shaft(-8, 46, dk, 7, '#5A3418');
  },
  bow(t, dk) {
    leather(strip([[-40, -260], [-14, -150], [0, 0], [-14, 150], [-40, 260]], 16, 10), { col: '#7A4A22', edge: 3, holes: 0, dark: dk, deco: (I, B) => { for (const y of [-120, 0, 120]) inkLine([[B.x0, y], [B.x1, y]], 4, GOLD); } });
    inkLine([[-44, -256], [-44, 256]], 2, rgba('#F3E6C2', 0.9));
  },
  arrow(t, dk) {
    shaft(-200, 130, dk, 3.5, '#9A6A34');
    leather([[0, -250], [16, -196], [-16, -196]], { col: STEEL, poly: true, edge: 3, holes: 0, dark: dk });
    leather([[-3, 100], [-20, 150], [-6, 140], [0, 130], [6, 140], [20, 150], [3, 100]], { col: RED, poly: true, edge: 2, holes: 0, dark: dk });
  },
  arrows3(t, dk) { for (const a of [-0.22, 0, 0.22]) { ctx.save(); ctx.rotate(a); ITEMS.arrow(t, dk); ctx.restore(); } },
  axe(t, dk) {   // the parashu
    shaft(-210, 190, dk);
    leather([[4, -212], [34, -208], [62, -246], [96, -240], [110, -190], [96, -136], [62, -134], [34, -170], [4, -168]], { col: STEEL, poly: true, edge: 4, holes: 0, dark: dk, deco: () => inkLine([[92, -232], [102, -190], [90, -144]], 3, rgba(INK, 0.5)) });
  },
  conch(t, dk) {   // the shankha
    leather([[0, 10], [-26, -30], [-34, -84], [-22, -122], [-10, -134], [-4, -150], [2, -172], [10, -152], [22, -140], [36, -116], [44, -76], [36, -28], [18, 4]], { col: '#F4EEE0', edge: 4, holes: 0, dark: dk, deco: () => {
      for (const y of [-150, -136, -120]) inkLine([[-18, y + 8], [0, y], [24, y + 10]], 2.2, rgba(INK, 0.55));
      inkLine([[30, -100], [24, -50], [10, -6]], 5, rgba('#C98C6A', 0.9)); inkLine([[30, -100], [24, -50], [10, -6]], 2, rgba(INK, 0.6)); } });
  },
  veena(t, dk) {
    ctx.save(); ctx.rotate(0.62); ctx.scale(0.85, 0.85);
    leather([[-9, -250], [9, -250], [9, 190], [-9, 190]], { col: '#7A4A22', poly: true, edge: 3, holes: 0, dark: dk, deco: (I, B) => { for (let y = -220; y < 160; y += 30) inkLine([[B.x0, y], [B.x1, y]], 2, GOLD); } });
    leather(ellPts(0, -250, 42, 42, 22), { col: '#B5652B', edge: 4, holes: 10, dark: dk });
    leather(ellPts(0, 210, 64, 58, 24), { col: '#B5652B', edge: 4, holes: 14, dark: dk, deco: (I, B) => band(B, B.cy - 8, 16, { dots: GOLD }) });
    leather([[0, -300], [26, -330], [40, -310], [14, -284]], { col: GOLD, edge: 3, holes: 0, dark: dk });   // the peacock head at the top
    ctx.restore();
  },
  book(t, dk) {   // a palm-leaf manuscript, tied with string (the Vedas)
    leather([[-62, -62], [62, -62], [62, -24], [-62, -24]], { col: '#D9B87A', poly: true, edge: 4, holes: 0, dark: dk, deco: (I, B) => { for (let y = -54; y < -28; y += 7) inkLine([[B.x0, y], [B.x1, y]], 1.4, rgba(INK, 0.5)); inkLine([[0, -64], [0, -22]], 4, RED); } });
  },
  spear(t, dk) {   // Kartikeya's vel
    shaft(-260, 250, dk);
    leather([[0, -430], [34, -340], [0, -262], [-34, -340]], { col: STEEL, edge: 4, holes: 8, holeR: 2, dark: dk, deco: () => inkLine([[0, -410], [0, -280]], 2.4, rgba(INK, 0.5)) });
    leather([[-18, -266], [18, -266], [14, -246], [-14, -246]], { col: GOLD, poly: true, edge: 3, holes: 0, dark: dk });
  },
  modak(t, dk) {   // a bowl of modaks
    leather([[-56, -16], [56, -16], [40, 16], [-40, 16]], { col: GOLD, edge: 4, holes: 8, dark: dk });
    for (const [x, y] of [[-26, -30], [0, -44], [26, -30]]) leather([[x - 16, y + 16], [x + 16, y + 16], [x + 8, y - 6], [x, y - 22], [x - 8, y - 6]], { col: '#F3E3B8', edge: 3, holes: 0, dark: dk, deco: () => inkLine([[x, y - 18], [x, y + 12]], 1.4, rgba(INK, 0.4)) });
  },
  plough(t, dk) {   // Balarama's hala
    shaft(-250, 200, dk);
    leather([[4, -256], [-50, -282], [-100, -248], [-110, -214], [-70, -232], [-16, -222]], { col: STEEL, edge: 4, holes: 0, dark: dk });
  },
  canebow(t, dk) {   // Kamadeva's sugarcane bow with a flower arrow
    leather(strip([[-40, -240], [-14, -140], [0, 0], [-14, 140], [-40, 240]], 16, 12), { col: '#6E9A44', edge: 3, holes: 0, dark: dk, deco: (I, B) => { for (let y = -220; y < 230; y += 44) inkLine([[B.x0, y], [B.x1, y]], 3, rgba(INK, 0.6)); } });
    inkLine([[-44, -236], [-44, 236]], 2, rgba('#F3E6C2', 0.9));
    shaft(-160, 120, dk, 3, '#9A6A34'); leather(ellPts(0, -176, 16, 16, 12), { col: '#E88DA2', edge: 3, holes: 0, dark: dk });
  },
  moneypot(t, dk) {   // Kubera's pot of gold coins
    leather([[-46, -10], [46, -10], [58, 40], [40, 80], [-40, 80], [-58, 40]], { col: '#B5652B', edge: 4, holes: 10, dark: dk, deco: (I, B) => band(B, 6, 18, { dots: GOLD }) });
    for (const [x, y] of [[-24, -18], [0, -26], [24, -18], [-10, -36], [14, -38]]) leather(ellPts(x, y, 12, 9, 12), { col: '#F2C04E', edge: 2, holes: 0, glow: 1.2, dark: dk });
  },
  ladle(t, dk) {   // Annapurna's ladle
    shaft(-220, 40, dk, 5, GOLD_D); leather(ellPts(0, -244, 34, 26, 18), { col: GOLD, edge: 4, holes: 0, dark: dk });
  },
  foodbowl(t, dk) {
    leather([[-60, -14], [60, -14], [44, 20], [-44, 20]], { col: GOLD, edge: 4, holes: 8, dark: dk });
    leather([[-50, -14], [-30, -40], [0, -50], [30, -40], [50, -14]], { col: '#F2ECDD', edge: 3, holes: 0, dark: dk, deco: (I, B) => dotField(B, 10, { col: rgba(INK, 0.25), r: 2 }) });
  },
  umbrella(t, dk) {   // Vamana's chhatra
    shaft(-300, 110, dk, 4);
    leather([[-120, -300], [-90, -352], [0, -380], [90, -352], [120, -300]], { col: '#E9DCC0', edge: 4, holes: 12, dark: dk, deco: (I, B) => { band(B, -318, 18, { fillIn: '#C9763A', dots: RED }); for (let x = -90; x <= 90; x += 45) inkLine([[0, -376], [x, -304]], 1.8, rgba(INK, 0.5)); } });
  },
  mala(t, dk) {   // a rosary hanging from the hand
    const pts = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return [Math.sin(a) * 28, 50 + Math.cos(a) * -46 + 46]; });
    for (const [x, y] of pts) leather(ellPts(x, y, 6.5, 6.5, 8), { col: '#6B3A1E', edge: 2, holes: 0, glow: 0.4, dark: dk });
  },
  damaru(t, dk) {
    const w = Math.sin(t * 14) * 0.25;
    leather([[-36, -70], [36, -70], [6, -40], [36, -10], [-36, -10], [-6, -40]], { col: '#B5652B', poly: true, edge: 4, holes: 0, dark: dk, deco: (I, B) => { band(B, -72, 10, { zig: false, fillIn: GOLD }); band(B, -18, 10, { zig: false, fillIn: GOLD }); } });
    for (const sx of [-1, 1]) { ctx.save(); ctx.translate(0, -40); ctx.rotate(sx * 0.9 + w); inkLine([[0, 0], [0, 36]], 2, INK); leather(ellPts(0, 40, 6, 6, 8), { col: RED, edge: 2, holes: 0, dark: dk }); ctx.restore(); }
  },
  hill(t, dk) {   // a hill on the palm (Hanuman's Sanjeevani mountain, Govardhan)
    ctx.save(); ctx.translate(0, -8);
    leather([[-130, 0], [-96, -84], [-50, -130], [-6, -200], [44, -150], [92, -110], [136, 0]], { col: '#6E7A4A', edge: 5, holes: 16, dark: dk, deco: (I, B) => dotField(B, 26, { col: rgba(INK, 0.2), r: 3 }) });
    for (const [x, y] of [[-70, -70], [-20, -120], [40, -100], [80, -50]]) { leather(ellPts(x, y, 22, 18, 12), { col: '#4C7A34', edge: 3, holes: 0, dark: dk }); }
    holes([[-30, -60], [10, -90], [60, -40], [-80, -30], [20, -150]], 4);   // the glowing herbs
    ctx.restore();
  },
  vajra(t, dk) {   // Indra's thunderbolt
    shaft(-40, 40, dk, 9, GOLD);
    for (const sy of [-1, 1]) leather([[0, sy * 40], [-30, sy * 80], [-24, sy * 130], [0, sy * 160], [24, sy * 130], [30, sy * 80]], { col: GOLD, edge: 4, holes: 0, glow: 1.3, dark: dk, deco: () => inkLine([[0, sy * 44], [0, sy * 150]], 2.4, rgba(INK, 0.5)) });
  },
  amrit(t, dk) {   // the golden pot of amrit
    leather([[-48, -20], [48, -20], [62, 30], [44, 80], [-44, 80], [-62, 30]], { col: '#F2C04E', edge: 4, holes: 12, glow: 1.6, dark: dk, deco: (I, B) => band(B, 10, 18, { dots: RED }) });
    leather([[-22, -50], [22, -50], [30, -20], [-30, -20]], { col: '#F2C04E', edge: 3, holes: 0, dark: dk });
    leather(ellPts(0, -64, 16, 14, 12), { col: '#F2C04E', edge: 3, holes: 0, glow: 1.6, dark: dk });
  },
  kalash(t, dk) {   // a brass water pot with mango leaves
    leather([[-46, -16], [46, -16], [58, 30], [40, 76], [-40, 76], [-58, 30]], { col: '#C9963E', edge: 4, holes: 10, dark: dk });
    for (const a of [-0.6, -0.2, 0.2, 0.6]) { ctx.save(); ctx.translate(0, -18); ctx.rotate(a); leather([[0, 0], [12, -30], [0, -60], [-12, -30]], { col: '#4C7A34', edge: 3, holes: 0, dark: dk }); ctx.restore(); }
  },
  dice(t, dk) { for (const [x, y, a] of [[-22, -20, 0.2], [24, -14, -0.3]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); leather([[-18, -18], [18, -18], [18, 18], [-18, 18]], { col: '#EFE6CF', poly: true, edge: 3, holes: 0, dark: dk, deco: () => { ctx.fillStyle = INK; for (const [px, py] of [[-8, -8], [0, 0], [8, 8]]) { ctx.beginPath(); ctx.arc(px, py, 3, 0, TAU); ctx.fill(); } } }); ctx.restore(); } },
  flower(t, dk) {   // a red hibiscus
    shaft(-40, 60, dk, 3, '#4E7A3A');
    for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(0, -60); ctx.rotate(i / 5 * TAU); leather([[0, 0], [20, -16], [16, -44], [-16, -44], [-20, -16]], { col: '#C0302E', edge: 3, holes: 0, dark: dk }); ctx.restore(); }
    leather(ellPts(0, -60, 8, 8, 10), { col: GOLD, edge: 2, holes: 0, dark: dk });
  },
  earth(t, dk) {   // the earth (Bhudevi), lifted by Varaha
    ctx.save(); ctx.translate(0, -90); ctx.rotate(t * 0.2);
    leather(ellPts(0, 0, 80, 80, 30), { col: '#3E7A8A', edge: 5, holes: 0, glow: 1.2, dark: dk, deco: () => { for (const [x, y, r] of [[-30, -20, 30], [26, 24, 26], [30, -40, 16]]) { ctx.fillStyle = rgba('#6E9A44', 0.9); ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0.4, 0, TAU); ctx.fill(); } } });
    ctx.restore();
  },
  flag(t, dk) {   // Vayu's banner
    shaft(-330, 200, dk, 5);
    const w = Math.sin(t * 4) * 16;
    leather([[4, -330], [150, -310 + w], [120, -276 + w * 0.6], [150, -240 + w], [4, -250]], { col: '#E9DCC0', edge: 4, holes: 8, dark: dk, deco: (I, B) => { band(B, -300, 16, { zig: false, fillIn: '#6A8AA8' }); band(B, -276, 10, { zig: false, fillIn: RED }); } });
  },
  fire(t, dk) { flame(0, -40, 2.2, t, 5); },   // a flame on the palm (Bhasmasura's hand, Agni)
  bundle(t, dk) {   // Sudama's little bundle of rice, tied in cloth
    leather([[-40, 10], [40, 10], [50, 50], [30, 80], [-30, 80], [-50, 50]], { col: '#D9C9A0', edge: 4, holes: 0, dark: dk, deco: (I, B) => { pleats(B, 14, { slant: 3 }); } });
    leather([[-10, 14], [10, 14], [18, -14], [0, -24], [-18, -14]], { col: '#D9C9A0', edge: 3, holes: 0, dark: dk });
  },
  berries(t, dk) {   // Shabari's basket of berries
    leather([[-56, -10], [56, -10], [44, 40], [-44, 40]], { col: '#9A6A34', edge: 4, holes: 0, dark: dk, deco: (I, B) => { for (let x = -50; x < 56; x += 12) inkLine([[x, -10], [x + 6, 40]], 1.6, rgba(INK, 0.5)); band(B, -8, 8, { zig: false, fillIn: '#7A4A22' }); } });
    for (const [x, y] of [[-34, -18], [-14, -26], [8, -22], [28, -18], [-22, -40], [2, -42], [18, -36]]) leather(ellPts(x, y, 10, 10, 10), { col: '#B8322C', edge: 2, holes: 0, glow: 0.5, dark: dk });
    inkLine([[-50, -10], [-30, -70], [30, -70], [50, -10]], 5, '#7A4A22');
  },
  paduka(t, dk) {   // Rama's wooden sandals, carried by Bharata
    for (const dx of [-22, 22]) leather([[dx - 16, -60], [dx + 16, -60], [dx + 18, 50], [dx, 60], [dx - 18, 50]], { col: '#B5652B', edge: 4, holes: 6, dark: dk, deco: () => { leather(ellPts(dx, -30, 6, 6, 8), { col: GOLD, edge: 2, holes: 0, dark: dk }); } });
  },
  phone(t, dk) {   // a phone, its screen glowing (a bridge to today)
    leather([[-26, -100], [26, -100], [26, 10], [-26, 10]], { col: '#2A2A30', poly: true, edge: 3, holes: 0, dark: dk });
    ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, -45, 70, 90, '#BFE0FF', 0.55); ctx.restore();
    leather([[-19, -90], [19, -90], [19, -4], [-19, -4]], { col: '#CFE6FF', poly: true, edge: 0, holes: 0, glow: 1.4, dark: dk });
  },
  pen(t, dk) {   // a reed pen (Chitragupta's lekhani)
    leather([[-4, 20], [4, 20], [5, -150], [0, -172], [-5, -150]], { col: '#C9A06A', poly: true, edge: 2, holes: 0, dark: dk });
    leather([[-3, -150], [3, -150], [0, -172]], { col: '#1A0C04', poly: true, edge: 0, holes: 0, dark: dk });
  },
  scroll(t, dk) { leather([[-14, -120], [14, -120], [14, 40], [-14, 40]], { col: '#E2CC98', poly: true, edge: 3, holes: 0, dark: dk, deco: (I, B) => { band(B, -124, 12, { zig: false, fillIn: RED }); band(B, 30, 12, { zig: false, fillIn: RED }); } }); },
};
export function flame(x, y, s, t, seed = 1) {
  const f = 1 + noise(t * 9, seed) * 0.12, sw = noise(t * 6, seed + 3) * 0.15;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s * f); ctx.rotate(sw);
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(0, -18, 0, 0, -18, 70); g.addColorStop(0, 'rgba(255,220,140,0.7)'); g.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = g; ctx.fillRect(-70, -90, 140, 140);
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-16, -6, -12, -30, 0, -52); ctx.bezierCurveTo(12, -30, 16, -6, 0, 0); ctx.fillStyle = '#FFB13B'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -2); ctx.bezierCurveTo(-7, -6, -6, -20, 0, -32); ctx.bezierCurveTo(6, -20, 7, -6, 0, -2); ctx.fillStyle = '#FFF3C8'; ctx.fill();
  ctx.restore();
}
export function item(name, t, dark = 0) { (ITEMS[name] || (() => { throw new Error(`no item "${name}" (have: ${Object.keys(ITEMS)})`); }))(t, dark); }
export const ITEM_NAMES = Object.keys(ITEMS);

// ---------- body parts ----------
const TORSO = [[-28, -304], [30, -304], [92, -284], [118, -252], [114, -214], [98, -166], [80, -104], [68, -44], [72, 0], [-72, 0], [-68, -44], [-82, -104], [-98, -166], [-114, -214], [-118, -252], [-94, -284]];
const TORSO_BELLY = [[-28, -304], [30, -304], [92, -284], [118, -252], [114, -214], [112, -170], [134, -124], [148, -72], [132, -24], [96, 0], [-74, 0], [-82, -44], [-90, -104], [-100, -166], [-114, -214], [-118, -252], [-94, -284]];
const TORSO_F = [[-24, -300], [26, -300], [78, -282], [98, -252], [100, -214], [108, -186], [96, -150], [70, -118], [58, -60], [66, 0], [-66, 0], [-58, -60], [-66, -118], [-84, -170], [-96, -214], [-100, -252], [-80, -282]];
const DHOTI = [[-80, -14], [80, -14], [100, 50], [124, 160], [140, 246], [64, 264], [16, 238], [-26, 264], [-108, 254], [-124, 160], [-98, 50]];
const SARI = [[-74, -14], [74, -14], [96, 80], [118, 220], [132, 400], [84, 420], [0, 410], [-84, 420], [-132, 400], [-118, 220], [-96, 80]];
const SEAT_CROSS = [[-70, -14], [70, -14], [150, 40], [178, 70], [150, 104], [40, 110], [-40, 110], [-150, 104], [-178, 70], [-150, 40]];
const SHIN = [[-28, 0], [28, 0], [22, 140], [30, 162], [88, 172], [94, 192], [-12, 194], [-22, 168], [-24, 140]];
const HEAD = [[-28, 10], [-34, -30], [-62, -70], [-72, -120], [-58, -165], [-15, -190], [35, -178], [58, -148], [64, -120], [60, -108], [70, -92], [90, -66], [84, -58], [72, -56], [76, -48], [69, -43], [74, -38], [64, -30], [70, -16], [52, -4], [28, -2], [26, 10]];
const UPPER = [[-32, -14], [0, -30], [32, -14], [28, 80], [22, 152], [-20, 152], [-27, 80]];
const FORE = [[-23, -10], [23, -10], [19, 118], [15, 140], [-15, 140], [-19, 118]];
const PALM = [[-18, 0], [18, 0], [25, 38], [23, 76], [9, 90], [-7, 85], [-16, 56], [-32, 37], [-24, 18]];
const FIST = ellPts(0, 26, 22, 27, 16);
const BUILD = { broad: 1.16, thin: 0.84 };          // torso width for look.build (belly has its own torso)

function cloth(look) {
  const c = look.lower || '#E2B13A';
  if (c === 'tiger') return { col: '#D88A2E', deco: (I, B) => { for (let i = 0; i < 9; i++) { const y = B.y0 + 20 + i * 30; inkLine([[B.x0 + rnd(i) * 40, y], [B.cx - 10 + rnd(i + 3) * 30, y + 8], [B.x1 - rnd(i + 7) * 40, y - 4]], 7); } band(B, B.y0, 22, { fillIn: shade('#D88A2E', -0.2), zig: false }); } };
  if (c === 'bark') return { col: '#8A6A44', deco: (I, B) => { for (let i = 0; i < 12; i++) inkLine([[B.x0 + i * 22, B.y0], [B.x0 + i * 22 + 8, B.y1]], 2, rgba(INK, 0.5)); band(B, B.y0, 18, { fillIn: '#6B4A2A', zig: false }); } };   // sages' bark cloth
  return { col: c, deco: (I, B) => { band(B, B.y0 + 2, 24, { fillIn: look.trim || GOLD, dots: RED }); pleats({ ...B, y0: B.y0 + 26, y1: B.y1 - 34 }, 24, { slant: 6 }); band(B, B.y1 - 34, 30, { fillIn: look.trim || GOLD }); } };
}

function torso(look, dk) {
  const female = look.female, bw = BUILD[look.build] || 1;
  let T = female ? TORSO_F : look.build === 'belly' ? TORSO_BELLY : TORSO;
  if (bw !== 1) T = T.map(([x, y]) => [x * bw, y]);
  leather(T, { col: look.skin, dark: dk, holes: 20, deco: (I, B) => {
    if (female) {                                                    // the blouse
      ctx.fillStyle = look.top || shade(look.sari || RED, -0.1); ctx.fillRect(B.x0 - 4, -250, B.w + 8, 110);
      band({ ...B }, -150, 14, { zig: false, fillIn: GOLD });
      if (look.sariEnd !== false) inkLine([[B.x0, -260], [B.x1, -168]], 26, rgba(look.sari || RED, 0.95));   // the sari's end over the shoulder
    } else {
      inkLine([[-62, -214], [-30, -196], [0, -200]], 2.6, rgba(INK, 0.55)); inkLine([[10, -200], [40, -196], [70, -214]], 2.6, rgba(INK, 0.55));
      if (look.build === 'thin') for (let i = 0; i < 3; i++) inkLine([[-40, -170 + i * 22], [20, -166 + i * 22]], 1.8, rgba(INK, 0.35));   // ribs
      ctx.fillStyle = rgba(INK, 0.6); ctx.beginPath(); ctx.arc(look.build === 'belly' ? 104 : 4, -70, 4, 0, TAU); ctx.fill();
    }
    if (look.fur) dotField(B, 22, { col: rgba(INK, 0.22), r: 2.4 });
    if (look.armor) {                                                // the kavach: rows of golden scales and a chest plate
      ctx.fillStyle = rgba(look.armor === true ? GOLD : look.armor, 0.92); ctx.fillRect(B.x0 - 4, -270, B.w + 8, 230);
      ctx.strokeStyle = rgba(INK, 0.55); ctx.lineWidth = 2;
      for (let y = -260, r = 0; y < -50; y += 22, r++) for (let x = B.x0 + (r & 1 ? 12 : 0); x < B.x1; x += 24) { ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI); ctx.stroke(); }
      band(B, -50, 16, { zig: false, fillIn: shade(GOLD, -0.2), dots: RED });
      if (look.armorGlow) holeRosette(10, -170, 16, 8, 3);
    }
    if (look.shirt) {                                                // a plain shirt (people of today): collar, buttons, a pocket
      ctx.fillStyle = look.shirt; ctx.fillRect(B.x0 - 4, -270, B.w + 8, 236);
      inkLine([[-40, -262], [0, -224], [40, -262]], 4, rgba(INK, 0.6));
      for (let y = -210; y < -50; y += 36) { ctx.fillStyle = rgba(INK, 0.5); ctx.beginPath(); ctx.arc(0, y, 4, 0, TAU); ctx.fill(); }
      inkLine([[-70, -200], [-30, -200], [-30, -160], [-70, -160], [-70, -200]], 2.4, rgba(INK, 0.4));
    }
    if (look.thread !== false && !female && !look.armor) inkLine([[-92, -270], [-30, -170], [30, -80], [64, -20]], 5, rgba(WHITE, 0.9));   // the sacred thread
  } });
  // necklace
  if (look.necklace !== false) {
    const nk = look.beads ? '#6B3A1E' : GOLD;
    leather([[-70, -290], [-40, -246], [0, -232], [40, -246], [72, -290], [58, -296], [28, -262], [0, -254], [-28, -262], [-56, -296]], { col: nk, edge: 3, holes: 9, holeR: 2, dark: dk, deco: look.beads ? (I, B) => dotField(B, 12, { col: rgba(INK, 0.8), r: 3 }) : null });
    if (!look.beads) leather(ellPts(0, -222, 14, 18, 14), { col: RED, edge: 3, holes: 0, dark: dk });
  }
  if (look.garland) {                                                // a flower garland down to the waist
    const g = typeof look.garland === 'string' ? look.garland : '#E89A2E';
    const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16, a = k * Math.PI; pts.push([-72 * Math.cos(a) + 10 * Math.sin(a), -284 + Math.sin(a) * 250]); }
    for (const [x, y] of pts) leather(ellPts(x, y, 11, 11, 10), { col: g, edge: 2.5, holes: 0, glow: 0.4, dark: dk, deco: () => { ctx.fillStyle = rgba('#FFF0C0', 0.7); ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); } });
  }
}

// ---------- the eye, shared by every face ----------
function eye(x, y, pose, t, seed, look, k = 1) {
  const closed = pose.eyes === 'closed' || look.blindfold || look.blind, wide = pose.eyes === 'wide' || look.fierce;
  const per = 3.4 + rnd(seed + 1) * 2, ph = (t + rnd(seed) * 4) % per, bl = ph < 0.14 && Math.sin(ph / 0.14 * Math.PI) > 0.6;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (closed || bl) inkLine([[-26, 0], [-6, 6], [14, -2]], 3.6);
  else {
    const ry = wide ? 12 : 9;
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(-6, -ry * 2, 18, -2); ctx.quadraticCurveTo(-6, ry * 1.3, -30, 0); ctx.closePath();
    ctx.fillStyle = look.eyeWhite || '#F7EEDB'; ctx.fill(); ctx.save(); ctx.clip();
    ctx.fillStyle = look.eyeCol || '#160B05'; ctx.beginPath(); ctx.arc(0, -2, wide ? 7.5 : 8.5, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,210,0.9)'; ctx.beginPath(); ctx.arc(2, -5, 2.2, 0, TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    inkLine([[-30, 0], [-42, 4]], 3);                                    // kohl wing
  }
  ctx.restore();
}
/** the marks of the brow (tilak, third eye), at the forehead point fx, fy */
function brow(look, fx, fy) {
  if (look.tilak === 'shaiva') { for (let i = 0; i < 3; i++) inkLine([[fx - 12, fy + i * 7], [fx + 6, fy + 2 + i * 7]], 3.2, WHITE); }
  if (look.tilak === 'vaishnava') { inkLine([[fx - 8, fy - 10], [fx - 4, fy + 10], [fx + 2, fy - 10]], 3, WHITE); inkLine([[fx - 4, fy - 8], [fx - 4, fy + 6]], 3, RED); }
  if (look.tilak === 'dot') { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(fx, fy + 4, 5, 0, TAU); ctx.fill(); }
  if (look.thirdEye) { ctx.fillStyle = '#F7EEDB'; ctx.beginPath(); ctx.ellipse(fx, fy - 8, 4, 8, 0.1, 0, TAU); ctx.fill(); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(fx, fy - 8, 2.6, 0, TAU); ctx.fill(); }
  if (look.gem) { ctx.save(); ctx.shadowColor = '#9FE8FF'; ctx.shadowBlur = 14; ctx.fillStyle = '#7FD8F0'; ctx.beginPath(); ctx.moveTo(fx, fy - 16); ctx.lineTo(fx + 7, fy - 6); ctx.lineTo(fx, fy + 4); ctx.lineTo(fx - 7, fy - 6); ctx.closePath(); ctx.fill(); ctx.restore(); }
}

// ---------- faces (head space: neck at y 10, crown base at y -150, facing right) ----------
const FACES = {
  human(look, pose, t, dk, seed) {
    leather(HEAD, { col: look.skin, dark: dk, holes: 0, per: 6 });
    leather(ellPts(-10, -98, 12, 20, 16), { col: shade(look.skin, -0.12), edge: 3, holes: 0, dark: dk });
    if (look.earring !== false) leather(ellPts(-8, -66, 13, 15, 16), { col: GOLD, edge: 3, holes: 0, dark: dk, deco: () => { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(-8, -66, 4, 0, TAU); ctx.fill(); } });
    if (look.oneEye) { inkLine([[16, -104], [60, -100]], 4); inkLine([[30, -126], [48, -80]], 2.4, rgba(INK, 0.6)); }
    else eye(44, -102, pose, t, seed, look);
    if (look.blindfold) leather([[-74, -118], [66, -116], [70, -90], [-74, -90]], { col: look.blindfold === true ? '#E9E1CF' : look.blindfold, poly: true, edge: 3, holes: 0, dark: dk });
    inkLine([[16, -124], [38, -132], [62, -124]], look.demon || look.fierce ? 6 : 4);
    ctx.fillStyle = look.demon ? '#5A0E0E' : '#B03A32'; ctx.beginPath(); ctx.moveTo(68, -49); ctx.quadraticCurveTo(76, -47, 73, -43); ctx.quadraticCurveTo(76, -40, 70, -37); ctx.quadraticCurveTo(64, -42, 68, -49); ctx.fill();
    if (look.tongue) leather([[66, -44], [82, -42], [86, -6], [76, 12], [66, -6]], { col: '#C0302E', edge: 3, holes: 0, dark: dk });
    if (look.moustache) leather([[60, -54], [80, -56], [84, -46], [62, -46], [34, -36], [24, -46], [44, -52]], { col: '#1F120A', edge: 2, holes: 0, glow: 0.4, dark: dk });
    if (look.fangs) { ctx.fillStyle = WHITE; ctx.beginPath(); ctx.moveTo(66, -40); ctx.lineTo(70, -26); ctx.lineTo(72, -40); ctx.fill(); }
    brow(look, 52, -150);
    if (look.beard) leather([[66, -30], [80, 0], [74, 60], [44, 120], [20, 90], [-6, 30], [-14, -20], [10, -34], [40, -26]], { col: look.beard === 'dark' ? '#2B1A10' : '#E9E1CC', edge: 4, holes: 10, dark: dk, deco: (I, B) => { for (let i = 0; i < 6; i++) inkLine([[B.x0 + 12 + i * 14, B.y0 + 10], [B.x0 + 6 + i * 12, B.y1 - 10]], 1.6, rgba(INK, 0.35)); } });
  },
  elephant(look, pose, t, dk, seed) {   // Ganesha
    const sw = noise(t * 0.8, seed + 9) * 6;
    leather([[-30, 12], [-52, -40], [-68, -110], [-52, -168], [0, -198], [52, -184], [80, -146], [92, -104], [96, -70], [84, -44], [44, -14], [22, 12]], { col: look.skin, dark: dk, holes: 0 });
    // the trunk, curling at the tip
    leather(strip([[78, -96], [104, -44], [110, 20], [96, 84], [104, 128], [128 + sw, 126], [138 + sw, 100]], 40, 12), { col: look.skin, edge: 5, holes: 0, dark: dk, deco: (I, B) => { for (let y = -30; y < 110; y += 18) inkLine([[B.x0, y], [B.x1, y + 4]], 1.8, rgba(INK, 0.35)); } });
    leather([[58, -36], [98, -20], [104, -8], [64, -22]], { col: '#F3ECD8', edge: 3, holes: 0, dark: dk });   // the one tusk (Ekadanta)
    // the ear: a big flap over the back of the head
    leather([[-6, -160], [-60, -170], [-104, -132], [-118, -70], [-104, -8], [-70, 26], [-36, 6], [-22, -40], [-8, -100]], { col: shade(look.skin, -0.06), edge: 5, holes: 14, dark: dk, deco: (I, B) => { ctx.fillStyle = rgba('#E89A8A', 0.45); ctx.beginPath(); ctx.ellipse(-60, -76, 30, 56, 0.2, 0, TAU); ctx.fill(); band(B, B.y0 + 6, 14, { zig: false, dots: GOLD }); } });
    eye(44, -118, pose, t, seed, look, 0.85);
    inkLine([[24, -136], [44, -142], [60, -134]], 4);
    brow(look, 64, -164);
  },
  monkey(look, pose, t, dk, seed) {   // Hanuman, Sugriva, Vali
    leather([[-28, 10], [-34, -30], [-62, -70], [-72, -120], [-58, -165], [-15, -192], [35, -182], [60, -152], [66, -124], [74, -104], [98, -84], [108, -62], [102, -40], [86, -28], [66, -20], [54, -4], [28, -2], [26, 10]], { col: look.skin, dark: dk, holes: 0, per: 6 });
    leather([[6, -150], [50, -152], [68, -124], [96, -88], [106, -62], [100, -42], [84, -30], [58, -26], [30, -42], [8, -80], [-2, -120]], { col: look.mask || '#ECC08E', edge: 3, holes: 0, glow: 0, dark: dk });
    leather([[16, -44], [58, -30], [74, -10], [50, 6], [14, -2]], { col: shade(look.mask || '#ECC08E', -0.06), edge: 3, holes: 0, glow: 0, dark: dk });   // the hanu: the jaw
    leather(ellPts(-18, -100, 20, 24, 16), { col: shade(look.skin, -0.1), edge: 3, holes: 0, dark: dk, deco: () => { ctx.fillStyle = rgba(look.mask || '#ECC08E', 0.8); ctx.beginPath(); ctx.ellipse(-16, -100, 9, 13, 0, 0, TAU); ctx.fill(); } });
    if (look.earring !== false) leather(ellPts(-16, -70, 12, 14, 14), { col: GOLD, edge: 3, holes: 0, dark: dk });
    eye(42, -106, pose, t, seed, look);
    inkLine([[12, -132], [40, -138], [70, -122]], 6);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(100, -66, 3.5, 0, TAU); ctx.fill();
    inkLine([[98, -44], [82, -38], [72, -40]], 3);
    brow(look, 40, -158);
  },
  lion(look, pose, t, dk, seed) {   // Narasimha
    const mane = []; for (let i = 0; i < 26; i++) { const a = -Math.PI * 0.5 + (i / 26) * TAU, r = i & 1 ? 150 : 190; mane.push([-12 + Math.cos(a) * r * 0.9, -92 + Math.sin(a) * r]); }
    leather(mane, { col: look.maneCol || '#C8742A', per: 2, holes: 20, dark: dk, deco: (I, B) => { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; inkLine([[-12 + Math.cos(a) * 70, -92 + Math.sin(a) * 80], [-12 + Math.cos(a) * 140, -92 + Math.sin(a) * 160]], 2.4, rgba(INK, 0.45)); } } });
    leather([[-30, 10], [-50, -60], [-58, -130], [-30, -178], [30, -180], [64, -150], [82, -118], [106, -98], [112, -72], [100, -58], [106, -40], [96, -18], [70, -8], [56, 8], [20, 8]], { col: look.skin, dark: dk, holes: 0 });
    leather([[68, -54], [102, -52], [98, -22], [70, -26]], { col: '#3A0C08', edge: 2, holes: 0, glow: 0, dark: dk, deco: () => { ctx.fillStyle = '#C0302E'; ctx.beginPath(); ctx.ellipse(84, -30, 12, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = WHITE; for (const [x, y, d] of [[74, -52, 1], [94, -52, 1], [76, -26, -1], [92, -26, -1]]) { ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x, y + 14 * d); ctx.lineTo(x + 4, y); ctx.fill(); } } });
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(106, -82, 9, 7, 0, 0, TAU); ctx.fill();
    for (const [x, y] of [[84, -68], [92, -64], [88, -74]]) { ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill(); }
    eye(40, -114, pose, t, seed, { ...look, fierce: true, eyeWhite: '#F6E2A0' });
    inkLine([[10, -140], [40, -150], [72, -134]], 7);
    brow(look, 36, -164);
  },
  boar(look, pose, t, dk, seed) {   // Varaha
    leather([[-10, -168], [12, -226], [34, -170]], { col: shade(look.skin, -0.1), edge: 4, holes: 0, dark: dk });   // the ear
    leather([[-30, 10], [-48, -60], [-56, -130], [-20, -178], [30, -172], [64, -142], [100, -114], [136, -92], [152, -72], [148, -52], [120, -46], [80, -28], [50, -6], [20, 8]], { col: look.skin, dark: dk, holes: 0, deco: (I, B) => { for (let i = 0; i < 9; i++) inkLine([[-40 + i * 16, -176 + i * 4], [-34 + i * 16, -190 + i * 4]], 2, rgba(INK, 0.5)); } });
    leather(ellPts(148, -62, 10, 16, 12), { col: shade(look.skin, 0.15), edge: 3, holes: 0, dark: dk, deco: () => { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(150, -66, 2.4, 0, TAU); ctx.arc(150, -56, 2.4, 0, TAU); ctx.fill(); } });
    leather([[104, -50], [118, -54], [130, -84], [134, -112], [122, -88]], { col: '#F3ECD8', edge: 3, holes: 0, dark: dk });   // the tusk
    eye(46, -122, pose, t, seed, look, 0.85);
    inkLine([[24, -140], [48, -146], [70, -136]], 5);
    brow(look, 30, -162);
  },
  eagle(look, pose, t, dk, seed) {   // Garuda, Jatayu (as a person)
    const crest = []; for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.3; crest.push([-30 + Math.cos(a) * 110, -120 + Math.sin(a) * 110], [-30 + Math.cos(a + 0.15) * 70, -120 + Math.sin(a + 0.15) * 70]); }
    leather([[-40, -100], ...crest, [10, -170]], { col: look.crestCol || '#C0302E', poly: true, edge: 4, holes: 0, dark: dk });
    leather([[-30, 10], [-46, -60], [-56, -128], [-30, -176], [24, -178], [58, -150], [72, -116], [72, -90], [60, -60], [50, -10], [20, 8]], { col: look.skin, dark: dk, holes: 0, deco: (I, B) => { for (let i = 0; i < 5; i++) inkLine([[-40 + i * 10, -20 - i * 20], [-20 + i * 10, -30 - i * 20]], 2, rgba(INK, 0.35)); } });
    leather([[56, -122], [96, -118], [128, -98], [140, -66], [134, -50], [120, -66], [104, -80], [70, -82], [56, -96]], { col: look.beak || '#E8B83A', edge: 4, holes: 0, dark: dk });
    leather([[62, -84], [108, -76], [102, -62], [66, -68]], { col: shade(look.beak || '#E8B83A', -0.15), edge: 3, holes: 0, dark: dk });
    inkLine([[6, -104], [30, -98], [52, -104]], 4, rgba(RED, 0.9));
    eye(34, -120, pose, t, seed, { ...look, eyeWhite: '#F6E2A0' }, 0.8);
    brow(look, 34, -156);
  },
  buffalo(look, pose, t, dk, seed) {   // Mahishasura
    leather([[-20, -158], [-80, -196], [-150, -192], [-196, -150], [-188, -116], [-156, -152], [-96, -172], [-34, -140]], { col: '#E2D8C0', edge: 4, holes: 0, dark: dk });
    leather([[16, -168], [60, -232], [110, -262], [128, -250], [92, -216], [50, -160]], { col: '#E2D8C0', edge: 4, holes: 0, dark: dk });
    leather([[-30, 10], [-50, -60], [-58, -130], [-30, -176], [30, -172], [64, -140], [86, -100], [112, -70], [122, -40], [112, -18], [80, -10], [50, 4], [20, 8]], { col: look.skin, dark: dk, holes: 0, deco: () => dotField({ x0: -60, y0: -180, x1: 60, y1: 0, w: 120, h: 180 }, 26, { col: rgba('#E9DCC0', 0.12), r: 3 }) });
    leather(ellPts(104, -36, 22, 20, 14), { col: shade(look.skin, 0.2), edge: 3, holes: 0, dark: dk, deco: () => { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(110, -42, 4, 0, TAU); ctx.fill(); } });
    leather([[-30, -120], [-80, -106], [-70, -86], [-30, -96]], { col: shade(look.skin, -0.1), edge: 3, holes: 0, dark: dk });
    if (look.earring !== false) leather(ellPts(-60, -80, 12, 14, 12), { col: GOLD, edge: 3, holes: 0, dark: dk });
    eye(40, -112, pose, t, seed, { ...look, fierce: true, eyeWhite: '#F2C27A' });
    inkLine([[12, -136], [40, -144], [70, -128]], 7);
  },
  bear(look, pose, t, dk, seed) {   // Jambavan
    leather(ellPts(-20, -178, 26, 24, 14), { col: shade(look.skin, -0.08), edge: 4, holes: 0, dark: dk });
    leather([[-30, 10], [-56, -60], [-66, -130], [-40, -182], [20, -184], [56, -150], [72, -120], [98, -100], [112, -80], [106, -62], [80, -54], [66, -30], [50, -6], [20, 8]], { col: look.skin, dark: dk, holes: 0, deco: (I, B) => dotField(B, 18, { col: rgba(INK, 0.25), r: 2 }) });
    leather([[60, -112], [98, -98], [112, -80], [104, -62], [78, -56], [58, -76]], { col: look.mask || '#B08A62', edge: 3, holes: 0, glow: 0, dark: dk });
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(108, -80, 8, 6, 0, 0, TAU); ctx.fill();
    eye(36, -118, pose, t, seed, look, 0.8);
    inkLine([[14, -138], [36, -144], [58, -136]], 5);
    if (look.beard) leather([[70, -50], [80, -10], [60, 50], [30, 70], [0, 30], [-10, -10], [30, -40]], { col: '#E9E1CC', edge: 4, holes: 8, dark: dk });
  },
  goat(look, pose, t, dk, seed) {   // Daksha after Shiva's anger
    leather([[-10, -168], [-30, -220], [-70, -236], [-50, -206], [-30, -166]], { col: '#8A7A5A', edge: 3, holes: 0, dark: dk });
    leather([[-30, 10], [-40, -60], [-50, -130], [-20, -176], [30, -170], [62, -140], [92, -100], [116, -66], [110, -48], [90, -42], [60, -20], [40, 4], [20, 8]], { col: look.skin, dark: dk, holes: 0 });
    leather([[-20, -120], [-90, -112], [-86, -96], [-20, -100]], { col: shade(look.skin, -0.08), edge: 3, holes: 0, dark: dk });
    leather([[70, -36], [86, -40], [84, 20], [70, 40], [60, 0]], { col: '#E9E1CC', edge: 3, holes: 0, dark: dk });
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(110, -60, 3, 0, TAU); ctx.fill();
    eye(40, -114, pose, t, seed, look, 0.85);
    brow(look, 44, -150);
  },
};

function head(look, pose, t, dk, seed) {
  if (look.hood) hood(look.hood, dk, t);                                                        // a cobra hood behind the head
  if (!look.face && (look.hair === 'long' || look.crown === 'jata' || look.female || look.crown === 'wild')) {   // hair flowing down the back
    leather([[-40, -170], [-76, -120], [-92, -40], [-100, 60], [-82, 130], [-60, 60], [-50, -30], [-30, -100]], { col: look.hairCol || (look.old ? '#D9D2C2' : '#2E1C12'), dark: dk, holes: 0, deco: (I, B) => { for (let i = 0; i < 5; i++) inkLine([[-50 - i * 8, -120], [-70 - i * 6, -20], [-74 - i * 4, 90]], 2, rgba('#000', 0.45)); } });
  }
  if (look.crown === 'wild') wildMass(look, t, dk);
  (FACES[look.face || 'human'] || FACES.human)(look, pose, t, dk, seed);
  crown(look, t, dk);
}
function wildMass(look, t, dk) {   // a rakshasa's (or Kali's) wild curly hair, behind the head and down the back
  const hc = look.hairCol || '#1E1410', P = [], n = 30;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, r = (150 - 62 * Math.max(0, Math.cos(a))) * (i & 1 ? 0.9 : 1) + noise(t * 0.7, i) * 4; P.push([-40 + Math.cos(a) * r, -120 + Math.sin(a) * r * 0.95]); }
  for (const [x0, y0, k] of [[-150, -70, 1], [-120, -30, 0.85], [-170, -120, 0.9]]) {
    const sw = noise(t * 0.8, x0) * 10;
    leather(strip([[x0, y0], [x0 - 14, y0 + 80 * k], [x0 + sw, y0 + 160 * k], [x0 + 24 + sw, y0 + 180 * k]], 34, 12), { col: hc, edge: 4, holes: 0, dark: Math.min(1, dk + 0.1) });
  }
  leather(P, { col: hc, per: 4, holes: 0, dark: dk, deco: (I, B) => {
    ctx.strokeStyle = rgba('#8A7A6A', 0.4); ctx.lineWidth = 2;
    for (let y = B.y0 + 24, r = 0; y < B.y1 - 10; y += 34, r++) for (let x = B.x0 + 20 + (r & 1) * 17; x < B.x1 - 10; x += 34) { ctx.beginPath(); ctx.arc(x, y, 10, 0.3, TAU * 0.85); ctx.stroke(); }
  } });
}
function hood(n, dk, t) {   // n cobra heads fanned behind the head
  const N = n === true ? 5 : n;
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + (i - (N - 1) / 2) * 0.32;
    ctx.save(); ctx.translate(-20, -90); ctx.rotate(a + Math.PI / 2);
    leather([[-26, 0], [26, 0], [34, -150], [24, -230], [0, -252], [-24, -230], [-34, -150]], { col: '#4E8F62', edge: 4, holes: 10, dark: Math.min(1, (dk || 0) + 0.1), deco: (I, B) => { dotField(B, 16, { col: rgba(INK, 0.4), r: 2.4 }); ctx.fillStyle = '#F2C04E'; ctx.beginPath(); ctx.arc(-8, -230, 3.5, 0, TAU); ctx.arc(8, -230, 3.5, 0, TAU); ctx.fill(); } });
    ctx.restore();
  }
}

function crown(look, t, dk) {
  const c = look.crown;
  const top = look.face === 'elephant' ? -14 : 0;                    // Ganesha's dome is a little higher
  ctx.save(); ctx.translate(0, top);
  if (c === 'kirita') {
    const col = look.crownCol || GOLD;
    for (const sx of [-1, 1]) leather([[sx * 56, -160], [sx * 96, -196], [sx * 104, -250], [sx * 82, -230], [sx * 64, -200]].map(([x, y]) => [x + 4, y]), { col: shade(col, -0.12), edge: 4, holes: 9, dark: dk, deco: (I, B) => dotField(B, 16, { col: rgba(RED, 0.8), r: 2.6 }) });
    leather([[-72, -150], [80, -150], [86, -178], [70, -206], [78, -234], [58, -262], [50, -294], [28, -322], [16, -352], [0, -376], [-14, -352], [-26, -322], [-48, -294], [-58, -262], [-76, -234], [-66, -206], [-82, -178]], { col, edge: 6, holes: 15, dark: dk, deco: (I, B) => {
      band(B, -180, 28, { fillIn: shade(col, -0.2), dots: RED }); band(B, -240, 22, { fillIn: shade(col, -0.12) }); band(B, -296, 16, { zig: false, dots: RED });
    } });
    holeRosette(4, -212, 11, 8, 2.4); holeRosette(4, -270, 8, 6, 2.2);
    leather(ellPts(0, -384, 12, 16, 14), { col: RED, edge: 3, holes: 0, dark: dk });
    if (look.feather) leather([[0, -360], [40, -440], [70, -490], [50, -500], [10, -440], [-6, -370]], { col: '#2E8A6C', edge: 4, holes: 0, dark: dk, deco: () => { ctx.fillStyle = '#1B3F8A'; ctx.beginPath(); ctx.ellipse(56, -482, 12, 16, 0.6, 0, TAU); ctx.fill(); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.ellipse(56, -482, 5, 7, 0.6, 0, TAU); ctx.fill(); } });
    if (look.moon) leather([[-60, -330], [-20, -380], [30, -390], [-6, -366], [-34, -326]], { col: '#F4EEDC', edge: 3, holes: 0, glow: 1.6, dark: dk });
  } else if (c === 'jata') {
    leather([[-64, -140], [-56, -175], [52, -168], [40, -214], [30, -262], [6, -296], [-24, -284], [-48, -240], [-66, -186]], { col: look.hairCol || (look.old ? '#BDB4A2' : '#3A2416'), edge: 5, holes: 0, dark: dk, deco: (I, B) => {
      for (let i = 0; i < 7; i++) inkLine([[B.x0 + 10 + i * 15, B.y1], [B.x0 + 18 + i * 13, B.y0 + 20 + (i % 3) * 10]], 2.2, rgba('#000', 0.5));
      band(B, -176, 16, { fillIn: '#6B3A1E', zig: false, dots: '#C9C2AE' });          // rudraksha band
    } });
    if (!look.plain) {
      leather([[22, -270], [52, -250], [60, -220], [44, -238], [26, -246]], { col: '#F4EEDC', edge: 3, holes: 0, glow: 1.4, dark: dk });   // the crescent moon
      leather([[-6, -294], [4, -330], [16, -312], [8, -292]], { col: '#7FB7D8', edge: 2, holes: 0, dark: dk });     // Ganga's spring
    }
  } else if (c === 'bun') {
    const hc = look.hairCol || (look.old ? '#D9D2C2' : '#22150D');
    leather([[-62, -132], [-56, -170], [-20, -192], [36, -182], [56, -150], [30, -160], [-20, -160]], { col: hc, edge: 4, holes: 0, dark: dk });
    leather(ellPts(-14, -206, 30, 24, 18), { col: hc, edge: 4, holes: 0, dark: dk });
  } else if (c === 'female') {
    const hc = look.hairCol || (look.old ? '#D9D2C2' : '#22150D');
    leather([[-66, -120], [-62, -168], [-20, -194], [36, -184], [58, -150], [24, -164], [-18, -164], [-40, -130]], { col: hc, edge: 4, holes: 0, dark: dk });
    leather(ellPts(-74, -112, 30, 28, 18), { col: hc, edge: 4, holes: 0, dark: dk });
    if (look.flowers !== false) for (let i = 0; i < 5; i++) leather(ellPts(-74 + Math.cos(i / 5 * TAU) * 26, -112 + Math.sin(i / 5 * TAU) * 24, 8, 8, 10), { col: '#F5EBD0', edge: 2, holes: 0, dark: dk });
    if (look.tiara) leather([[-40, -186], [40, -182], [30, -214], [10, -200], [0, -228], [-10, -200], [-30, -214]], { col: GOLD, edge: 3, holes: 7, dark: dk });
    if (look.veil) leather([[-80, -196], [10, -206], [56, -170], [20, -176], [-60, -160], [-110, -40], [-120, 80], [-90, 120], [-96, -80]], { col: look.veil, edge: 4, holes: 10, alpha: 0.92, dark: dk, deco: (I, B) => band(B, B.y0 + 4, 14, { zig: false, dots: GOLD }) });
  } else if (c === 'horns') {
    leather([[-60, -150], [68, -150], [56, -196], [0, -214], [-54, -196]], { col: look.crownCol || '#7A1F1A', edge: 5, holes: 12, dark: dk, deco: (I, B) => band(B, -180, 20, { fillIn: GOLD, dots: RED }) });
    leather([[-40, -196], [-84, -250], [-110, -320], [-70, -270], [-24, -206]], { col: '#E2D8C0', edge: 4, holes: 0, dark: dk });
    leather([[40, -196], [84, -250], [104, -320], [64, -270], [22, -206]], { col: '#E2D8C0', edge: 4, holes: 0, dark: dk });
  } else if (c === 'flame') {                                       // Agni: hair of fire
    for (let i = 0; i < 6; i++) {
      const x = -60 + i * 26, h = 120 + (i % 2) * 50 + noise(t * 3, i + 1) * 18;
      leather([[x - 26, -150], [x + 26, -150], [x + 16, -150 - h * 0.5], [x + 4 + noise(t * 4, i) * 10, -150 - h], [x - 14, -150 - h * 0.5]], { col: i % 2 ? '#F2A93A' : '#E8602E', edge: 4, holes: 0, glow: 1.6, dark: dk });
    }
  } else if (c === 'turban') {
    leather([[-70, -124], [-74, -170], [-44, -204], [20, -212], [62, -190], [72, -150], [34, -140], [-24, -134]], { col: look.crownCol || '#D8452E', edge: 5, holes: 12, dark: dk, deco: (I, B) => { for (let i = 0; i < 4; i++) inkLine([[B.x0, -140 - i * 18], [B.x1, -160 - i * 14]], 2.4, rgba(INK, 0.5)); } });
    leather(ellPts(48, -184, 10, 12, 10), { col: GOLD, edge: 3, holes: 0, dark: dk });
    if (look.plume) leather([[44, -196], [60, -260], [80, -290], [70, -250], [56, -196]], { col: '#F3ECD8', edge: 3, holes: 0, dark: dk });
  } else if (c === 'short') {                                      // short hair (people of today)
    leather([[-64, -128], [-62, -170], [-30, -196], [24, -196], [58, -170], [64, -136], [40, -150], [-10, -156], [-44, -140]], { col: look.hairCol || '#1E140E', edge: 4, holes: 0, dark: dk });
  } else if (c === 'shikha') {                                      // a shaved head with a tuft at the back
    leather([[-46, -180], [-58, -224], [-40, -240], [-30, -186]], { col: look.hairCol || '#22150D', edge: 3, holes: 0, dark: dk });
  } else if (c === 'wild') {                                        // the cap of the wild hair (the mass is drawn behind the head)
    const hc = look.hairCol || '#1E1410';
    leather([[-66, -116], [-62, -168], [-18, -196], [40, -186], [64, -150], [44, -150], [20, -164], [-30, -156], [-48, -118]], { col: hc, edge: 4, holes: 0, dark: dk, deco: (I, B) => { ctx.strokeStyle = rgba('#8A7A6A', 0.55); ctx.lineWidth = 2; for (const [x, y] of [[-30, -176], [6, -180], [-50, -146]]) { ctx.beginPath(); ctx.arc(x, y, 9, 0.3, TAU * 0.85); ctx.stroke(); } } });
    if (look.crownCol) leather([[-56, -168], [52, -172], [46, -206], [24, -196], [0, -228], [-22, -196], [-46, -206]], { col: look.crownCol, edge: 4, holes: 8, dark: dk, deco: () => { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, -196, 6, 0, TAU); ctx.fill(); } });
  }
  ctx.restore();
}

/** an arm: shoulder pivot at the origin; deg = [shoulder, elbow] (forward = positive) */
let ROD = null;   // which arm gets a control rod ('f' front, 'b' back; extra arms none)
function arm(look, deg, hand, held, t, dk, seed, up = true) {
  const [sh, el] = deg;
  ctx.save(); ctx.rotate(-sh * D);
  leather(UPPER, { col: look.armCol || look.skin, dark: dk, holes: 16, deco: (I, B) => { if (look.fur) dotField(B, 18, { col: rgba(INK, 0.22), r: 2 }); band(B, 34, 18, { fillIn: GOLD, zig: false, dots: RED }); } });
  ctx.translate(0, 150); ctx.rotate(-el * D);
  leather(FORE, { col: look.armCol || look.skin, dark: dk, holes: 14, deco: (I, B) => { if (look.fur) dotField(B, 18, { col: rgba(INK, 0.22), r: 2 }); band(B, 104, 16, { fillIn: GOLD, zig: false }); } });
  pin(0, 0, 6.5);
  ctx.translate(0, 138);
  if (ROD) noteHand(ROD === 'b'); ROD = null;
  const total = sh + el, sk = look.armCol || look.skin;
  if (look.claws && hand !== 'bless') { leather(FIST, { col: sk, dark: dk, holes: 0, edge: 4 }); ctx.fillStyle = WHITE; for (const x of [-14, -2, 10]) { ctx.beginPath(); ctx.moveTo(x, 46); ctx.lineTo(x + 6, 66); ctx.lineTo(x + 8, 46); ctx.fill(); } }
  else if (hand === 'bless') { ctx.save(); ctx.rotate(total * D); ctx.rotate(Math.PI); leather(PALM, { col: sk, dark: dk, holes: 0, edge: 4, deco: () => { for (let i = 0; i < 3; i++) inkLine([[-6 + i * 7, 30], [-6 + i * 7, 58]], 1.6, rgba(INK, 0.6)); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, 30, 5, 0, TAU); ctx.fill(); } }); ctx.restore(); }
  else if (hand === 'open' || hand === 'pray') leather(PALM, { col: sk, dark: dk, holes: 0, edge: 4, deco: () => { for (let i = 0; i < 3; i++) inkLine([[-6 + i * 7, 34], [-6 + i * 7, 60]], 1.6, rgba(INK, 0.6)); } });
  else leather(FIST, { col: sk, dark: dk, holes: 0, edge: 4 });
  if (held) { ctx.save(); ctx.translate(0, 22); if (up) ctx.rotate(total * D); item(held, t, dk); ctx.restore(); }
  ctx.restore();
  pin(0, 0, 7);
}

// ---------- tails, wings, other lower bodies ----------
function tail(look, t, dk, seed) {   // a monkey's tail, raised in an S over the back
  const s = noise(t * 0.7, seed + 13) * 30;
  const C = [[-60, -10], [-150, 30], [-226, -50], [-236 + s * 0.3, -200], [-190 + s, -330], [-130 + s, -380], [-102 + s, -352]];
  leather(strip(C, 30, 14), { col: look.tailCol || look.skin, edge: 4, holes: 14, dark: Math.min(1, dk + 0.2), deco: (I, B) => { if (look.fur) dotField(B, 18, { col: rgba(INK, 0.22), r: 2 }); } });
}
function wings(look, t, dk, seed) {   // two feathered wings from the shoulders
  const flap = Math.sin(t * 2.2 + seed) * 0.07;
  for (const [k, d] of [[1, 0.35], [0, 0]]) {
    ctx.save(); ctx.translate(-60 + k * 30, -250); ctx.rotate(-0.15 + flap * (k ? -1 : 1) - k * 0.25);
    const W = [[0, -10], [-110, -150], [-250, -270], [-300, -260], [-280, -220], [-320, -190], [-290, -150], [-320, -110], [-280, -80], [-300, -40], [-240, -10], [-250, 30], [-170, 40], [-80, 40]];
    leather(W, { col: look.wingCol || '#D9A441', edge: 5, holes: 18, dark: Math.min(1, dk + d), deco: (I, B) => {
      band(B, B.y0 + 70, 26, { fillIn: shade(look.wingCol || '#D9A441', -0.15), dots: RED });
      for (let i = 0; i < 8; i++) inkLine([[-60 - i * 12, 30], [-240 - i * 6, -230 + i * 34]], 2.2, rgba(INK, 0.45));
    } });
    ctx.restore();
  }
}
function fishTail(look, t, dk, seed) {   // Matsya: a fish from the waist down
  const sw = noise(t * 1.2, seed) * 30;
  leather([[-80, -14], [80, -14], [104, 80], [96, 180], [66, 260], [30 + sw * 0.3, 330], [80 + sw, 400], [70 + sw, 440], [0 + sw * 0.6, 380], [-60 + sw, 430], [-70 + sw, 390], [-20 + sw * 0.3, 330], [-70, 260], [-100, 160], [-104, 70]], { col: look.fishCol || '#4E8FA8', dark: dk, holes: 18, deco: (I, B) => {
    ctx.strokeStyle = rgba(INK, 0.45); ctx.lineWidth = 2;
    for (let y = B.y0 + 30, r = 0; y < B.y1 - 80; y += 22, r++) for (let x = B.x0 + (r & 1 ? 14 : 0); x < B.x1; x += 28) { ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI); ctx.stroke(); }
    band(B, B.y0, 22, { fillIn: look.trim || GOLD, dots: RED });
  } });
}
function snakeTail(look, t, dk, seed) {   // a naga's (or Ketu's) serpent body from the waist down
  const sw = noise(t * 0.9, seed) * 20;
  const C = [[0, -10], [30, 110], [-40, 210], [10, 290], [120, 310], [190 + sw, 270], [230 + sw, 220]];
  leather(strip(C, 150, 20), { col: look.snakeCol || '#4E8F62', edge: 5, holes: 18, dark: dk, deco: (I, B) => { dotField(B, 20, { col: rgba(INK, 0.35), r: 3 }); band(B, B.y0 + 4, 20, { fillIn: look.trim || GOLD, zig: false }); } });
}

function shell(look, t, dk) {   // Kurma: the man rises from a tortoise
  for (const [lx, d] of [[-210, 0.35], [150, 0.35], [-150, 0], [220, 0]]) leather([[lx - 34, 200], [lx + 34, 200], [lx + 60, 270], [lx - 30, 270]], { col: '#9AA66A', edge: 3, holes: 6, dark: Math.min(1, dk + d) });
  leather([[-290, 230], [-260, 120], [-170, 30], [-60, -14], [70, -14], [180, 30], [270, 120], [300, 230]], { col: look.shellCol || '#6E8A4E', holes: 20, dark: dk, deco: (I, B) => {
    ctx.strokeStyle = rgba(INK, 0.6); ctx.lineWidth = 3;
    for (let r = 0; r < 3; r++) for (let k = 0; k < 7 - r * 2; k++) { const cx = -200 + r * 70 + k * 66, cy = 190 - r * 60, h = 28; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * h, cy + Math.sin(a) * h * 0.8); } ctx.closePath(); ctx.stroke(); }
    band(B, B.y1 - 26, 22, { fillIn: '#C9B26A', dots: RED });
  } });
}

/** the whole figure at the origin (waist), facing right */
export function figure(look, pose = {}, t = 0, o = {}) {
  const dk = o.dark || 0, seed = o.seed || 1, still = pose.still;
  const sw = still ? 0 : noise(t * 0.9, seed + 2) * 5;                     // arms swing a little on their pins
  const A = pose.arm || [8, 14], B = pose.armB || [-6, 10];
  const lean = (pose.lean || 0) * D + (still ? 0 : noise(t * 0.5, seed) * 0.02);
  const nod = (pose.talk ? Math.sin(t * 7.5 + seed) * 2.2 * pose.talk : 0) + (still ? 0 : noise(t * 0.7, seed + 5) * 1.6);
  const walk = pose.walk || 0, ph = t * 5.2 * walk;
  const bw = BUILD[look.build] || 1, hk = look.face === 'elephant' ? 1.25 : 1.2;
  if (look.headOnly) {                                                       // Rahu: a head alone (the eclipse demon)
    ctx.save(); ctx.translate(0, -60); ctx.rotate(nod * D); ctx.scale(1.7, 1.7); head(look, pose, t, dk, seed); ctx.restore(); return;
  }
  if (look.halo) {                                                           // the aura behind the head
    ctx.save(); ctx.translate(16, -430 - (look.heads > 1 ? 0 : 0));
    const n = 22, pts = [], hs = look.haloSize || 1;
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, r = (i & 1 ? 188 : 214) * hs; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    leather(pts, { col: look.haloCol || '#F2C551', edge: 5, holes: 0, per: 2, alpha: 0.95, dark: dk, deco: (I, Bx) => {
      ctx.strokeStyle = rgba(INK, 0.7); ctx.lineWidth = 3; for (const r of [150, 120]) { ctx.beginPath(); ctx.arc(0, 0, r * hs, 0, TAU); ctx.stroke(); }
    } });
    holes(Array.from({ length: 30 }, (_, i) => [Math.cos(i / 30 * TAU) * 166 * hs, Math.sin(i / 30 * TAU) * 166 * hs]), 3, dk);
    holes(Array.from({ length: 22 }, (_, i) => [Math.cos(i / 22 * TAU) * 135 * hs, Math.sin(i / 22 * TAU) * 135 * hs]), 2.4, dk);
    ctx.restore();
  }
  if (look.wings) wings(look, t, dk, seed);
  ctx.save(); ctx.rotate(lean);
  if (look.tail) tail(look, t, dk, seed);
  if (look.quiver) {                                                         // a quiver of arrows on the back (archers)
    ctx.save(); ctx.translate(-96 * bw, -236); ctx.rotate(-0.4);
    for (const [fx, c] of [[-12, RED], [0, WHITE], [12, RED]]) leather([[fx - 6, -90], [fx, -150], [fx + 6, -90]], { col: c, edge: 2, holes: 0, dark: Math.min(1, dk + 0.2) });
    leather([[-22, -96], [22, -96], [20, 170], [-20, 170]], { col: '#7A4A22', poly: true, edge: 4, holes: 0, dark: Math.min(1, dk + 0.2), deco: (I, Bx) => { band(Bx, -90, 16, { zig: false, fillIn: GOLD }); band(Bx, 40, 12, { zig: false, fillIn: GOLD }); band(Bx, 150, 14, { zig: false, fillIn: GOLD }); } });
    ctx.restore();
  }
  // the extra arms behind (four-armed gods, Durga's eight, Ravana's twenty): [[shoulder°, elbow°, item?, hand?], ...]
  const extra = look.arms || (look.arms4 ? look.arms4.map((a, k) => [a[0], a[1], look.arms4h?.[k]]) : null);
  if (extra) extra.forEach((a, k) => { ctx.save(); ctx.translate(-96 * bw + k * 5, -256 - k * 4); arm(look, [a[0] + sw * 0.5, a[1]], a[3] || (a[2] ? 'fist' : 'open'), a[2], t, Math.min(1, dk + 0.35), seed + 7 + k); ctx.restore(); });
  ctx.save(); ctx.translate(-74 * bw, -262); ROD = 'b'; arm(look, [B[0] + sw, B[1]], pose.handB || 'fist', pose.holdB, t, Math.min(1, dk + 0.3), seed + 3); ctx.restore();
  // legs and the lower cloth
  if (look.lower === 'fish') fishTail(look, t, dk, seed);
  else if (look.lower === 'tortoise') shell(look, t, dk);
  else if (look.lower === 'serpent') snakeTail(look, t, dk, seed);
  else if (pose.seat === 'cross') {
    const c = cloth(look); leather(SEAT_CROSS, { col: look.female ? (look.sari || RED) : c.col, dark: dk, deco: look.female ? (I, Bx) => { band(Bx, Bx.y0 + 2, 22, { fillIn: GOLD, dots: RED }); band(Bx, Bx.y1 - 30, 26, { fillIn: GOLD }); } : c.deco });
  } else if (pose.seat === 'kneel') {
    leather([[-70, -14], [80, -14], [100, 60], [170, 100], [176, 150], [-10, 156], [-90, 120], [-96, 40]], { col: (look.female ? look.sari : look.lower === 'tiger' ? '#D88A2E' : look.lower === 'bark' ? '#8A6A44' : look.lower) || GOLD, dark: dk, deco: (I, Bx) => { band(Bx, Bx.y0, 22, { fillIn: look.trim || GOLD }); band(Bx, Bx.y1 - 26, 24, { fillIn: look.trim || GOLD }); } });
  } else if (look.female) {
    leather(SARI, { col: look.sari || RED, dark: dk, deco: (I, Bx) => { band(Bx, Bx.y0 + 2, 22, { fillIn: look.trim || GOLD, dots: RED }); if (look.plainSari) pleats({ ...Bx, y0: Bx.y0 + 30, y1: Bx.y1 - 40 }, 26, { slant: 4 }); else dotField({ ...Bx, y0: Bx.y0 + 30, y1: Bx.y1 - 50 }, 34, { col: rgba(GOLD, 0.8), r: 3.5, ring: true }); band(Bx, Bx.y1 - 50, 44, { fillIn: look.trim || GOLD, dots: '#2E6B3A' }); } });
    for (const [x, d] of [[-30, 0.3], [40, 0]]) { ctx.save(); ctx.translate(x, 400); leather([[-14, 0], [16, 0], [60, 14], [62, 28], [-12, 28]], { col: look.skin, dark: Math.min(1, dk + d), edge: 4, holes: 0 }); ctx.restore(); }
  } else {
    const legs = [[-40, 236, 0.3, Math.sin(ph) * 16 * walk], [34, 236, 0, -Math.sin(ph) * 16 * walk]];
    for (const [x, y, d, a] of legs) {
      if (look.shortDhoti && !look.child) { ctx.save(); ctx.translate(x * bw, 40); ctx.rotate(a * 0.5 * D); leather([[-34, 0], [34, 0], [32, 206], [-30, 206]], { col: look.legCol || look.skin, dark: Math.min(1, dk + d), holes: 10 }); ctx.restore(); }
      ctx.save(); ctx.translate(x * bw, look.child ? y * 0.7 : y); ctx.rotate(a * D);
      leather(look.child ? SHIN.map(([px, py]) => [px * 0.9, py * 0.7]) : SHIN, { col: look.legCol || look.skin, dark: Math.min(1, dk + d), holes: 12, deco: (I, Bx) => { if (look.fur) dotField(Bx, 18, { col: rgba(INK, 0.22), r: 2 }); band(Bx, look.child ? 86 : 124, 14, { fillIn: '#C9C2AE', zig: false }); } });
      pin(0, 6, 6); ctx.restore();
    }
    const c = cloth(look);
    let Dh = look.child ? DHOTI.map(([x, y]) => [x * 0.92, y < 0 ? y : y * 0.7]) : DHOTI;
    if (look.shortDhoti) Dh = Dh.map(([x, y]) => [x, y < 0 ? y : y * 0.6]);
    if (bw !== 1) Dh = Dh.map(([x, y]) => [x * bw, y]);
    leather(Dh, { col: c.col, dark: dk, deco: c.deco });
    if (!look.child && !look.shortDhoti) leather([[30, -10], [56, -10], [70, 120], [54, 190], [36, 120]], { col: shade(c.col === '#D88A2E' ? '#D88A2E' : (look.trim || GOLD), -0.05), edge: 4, holes: 8, dark: dk });   // the hanging pleat
  }
  torso(look, dk);
  if (look.snake) leather([[-80, -282], [-40, -240], [20, -236], [70, -270], [96, -300], [110, -328], [92, -332], [76, -300], [40, -262], [-10, -254], [-60, -262], [-86, -262]], { col: '#4E8F62', edge: 4, holes: 10, dark: dk, deco: (I, Bx) => dotField(Bx, 14, { col: rgba(INK, 0.6), r: 2.4 }) });
  // the extra heads (Ravana's ten, Brahma's four), then the main head on the neck pin
  const nh = look.heads || 1;
  if (nh > 1) {
    const gap = look.headGap || 80, offs = [];
    for (let k = 1; k < nh; k++) offs.push((k % 2 ? -1 : 1) * Math.ceil(k / 2) * gap);
    offs.sort((a, b) => Math.abs(b) - Math.abs(a)).forEach((dx, k) => {
      ctx.save(); ctx.translate(4 + dx, -300 + Math.abs(dx) * 0.06); ctx.rotate(((pose.head || 0) + nod + dx * 0.03) * D);
      const sc = hk * (1 - Math.min(0.18, Math.abs(dx) / gap * 0.03));
      ctx.scale(look.headsFlip && dx < 0 ? -sc : sc, sc);
      head(look, pose, t + k * 0.37, Math.min(1, dk + 0.22), seed + 31 + k);
      ctx.restore();
    });
  }
  ctx.save(); ctx.translate(4, -300); ctx.rotate((pose.head || 0) * D + nod * D);
  ctx.scale(look.child ? 1.32 : hk, look.child ? 1.32 : hk);
  head(look, pose, t, dk, seed);
  ctx.restore();
  pin(4, -300, 6);
  // front arm
  ctx.save(); ctx.translate(70 * bw, -262); ROD = 'f'; arm(look, [A[0] + sw * 0.7, A[1]], pose.hand || 'fist', pose.hold, t, dk, seed + 1); ctx.restore();
  ctx.restore();
}

/** place a figure on screen with the puppet's life (bob, sway); see the header */
export function puppet(x, y, s, look, pose = {}, t = 0, o = {}) {
  const seed = o.seed || (look.seed ?? 1), still = pose.still;
  const bob = still ? 0 : Math.sin(t * 1.6 + seed * 2.1) * 5 + (pose.walk ? Math.abs(Math.sin(t * 5.2 * pose.walk)) * -10 : 0);
  const rot = still ? 0 : noise(t * 0.6, seed + 11) * 0.018;
  let ey = 0, ea = 1;                                                    // entrances: the puppeteer lifts it in / drops it in
  if (o.rise != null && o.rise < 1) { const k = clamp(o.rise); ey = (1 - eo(k)) * 420; ea = clamp(k * 4); }
  if (o.drop != null && o.drop < 1) { const k = clamp(o.drop); ey = -(1 - eob(k)) * 620; ea = clamp(k * 5); }
  if (ea <= 0.001) return;
  const alpha = (o.alpha ?? 1) * ea, hands = [], keepH = LIT.hands;
  LIT.hands = o.rods === true ? hands : null;   // no control rods unless a shot asks for them (rods: true)
  ctx.save(); ctx.translate(x, y + bob * s + ey * s);
  ctx.rotate(rot); ctx.scale((o.flip ? -1 : 1) * s, s);
  if (alpha < 1) ctx.globalAlpha *= alpha;
  try { cutLight(() => figure(look, pose, t, { ...o, seed }), { dark: o.dark, alpha, light: o.light, rodScale: s }); }
  finally { LIT.hands = keepH; }
  ctx.restore();
  if (o.rods === true && alpha > 0.5) rods(hands, s, o.dark || 0, hands.backDone ? 'front' : 'all');
}
