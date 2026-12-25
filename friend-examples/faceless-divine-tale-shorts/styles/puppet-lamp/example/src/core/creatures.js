// Animals, birds, serpents and the chariot, cut from the same leather as the puppets. All face right, x, y = where the
// feet touch the ground (birds: their feet; the makara and the swan: the water line), s = scale.
//   creature(kind, x, y, s, t, o)   kind: lion · tiger · horse · cow (Kamadhenu) · deer (the golden deer) · dog · mouse ·
//                                   elephant (Airavata) · makara · tortoise · peacock · swan · crow · vulture (Jatayu) ·
//                                   crane (Bakasura) · parrot · buffalo · bull (both from stage.js)
//   o: { flip, dark, walk 0..1, col (body colour), fly (birds: wings out, flapping), fan (peacock: tail open),
//        modak (mouse), crown (vulture), divine (cow: halo + wings), mountain (tortoise: Mount Mandara on its back),
//        open (crane/lion: mouth open) }
//   seatOn(kind, x, y, s, rs, flip)  → [x, y] waist for a puppet of scale rs sitting (pose.seat: 'cross') on that mount
//   serpent(x, y, s, t, o)           o.kind 'coil' (Kaliya: Krishna dances on its hoods) · 'bed' (Sheshnaag: Vishnu sits
//                                    under its hood) · 'rope' (Vasuki at the churning: o.path = centre line, head last);
//                                    o.heads (5), o.col, o.fierce. Returns the top of the hood / the seat as [x, y].
//   chariot(x, y, s, t, o)           o.horses (4; Surya 7), o.horseCol, o.col, o.flag ('sun' | 'monkey' | colour), o.move.
//                                    Returns { stand: [x, y] platform top for a standing rider, drive: [x, y] driver seat }
import { ctx, TAU, clamp, lerp, rnd, noise, rgba, shade } from './lib.js';
import { leather, holes, inkLine, band, pleats, dotField, holeRosette, holeLine, pin, ellPts, strip, INK } from './leather.js';
import { buffalo } from './stage.js';
import { cutLight } from './light.js';

const GOLD = '#E3A93A', RED = '#B8322C', WHITE = '#EFE6CF';

// ---------- shared parts ----------
function legShape(len, w, foot) {
  if (foot === 'paw') return [[-w, 0], [w, 0], [w * 0.8, len * 0.6], [w * 0.8, len - 22], [w + 20, len - 14], [w + 22, len], [-w, len], [-w * 0.9, len * 0.6]];
  if (foot === 'pillar') return [[-w, 0], [w, 0], [w * 1.04, len - 26], [w * 1.16, len], [-w * 1.16, len], [-w * 1.04, len - 26]];
  return [[-w, 0], [w, 0], [w * 0.62, len * 0.5], [w * 0.55, len - 28], [w * 0.95, len], [-w * 0.9, len], [-w * 0.55, len - 28], [-w * 0.62, len * 0.5]];   // hoof
}
function aEye(x, y, k = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.beginPath(); ctx.moveTo(-16, 0); ctx.quadraticCurveTo(0, -14, 16, -1); ctx.quadraticCurveTo(0, 10, -16, 0); ctx.closePath();
  ctx.fillStyle = o.white || '#F7EEDB'; ctx.fill(); ctx.save(); ctx.clip();
  ctx.fillStyle = o.col || '#160B05'; ctx.beginPath(); ctx.arc(2, -1, 6.5, 0, TAU); ctx.fill(); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.restore();
}
function tassels(x0, x1, y, col = GOLD, dk = 0) { for (let x = x0; x <= x1; x += 34) { inkLine([[x, y], [x, y + 30]], 2, INK); leather(ellPts(x, y + 36, 7, 9, 10), { col, edge: 2, holes: 0, glow: 0.4, dark: dk }); } }
/** a four-legged animal: legs behind, body, near legs, then the head (sp.head) */
function quad(x, y, s, t, o, sp) {
  const walk = o.walk || 0, ph = t * 4.4 * walk, dk = o.dark || 0;
  ctx.save(); ctx.translate(x, y + (walk ? -Math.abs(Math.sin(ph)) * 6 * s : 0)); ctx.scale((o.flip ? -1 : 1) * s, s);
  const shape = legShape(sp.legLen, sp.legW, sp.foot);
  const legs = (far) => sp.legs.forEach(([lx, ly, dir], i) => {
    if ((i % 2 === 0) !== far) return;
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(Math.sin(ph) * 0.3 * dir * (walk ? 1 : 0));
    leather(shape, { col: sp.legCol || sp.col, holes: 8, dark: Math.min(1, dk + (far ? 0.35 : 0)), deco: (I, B) => { if (sp.legBand) band(B, sp.legLen - 50, 14, { zig: false, fillIn: sp.legBand }); if (sp.spots) dotField(B, 22, { col: sp.spots, r: 3 }); if (sp.stripes) for (let k = 1; k < 4; k++) inkLine([[B.x0, k * sp.legLen / 5], [B.x1, k * sp.legLen / 5 + 6]], 6); } });
    pin(0, 6, 6); ctx.restore();
  });
  if (sp.back) sp.back(dk, t);
  legs(true);
  sp.body(dk, t);
  legs(false);
  if (sp.head) sp.head(dk, t);
  ctx.restore();
}

// ---------- the beasts ----------
const BEASTS = {
  lion(x, y, s, t, o, tiger) {
    const col = o.col || (tiger ? '#E0892E' : '#D9A050'), mane = tiger ? shade(col, -0.1) : '#A85A26';
    const stripes = (B) => { if (tiger) for (let i = 0; i < 10; i++) { const xx = B.x0 + 30 + i * (B.w - 60) / 9; inkLine([[xx, B.y0], [xx + 14, B.y0 + B.h * 0.45], [xx - 6, B.y0 + B.h * 0.7]], 8); } };
    quad(x, y, s, t, o, { col, legLen: 180, legW: 30, foot: 'paw', stripes: tiger, legs: [[-190, -180, 1], [-130, -180, -1], [110, -180, -1], [170, -180, 1]],
      back: (dk) => {
        const sw = noise(t * 0.8, 3) * 20;
        leather(strip([[-250, -290], [-320, -300], [-360 + sw * 0.3, -360], [-350 + sw, -430], [-310 + sw, -460]], 20, 10), { col, edge: 4, holes: 0, dark: dk });
        leather(ellPts(-306 + sw, -470, 26, 30, 14), { col: tiger ? INK : mane, edge: 3, holes: 0, dark: dk });
      },
      body: (dk) => leather([[-240, -300], [-160, -330], [40, -326], [150, -350], [210, -330], [230, -260], [200, -190], [150, -160], [-180, -160], [-240, -190], [-260, -250]], { col, holes: 22, dark: dk, deco: (I, B) => { stripes(B); if (!tiger) dotField({ ...B, y0: B.y0 + 60 }, 44, { col: rgba(INK, 0.12), r: 3 }); band(B, -250, 24, { fillIn: RED, dots: GOLD }); } }),
      head: (dk) => {
        ctx.save(); ctx.translate(200, -330); ctx.rotate(noise(t * 0.6, 5) * 0.05);
        if (!tiger) { const M = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = i & 1 ? 120 : 158; M.push([10 + Math.cos(a) * r, -30 + Math.sin(a) * r]); }
          leather(M, { col: mane, per: 2, holes: 18, dark: dk, deco: () => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; inkLine([[10 + Math.cos(a) * 70, -30 + Math.sin(a) * 70], [10 + Math.cos(a) * 140, -30 + Math.sin(a) * 140]], 2.4, rgba(INK, 0.4)); } } }); }
        else leather(ellPts(20, -110, 24, 26, 12), { col, edge: 4, holes: 0, dark: dk });
        leather([[-30, 40], [-40, -40], [0, -110], [70, -112], [120, -76], [160, -50], [168, -14], [150, 10], [120, 22], [110, 60], [50, 76]], { col, holes: 0, dark: dk, deco: (I, B) => { if (tiger) for (let i = 0; i < 4; i++) inkLine([[-10 + i * 30, -100], [0 + i * 30, -60]], 6); } });
        leather(ellPts(10, -116, 20, 22, 12), { col: shade(col, -0.1), edge: 3, holes: 0, dark: dk });
        ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(160, -34, 12, 10, 0, 0, TAU); ctx.fill();
        leather([[112, 6], [160, 6], [150, 44], [116, 40]], { col: '#3A0C08', edge: 2, holes: 0, glow: 0, dark: dk, deco: () => { ctx.fillStyle = WHITE; for (const [xx, d] of [[122, 1], [148, 1]]) { ctx.beginPath(); ctx.moveTo(xx - 5, 8); ctx.lineTo(xx, 24); ctx.lineTo(xx + 5, 8); ctx.fill(); } ctx.fillStyle = '#C0302E'; ctx.beginPath(); ctx.ellipse(134, 36, 14, 6, 0, 0, TAU); ctx.fill(); } });
        aEye(84, -62, 1.2, { white: '#F6E2A0' }); inkLine([[60, -86], [86, -94], [108, -84]], 6);
        ctx.restore();
      } });
  },
  horse(x, y, s, t, o) {
    const col = o.col || '#ECE4D2', mane = o.mane || '#3A2416';
    quad(x, y, s, t, o, { col, legLen: 240, legW: 20, foot: 'hoof', legBand: GOLD, legs: [[-180, -240, 1], [-120, -240, -1], [110, -240, -1], [170, -240, 1]],
      back: (dk) => { const sw = noise(t * 1.1, 8) * 14; leather(strip([[-235, -320], [-300, -300], [-330 + sw, -220], [-320 + sw, -130]], 36, 14), { col: mane, edge: 4, holes: 0, dark: dk, deco: (I, B) => { for (let i = 0; i < 4; i++) inkLine([[B.x0 + 10 + i * 10, B.y0], [B.x0 + 4 + i * 12, B.y1]], 1.6, rgba('#000', 0.4)); } }); },
      body: (dk) => leather([[-230, -340], [-140, -360], [100, -360], [190, -350], [230, -300], [200, -230], [-180, -230], [-240, -270]], { col, holes: 22, dark: dk, deco: (I, B) => {
        leather([[-110, -362], [60, -362], [70, -250], [-120, -250]], { col: o.cloth || RED, edge: 4, holes: 10, dark: dk, deco: (I2, B2) => { band(B2, B2.y1 - 22, 18, { fillIn: GOLD, dots: RED }); dotField({ ...B2, y1: B2.y1 - 24 }, 30, { col: rgba(GOLD, 0.8), r: 3, ring: true }); } });
        band(B, -320, 12, { zig: false, fillIn: GOLD }); } }),
      head: (dk) => {
        ctx.save(); ctx.translate(0, noise(t * 0.8, 9) * 4);
        leather([[150, -350], [200, -420], [240, -500], [270, -560], [300, -584], [334, -572], [372, -520], [412, -470], [424, -440], [404, -424], [362, -438], [322, -466], [302, -430], [262, -330], [220, -260]], { col, holes: 14, dark: dk, deco: () => { inkLine([[300, -540], [360, -470], [400, -440]], 5, RED); inkLine([[300, -540], [310, -470]], 5, RED); } });
        leather([[288, -578], [284, -632], [312, -586]], { col: shade(col, -0.1), edge: 3, holes: 0, dark: dk });
        leather(strip([[292, -586], [252, -516], [212, -436], [168, -370]], 44, 30), { col: mane, edge: 4, holes: 0, dark: Math.min(1, dk + 0.1), deco: (I, B) => { for (let i = 0; i < 7; i++) inkLine([[B.x0 + i * 20, B.y0 + i * 30], [B.x0 + i * 20 - 30, B.y0 + i * 30 + 20]], 2, rgba('#000', 0.4)); } });
        if (o.plume !== false) leather([[296, -590], [300, -650], [320, -700], [330, -660], [314, -590]], { col: RED, edge: 3, holes: 0, dark: dk });
        aEye(336, -528, 0.9); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(412, -448, 4, 0, TAU); ctx.fill();
        ctx.restore();
      } });
  },
  cow(x, y, s, t, o) {   // Kamadhenu, the wish-granting cow
    const col = o.col || '#F0EADB';
    if (o.divine) {
      ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
      const fl = Math.sin(t * 2) * 0.05;
      ctx.save(); ctx.translate(40, -330); ctx.rotate(-0.25 + fl);
      leather([[0, 0], [-90, -130], [-220, -230], [-270, -220], [-250, -180], [-290, -150], [-250, -120], [-270, -80], [-200, -40], [-110, 20]], { col: '#E9C66A', edge: 4, holes: 16, dark: (o.dark || 0) + 0.15, deco: (I, B) => { for (let i = 0; i < 6; i++) inkLine([[-40 - i * 20, 10], [-210 - i * 6, -200 + i * 30]], 2, rgba(INK, 0.4)); } });
      ctx.restore(); ctx.restore();
    }
    quad(x, y, s, t, o, { col, legLen: 160, legW: 24, foot: 'hoof', legBand: GOLD, legs: [[-190, -160, 1], [-130, -160, -1], [120, -160, -1], [180, -160, 1]],
      back: (dk) => { const sw = noise(t * 0.9, 4) * 10; leather(strip([[-260, -280], [-290, -220], [-290 + sw, -120]], 12, 8), { col, edge: 3, holes: 0, dark: dk }); leather([[-300 + sw, -130], [-276 + sw, -130], [-280 + sw, -70], [-296 + sw, -70]], { col: '#5A4030', edge: 3, holes: 0, dark: dk }); },
      body: (dk) => {
        leather([[-250, -300], [-170, -340], [60, -340], [110, -385], [180, -370], [240, -300], [230, -200], [160, -150], [-180, -150], [-250, -180], [-270, -240]], { col, holes: 22, dark: dk, deco: (I, B) => {
          leather([[-150, -342], [80, -342], [100, -200], [-160, -200]], { col: o.cloth || '#C0302E', edge: 4, holes: 12, dark: dk, deco: (I2, B2) => { band(B2, B2.y1 - 26, 22, { fillIn: GOLD, dots: '#2E6B3A' }); dotField({ ...B2, y1: B2.y1 - 28 }, 32, { col: rgba(GOLD, 0.8), r: 3.4, ring: true }); } });
          tassels(-140, 90, -200, GOLD, dk);
        } });
        leather(ellPts(-120, -150, 34, 16, 14), { col: '#E8A890', edge: 3, holes: 0, dark: dk });   // the udder
      },
      head: (dk) => {
        ctx.save(); ctx.translate(240, -300); ctx.rotate(noise(t * 0.6, 6) * 0.05);
        if (o.divine) { const n = 18, P = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, r = i & 1 ? 110 : 128; P.push([60 + Math.cos(a) * r, -10 + Math.sin(a) * r]); } leather(P, { col: '#F2C551', edge: 4, holes: 0, per: 2, dark: dk, alpha: 0.95 }); }
        leather([[0, -50], [20, -110], [50, -150], [66, -140], [44, -100], [30, -46]], { col: GOLD, edge: 4, holes: 0, dark: dk });
        leather([[-20, -30], [40, -54], [92, -24], [132, 56], [124, 100], [84, 104], [30, 54], [-24, 24]], { col, holes: 10, dark: dk, deco: () => { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(66, -26, 7, 0, TAU); ctx.fill(); band({ x0: 0, x1: 140, w: 140 }, 60, 12, { zig: false, fillIn: GOLD }); } });
        leather([[-6, -20], [-70, -10], [-74, 10], [-4, 6]], { col: shade(col, -0.08), edge: 3, holes: 0, dark: dk });
        aEye(60, -4, 0.9); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(116, 86, 4, 0, TAU); ctx.fill();
        leather([[20, 60], [60, 100], [40, 140], [10, 100]], { col: GOLD, edge: 3, holes: 0, dark: dk });   // the bell
        ctx.restore();
      } });
  },
  deer(x, y, s, t, o) {   // the golden deer (Maricha in disguise)
    const col = o.col || '#E2B24A';
    quad(x, y, s, t, o, { col, legLen: 230, legW: 12, foot: 'hoof', legs: [[-120, -230, 1], [-80, -230, -1], [90, -230, -1], [130, -230, 1]],
      back: (dk) => leather([[-150, -300], [-190, -340], [-176, -300], [-160, -280]], { col: WHITE, edge: 3, holes: 0, dark: dk }),
      body: (dk) => { leather([[-150, -300], [-70, -325], [90, -325], [150, -300], [160, -250], [120, -220], [-120, -220], [-165, -255]], { col, holes: 16, dark: dk, deco: (I, B) => band(B, B.y1 - 20, 14, { zig: false, fillIn: shade(col, 0.3) }) });
        holes([[-90, -290], [-40, -296], [10, -290], [60, -296], [-60, -260], [-10, -262], [40, -258], [100, -280]], 6, dk); },   // silver spots: the lamp shines through
      head: (dk) => {
        ctx.save(); ctx.translate(0, noise(t * 0.9, 2) * 5);
        for (const [k, d] of [[1, 0.3], [0, 0]]) { ctx.save(); ctx.translate(k * -14, 0);
          leather(strip([[210, -500], [196, -570], [214, -640]], 12, 7), { col: shade(GOLD, -0.1), edge: 3, holes: 0, dark: Math.min(1, dk + d) });
          leather(strip([[200, -560], [160, -600], [150, -640]], 10, 6), { col: shade(GOLD, -0.1), edge: 3, holes: 0, dark: Math.min(1, dk + d) });
          leather(strip([[206, -610], [240, -640], [250, -680]], 10, 6), { col: shade(GOLD, -0.1), edge: 3, holes: 0, dark: Math.min(1, dk + d) }); ctx.restore(); }
        leather([[110, -310], [160, -400], [190, -480], [220, -502], [268, -484], [300, -462], [292, -446], [250, -450], [220, -420], [190, -330], [150, -260]], { col, holes: 10, dark: dk });
        leather([[198, -496], [160, -536], [214, -508]], { col: shade(col, -0.12), edge: 3, holes: 0, dark: dk });
        aEye(240, -474, 0.8); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(294, -456, 3.5, 0, TAU); ctx.fill();
        ctx.restore();
      } });
  },
  dog(x, y, s, t, o) {   // Kaal Bhairava's black dog
    const col = o.col || '#34303A';
    quad(x, y, s, t, o, { col, legLen: 140, legW: 16, foot: 'paw', legs: [[-100, -140, 1], [-70, -140, -1], [70, -140, -1], [105, -140, 1]],
      back: (dk) => { const w = Math.sin(t * 6) * 10; leather(strip([[-130, -190], [-170, -232], [-174 + w, -284], [-150 + w, -304]], 16, 8), { col, edge: 3, holes: 0, dark: dk }); },
      body: (dk) => leather([[-130, -200], [-60, -215], [80, -215], [130, -200], [140, -160], [100, -130], [-110, -130], [-140, -160]], { col, holes: 14, dark: dk, deco: (I, B) => band(B, -210, 14, { zig: false, fillIn: shade(col, 0.15) }) }),
      head: (dk) => {
        ctx.save(); ctx.translate(0, noise(t, 7) * 4);
        leather([[100, -200], [120, -260], [150, -290], [190, -280], [230, -262], [254, -244], [244, -224], [204, -224], [172, -200], [140, -168]], { col, holes: 8, dark: dk });
        leather([[140, -284], [148, -340], [176, -288]], { col: shade(col, -0.1), edge: 3, holes: 0, dark: dk });
        leather([[96, -206], [150, -176], [150, -160], [92, -190]], { col: RED, edge: 2, holes: 0, dark: dk });
        leather(ellPts(132, -160, 9, 10, 10), { col: GOLD, edge: 2, holes: 0, dark: dk });
        if (o.tongue !== false) leather([[214, -226], [232, -226], [230, -198], [216, -200]], { col: '#C0302E', edge: 2, holes: 0, dark: dk });
        aEye(186, -262, 0.7, { white: '#F2C27A' }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(250, -244, 4, 0, TAU); ctx.fill();
        ctx.restore();
      } });
  },
  mouse(x, y, s, t, o) {   // Ganesha's Mushika
    const col = o.col || '#8C7A6A', dk = o.dark || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
    const tw = noise(t * 1.4, 3) * 16;
    leather(strip([[-110, -40], [-170, -20], [-230, -40 + tw], [-270, -90 + tw]], 12, 4), { col: '#C9A090', edge: 2.5, holes: 0, dark: dk });
    for (const [lx, d] of [[-60, 0.35], [60, 0.35], [-30, 0], [90, 0]]) leather([[lx - 10, -30], [lx + 10, -30], [lx + 22, 0], [lx - 8, 0]], { col: '#C9A090', edge: 2.5, holes: 0, dark: Math.min(1, dk + d) });
    leather(ellPts(0, -64, 116, 60, 24), { col, holes: 14, dark: dk, deco: (I, B) => { leather([[-60, -120], [50, -122], [60, -50], [-66, -50]], { col: RED, edge: 3, holes: 8, dark: dk, deco: (I2, B2) => band(B2, B2.y1 - 18, 14, { fillIn: GOLD, zig: false }) }); } });
    ctx.save(); ctx.translate(0, noise(t * 2, 5) * 3);
    leather([[70, -100], [130, -96], [176, -70], [196, -54], [176, -40], [120, -26], [80, -30]], { col, holes: 0, dark: dk });
    leather(ellPts(92, -110, 26, 28, 16), { col, edge: 3, holes: 0, dark: dk, deco: () => { ctx.fillStyle = '#E8A890'; ctx.beginPath(); ctx.ellipse(92, -110, 14, 17, 0, 0, TAU); ctx.fill(); } });
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(146, -74, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFF0D0'; ctx.beginPath(); ctx.arc(148, -76, 2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#E8A890'; ctx.beginPath(); ctx.arc(196, -54, 6, 0, TAU); ctx.fill();
    for (const a of [-0.2, 0, 0.2]) inkLine([[186, -54], [230, -54 + a * 80]], 1.4, rgba(INK, 0.7));
    ctx.restore();
    if (o.modak) { ctx.save(); ctx.translate(190, -14); ctx.scale(0.8, 0.8); leather([[-18, 16], [18, 16], [8, -8], [0, -26], [-8, -8]], { col: '#F3E3B8', edge: 3, holes: 0, dark: dk }); ctx.restore(); }
    ctx.restore();
  },
  elephant(x, y, s, t, o) {   // Airavata, Indra's white elephant with four tusks
    const col = o.col || '#E9E3D6';
    quad(x, y, s, t, o, { col, legLen: 310, legW: 50, foot: 'pillar', legBand: GOLD, legs: [[-230, -310, 1], [-160, -310, -1], [140, -310, -1], [210, -310, 1]],
      back: (dk) => { const sw = noise(t * 0.7, 2) * 8; leather(strip([[-300, -480], [-330, -400], [-330 + sw, -300]], 14, 8), { col, edge: 3, holes: 0, dark: dk }); },
      body: (dk) => {
        leather([[-300, -500], [-200, -580], [60, -590], [200, -560], [280, -500], [290, -380], [250, -300], [-260, -300], [-310, -380]], { col, holes: 26, dark: dk, deco: (I, B) => dotField({ ...B, y0: B.y0 + 200 }, 50, { col: rgba(INK, 0.08), r: 4 }) });
        leather([[-200, -578], [130, -584], [140, -360], [-210, -360]], { col: o.cloth || '#9A2A3A', edge: 5, holes: 16, dark: dk, deco: (I2, B2) => { band(B2, B2.y0 + 6, 24, { fillIn: GOLD, dots: RED }); band(B2, B2.y1 - 34, 30, { fillIn: GOLD, dots: '#2E6B3A' }); dotField({ ...B2, y0: B2.y0 + 34, y1: B2.y1 - 36 }, 40, { col: rgba(GOLD, 0.85), r: 4, ring: true }); holeRosette(-40, -470, 22, 10, 3); } });
        tassels(-200, 130, -360, GOLD, dk);
      },
      head: (dk) => {
        ctx.save(); ctx.translate(250, -520); ctx.rotate(noise(t * 0.5, 4) * 0.03);
        const tr = noise(t * 0.9, 6) * 20;
        leather([[0, -80], [-90, -60], [-130, 40], [-110, 140], [-40, 180], [10, 100]], { col: shade(col, -0.06), holes: 14, dark: dk, deco: () => { ctx.fillStyle = rgba('#E89A8A', 0.35); ctx.beginPath(); ctx.ellipse(-60, 50, 34, 80, 0.2, 0, TAU); ctx.fill(); } });
        for (const [dx, d] of [[-24, 0.35], [0, 0]]) leather([[150 + dx, 90], [230 + dx, 140], [290 + dx, 120], [300 + dx, 90], [270 + dx, 110], [240 + dx, 104], [180 + dx, 70]], { col: '#F3ECD8', edge: 3, holes: 0, dark: Math.min(1, dk + d) });
        leather(strip([[170, 50], [204, 160], [214, 260], [204 + tr * 0.3, 350], [236 + tr, 400], [270 + tr, 384]], 70, 24), { col, edge: 5, holes: 0, dark: dk, deco: (I, B) => { for (let yy = 100; yy < 380; yy += 22) inkLine([[B.x0, yy], [B.x1, yy + 6]], 1.8, rgba(INK, 0.3)); } });
        leather([[-40, -60], [30, -120], [120, -116], [186, -60], [206, 20], [184, 100], [140, 120], [60, 110], [0, 60], [-40, 20]], { col, holes: 16, dark: dk });
        leather([[20, -112], [120, -112], [176, -62], [104, -36], [36, -60]], { col: GOLD, edge: 4, holes: 12, dark: dk, deco: () => { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(96, -72, 10, 0, TAU); ctx.fill(); } });
        aEye(116, -10, 1); inkLine([[96, -34], [116, -40], [136, -32]], 4);
        ctx.restore();
      } });
  },
  makara(x, y, s, t, o) {   // Ganga's mount: a crocodile with a fish's tail
    const col = o.col || '#4E8F7A', dk = o.dark || 0, sw = noise(t * 1.1, 2) * 18;
    ctx.save(); ctx.translate(x, y + Math.sin(t * 1.4) * 6 * s); ctx.scale((o.flip ? -1 : 1) * s, s);
    leather(strip([[-260, -50], [-340, -80], [-390 + sw * 0.4, -150], [-380 + sw, -230]], 80, 24), { col, edge: 5, holes: 12, dark: dk });
    leather([[-380 + sw, -230], [-440 + sw, -300], [-420 + sw, -250], [-470 + sw, -240], [-400 + sw, -210]], { col: GOLD, edge: 4, holes: 0, dark: dk });
    for (const [lx, d] of [[-120, 0.35], [140, 0.35], [-80, 0], [180, 0]]) leather([[lx - 20, -40], [lx + 20, -40], [lx + 36, 10], [lx - 10, 10]], { col, edge: 3, holes: 0, dark: Math.min(1, dk + d) });
    leather([[-300, -60], [-200, -140], [0, -160], [180, -150], [280, -110], [300, -60], [260, -20], [-260, 0]], { col, holes: 22, dark: dk, deco: (I, B) => {
      ctx.strokeStyle = rgba(INK, 0.45); ctx.lineWidth = 2;
      for (let yy = B.y0 + 20, r = 0; yy < B.y1 - 30; yy += 22, r++) for (let xx = B.x0 + (r & 1 ? 14 : 0); xx < B.x1; xx += 28) { ctx.beginPath(); ctx.arc(xx, yy, 14, 0, Math.PI); ctx.stroke(); }
      band(B, B.y1 - 36, 24, { fillIn: '#E9C66A', dots: RED });
      leather([[-140, -160], [-100, -210], [-40, -166], [20, -220], [60, -164], [110, -206], [150, -154]], { col: GOLD, edge: 3, holes: 0, dark: dk });   // the crest of fins
    } });
    ctx.save(); ctx.translate(280, -100); ctx.rotate(noise(t * 0.7, 9) * 0.05);
    leather([[-20, -40], [60, -70], [140, -110], [176, -160], [200, -150], [186, -100], [150, -50], [110, -10], [40, 20], [-10, 30]], { col, holes: 14, dark: dk, deco: () => { ctx.fillStyle = WHITE; for (let xx = 40; xx < 150; xx += 20) { ctx.beginPath(); ctx.moveTo(xx, -20 - (xx - 40) * 0.4); ctx.lineTo(xx + 6, -6 - (xx - 40) * 0.4); ctx.lineTo(xx + 12, -24 - (xx - 40) * 0.4); ctx.fill(); } } });
    leather(strip([[176, -160], [210, -210], [196, -250], [170, -240]], 30, 10), { col, edge: 4, holes: 0, dark: dk });   // the curled snout
    aEye(50, -40, 1.1, { white: '#F6E2A0' });
    ctx.restore(); ctx.restore();
  },
  tortoise(x, y, s, t, o) {   // Kurma; o.mountain puts Mount Mandara on its shell
    const col = o.col || '#6E8A4E', dk = o.dark || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
    for (const [lx, d] of [[-170, 0.35], [130, 0.35], [-120, 0], [180, 0]]) leather([[lx - 30, -60], [lx + 30, -60], [lx + 50, 0], [lx - 30, 0]], { col: '#9AA66A', edge: 3, holes: 6, dark: Math.min(1, dk + d) });
    ctx.save(); ctx.translate(0, noise(t * 0.6, 3) * 3);
    leather([[220, -80], [280, -110], [330, -100], [346, -70], [300, -50], [230, -40]], { col: '#9AA66A', holes: 0, dark: dk });
    aEye(300, -86, 0.7);
    ctx.restore();
    if (o.mountain) {
      leather([[-180, -220], [-120, -380], [-60, -480], [0, -620], [60, -500], [130, -380], [180, -220]], { col: '#7A6A52', holes: 18, dark: dk, deco: (I, B) => { dotField(B, 34, { col: rgba(INK, 0.2), r: 3.4 }); for (const [tx, ty] of [[-60, -380], [40, -420], [-10, -300], [90, -300]]) { ctx.fillStyle = rgba('#3E6A2E', 0.9); ctx.beginPath(); ctx.ellipse(tx, ty, 26, 20, 0, 0, TAU); ctx.fill(); } } });
    }
    leather([[-240, -40], [-220, -130], [-140, -210], [0, -240], [140, -210], [220, -130], [240, -40]], { col, holes: 20, dark: dk, deco: (I, B) => {
      ctx.strokeStyle = rgba(INK, 0.6); ctx.lineWidth = 3;
      for (let r = 0; r < 3; r++) for (let k = 0; k < 6 - r; k++) { const cx = -150 + r * 50 + k * 60, cy = -70 - r * 55, h = 26; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * h, cy + Math.sin(a) * h * 0.8); } ctx.closePath(); ctx.stroke(); }
      band(B, B.y1 - 24, 20, { fillIn: '#C9B26A', dots: RED });
    } });
    ctx.restore();
  },
  buffalo(x, y, s, t, o) { buffalo(x, y, s, t, o); },
  bull(x, y, s, t, o) { buffalo(x, y, s, t, { ...o, bull: true }); },
  tiger(x, y, s, t, o) { BEASTS.lion(x, y, s, t, o, true); },
};

// ---------- the birds ----------
function birdLegs(xs, top, len, col, dk) {
  for (const [lx, d] of xs) {
    inkLine([[lx, top], [lx - 6, top + len * 0.5], [lx, top + len]], 9, INK); inkLine([[lx, top], [lx - 6, top + len * 0.5], [lx, top + len]], 5, col);
    for (const a of [-0.5, 0.2, 0.7]) inkLine([[lx, top + len], [lx + Math.cos(a) * 26, top + len + Math.sin(a) * 6]], 4, col);
  }
}
const WING = [[0, 0], [-60, -80], [-180, -200], [-300, -260], [-320, -230], [-300, -200], [-330, -170], [-290, -150], [-310, -120], [-260, -100], [-240, -60], [-120, -10]];
function flyWings(at, col, t, dk, k = 1, seed = 1) {
  const f = Math.sin(t * 5 + seed) * 0.35;
  for (const [far, d] of [[1, 0.35], [0, 0]]) {
    ctx.save(); ctx.translate(at[0] + far * 20, at[1]); ctx.scale(k, k); ctx.rotate(far ? -0.3 - f : 0.1 + f);
    leather(WING, { col, holes: 16, dark: Math.min(1, dk + d), deco: (I, B) => { band(B, B.y1 - 60, 20, { fillIn: shade(col, -0.15), dots: GOLD }); for (let i = 0; i < 7; i++) inkLine([[-60 - i * 14, -10], [-250 - i * 4, -220 + i * 26]], 2, rgba(INK, 0.4)); } });
    ctx.restore();
    if (far) BIRD_BODY_HOOK && BIRD_BODY_HOOK();
  }
}
let BIRD_BODY_HOOK = null;
/** wraps a bird: far wing, body (fn), near wing when flying; folded wing otherwise (drawn by the bird) */
function withWings(o, at, col, t, dk, k, body) {
  if (!o.fly) { body(); return; }
  BIRD_BODY_HOOK = body; flyWings(at, col, t, dk, k); BIRD_BODY_HOOK = null;
}
const BIRDS = {
  peacock(x, y, s, t, o) {
    const dk = o.dark || 0, col = o.col || '#2E5FA8';
    ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
    if (o.fan) {
      const N = 26, P = [];
      for (let i = 0; i <= N; i++) { const a = Math.PI * (1.02 + i / N * 0.96); P.push([-40 + Math.cos(a) * 360, -200 + Math.sin(a) * 340]); }
      P.push([-40, -150]);
      leather(P, { col: '#2E7A5A', per: 3, holes: 0, dark: dk, deco: () => { for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.04 + i / 12 * 0.92); inkLine([[-40, -180], [-40 + Math.cos(a) * 340, -200 + Math.sin(a) * 320]], 2, rgba(INK, 0.5)); } } });
      for (const [r, n] of [[300, 13], [210, 9], [130, 6]]) for (let i = 0; i < n; i++) { const a = Math.PI * (1.06 + i / (n - 1) * 0.88), ex = -40 + Math.cos(a) * r, ey = -200 + Math.sin(a) * r * 0.95;
        leather(ellPts(ex, ey, 22, 28, 12), { col: GOLD, edge: 3, holes: 0, glow: 0.6, dark: dk, deco: () => { ctx.fillStyle = '#1B3F8A'; ctx.beginPath(); ctx.ellipse(ex, ey + 2, 11, 15, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2E8A6C'; ctx.beginPath(); ctx.ellipse(ex, ey + 4, 5, 7, 0, 0, TAU); ctx.fill(); } }); }
    } else {
      const sw = noise(t * 0.7, 2) * 10;
      leather([[-80, -190], [-300, -170 + sw * 0.3], [-500, -120 + sw], [-540, -90 + sw], [-490, -64 + sw], [-300, -100], [-80, -140]], { col: '#2E7A5A', holes: 16, dark: dk });
      for (let i = 0; i < 5; i++) { const ex = -180 - i * 70, ey = -150 + i * 14 + sw * i / 5; leather(ellPts(ex, ey, 16, 12, 10), { col: GOLD, edge: 2, holes: 0, dark: dk, deco: () => { ctx.fillStyle = '#1B3F8A'; ctx.beginPath(); ctx.ellipse(ex, ey, 8, 6, 0, 0, TAU); ctx.fill(); } }); }
    }
    if (!o.fly) birdLegs([[-30, 0.3], [20, 0]], -120, 120, '#C9A070', dk);
    withWings(o, [10, -220], '#A8743A', t, dk, 0.8, () => {
      leather([[-90, -200], [-20, -250], [60, -240], [100, -200], [90, -150], [40, -120], [-60, -120], [-110, -150]], { col, holes: 14, dark: dk, deco: (I, B) => dotField(B, 20, { col: rgba('#9FD0F0', 0.35), r: 2.4 }) });
      if (!o.fly) leather([[-70, -210], [40, -222], [64, -180], [0, -140], [-90, -150]], { col: '#A8743A', edge: 4, holes: 10, dark: dk, deco: (I, B) => { for (let i = 0; i < 5; i++) inkLine([[B.x0 + 10 + i * 30, B.y0 + 6], [B.x0 + i * 30, B.y1 - 6]], 2, rgba(INK, 0.5)); band(B, B.y0 + 2, 12, { zig: false, fillIn: GOLD }); } });
      ctx.save(); ctx.translate(0, noise(t * 1.2, 6) * 4);
      leather(strip([[60, -228], [86, -300], [88, -370], [108, -412]], 52, 34), { col, edge: 4, holes: 0, dark: dk, deco: (I, B) => dotField(B, 16, { col: rgba('#9FD0F0', 0.3), r: 2 }) });
      leather(ellPts(114, -420, 30, 26, 16), { col, edge: 4, holes: 0, dark: dk, deco: () => { ctx.fillStyle = WHITE; ctx.beginPath(); ctx.ellipse(118, -424, 14, 8, 0, 0, TAU); ctx.fill(); } });
      leather([[136, -428], [176, -416], [136, -406]], { col: '#C9A070', poly: true, edge: 3, holes: 0, dark: dk });
      aEye(122, -424, 0.45);
      for (const a of [-0.5, -0.2, 0.1]) { const ex = 110 + Math.sin(a) * 60, ey = -446 - Math.cos(a) * 60; inkLine([[110, -444], [ex, ey]], 2.4, INK); leather(ellPts(ex, ey, 7, 9, 8), { col: '#2E5FA8', edge: 2, holes: 0, dark: dk }); }
      ctx.restore();
    });
    ctx.restore();
  },
  swan(x, y, s, t, o) {   // the hamsa (Brahma, Saraswati)
    const dk = o.dark || 0, col = o.col || '#F1EADC';
    ctx.save(); ctx.translate(x, y + (o.fly ? 0 : Math.sin(t * 1.3) * 4 * s)); ctx.scale((o.flip ? -1 : 1) * s, s);
    withWings(o, [-10, -150], col, t, dk, 0.8, () => {
      leather([[-150, -120], [-210, -170], [-250, -240], [-196, -206], [-170, -150]], { col, edge: 4, holes: 0, dark: dk });
      leather([[-150, -120], [-60, -180], [80, -180], [140, -140], [150, -90], [100, -40], [-100, -40], [-170, -80]], { col, holes: 16, dark: dk });
      if (!o.fly) leather([[-130, -130], [-40, -176], [70, -160], [50, -100], [-80, -80], [-200, -150], [-236, -220], [-176, -186]], { col: shade(col, -0.05), edge: 4, holes: 12, dark: dk, deco: (I, B) => { band(B, B.y0 + 18, 18, { fillIn: GOLD, dots: RED }); for (let i = 0; i < 6; i++) inkLine([[-60 + i * 22, -130], [-80 + i * 18, -84]], 2, rgba(INK, 0.4)); } });
      ctx.save(); ctx.translate(0, noise(t, 4) * 4);
      leather(strip([[110, -150], [150, -226], [128, -298], [150, -358], [190, -372]], 46, 30), { col, edge: 4, holes: 0, dark: dk });
      leather(ellPts(196, -372, 32, 26, 16), { col, edge: 4, holes: 0, dark: dk });
      leather([[216, -382], [270, -366], [216, -356]], { col: '#E8862E', poly: true, edge: 3, holes: 0, dark: dk });
      leather([[190, -394], [210, -420], [226, -398]], { col: GOLD, edge: 2, holes: 0, dark: dk });
      leather(ellPts(150, -320, 30, 9, 12), { col: '#6B3A1E', edge: 2, holes: 0, dark: dk, deco: (I, B) => dotField(B, 8, { col: rgba('#E8C27A', 0.8), r: 2 }) });   // a bead necklace
      aEye(204, -378, 0.45);
      ctx.restore();
    });
    ctx.restore();
  },
  crow(x, y, s, t, o) {   // Shani's crow
    const dk = o.dark || 0, col = o.col || '#2C2C36';
    ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
    if (!o.fly) birdLegs([[-14, 0.3], [16, 0]], -90, 90, '#5A5A62', dk);
    withWings(o, [0, -150], col, t, dk, 0.6, () => {
      leather([[-100, -100], [-190, -76], [-180, -52], [-90, -80]], { col, edge: 4, holes: 0, dark: dk });
      leather([[-80, -140], [0, -180], [60, -170], [90, -140], [70, -100], [-40, -80], [-110, -94]], { col, holes: 12, dark: dk });
      if (!o.fly) leather([[-70, -150], [20, -166], [40, -130], [-30, -100], [-130, -100]], { col: shade(col, 0.12), edge: 4, holes: 8, dark: dk, deco: (I, B) => { for (let i = 0; i < 5; i++) inkLine([[B.x0 + 20 + i * 24, B.y0 + 6], [B.x0 + i * 24, B.y1 - 6]], 2, rgba('#000', 0.5)); } });
      ctx.save(); ctx.translate(0, noise(t * 1.6, 2) * 4);
      leather(ellPts(90, -184, 38, 34, 16), { col, edge: 4, holes: 0, dark: dk });
      leather([[118, -196], [172, -180], [118, -168]], { col: '#6A6A72', poly: true, edge: 3, holes: 0, dark: dk });
      aEye(100, -192, 0.55, { white: '#E9DCC0' });
      ctx.restore();
    });
    ctx.restore();
  },
  vulture(x, y, s, t, o) {   // Jatayu
    const dk = o.dark || 0, col = o.col || '#7A5A3A';
    ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
    if (!o.fly) birdLegs([[-30, 0.3], [20, 0]], -130, 130, '#D9A441', dk);
    withWings(o, [0, -290], col, t, dk, 1.1, () => {
      leather([[-140, -200], [-250, -180], [-240, -150], [-140, -160]], { col, edge: 4, holes: 0, dark: dk });
      leather([[-140, -260], [-40, -320], [80, -310], [140, -260], [130, -180], [60, -130], [-80, -130], [-160, -170]], { col, holes: 16, dark: dk });
      if (!o.fly) leather([[-120, -270], [40, -300], [80, -240], [0, -170], [-200, -180], [-230, -220]], { col: shade(col, -0.1), edge: 4, holes: 12, dark: dk, deco: (I, B) => { band(B, B.y0 + 14, 18, { fillIn: GOLD, dots: RED }); for (let i = 0; i < 6; i++) inkLine([[B.x0 + 40 + i * 30, B.y0 + 40], [B.x0 + 10 + i * 30, B.y1 - 6]], 2, rgba(INK, 0.4)); } });
      leather(ellPts(110, -296, 50, 30, 16), { col: WHITE, edge: 4, holes: 0, dark: dk, deco: (I, B) => { for (let i = 0; i < 6; i++) inkLine([[B.x0 + i * 18, B.y0], [B.x0 + i * 18 - 4, B.y1]], 1.6, rgba(INK, 0.3)); } });
      ctx.save(); ctx.translate(0, noise(t * 0.9, 5) * 4);
      leather([[90, -320], [130, -390], [170, -420], [210, -416], [232, -396], [258, -370], [250, -356], [216, -364], [190, -350], [150, -300]], { col: '#C98C6A', holes: 0, dark: dk });
      leather([[226, -400], [262, -390], [272, -360], [256, -352], [244, -372], [226, -376]], { col: '#E8B83A', edge: 3, holes: 0, dark: dk });
      aEye(198, -398, 0.6, { white: '#F6E2A0' });
      if (o.crown) leather([[150, -420], [220, -420], [210, -460], [196, -446], [186, -476], [176, -446], [160, -462]], { col: GOLD, edge: 3, holes: 6, dark: dk });
      ctx.restore();
    });
    ctx.restore();
  },
  crane(x, y, s, t, o) {   // Bakasura, the demon crane
    const dk = o.dark || 0, col = o.col || '#D8D2C6';
    ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
    if (!o.fly) birdLegs([[-30, 0.3], [20, 0]], -340, 340, '#B8322C', dk);
    withWings(o, [0, -440], col, t, dk, 1.2, () => {
      leather([[-130, -380], [-260, -330], [-250, -300], [-130, -350]], { col: '#2E2A30', edge: 4, holes: 0, dark: dk });
      leather([[-130, -420], [-40, -470], [60, -460], [110, -420], [90, -360], [20, -330], [-100, -340], [-160, -380]], { col, holes: 16, dark: dk });
      if (!o.fly) leather([[-120, -430], [40, -450], [70, -400], [-10, -350], [-240, -340], [-260, -370]], { col: shade(col, -0.08), edge: 4, holes: 12, dark: dk, deco: (I, B) => { ctx.fillStyle = '#2E2A30'; ctx.fillRect(B.x0, B.y0, 80, B.h); for (let i = 0; i < 6; i++) inkLine([[B.x0 + 40 + i * 34, B.y0 + 6], [B.x0 + 20 + i * 34, B.y1 - 6]], 2, rgba(INK, 0.4)); } });
      ctx.save(); ctx.translate(0, noise(t * 0.8, 3) * 6);
      leather(strip([[80, -450], [130, -520], [120, -600], [150, -670], [190, -700]], 40, 26), { col, edge: 4, holes: 0, dark: dk });
      leather(ellPts(196, -704, 32, 26, 16), { col, edge: 4, holes: 0, dark: dk });
      const op = o.open ? 0.22 : 0.04;
      ctx.save(); ctx.translate(214, -706); ctx.rotate(-op); leather([[0, -8], [150, 4], [0, 4]], { col: '#5A5A62', poly: true, edge: 3, holes: 0, dark: dk }); ctx.restore();
      ctx.save(); ctx.translate(214, -700); ctx.rotate(op); leather([[0, -4], [146, 0], [0, 8]], { col: '#5A5A62', poly: true, edge: 3, holes: 0, dark: dk }); ctx.restore();
      aEye(198, -712, 0.6, { white: '#E8602E' });
      leather([[170, -726], [120, -760], [176, -740]], { col: '#2E2A30', edge: 2, holes: 0, dark: dk });
      ctx.restore();
    });
    ctx.restore();
  },
  parrot(x, y, s, t, o) {   // Kamadeva's parrot
    const dk = o.dark || 0, col = o.col || '#4E9A4A';
    ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
    if (!o.fly) birdLegs([[-10, 0.3], [14, 0]], -70, 70, '#8A8A90', dk);
    withWings(o, [0, -130], col, t, dk, 0.5, () => {
      leather([[-70, -90], [-220, -40], [-230, -20], [-70, -70]], { col: '#2E7A9A', edge: 3, holes: 0, dark: dk });
      leather([[-70, -120], [0, -160], [50, -150], [76, -120], [60, -80], [-30, -64], [-90, -80]], { col, holes: 10, dark: dk });
      if (!o.fly) leather([[-60, -130], [20, -144], [36, -110], [-20, -84], [-110, -84]], { col: shade(col, -0.12), edge: 3, holes: 8, dark: dk, deco: (I, B) => band(B, B.y0 + 4, 10, { zig: false, fillIn: '#C0302E' }) });
      ctx.save(); ctx.translate(0, noise(t * 1.6, 8) * 3);
      leather(ellPts(70, -166, 34, 30, 16), { col, edge: 4, holes: 0, dark: dk });
      leather([[96, -176], [128, -170], [126, -140], [104, -146]], { col: '#D8452E', edge: 3, holes: 0, dark: dk });
      inkLine([[52, -140], [100, -130]], 4, INK);
      aEye(84, -174, 0.45);
      ctx.restore();
    });
    ctx.restore();
  },
};
export const CREATURES = [...Object.keys(BEASTS), ...Object.keys(BIRDS)];
export function creature(kind, x, y, s, t = 0, o = {}) {
  const f = BEASTS[kind] || BIRDS[kind];
  if (!f) throw new Error(`no creature "${kind}" (have: ${CREATURES})`);
  cutLight(() => f(x, y, s, t, o), { dark: o.dark, alpha: o.alpha, light: o.light });
}
// the seat on each mount (unit space, facing right): where a cross-legged rider's seat rests
const SEATS = { lion: [-30, -330], tiger: [-30, -330], horse: [-20, -360], cow: [-30, -342], elephant: [-40, -584], mouse: [-10, -120],
  peacock: [-10, -240], swan: [-30, -175], crow: [-10, -172], vulture: [-20, -315], makara: [-20, -158], tortoise: [0, -236],
  buffalo: [-40, -355], bull: [-40, -355], deer: [0, -322], dog: [0, -212], crane: [-20, -460], parrot: [-10, -156] };
export function seatOn(kind, x, y, s, rs, flip) {
  const [sx, sy] = SEATS[kind] || [0, -300];
  return [x + sx * s * (flip ? -1 : 1), y + sy * s - 110 * rs];
}

// ---------- serpents ----------
function snakeHead(dk, col, belly, t, k, o) {   // one frontal cobra head on its hood, at the origin, pointing up
  leather([[-34, 0], [34, 0], [52, -90], [44, -160], [24, -200], [0, -214], [-24, -200], [-44, -160], [-52, -90]], { col, edge: 4, holes: 10, dark: dk, deco: (I, B) => {
    ctx.fillStyle = rgba(belly, 0.9); ctx.beginPath(); ctx.ellipse(0, -90, 22, 70, 0, 0, TAU); ctx.fill();
    for (let yy = -150; yy < -20; yy += 16) inkLine([[-20, yy], [20, yy]], 1.6, rgba(INK, 0.4));
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-14, -136, 8, 0, TAU); ctx.arc(14, -136, 8, 0, TAU); ctx.stroke();
  } });
  leather([[-22, -190], [22, -190], [26, -230], [0, -250], [-26, -230]], { col, edge: 3, holes: 0, dark: dk });
  for (const sx of [-1, 1]) { ctx.fillStyle = o.fierce ? '#F2502E' : '#F2C04E'; ctx.beginPath(); ctx.ellipse(sx * 12, -222, 5, 4, 0, 0, TAU); ctx.fill(); }
  if (Math.sin(t * 3 + k * 1.7) > 0.3) inkLine([[0, -248], [0, -270], [-6, -280]], 2.4, '#C0302E'), inkLine([[0, -270], [6, -280]], 2.4, '#C0302E');
}
function hoodFan(n, dk, col, belly, t, o, spread = 0.36) {
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * spread, back = Math.abs(i - (n - 1) / 2);
    ctx.save(); ctx.rotate(a + noise(t * 0.8, i + 3) * 0.04); ctx.scale(1 - back * 0.03, 1 - back * 0.03);
    snakeHead(Math.min(1, dk + back * 0.08), col, belly, t, i, o); ctx.restore();
  }
}
export function serpent(x, y, s, t = 0, o = {}) { let out; cutLight(() => { out = serpent0(x, y, s, t, o); }, { dark: o.dark, alpha: o.alpha, light: o.light }); return out; }
function serpent0(x, y, s, t = 0, o = {}) {
  const kind = o.kind || 'coil', col = o.col || '#4E8F62', belly = o.belly || '#E2C27A', dk = o.dark || 0, heads = o.heads || (kind === 'rope' ? 1 : 5);
  const scales = (B) => { dotField(B, 22, { col: rgba(INK, 0.3), r: 3 }); };
  if (kind === 'rope') {   // o.path in screen space
    const P = o.path; const C = P.map(([px, py]) => [px, py]);
    leather(strip(C, 14, 64 * s), { col, edge: 5, holes: 18, dark: dk, deco: (I, B) => { scales(B); } });
    const [hx, hy] = P[P.length - 1], [px, py] = P[P.length - 2], a = Math.atan2(hy - py, hx - px) + Math.PI / 2;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(a); ctx.scale(s, s); hoodFan(heads, dk, col, belly, t, o); ctx.restore();
    return [hx, hy];
  }
  ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
  let top;
  if (kind === 'bed') {   // Sheshnaag: long coils to sit on, the hood rising at the back and leaning over
    leather(strip([[300, -40], [380, -30], [420, -70], [400, -110]], 60, 10), { col, edge: 4, holes: 0, dark: dk });
    for (const [yy, rx] of [[-50, 330], [-130, 310], [-205, 290]]) leather(ellPts(0, yy, rx, 48, 30), { col, holes: 22, dark: dk, deco: (I, B) => { scales(B); inkLine([[B.x0 + 20, yy + 26], [B.x1 - 20, yy + 26]], 10, rgba(belly, 0.9)); } });
    leather(strip([[-270, -220], [-330, -450], [-280, -700], [-120, -860]], 110, 90), { col, edge: 5, holes: 14, dark: dk, deco: (I, B) => { scales(B); } });
    ctx.save(); ctx.translate(-110, -880); ctx.rotate(0.3); ctx.scale(1.25, 1.25); hoodFan(heads, dk, col, belly, t, o, 0.3); ctx.restore();
    top = [0, -250];
  } else {   // a coiled cobra rising (Kaliya)
    leather(strip([[200, -30], [290, -20], [330, -60], [316, -100]], 50, 8), { col, edge: 4, holes: 0, dark: dk });
    for (const [yy, rx] of [[-50, 250], [-125, 210], [-190, 170]]) leather(ellPts(0, yy, rx, 46, 28), { col, holes: 20, dark: dk, deco: (I, B) => { scales(B); inkLine([[B.x0 + 20, yy + 24], [B.x1 - 20, yy + 24]], 10, rgba(belly, 0.9)); } });
    const sw = noise(t * 0.7, 5) * 16;
    leather(strip([[60, -210], [90, -320], [40 + sw * 0.5, -430], [20 + sw, -520]], 110, 92), { col, edge: 5, holes: 14, dark: dk, deco: (I, B) => { scales(B); ctx.fillStyle = rgba(belly, 0.85); ctx.fillRect(B.cx - 14, B.y0, 28, B.h); } });
    ctx.save(); ctx.translate(20 + sw, -520); hoodFan(heads, dk, col, belly, t, o); ctx.restore();
    top = [20 + sw, -740];
  }
  ctx.restore();
  return [x + top[0] * s * (o.flip ? -1 : 1), y + top[1] * s];
}

// ---------- the chariot ----------
export function chariot(x, y, s, t = 0, o = {}) { let out; cutLight(() => { out = chariot0(x, y, s, t, o); }, { dark: o.dark, alpha: o.alpha, light: o.light }); return out; }
function chariot0(x, y, s, t = 0, o = {}) {
  const dk = o.dark || 0, col = o.col || '#B5652B', n = o.horses ?? 4, mv = o.move ? t * 2.4 : 0;
  // the horses, side by side: the far ones first
  for (let i = n - 1; i >= 0; i--) BEASTS.horse(x + (o.flip ? -1 : 1) * (440 + i * 26) * s, y - i * 8 * s, s * 0.9, t + i * 0.13, { flip: o.flip, dark: Math.min(1, dk + i * 0.06), walk: o.move ? 1 : 0, col: Array.isArray(o.horseCol) ? o.horseCol[i % o.horseCol.length] : o.horseCol, cloth: o.cloth });
  ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
  leather([[140, -240], [480, -260], [484, -240], [140, -220]], { col: shade(col, -0.2), poly: true, edge: 3, holes: 0, dark: dk });   // the yoke pole
  if (o.flag !== false) {
    inkLine([[-230, -260], [-230, -900]], 12, INK); inkLine([[-230, -260], [-230, -900]], 7, '#8A5A2C');
    const fw = Math.sin(t * 3) * 14;
    leather([[-230, -900], [-60, -880 + fw], [-90, -830 + fw * 0.6], [-60, -790 + fw], [-230, -790]], { col: typeof o.flag === 'string' && o.flag[0] === '#' ? o.flag : '#C0302E', edge: 4, holes: 8, dark: dk, deco: () => {
      if (o.flag === 'sun') { ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(-150, -842, 26, 0, TAU); ctx.fill(); }
      if (o.flag === 'monkey') { ctx.fillStyle = '#E8A040'; ctx.beginPath(); ctx.arc(-150, -842, 24, 0, TAU); ctx.fill(); ctx.fillStyle = '#F3D9A8'; ctx.beginPath(); ctx.ellipse(-140, -836, 12, 14, 0, 0, TAU); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-136, -846, 3, 0, TAU); ctx.fill(); }
    } });
  }
  leather([[-260, -420], [-240, -470], [160, -470], [180, -420], [190, -260], [-270, -260]], { col, holes: 22, dark: dk, deco: (I, B) => { band(B, B.y0 + 4, 26, { fillIn: GOLD, dots: RED }); dotField({ ...B, y0: B.y0 + 40, y1: B.y1 - 30 }, 44, { col: rgba(GOLD, 0.8), r: 4, ring: true }); band(B, B.y1 - 30, 26, { fillIn: shade(col, -0.2) }); } });
  // the wheel
  ctx.save(); ctx.translate(-50, -170);
  leather(ellPts(0, 0, 170, 170, 40), { col: '#8A5A2C', edge: 6, holes: 0, dark: dk, deco: () => {
    ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(0, 0, 130, 0, TAU); ctx.fill(); ctx.restore();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + mv; inkLine([[0, 0], [Math.cos(a) * 140, Math.sin(a) * 140]], 14, INK); inkLine([[0, 0], [Math.cos(a) * 136, Math.sin(a) * 136]], 8, '#B5652B'); }
  } });
  ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 134, 0, TAU); ctx.stroke();
  holes(Array.from({ length: 24 }, (_, i) => [Math.cos(i / 24 * TAU + mv) * 152, Math.sin(i / 24 * TAU + mv) * 152]), 3, dk);
  leather(ellPts(0, 0, 30, 30, 16), { col: GOLD, edge: 4, holes: 0, dark: dk }); pin(0, 0, 8);
  ctx.restore();
  ctx.restore();
  const fx = (v) => x + v * s * (o.flip ? -1 : 1);
  return { stand: [fx(-60), y - 470 * s], drive: [fx(130), y - 470 * s] };
}
