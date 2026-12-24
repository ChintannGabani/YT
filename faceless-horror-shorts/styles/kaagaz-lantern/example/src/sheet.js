// Sheets of the kit (sheet.html?kind=cast | side | faces | ghosts | sets | sets-long): every tile is a real frame,
// drawn through the same light map as the film, then scaled into a grid with its name.
//   node tools/capture.mjs stylesheet ../cast-sheet.jpg sheet.html kind=cast
import { W, H, setFormat, setCtx, screenT, CAM, SHOT, camMatrix, depth } from './core/lib.js';
import { beginLight, applyLight, lamp, night, moon } from './core/light.js';
import { piece, P } from './core/paper.js';
import { person, side, face, standY } from './core/rig.js';
import * as K from './core/cast.js';
import * as G from './core/creatures.js';
import * as Sets from './core/sets.js';
import { lantern, torch } from './core/props.js';
import { vignette } from './core/fx.js';

const q = new URLSearchParams(location.search), kind = q.get('kind') || 'cast';
const backdrop = () => { night('#2A2840', 1.6); piece(P([[-500, -500], [W + 500, -500], [W + 500, H + 500], [-500, H + 500]], 1, 0), '#4A4258', { shadow: 0, tex: 0.6, edge: 0 }); piece(P([[-500, H * 0.74], [W + 500, H * 0.73], [W + 500, H + 500], [-500, H + 500]], 2, 3), '#5E5648', { shadow: 16 }); };
const warm = (x = W * 0.3, y = H * 0.35, r = 1500) => lamp(x, y, r, { k: 1.05, glow: false });
const GY = () => H * 0.74;
const tilesFor = {
  cast: () => Object.entries(K.ALL).map(([name, look]) => [name, (t) => { backdrop(); warm(); person(W / 2, standY(GY(), 0.95, look), 0.95, look, { eyes: 'open', mouth: 'closed' }, t); }]),
  side: () => [['walk', K.FARMER, 'walk'], ['run', K.FARMER, 'run'], ['creep', K.STUDENT, 'creep'], ['walk', K.MOTHER, 'walk'], ['walk', K.GIRL, 'walk'], ['stand', K.DADI, 'stand'], ['walk', K.WATCHMAN, 'walk'], ['walk', K.NURSE, 'walk'], ['tiptoe', K.BOY, 'tiptoe'], ['walk', K.DRIVER, 'walk'], ['walk', K.STUDENT_G, 'walk'], ['stand', K.DOCTOR, 'stand']]
    .map(([g, look, gait], i) => [`${Object.keys(K.ALL).find((k) => K.ALL[k] === look)} · ${g}`, (t) => { backdrop(); warm(); side(W / 2, standY(GY(), 0.95, look), 0.95, look, { dir: i % 2 ? -1 : 1, gait, ph: 0.9 }, t); }]),
  faces: () => [['fear', K.FARMER, { eyes: 'wide', mouth: 'open', look: 0.8, sweat: 0.6 }], ['scream', K.STUDENT, { eyes: 'wide', mouth: 'scream' }], ['smile', K.MOTHER, { mouth: 'smile' }], ['grin (wrong)', K.MOTHER, { mouth: 'grin', eyes: 'blank' }],
    ['side look', K.DADI, { look: -0.9, brows: 'sad' }], ['angry', K.DRIVER, { brows: 'angry' }], ['closed', K.GIRL, { eyes: 'closed' }], ['doctor', K.DOCTOR, { lookY: 0.6 }], ['nurse', K.NURSE, { look: 0.5 }], ['watchman', K.WATCHMAN, { eyes: 'squint' }]]
    .map(([n, look, o]) => [n, (t) => { backdrop(); lamp(W / 2, H * 0.85, 1300, { k: 1.15 }); face(W / 2, H * 0.42, 1, look, { blink: false, ...o }, t); }]),
  ghosts: () => [
    ['chudail', (t) => { backdrop(); night('#1A1E38'); G.ghostLight(W / 2, H * 0.4, 900, 0.7); G.chudail(W / 2, standY(GY(), 0.95), 0.95, {}, t); }],
    ['chudail · hair parted', (t) => { backdrop(); night('#1A1E38'); G.ghostLight(W / 2, H * 0.4, 900, 0.7); G.chudail(W / 2, standY(GY(), 0.95), 0.95, { hair: 1, arms: [[40, 30], [40, 30]] }, t); }],
    ['chudail · side', (t) => { backdrop(); night('#1A1E38'); warm(W * 0.2, H * 0.7, 1100); G.ghostLight(W / 2, H * 0.4, 900, 0.6); G.chudailSide(W * 0.55, H * 0.5, 0.9, { dir: -1, reach: 0.8 }, t); }],
    ['ulte pair (feet)', (t) => { backdrop(); warm(W / 2, H * 0.6, 1100); G.feet(W / 2, H * 0.62, 1, { back: true, hem: '#ECE6D6', trim: '#9C3B30', skin: '#D3CFC4' }, t); }],
    ['ghost hand', (t) => { backdrop(); warm(W * 0.3, H * 0.6, 1200); G.ghostHand(W * 0.45, H * 0.5, 1.1, -20, {}); }],
    ['pret', (t) => { backdrop(); night('#1A1E38'); G.ghostLight(W / 2, H * 0.45, 900, 0.7); G.pret(W / 2, GY() - 440, 1, {}, t); }],
    ['pishach', (t) => { backdrop(); warm(W * 0.3, H * 0.6, 1300); G.pishach(W / 2, GY(), 1.5, {}, t); }],
    ['shadow man', (t) => { backdrop(); warm(W * 0.5, H * 0.3, 1400); G.shadowMan(W / 2, GY() - 440, 1, { eyes: 1 }, t); }],
    ['sir kata', (t) => { backdrop(); warm(W * 0.7, H * 0.55, 900); const r = G.sirKata(W / 2, standY(GY(), 0.95), 0.95, {}, t); lantern(r.j.hand[0], r.j.hand[1] - 30, 1, { light: 900 }, t); }],
    ['gudiya', (t) => { backdrop(); warm(W / 2, H * 0.5, 1100); G.doll(W / 2, GY() - 60, 2.2, { smile: 1, turn: 0.4 }, t); }],
    ['tree face', (t) => { backdrop(); Sets.peepalNight(t, { x: W / 2 }); G.treeFace(W / 2, GY() - 600, 1.4, 1, t); }],
    ['well hands', (t) => { backdrop(); const f = Sets.well(t, { x: W / 2 }); G.wellHands(W / 2, GY() - 40, 1, 1, t); f(); }],
    ['crows', (t) => { backdrop(); moon(W / 2, H * 0.3, 1400); G.crows(t, 0, H * 0.25, W, 400, { n: 6 }); G.perched(W / 2, GY() - 2, 1.6, t); }],
  ],
  sets: () => [['villageRoad', (t) => Sets.villageRoad(t)()], ['peepalNight', (t) => Sets.peepalNight(t)()], ['hutInside', (t) => Sets.hutInside(t)()], ['haveli', (t) => Sets.haveli(t)()],
    ['highway', (t) => { Sets.highway(t)(); }], ['dhaba', (t) => Sets.dhaba(t)()], ['cab', (t) => Sets.cab(t)()], ['hostel', (t) => Sets.hostel(t)()], ['ward', (t) => Sets.ward(t)()],
    ['platform', (t) => Sets.platform(t)()], ['well', (t) => Sets.well(t)()], ['forest', (t) => { const f = Sets.forest(t); lantern(W / 2, Sets.floorY() - 300, 1, { light: 900 }, t); f(); }]],
};
tilesFor['sets-long'] = tilesFor.sets;

(async () => {
  try {
    setFormat(kind === 'sets-long' ? 'long' : 'short', 1);
    const yf = new FontFace('Yatra', 'url(fonts/YatraOne-Regular.ttf)'); await yf.load(); document.fonts.add(yf);
    await document.fonts.load('600 40px Poppins');
    let tiles = tilesFor[kind]();
    if (q.has('only')) tiles = q.get('only').split(',').map((i) => tiles[+i]);
    const big = q.has('big');
    const cols = big ? tiles.length : kind === 'sets-long' ? 4 : 6, tw = big ? W / 2 : kind === 'sets-long' ? 480 : 270, th = big ? H / 2 : kind === 'sets-long' ? 270 : 480, lab = 34;
    const rows = Math.ceil(tiles.length / cols), cv = document.getElementById('cv'), M = cv.getContext('2d');
    cv.width = cols * tw + (cols + 1) * 8; cv.height = rows * (th + lab) + (rows + 1) * 8;
    M.fillStyle = '#0B0A10'; M.fillRect(0, 0, cv.width, cv.height);
    const off = document.createElement('canvas'); off.width = W; off.height = H; const c = off.getContext('2d');
    tiles.forEach(([name, fn], i) => {
      setCtx(c); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      Object.assign(CAM, { fx: W / 2, fy: H / 2, z: 1, r: 0, sx: 0, sy: 0 }); Object.assign(SHOT, { id: 'sheet' + i, at: 0, zmax: 1, t: 1.3, lt: 1.3 });
      beginLight(); c.setTransform(camMatrix(1)); c.save(); fn(1.3); c.restore(); applyLight(); vignette(0.45);
      const x = 8 + (i % cols) * (tw + 8), y = 8 + Math.floor(i / cols) * (th + lab + 8);
      M.drawImage(off, x, y, tw, th);
      M.fillStyle = '#E8DCC0'; M.font = '600 20px Poppins'; M.textAlign = 'center'; M.fillText(name, x + tw / 2, y + th + 24);
    });
    window.OP = { ready: true };
  } catch (e) { window.OP = { bootError: String(e.stack || e) }; console.error(e); }
})();
